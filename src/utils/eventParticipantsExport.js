import { buildAllocationKey } from '../firebase/lotAllocation';
import {
  resolveDepartmentIdentity,
  sanitizeIndividualProgramme,
} from './departmentEligibility';
import { normalizeCollegeSlug } from './idGenerator';

/**
 * Formats download filename strictly as `dexus_<event-name>_participants.json`.
 */
export function formatEventExportFilename(eventName = '', eventId = '') {
  const raw = String(eventName || eventId || 'event')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `dexus_${raw || 'event'}_participants.json`;
}

/**
 * Only approved/confirmed registrations are eligible for event participant export.
 * Excludes pending, rejected, cancelled, and unapproved records.
 */
export function isApprovedRegistration(reg) {
  if (!reg) return false;
  const regStatus = String(reg.registrationStatus || '').trim().toLowerCase();
  const payStatus = String(reg.paymentStatus || '').trim().toLowerCase();

  if (
    regStatus === 'pending' ||
    regStatus === 'rejected' ||
    regStatus === 'cancelled' ||
    payStatus === 'rejected'
  ) {
    return false;
  }

  if (regStatus === 'confirmed' || regStatus === 'approved') {
    return payStatus !== 'rejected';
  }

  // Fallback for verified-payment records whose registrationStatus wasn't set explicitly
  return (!regStatus || regStatus === 'verified') && payStatus === 'verified';
}

function resolveAuthoritativeProgramme({ allocation, registration }) {
  const deptInput =
    allocation?.departmentId ||
    registration?.departmentId ||
    allocation?.departmentName ||
    registration?.departmentName ||
    registration?.department ||
    '';
  const deptName =
    allocation?.departmentName ||
    registration?.departmentName ||
    registration?.department ||
    '';

  const identity = resolveDepartmentIdentity(deptName || deptInput, {
    isCustom: Boolean(
      allocation?.isCustom ||
        registration?.isCustom ||
        String(deptInput || '').startsWith('custom-')
    ),
    isCombinedTeam: Boolean(allocation?.isCombinedTeam || registration?.isCombinedTeam),
    combinedProgrammes: allocation?.combinedProgrammes || registration?.combinedProgrammes,
  });
  const isCombined = Boolean(
    allocation?.isCombinedTeam || registration?.isCombinedTeam || identity.isCombinedTeam
  );

  if (isCombined && identity.isCombinedTeam) {
    return deptName || identity.departmentName || '';
  }
  return deptName || identity.departmentName || '';
}

/**
 * Builds the sanitized event-wise participants JSON export payload and collects
 * explicit data-integrity warnings for any incomplete team, email, or participant links.
 * Never invents missing fields and never exposes DEXUS-XX numbers, passwords, or tokens.
 */
export function buildEventParticipantsExport({
  event,
  registrations = [],
  lotAllocations = [],
  teamAccounts = [],
  users = [],
  students = [],
  exportedAt = new Date().toISOString(),
} = {}) {
  if (!event || !event.id) {
    const err = new Error('No event selected. Please select an event before exporting.');
    err.code = 'NO_EVENT_SELECTED';
    throw err;
  }

  const eventRegs = (Array.isArray(registrations) ? registrations : []).filter(
    (r) => r && r.eventId === event.id
  );
  const approvedRegs = eventRegs.filter(isApprovedRegistration);

  if (approvedRegs.length === 0) {
    const err = new Error(
      `No approved/confirmed registrations found for "${event.name || event.id}". Pending, rejected, and cancelled registrations are excluded.`
    );
    err.code = 'NO_APPROVED_REGISTRATIONS';
    throw err;
  }

  // Index authoritative lookups cleanly by stable document IDs
  const allocById = new Map();
  (Array.isArray(lotAllocations) ? lotAllocations : []).forEach((alloc) => {
    if (!alloc) return;
    const key =
      alloc.allocationId ||
      alloc.id ||
      buildAllocationKey(
        alloc.collegeId || alloc.collegeName,
        alloc.departmentId || alloc.departmentName
      );
    if (key) allocById.set(key, alloc);
  });

  const teamAccountByKey = new Map();
  (Array.isArray(teamAccounts) ? teamAccounts : []).forEach((acc) => {
    if (!acc) return;
    const key = acc.teamKey || acc.id;
    if (key) teamAccountByKey.set(key, acc);
  });

  const userByUid = new Map();
  const userByTeamKey = new Map();
  (Array.isArray(users) ? users : []).forEach((u) => {
    if (!u) return;
    const uid = u.uid || u.id;
    if (uid) userByUid.set(uid, u);
    if (u.teamKey && u.role !== 'admin' && !userByTeamKey.has(u.teamKey)) {
      userByTeamKey.set(u.teamKey, u);
    }
  });

  const studentById = new Map();
  const studentsByRegId = new Map();
  (Array.isArray(students) ? students : []).forEach((stu) => {
    if (!stu) return;
    const pid = stu.participantId || stu.id;
    if (pid) studentById.set(pid, stu);
    if (stu.id && !studentById.has(stu.id)) studentById.set(stu.id, stu);
    if (stu.registrationId) {
      const list = studentsByRegId.get(stu.registrationId) || [];
      list.push(stu);
      studentsByRegId.set(stu.registrationId, list);
    }
  });

  const warnings = [];
  const warningKeys = new Set();
  const addWarning = (warning) => {
    const k = `${warning.type}::${warning.teamId || ''}::${warning.participantId || ''}::${warning.registrationId || ''}`;
    if (warningKeys.has(k)) return;
    warningKeys.add(k);
    warnings.push(warning);
  };

  const teamsMap = new Map();

  approvedRegs.forEach((reg) => {
    const resolvedCollegeId = reg.collegeId || normalizeCollegeSlug(reg.collegeName) || '';
    const resolvedTeamId =
      reg.allocationId ||
      (resolvedCollegeId && reg.departmentId
        ? `${resolvedCollegeId}__${reg.departmentId}`
        : buildAllocationKey(
            resolvedCollegeId || reg.collegeName,
            reg.departmentId || reg.departmentName || reg.department
          ));

    const allocation = allocById.get(resolvedTeamId) || null;
    const teamAccount = teamAccountByKey.get(resolvedTeamId) || null;

    // Authoritative Team Name comes ONLY from global allocation record (never userName or leader name)
    const authoritativeTeamName = allocation?.lotName ? String(allocation.lotName).trim() : null;
    if (!allocation || !authoritativeTeamName) {
      addWarning({
        type: 'missing_team_info',
        teamId: resolvedTeamId,
        registrationId: reg.registrationId || reg.id,
        message: `Missing global team allocation record for team "${resolvedTeamId}" (${reg.collegeName || 'Unknown College'}).`,
      });
    }

    // Obtain authoritative shared team login email from teamAccounts -> users/{ownerUid}
    const ownerUid = teamAccount?.ownerUid || null;
    const directRegUser =
      !ownerUid && reg.userId ? userByUid.get(reg.userId) || null : null;
    const validRegUser =
      directRegUser &&
      directRegUser.role !== 'admin' &&
      (!directRegUser.teamKey || directRegUser.teamKey === resolvedTeamId)
        ? directRegUser
        : null;
    const ownerUser =
      (ownerUid && userByUid.get(ownerUid)) ||
      userByTeamKey.get(resolvedTeamId) ||
      validRegUser ||
      null;
    const authoritativeEmail = ownerUser?.email
      ? String(ownerUser.email).trim().toLowerCase()
      : null;

    if (!authoritativeEmail) {
      addWarning({
        type: 'missing_team_email',
        teamId: resolvedTeamId,
        registrationId: reg.registrationId || reg.id,
        message: `Missing shared team login email in account records for team "${resolvedTeamId}" (${allocation?.lotName || reg.collegeName || resolvedTeamId}).`,
      });
    }

    const college = allocation?.collegeName || reg.collegeName || null;
    const programme = resolveAuthoritativeProgramme({ allocation, registration: reg }) || null;
    if (!college || !programme) {
      addWarning({
        type: 'missing_team_info',
        teamId: resolvedTeamId,
        registrationId: reg.registrationId || reg.id,
        message: `Incomplete college or programme information for team "${resolvedTeamId}".`,
      });
    }

    if (!teamsMap.has(resolvedTeamId)) {
      teamsMap.set(resolvedTeamId, {
        teamId: resolvedTeamId,
        teamName: authoritativeTeamName,
        email: authoritativeEmail,
        college,
        programme,
        participants: [],
        _seenParticipantIds: new Set(),
      });
    }

    const teamBucket = teamsMap.get(resolvedTeamId);
    const linkedStudents = studentsByRegId.get(reg.registrationId || reg.id) || [];
    const regMembers = Array.isArray(reg.members) ? reg.members : [];

    if (regMembers.length === 0 && linkedStudents.length === 0) {
      addWarning({
        type: 'missing_participant_record',
        teamId: resolvedTeamId,
        registrationId: reg.registrationId || reg.id,
        message: `No participant records found for approved registration ${reg.registrationId || reg.id} (${college || resolvedTeamId}).`,
      });
      return;
    }

    if (regMembers.length > 0) {
      regMembers.forEach((member, idx) => {
        const rawPid = member?.participantId ? String(member.participantId).trim() : '';
        let studentDoc = rawPid ? studentById.get(rawPid) || null : null;

        if (!studentDoc && !rawPid && linkedStudents[idx]) {
          studentDoc = linkedStudents[idx];
        }

        const participantId =
          rawPid ||
          studentDoc?.participantId ||
          studentDoc?.id ||
          null;

        if (!participantId) {
          addWarning({
            type: 'missing_participant_record',
            teamId: resolvedTeamId,
            registrationId: reg.registrationId || reg.id,
            message: `Participant #${idx + 1} in registration ${reg.registrationId || reg.id} lacks a stable participantId and matching students record.`,
          });
          return;
        }

        if (!studentDoc) {
          addWarning({
            type: 'missing_participant_record',
            teamId: resolvedTeamId,
            registrationId: reg.registrationId || reg.id,
            participantId,
            message: `Student record "${participantId}" referenced by registration ${reg.registrationId || reg.id} was not found in students collection.`,
          });
        }

        // Deduplicate strictly by participantId (never by name or mobile number)
        if (teamBucket._seenParticipantIds.has(participantId)) {
          return;
        }
        teamBucket._seenParticipantIds.add(participantId);

        const resolvedName = (studentDoc?.name ?? member?.name ?? '').trim() || null;
        const resolvedMobile =
          (studentDoc?.phone ?? studentDoc?.mobile ?? member?.phone ?? member?.mobile ?? '').trim() ||
          null;
        const resolvedIndividualProgramme =
          sanitizeIndividualProgramme(
            studentDoc?.individualProgramme ??
              member?.individualProgramme ??
              studentDoc?.programme ??
              member?.programme ??
              ''
          ) || null;

        if (!resolvedName || !resolvedMobile) {
          addWarning({
            type: 'missing_participant_record',
            teamId: resolvedTeamId,
            registrationId: reg.registrationId || reg.id,
            participantId,
            message: `Participant "${participantId}" in registration ${reg.registrationId || reg.id} is missing ${!resolvedName ? 'name' : 'mobile number'}.`,
          });
        }

        teamBucket.participants.push({
          participantId,
          name: resolvedName,
          mobile: resolvedMobile,
          individualProgramme: resolvedIndividualProgramme,
        });
      });
    } else {
      // Fallback if registration.members is empty but linked `students` docs exist
      linkedStudents.forEach((studentDoc) => {
        const participantId = studentDoc.participantId || studentDoc.id;
        if (!participantId || teamBucket._seenParticipantIds.has(participantId)) return;
        teamBucket._seenParticipantIds.add(participantId);

        const resolvedIndividualProgramme =
          sanitizeIndividualProgramme(
            studentDoc.individualProgramme ?? studentDoc.programme ?? ''
          ) || null;

        teamBucket.participants.push({
          participantId,
          name: (studentDoc.name || '').trim() || null,
          mobile: (studentDoc.phone || studentDoc.mobile || '').trim() || null,
          individualProgramme: resolvedIndividualProgramme,
        });
      });
    }
  });

  const teams = Array.from(teamsMap.values())
    .map(({ _seenParticipantIds, ...team }) => team)
    .sort((a, b) => (a.college || a.teamId).localeCompare(b.college || b.teamId));

  const totalParticipants = teams.reduce((sum, t) => sum + t.participants.length, 0);

  return {
    payload: {
      eventId: event.id,
      eventName: event.name || event.id,
      exportedAt,
      totalTeams: teams.length,
      totalParticipants,
      teams,
    },
    warnings,
  };
}

export function downloadEventParticipantsJson(payload, filename) {
  if (!payload) return;
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename || formatEventExportFilename(payload.eventName, payload.eventId));
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Defer revoking the Blob URL so asynchronous browser download pipelines finish reading it
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
