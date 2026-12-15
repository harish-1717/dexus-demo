import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  writeBatch,
  addDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { normalizeCollegeSlug } from '../utils/idGenerator';
import { resolveDepartmentIdentity } from '../utils/departmentEligibility';
import { LOT_IDENTITIES, LOT_BY_ID } from '../data/lotIdentities';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Cloud Firestore is not configured. Check your .env Firebase settings.');
  }
}

export function buildAllocationKey(collegeIdOrName = '', departmentIdOrName = '', departmentMeta = {}) {
  const cSlug = normalizeCollegeSlug(collegeIdOrName) || 'college';
  const { departmentId: dSlug } = resolveDepartmentIdentity(departmentIdOrName, departmentMeta);
  return `${cSlug}__${dSlug || 'department'}`;
}

export function formatDexusNumber(sequence) {
  const num = Math.max(1, Number(sequence) || 1);
  return `DEXUS-${String(num).padStart(2, '0')}`;
}

export function selectRandomAvailableLot(availableLots = []) {
  if (!Array.isArray(availableLots) || availableLots.length === 0) {
    return null;
  }
  let idx = 0;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    idx = arr[0] % availableLots.length;
  } else {
    idx = Math.floor(Math.random() * availableLots.length);
  }
  return availableLots[idx];
}

export async function logLotPoolExhaustedAlert({
  collegeId,
  collegeName,
  departmentId,
  departmentName,
  userId,
}) {
  if (!isFirebaseConfigured || !db) return;
  try {
    await addDoc(collection(db, 'lotAlerts'), {
      type: 'LOT_POOL_EXHAUSTED',
      message: `Global 30-lot pool is exhausted. ${collegeName} (${departmentName}) could not receive a new lot.`,
      collegeId: collegeId || '',
      collegeName: collegeName || '',
      departmentId: departmentId || '',
      departmentName: departmentName || '',
      userId: userId || '',
      resolved: false,
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking alert log
  }
}

/**
 * Atomically resolves an existing college-department lot allocation or assigns
 * a globally unique random lot name and sequential DEXUS-XX number inside a
 * Firestore transaction.
 */
export async function allocateGlobalTeamLot({
  collegeId = '',
  collegeName = '',
  departmentId = '',
  departmentName = '',
  departmentMeta = {},
  assignedBy = 'system',
}) {
  requireDb();

  const resolvedCollegeId = (collegeId || normalizeCollegeSlug(collegeName) || 'college').trim();
  const deptIdentity = resolveDepartmentIdentity(departmentId || departmentName, departmentMeta);
  const resolvedDepartmentId = deptIdentity.departmentId;
  const resolvedDepartmentLabel = deptIdentity.isCombinedTeam
    ? deptIdentity.departmentName
    : (departmentName || departmentId || '').trim();
  const allocationId = buildAllocationKey(resolvedCollegeId, resolvedDepartmentId, deptIdentity);

  const allocRef = doc(db, 'lotAllocations', allocationId);
  const metaRef = doc(db, 'lotMeta', 'global');
  const poolRefs = LOT_IDENTITIES.map((lot) => doc(db, 'lotPool', lot.id));

  try {
    const result = await runTransaction(db, async (tx) => {
      const [allocSnap, metaSnap, ...poolSnaps] = await Promise.all([
        tx.get(allocRef),
        tx.get(metaRef),
        ...poolRefs.map((ref) => tx.get(ref)),
      ]);

      // 1. Existing college-department allocation: reuse permanently
      if (allocSnap.exists() && allocSnap.data()?.allocationStatus === 'allocated') {
        return {
          id: allocSnap.id,
          ...allocSnap.data(),
          newlyAllocated: false,
        };
      }

      // 2. Check global sequence counter & available lots
      const metaData = metaSnap.exists() ? metaSnap.data() : {};
      const nextSequence = Number(metaData.nextSequence || 1);
      const allocatedCount = Number(metaData.allocatedCount || 0);

      const availableLots = [];
      LOT_IDENTITIES.forEach((lot, idx) => {
        const snap = poolSnaps[idx];
        const status = snap.exists() ? snap.data()?.status : 'available';
        if (status !== 'allocated') {
          availableLots.push(lot);
        }
      });

      if (nextSequence > LOT_IDENTITIES.length || availableLots.length === 0) {
        const err = new Error(
          'All 30 global DEXUS team lots have been allocated. Please contact the event administrator.'
        );
        err.code = 'LOT_POOL_EXHAUSTED';
        throw err;
      }

      // 3. Randomly select one globally available lot name
      const chosen = selectRandomAvailableLot(availableLots);
      const dexusNumber = formatDexusNumber(nextSequence);
      const nowIso = new Date().toISOString();

      const allocationPayload = {
        allocationId,
        collegeId: resolvedCollegeId,
        departmentId: resolvedDepartmentId,
        collegeName: collegeName.trim(),
        departmentName: resolvedDepartmentLabel,
        isCombinedTeam: deptIdentity.isCombinedTeam,
        combinedProgrammes: deptIdentity.combinedProgrammes,
        lotId: chosen.id,
        lotName: chosen.name,
        dexusNumber,
        dexusSequence: nextSequence,
        allocationStatus: 'allocated',
        assignedBy,
        assignedAtIso: nowIso,
        assignedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        auditHistory: [
          {
            action: 'allocated',
            lotId: chosen.id,
            lotName: chosen.name,
            dexusNumber,
            reason: 'Initial global allocation',
            by: assignedBy,
            at: nowIso,
          },
        ],
      };

      // 4. Atomically save lotAllocations, lotPool reservation, and sequential counter
      tx.set(allocRef, allocationPayload);

      tx.set(doc(db, 'lotPool', chosen.id), {
        lotId: chosen.id,
        lotName: chosen.name,
        order: chosen.order,
        status: 'allocated',
        allocationId,
        collegeId: resolvedCollegeId,
        departmentId: resolvedDepartmentId,
        collegeName: collegeName.trim(),
        departmentName: resolvedDepartmentLabel,
        dexusNumber,
        dexusSequence: nextSequence,
        assignedAtIso: nowIso,
        assignedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(
        metaRef,
        {
          totalLots: LOT_IDENTITIES.length,
          nextSequence: nextSequence + 1,
          allocatedCount: allocatedCount + 1,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return {
        id: allocationId,
        ...allocationPayload,
        newlyAllocated: true,
      };
    });

    return result;
  } catch (err) {
    if (err?.code === 'LOT_POOL_EXHAUSTED') {
      await logLotPoolExhaustedAlert({
        collegeId: resolvedCollegeId,
        collegeName,
        departmentId: resolvedDepartmentId,
        departmentName,
        userId: assignedBy,
      });
    }
    throw err;
  }
}

export async function fetchAllocationForTeam({
  allocationId: directAllocationId = '',
  collegeId = '',
  collegeName = '',
  departmentId = '',
  departmentName = '',
  departmentMeta = {},
}) {
  if (!isFirebaseConfigured || !db) return null;
  if (directAllocationId) {
    const directSnap = await getDoc(doc(db, 'lotAllocations', directAllocationId));
    if (directSnap.exists()) return { id: directSnap.id, ...directSnap.data() };
  }
  const allocationId = buildAllocationKey(
    collegeId || collegeName,
    departmentId || departmentName,
    departmentMeta
  );
  const snap = await getDoc(doc(db, 'lotAllocations', allocationId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// ============================================================================
// ADMIN GLOBAL LOT MANAGEMENT & LOT ARENA OPERATIONS
// ============================================================================
export async function initializeLotPoolAdmin() {
  requireDb();
  const [poolSnap, metaSnap] = await Promise.all([
    getDocs(collection(db, 'lotPool')),
    getDoc(doc(db, 'lotMeta', 'global')),
  ]);

  const existingIds = new Set(poolSnap.docs.map((d) => d.id));
  const batch = writeBatch(db);
  let writes = 0;

  LOT_IDENTITIES.forEach((lot) => {
    if (!existingIds.has(lot.id)) {
      batch.set(doc(db, 'lotPool', lot.id), {
        lotId: lot.id,
        lotName: lot.name,
        order: lot.order,
        status: 'available',
        allocationId: null,
        collegeId: null,
        departmentId: null,
        collegeName: null,
        departmentName: null,
        dexusNumber: null,
        dexusSequence: null,
        updatedAt: serverTimestamp(),
      });
      writes += 1;
    }
  });

  if (!metaSnap.exists()) {
    batch.set(doc(db, 'lotMeta', 'global'), {
      totalLots: LOT_IDENTITIES.length,
      nextSequence: 1,
      allocatedCount: 0,
      updatedAt: serverTimestamp(),
    });
    writes += 1;
  }

  if (writes > 0) {
    await batch.commit();
  }
}

export async function fetchGlobalLotOverviewAdmin() {
  requireDb();
  const [allocSnap, poolSnap, metaSnap, alertsSnap] = await Promise.all([
    getDocs(collection(db, 'lotAllocations')),
    getDocs(collection(db, 'lotPool')),
    getDoc(doc(db, 'lotMeta', 'global')),
    getDocs(collection(db, 'lotAlerts')).catch(() => ({ docs: [] })),
  ]);

  const allocations = allocSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.dexusSequence || 999) - (b.dexusSequence || 999));

  const poolMap = new Map();
  poolSnap.docs.forEach((d) => {
    poolMap.set(d.id, { id: d.id, ...d.data() });
  });

  // Merge live Firestore pool docs with the 30 official identities
  const pool = LOT_IDENTITIES.map((identity) => {
    const live = poolMap.get(identity.id);
    if (live) {
      return {
        ...identity,
        ...live,
        status: live.status === 'allocated' ? 'allocated' : 'available',
      };
    }
    return {
      ...identity,
      lotId: identity.id,
      lotName: identity.name,
      status: 'available',
      allocationId: null,
      dexusNumber: null,
      collegeName: null,
      departmentName: null,
    };
  });

  const alerts = (alertsSnap.docs || [])
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((a) => !a.resolved)
    .sort((a, b) => Date.parse(b.createdAtIso || 0) - Date.parse(a.createdAtIso || 0));

  const meta = metaSnap.exists()
    ? metaSnap.data()
    : {
        totalLots: LOT_IDENTITIES.length,
        nextSequence: allocations.length + 1,
        allocatedCount: allocations.length,
      };

  return { allocations, pool, meta, alerts };
}

export async function manualAllocateLotAdmin({
  lotId,
  collegeName,
  departmentName,
  adminUid,
}) {
  requireDb();
  const chosen = LOT_BY_ID[lotId];
  if (!chosen) {
    throw new Error('Invalid lot selected.');
  }
  if (!collegeName?.trim() || !departmentName?.trim()) {
    throw new Error('College name and department name are required.');
  }

  const resolvedCollegeId = normalizeCollegeSlug(collegeName) || 'college';
  const resolvedDepartmentId = normalizeCollegeSlug(departmentName) || 'department';
  const allocationId = buildAllocationKey(resolvedCollegeId, resolvedDepartmentId);

  const allocRef = doc(db, 'lotAllocations', allocationId);
  const lotRef = doc(db, 'lotPool', chosen.id);
  const metaRef = doc(db, 'lotMeta', 'global');

  return runTransaction(db, async (tx) => {
    const [allocSnap, lotSnap, metaSnap] = await Promise.all([
      tx.get(allocRef),
      tx.get(lotRef),
      tx.get(metaRef),
    ]);

    if (allocSnap.exists() && allocSnap.data()?.allocationStatus === 'allocated') {
      throw new Error(
        `${collegeName.trim()} (${departmentName.trim()}) already holds ${allocSnap.data().lotName} (${allocSnap.data().dexusNumber}).`
      );
    }

    if (lotSnap.exists() && lotSnap.data()?.status === 'allocated') {
      throw new Error(`${chosen.name} is already allocated to another department.`);
    }

    const metaData = metaSnap.exists() ? metaSnap.data() : {};
    const nextSequence = Number(metaData.nextSequence || 1);
    const allocatedCount = Number(metaData.allocatedCount || 0);

    if (nextSequence > LOT_IDENTITIES.length) {
      throw new Error('All 30 global DEXUS team lots have already been allocated.');
    }

    const dexusNumber = formatDexusNumber(nextSequence);
    const nowIso = new Date().toISOString();

    const allocationPayload = {
      allocationId,
      collegeId: resolvedCollegeId,
      departmentId: resolvedDepartmentId,
      collegeName: collegeName.trim(),
      departmentName: departmentName.trim(),
      lotId: chosen.id,
      lotName: chosen.name,
      dexusNumber,
      dexusSequence: nextSequence,
      allocationStatus: 'allocated',
      assignedBy: adminUid,
      assignedAtIso: nowIso,
      assignedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      auditHistory: [
        {
          action: 'manual_allocated',
          lotId: chosen.id,
          lotName: chosen.name,
          dexusNumber,
          reason: 'Manual admin allocation',
          by: adminUid,
          at: nowIso,
        },
      ],
    };

    tx.set(allocRef, allocationPayload);
    tx.set(lotRef, {
      lotId: chosen.id,
      lotName: chosen.name,
      order: chosen.order,
      status: 'allocated',
      allocationId,
      collegeId: resolvedCollegeId,
      departmentId: resolvedDepartmentId,
      collegeName: collegeName.trim(),
      departmentName: departmentName.trim(),
      dexusNumber,
      dexusSequence: nextSequence,
      assignedAtIso: nowIso,
      assignedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    tx.set(
      metaRef,
      {
        totalLots: LOT_IDENTITIES.length,
        nextSequence: nextSequence + 1,
        allocatedCount: allocatedCount + 1,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { id: allocationId, ...allocationPayload };
  });
}

/**
 * Exceptional admin-only lot reassignment preserving the team's permanent DEXUS number,
 * verifying global uniqueness of the new lot, and logging a complete audit trail.
 */
export async function reassignLotAdmin({ allocationId, newLotId, reason, adminUid }) {
  requireDb();
  if (!reason || reason.trim().length < 5) {
    throw new Error('Please provide a clear reason (at least 5 characters) for this exceptional reassignment.');
  }
  const targetLot = LOT_BY_ID[newLotId];
  if (!targetLot) {
    throw new Error('Selected replacement lot is invalid.');
  }

  const allocRef = doc(db, 'lotAllocations', allocationId);
  const newPoolRef = doc(db, 'lotPool', targetLot.id);

  const updatedAllocation = await runTransaction(db, async (tx) => {
    const [allocSnap, newPoolSnap] = await Promise.all([tx.get(allocRef), tx.get(newPoolRef)]);
    if (!allocSnap.exists()) {
      throw new Error('Allocation record no longer exists.');
    }
    const current = allocSnap.data();
    if (current.lotId === targetLot.id) {
      throw new Error('The team already holds this lot name.');
    }
    if (newPoolSnap.exists() && newPoolSnap.data()?.status === 'allocated') {
      throw new Error(`${targetLot.name} is already allocated to another department.`);
    }

    const oldPoolRef = doc(db, 'lotPool', current.lotId);
    const oldIdentity = LOT_BY_ID[current.lotId];
    const nowIso = new Date().toISOString();

    // Release old lot back to available pool
    tx.set(oldPoolRef, {
      lotId: current.lotId,
      lotName: current.lotName,
      order: oldIdentity?.order || 0,
      status: 'available',
      allocationId: null,
      collegeId: null,
      departmentId: null,
      collegeName: null,
      departmentName: null,
      dexusNumber: null,
      dexusSequence: null,
      updatedAt: serverTimestamp(),
    });

    // Reserve new lot for this college-department with its existing permanent DEXUS number
    tx.set(newPoolRef, {
      lotId: targetLot.id,
      lotName: targetLot.name,
      order: targetLot.order,
      status: 'allocated',
      allocationId,
      collegeId: current.collegeId,
      departmentId: current.departmentId,
      collegeName: current.collegeName,
      departmentName: current.departmentName,
      dexusNumber: current.dexusNumber,
      dexusSequence: current.dexusSequence,
      assignedAtIso: current.assignedAtIso || nowIso,
      updatedAt: serverTimestamp(),
    });

    const nextHistory = [
      ...(Array.isArray(current.auditHistory) ? current.auditHistory : []),
      {
        action: 'exceptional_reassignment',
        fromLotId: current.lotId,
        fromLotName: current.lotName,
        toLotId: targetLot.id,
        toLotName: targetLot.name,
        dexusNumber: current.dexusNumber,
        reason: reason.trim(),
        by: adminUid,
        at: nowIso,
      },
    ];

    tx.update(allocRef, {
      lotId: targetLot.id,
      lotName: targetLot.name,
      updatedAt: serverTimestamp(),
      auditHistory: nextHistory,
    });

    return {
      ...current,
      id: allocationId,
      lotId: targetLot.id,
      lotName: targetLot.name,
      auditHistory: nextHistory,
    };
  });

  // Keep denormalized lot fields on linked registration documents in sync
  try {
    const linkedSnap = await getDocs(
      query(collection(db, 'registrations'), where('allocationId', '==', allocationId))
    );
    if (!linkedSnap.empty) {
      const batch = writeBatch(db);
      linkedSnap.docs.forEach((regDoc) => {
        batch.update(regDoc.ref, {
          lotId: targetLot.id,
          lotName: targetLot.name,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch {
    // Primary source of truth is lotAllocations; Dashboard fetches lotAllocations live
  }

  return updatedAllocation;
}
