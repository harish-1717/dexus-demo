import crypto from 'node:crypto';
import admin from 'firebase-admin';
import { verifyUserRequest, sendApiError } from '../admin/_firebaseAdmin.js';
import {
  getDepartmentConflictSpecs,
  isCombinedGroupLabel,
  sanitizeIndividualProgramme,
} from '../../src/utils/departmentEligibility.js';
import {
  generateParticipantId,
  generateRegistrationId,
  normalizeCollegeSlug,
} from '../../src/utils/idGenerator.js';
import { LOT_IDENTITIES } from '../../src/data/lotIdentities.js';
import { DEFAULT_EVENTS_SEED } from '../../src/data/symposiumData.js';

const MOBILE_RE = /^[6-9]\d{9}$/;
const TRANSACTION_RE = /^[A-Za-z0-9\-_]{6,40}$/;

function createHttpError(statusCode, message, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (code) err.code = code;
  return err;
}

function formatMobile(raw = '') {
  return String(raw || '').replace(/\D/g, '').slice(-10);
}

function calculateRegistrationTotal({ pricingModel = 'per_person', unitFee = 0, participantCount = 1 }) {
  const fee = Number(unitFee) || 0;
  const count = Math.max(1, Number(participantCount) || 1);
  return pricingModel === 'per_team' ? fee : fee * count;
}

function formatDexusNumber(sequence) {
  const num = Math.max(1, Number(sequence) || 1);
  return `DEXUS-${String(num).padStart(2, '0')}`;
}

function selectRandomAvailableLot(availableLots = []) {
  if (!Array.isArray(availableLots) || availableLots.length === 0) return null;
  const idx = crypto.randomInt(0, availableLots.length);
  return availableLots[idx];
}

function sanitizePublicAllocation(allocation) {
  if (!allocation) return null;
  const { dexusNumber: _dn, dexusSequence: _ds, ...rest } = allocation;
  return rest;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let uidForAlert = '';
  let resolvedCollegeIdForAlert = '';
  let resolvedCollegeNameForAlert = '';
  let resolvedDeptIdForAlert = '';
  let resolvedDeptLabelForAlert = '';
  let dbForAlert = null;

  try {
    const { uid, email: tokenEmail, decoded, db } = await verifyUserRequest(req);
    dbForAlert = db;
    uidForAlert = uid;

    const body = req.body || {};
    const collegeIdInput = typeof body.collegeId === 'string' ? body.collegeId.trim() : '';
    const collegeName = typeof body.collegeName === 'string' ? body.collegeName.trim() : '';
    const collegeLocation =
      typeof body.collegeLocation === 'string' ? body.collegeLocation.trim().slice(0, 120) : '';
    const departmentName =
      typeof body.departmentName === 'string' ? body.departmentName.trim() : '';
    const departmentSelection =
      body.departmentSelection && typeof body.departmentSelection === 'object'
        ? body.departmentSelection
        : null;
    const rawPaymentMode = body.paymentMode;
    const paymentMode =
      rawPaymentMode === undefined || rawPaymentMode === null || rawPaymentMode === ''
        ? 'online'
        : typeof rawPaymentMode === 'string'
        ? rawPaymentMode.trim().toLowerCase()
        : '';
    if (paymentMode !== 'online' && paymentMode !== 'offline') {
      throw createHttpError(400, 'Payment mode must be either online or offline.');
    }
    const rawTransactionId =
      typeof body.transactionId === 'string' ? body.transactionId.trim() : '';
    const resolvedTransactionId =
      paymentMode === 'offline' ? (rawTransactionId || null) : rawTransactionId;
    const rawEntries = Array.isArray(body.eventEntries) ? body.eventEntries : [];

    if (collegeName.length < 3 || collegeName.length > 160) {
      throw createHttpError(400, 'College name must be between 3 and 160 characters.');
    }
    if (departmentName.length < 2 || departmentName.length > 120) {
      throw createHttpError(400, 'Department or programme name is required.');
    }
    if (paymentMode === 'online' && !TRANSACTION_RE.test(rawTransactionId)) {
      throw createHttpError(
        400,
        'Enter a valid UPI / Bank transaction reference ID (6–40 alphanumeric characters).'
      );
    }
    if (paymentMode === 'offline' && rawTransactionId.length > 40) {
      throw createHttpError(400, 'Reference ID must be 40 characters or fewer.');
    }
    if (rawEntries.length === 0 || rawEntries.length > 20) {
      throw createHttpError(400, 'Select at least one event to register.');
    }

    const resolvedCollegeId = (collegeIdInput || normalizeCollegeSlug(collegeName) || 'college').trim();
    resolvedCollegeIdForAlert = resolvedCollegeId;
    resolvedCollegeNameForAlert = collegeName;

    // Fetch college-scoped custom/active departments & authoritative events catalog
    const [deptSnap, eventsSnap] = await Promise.all([
      db
        .collection('departments')
        .where('collegeId', '==', resolvedCollegeId)
        .where('active', '==', true)
        .get(),
      db.collection('events').get(),
    ]);

    const collegeDepartments = deptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const { identity: deptIdentity, conflicts } = getDepartmentConflictSpecs(
      departmentSelection || departmentName,
      departmentSelection || {},
      collegeDepartments
    );

    const resolvedDepartmentId = deptIdentity.departmentId;
    const resolvedDepartmentName = deptIdentity.isCombinedTeam
      ? deptIdentity.departmentName
      : departmentName;
    const teamKey = `${resolvedCollegeId}__${resolvedDepartmentId}`;

    resolvedDeptIdForAlert = resolvedDepartmentId;
    resolvedDeptLabelForAlert = resolvedDepartmentName;

    // Build authoritative event map from Firestore (fallback to seed only if collection is unseeded)
    const eventMap = new Map();
    if (!eventsSnap.empty) {
      eventsSnap.docs.forEach((d) => eventMap.set(d.id, { id: d.id, ...d.data() }));
    } else {
      DEFAULT_EVENTS_SEED.forEach((ev) => eventMap.set(ev.id, ev));
    }

    // Validate all submitted events & members against authoritative event rules
    const seenEventIdsInBatch = new Set();
    const validatedEntries = rawEntries.map((entry) => {
      const eventId = String(entry?.event?.id || entry?.eventId || '').trim();
      if (!eventId || !eventMap.has(eventId)) {
        throw createHttpError(400, `Unknown event selected (${eventId || 'empty'}).`);
      }
      if (seenEventIdsInBatch.has(eventId)) {
        throw createHttpError(400, `Duplicate event entry in submission (${eventId}).`);
      }
      seenEventIdsInBatch.add(eventId);

      const authEvent = eventMap.get(eventId);
      if (authEvent.registrationOpen === false) {
        throw createHttpError(400, `Registration is currently closed for ${authEvent.name || eventId}.`);
      }

      const minMembers = Math.max(1, Number(authEvent.minMembers) || 1);
      const maxMembers = Math.max(minMembers, Number(authEvent.maxMembers) || 1);
      const rawMembers = Array.isArray(entry?.members) ? entry.members : [];
      if (rawMembers.length < minMembers || rawMembers.length > maxMembers) {
        throw createHttpError(
          400,
          `${authEvent.name || eventId} requires ${
            minMembers === maxMembers ? minMembers : `${minMembers} to ${maxMembers}`
          } participant(s).`
        );
      }

      const seenPhones = new Set();
      const seenPids = new Set();
      const cleanMembers = rawMembers.map((m) => {
        const name = String(m?.name || '').trim();
        const phone = formatMobile(m?.phone || '');
        const participantId = String(m?.participantId || '').trim() || generateParticipantId();
        const submittedProg = sanitizeIndividualProgramme(
          m?.individualProgramme ?? m?.programme ?? ''
        );

        if (name.length < 2 || name.length > 100) {
          throw createHttpError(400, 'Each participant must have a valid full name.');
        }
        if (!MOBILE_RE.test(phone)) {
          throw createHttpError(400, `Invalid 10-digit mobile number for ${name}.`);
        }
        if (seenPhones.has(phone)) {
          throw createHttpError(400, `Duplicate mobile number (${phone}) within ${authEvent.name}.`);
        }
        seenPhones.add(phone);

        if (seenPids.has(participantId)) {
          throw createHttpError(400, `Duplicate participant ID within ${authEvent.name}.`);
        }
        seenPids.add(participantId);

        if (deptIdentity.isCombinedTeam && (!submittedProg || isCombinedGroupLabel(submittedProg))) {
          throw createHttpError(
            400,
            `Select individual programme for ${name} in ${authEvent.name}.`
          );
        }

        return {
          participantId,
          name,
          phone,
          submittedProg,
        };
      });

      const pricingModel = authEvent.pricingModel === 'per_team' ? 'per_team' : 'per_person';
      const unitFee = Number(authEvent.registrationFee ?? 200) || 0;
      const eventTotal = calculateRegistrationTotal({
        pricingModel,
        unitFee,
        participantCount: cleanMembers.length,
      });

      return {
        event: authEvent,
        members: cleanMembers,
        pricingModel,
        unitFee,
        eventTotal,
      };
    });

    const grandTotal = validatedEntries.reduce((sum, item) => sum + item.eventTotal, 0);
    const now = admin.firestore.FieldValue.serverTimestamp();
    const nowIso = new Date().toISOString();
    const userEmail = tokenEmail || String(body.userEmail || '').trim().toLowerCase();
    const userName = String(
      decoded.name || body.userName || validatedEntries[0]?.members?.[0]?.name || ''
    ).trim();

    const teamAccountRef = db.doc(`teamAccounts/${teamKey}`);
    const userRef = db.doc(`users/${uid}`);
    const allocRef = db.doc(`lotAllocations/${teamKey}`);
    const metaRef = db.doc('lotMeta/global');
    const poolRefs = LOT_IDENTITIES.map((lot) => db.doc(`lotPool/${lot.id}`));
    const conflictRefs = conflicts.map((item) =>
      db.doc(`teamAccounts/${resolvedCollegeId}__${item.departmentId}`)
    );

    const result = await db.runTransaction(async (tx) => {
      const [
        teamAccountSnap,
        userSnap,
        existingRegsSnap,
        existingStudentsSnap,
        allocSnap,
        metaSnap,
        ...restSnaps
      ] = await Promise.all([
        tx.get(teamAccountRef),
        tx.get(userRef),
        tx.get(db.collection('registrations').where('userId', '==', uid)),
        tx.get(db.collection('students').where('userId', '==', uid)),
        tx.get(allocRef),
        tx.get(metaRef),
        ...conflictRefs.map((ref) => tx.get(ref)),
        ...poolRefs.map((ref) => tx.get(ref)),
      ]);

      const conflictSnaps = restSnaps.slice(0, conflictRefs.length);
      const poolSnaps = restSnaps.slice(conflictRefs.length);

      if (teamAccountSnap.exists && teamAccountSnap.data()?.ownerUid !== uid) {
        throw createHttpError(
          409,
          deptIdentity.isCombinedTeam
            ? `A shared team account (${deptIdentity.departmentName}) is already registered for ${collegeName}. ${deptIdentity.combinedProgrammes.join(' and ')} from the same college participate as one combined team — please sign in with your existing team email and password.`
            : `A shared team account is already registered for ${collegeName} (${departmentName}). Please sign out and sign in with your team's existing email and password instead of creating a second account.`,
          'TEAM_ACCOUNT_ALREADY_EXISTS'
        );
      }

      if (userSnap.exists && userSnap.data()?.teamKey && userSnap.data().teamKey !== teamKey) {
        const prev = userSnap.data();
        throw createHttpError(
          409,
          `This team account is already bound to ${prev.collegeName || prev.collegeId} (${prev.departmentName || prev.departmentId}). Sign out and register a dedicated team account for ${collegeName} (${resolvedDepartmentName}).`,
          'TEAM_ACCOUNT_MISMATCH'
        );
      }

      const blockingConflictIdx = conflictSnaps.findIndex(
        (snap) => snap.exists && snap.data()?.ownerUid !== uid
      );
      if (blockingConflictIdx !== -1) {
        const conflictSpec = conflicts[blockingConflictIdx];
        const existingLabel =
          conflictSnaps[blockingConflictIdx].data()?.departmentName || conflictSpec.label;
        throw createHttpError(
          409,
          conflictSpec.type === 'combined'
            ? `${collegeName} already has a combined UG + PG team (${existingLabel}) registered. You cannot register a separate ${resolvedDepartmentName} email account. Sign in with the combined team email, or choose a "- Self" option or create a new department.`
            : `${collegeName} already has a separate ${existingLabel} team registered under another email account, so you cannot register a Combined UG + PG team (${deptIdentity.programmeName || resolvedDepartmentName}). Register the other programme separately (UG or PG only), choose "- Self", or create a new department.`,
          conflictSpec.type === 'combined'
            ? 'COMBINED_TEAM_ALREADY_EXISTS'
            : 'STANDALONE_TEAM_ALREADY_EXISTS'
        );
      }

      const activeEventIds = new Set(
        existingRegsSnap.docs
          .map((d) => d.data())
          .filter((r) => r.registrationStatus !== 'cancelled')
          .map((r) => r.eventId)
      );

      for (const entry of validatedEntries) {
        if (activeEventIds.has(entry.event.id)) {
          throw createHttpError(
            409,
            `You already have an active registration for ${entry.event.name}.`,
            'DUPLICATE_REGISTRATION'
          );
        }
      }

      // Resolve or atomically allocate the global lot
      let allocation;
      if (allocSnap.exists && allocSnap.data()?.allocationStatus === 'allocated') {
        allocation = {
          id: allocSnap.id,
          ...allocSnap.data(),
          newlyAllocated: false,
        };
      } else {
        const metaData = metaSnap.exists ? metaSnap.data() : {};
        const nextSequence = Number(metaData.nextSequence || 1);
        const allocatedCount = Number(metaData.allocatedCount || 0);

        const availableLots = [];
        LOT_IDENTITIES.forEach((lot, idx) => {
          const snap = poolSnaps[idx];
          const status = snap.exists ? snap.data()?.status : 'available';
          if (status !== 'allocated') {
            availableLots.push(lot);
          }
        });

        if (nextSequence > LOT_IDENTITIES.length || availableLots.length === 0) {
          throw createHttpError(
            409,
            'All 30 global DEXUS team lots have been allocated. Please contact the event administrator.',
            'LOT_POOL_EXHAUSTED'
          );
        }

        const chosen = selectRandomAvailableLot(availableLots);
        const dexusNumber = formatDexusNumber(nextSequence);

        const allocationPayload = {
          allocationId: teamKey,
          collegeId: resolvedCollegeId,
          departmentId: resolvedDepartmentId,
          collegeName,
          departmentName: resolvedDepartmentName,
          isCombinedTeam: deptIdentity.isCombinedTeam,
          combinedProgrammes: deptIdentity.combinedProgrammes,
          lotId: chosen.id,
          lotName: chosen.name,
          dexusNumber,
          dexusSequence: nextSequence,
          allocationStatus: 'allocated',
          assignedBy: uid,
          assignedAtIso: nowIso,
          assignedAt: now,
          updatedAt: now,
          auditHistory: [
            {
              action: 'allocated',
              lotId: chosen.id,
              lotName: chosen.name,
              dexusNumber,
              reason: 'Initial global allocation',
              by: uid,
              at: nowIso,
            },
          ],
        };

        tx.set(allocRef, allocationPayload);
        tx.set(db.doc(`lotPool/${chosen.id}`), {
          lotId: chosen.id,
          lotName: chosen.name,
          order: chosen.order,
          status: 'allocated',
          allocationId: teamKey,
          collegeId: resolvedCollegeId,
          departmentId: resolvedDepartmentId,
          collegeName,
          departmentName: resolvedDepartmentName,
          dexusNumber,
          dexusSequence: nextSequence,
          assignedAtIso: nowIso,
          assignedAt: now,
          updatedAt: now,
        });
        tx.set(
          metaRef,
          {
            totalLots: LOT_IDENTITIES.length,
            nextSequence: nextSequence + 1,
            allocatedCount: allocatedCount + 1,
            updatedAt: now,
          },
          { merge: true }
        );

        allocation = {
          id: teamKey,
          ...allocationPayload,
          newlyAllocated: true,
        };
      }

      if (!teamAccountSnap.exists) {
        tx.set(teamAccountRef, {
          teamKey,
          collegeId: resolvedCollegeId,
          departmentId: resolvedDepartmentId,
          collegeName,
          departmentName: resolvedDepartmentName,
          isCombinedTeam: deptIdentity.isCombinedTeam,
          combinedProgrammes: deptIdentity.combinedProgrammes,
          ownerUid: uid,
          createdAt: now,
          updatedAt: now,
        });
      }

      if (!userSnap.exists) {
        tx.set(userRef, {
          uid,
          email: userEmail,
          displayName: userName,
          role: 'participant',
          teamKey,
          collegeId: resolvedCollegeId,
          collegeName,
          collegeLocation,
          departmentId: resolvedDepartmentId,
          departmentName: resolvedDepartmentName,
          programmeId: deptIdentity.programmeId,
          programmeName: deptIdentity.programmeName,
          isCombinedTeam: deptIdentity.isCombinedTeam,
          createdAt: now,
          updatedAt: now,
        });
      } else if (!userSnap.data()?.teamKey) {
        tx.set(
          userRef,
          {
            teamKey,
            collegeId: resolvedCollegeId,
            collegeName,
            collegeLocation,
            departmentId: resolvedDepartmentId,
            departmentName: resolvedDepartmentName,
            programmeId: deptIdentity.programmeId,
            programmeName: deptIdentity.programmeName,
            isCombinedTeam: deptIdentity.isCombinedTeam,
            updatedAt: now,
          },
          { merge: true }
        );
      }

      const existingStudentMap = new Map();
      existingStudentsSnap.docs.forEach((d) => {
        const data = d.data() || {};
        const pid = data.participantId || d.id;
        existingStudentMap.set(pid, { id: d.id, ...data });
      });

      const stagedStudentIds = new Set();
      const batchParticipantProgMap = new Map();
      const createdRecords = [];

      validatedEntries.forEach((entry) => {
        const { event, members, pricingModel, unitFee, eventTotal } = entry;
        const sanitizedMembers = members.map((m) => {
          const existingStu = existingStudentMap.get(m.participantId) || null;
          const existingValidProg = sanitizeIndividualProgramme(
            existingStu?.individualProgramme || existingStu?.programme || ''
          );
          const standaloneFallback = !deptIdentity.isCombinedTeam
            ? sanitizeIndividualProgramme(departmentName) ||
              sanitizeIndividualProgramme(resolvedDepartmentName)
            : '';

          const resolvedIndividualProgramme =
            m.submittedProg ||
            batchParticipantProgMap.get(m.participantId) ||
            existingValidProg ||
            standaloneFallback ||
            '';

          if (resolvedIndividualProgramme) {
            batchParticipantProgMap.set(m.participantId, resolvedIndividualProgramme);
          }

          return {
            participantId: m.participantId,
            name: m.name,
            phone: m.phone,
            ...(resolvedIndividualProgramme
              ? {
                  individualProgramme: resolvedIndividualProgramme,
                  programme: resolvedIndividualProgramme,
                }
              : {}),
          };
        });

        const registrationId = generateRegistrationId();
        const registrationPayload = {
          registrationId,
          userId: uid,
          userEmail,
          userName,
          userPhotoUrl: '',
          collegeId: resolvedCollegeId,
          collegeName,
          collegeLocation,
          departmentId: resolvedDepartmentId,
          departmentName: resolvedDepartmentName,
          programmeGroup: resolvedDepartmentName,
          programmeId: deptIdentity.programmeId,
          programmeName: deptIdentity.programmeName,
          isCombinedTeam: deptIdentity.isCombinedTeam,
          combinedProgrammes: deptIdentity.combinedProgrammes,
          allocationId: allocation.allocationId,
          lotId: allocation.lotId,
          lotName: allocation.lotName,
          dexusNumber: allocation.dexusNumber,
          eventId: event.id,
          eventName: (event.name || event.id).trim(),
          eventCategory: event.category || 'Technical',
          teamName: allocation.lotName || '',
          teamLocked: true,
          members: sanitizedMembers,
          participantCount: sanitizedMembers.length,
          pricingModel,
          unitFee,
          registrationFee: eventTotal,
          totalAmount: eventTotal,
          batchTotalAmount: grandTotal,
          paymentMode,
          transactionId: resolvedTransactionId,
          paymentStatus: 'pending',
          registrationStatus: 'pending',
          adminRemarks: '',
          verifiedBy: null,
          verifiedAt: null,
          statusHistory: [
            {
              action: 'submitted',
              paymentStatus: 'pending',
              registrationStatus: 'pending',
              by: uid,
              at: nowIso,
            },
          ],
          createdAtIso: nowIso,
          createdAt: now,
          updatedAt: now,
        };

        tx.set(db.doc(`registrations/${registrationId}`), registrationPayload);

        sanitizedMembers.forEach((member) => {
          const existingStu = existingStudentMap.get(member.participantId);
          const studentRef = db.doc(`students/${member.participantId}`);

          if (existingStu) {
            const existingValidProg = sanitizeIndividualProgramme(
              existingStu.individualProgramme || existingStu.programme || ''
            );
            if (
              !existingValidProg &&
              member.individualProgramme &&
              !stagedStudentIds.has(member.participantId)
            ) {
              stagedStudentIds.add(member.participantId);
              tx.update(studentRef, {
                individualProgramme: member.individualProgramme,
                programme: member.individualProgramme,
                updatedAt: now,
              });
            }
            return;
          }

          if (stagedStudentIds.has(member.participantId)) return;
          stagedStudentIds.add(member.participantId);

          tx.set(studentRef, {
            participantId: member.participantId,
            name: member.name,
            phone: member.phone,
            ...(member.individualProgramme
              ? {
                  individualProgramme: member.individualProgramme,
                  programme: member.individualProgramme,
                }
              : {}),
            userId: uid,
            collegeId: resolvedCollegeId,
            collegeName,
            departmentId: resolvedDepartmentId,
            departmentName: resolvedDepartmentName,
            programmeGroup: resolvedDepartmentName,
            programmeId: deptIdentity.programmeId,
            programmeName: deptIdentity.programmeName,
            isCombinedTeam: deptIdentity.isCombinedTeam,
            registrationId,
            eventId: event.id,
            createdAt: now,
          });
        });

        const { dexusNumber: _omitDn, ...publicReg } = registrationPayload;
        createdRecords.push({ id: registrationId, ...publicReg });
      });

      return {
        registrations: createdRecords,
        allocation: sanitizePublicAllocation(allocation),
      };
    });

    return res.status(200).json(result);
  } catch (err) {
    if (err?.code === 'LOT_POOL_EXHAUSTED' && dbForAlert) {
      await dbForAlert
        .collection('lotAlerts')
        .add({
          type: 'LOT_POOL_EXHAUSTED',
          message: `Global 30-lot pool is exhausted. ${resolvedCollegeNameForAlert} (${resolvedDeptLabelForAlert}) could not receive a new lot.`,
          collegeId: resolvedCollegeIdForAlert,
          collegeName: resolvedCollegeNameForAlert,
          departmentId: resolvedDeptIdForAlert,
          departmentName: resolvedDeptLabelForAlert,
          userId: uidForAlert,
          resolved: false,
          createdAtIso: new Date().toISOString(),
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })
        .catch(() => {});
    }
    return sendApiError(res, err);
  }
}
