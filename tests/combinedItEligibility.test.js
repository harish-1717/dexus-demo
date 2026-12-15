import { describe, expect, it, vi, beforeEach } from 'vitest';

const { store, txQueueRef } = vi.hoisted(() => ({
  store: new Map(),
  txQueueRef: { current: Promise.resolve() },
}));

vi.mock('../src/firebase/firebase', () => ({
  auth: { currentUser: null },
  googleProvider: { providerId: 'google.com' },
  db: { __mockDb: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db, name) => ({ __collection: name }),
  doc: (_db, coll, id) => ({
    path: `${coll}/${id || `auto_${store.size + 1}`}`,
    id: id || `auto_${store.size + 1}`,
    coll,
  }),
  serverTimestamp: () => 'SERVER_TIMESTAMP',
  addDoc: vi.fn(async (collRef, data) => {
    const id = `auto_${store.size + 1}`;
    store.set(`${collRef.__collection}/${id}`, { ...data, id });
    return { id };
  }),
  getDoc: vi.fn(async (ref) => {
    const data = store.get(ref.path);
    return {
      id: ref.id,
      exists: () => data !== undefined,
      data: () => (data ? { ...data } : undefined),
    };
  }),
  getDocs: vi.fn(async (collOrQuery) => {
    const collName = collOrQuery?.__collection || '';
    const docs = [];
    for (const [k, v] of store.entries()) {
      if (collName && k.startsWith(`${collName}/`)) {
        docs.push({ id: k.split('/')[1], ref: { path: k }, data: () => ({ ...v }) });
      }
    }
    return { docs, empty: docs.length === 0 };
  }),
  query: (ref) => ref,
  where: () => ({}),
  orderBy: () => ({}),
  limit: () => ({}),
  startAfter: () => ({}),
  arrayUnion: (v) => [v],
  writeBatch: () => {
    const ops = [];
    return {
      set: (ref, data, opts) => ops.push(['set', ref.path, data, opts]),
      update: (ref, data) => ops.push(['update', ref.path, data, { merge: true }]),
      commit: async () => {
        for (const [type, path, data, opts] of ops) {
          const prev = store.get(path);
          if (type === 'set') {
            store.set(path, opts?.merge && prev ? { ...prev, ...data } : { ...data });
          } else if (type === 'update') {
            store.set(path, { ...(prev || {}), ...data });
          }
        }
      },
    };
  },
  runTransaction: vi.fn(async (_db, fn) => {
    const run = txQueueRef.current.then(async () => {
      const staged = new Map();
      const tx = {
        get: async (ref) => {
          const val = staged.has(ref.path) ? staged.get(ref.path) : store.get(ref.path);
          return {
            id: ref.id,
            exists: () => val !== undefined,
            data: () => (val ? { ...val } : undefined),
          };
        },
        set: (ref, data, opts) => {
          const prev = staged.has(ref.path) ? staged.get(ref.path) : store.get(ref.path);
          const next = opts?.merge && prev ? { ...prev, ...data } : { ...data };
          staged.set(ref.path, next);
        },
        update: (ref, data) => {
          const prev = staged.has(ref.path) ? staged.get(ref.path) : store.get(ref.path);
          staged.set(ref.path, { ...(prev || {}), ...data });
        },
      };
      const result = await fn(tx);
      for (const [k, v] of staged.entries()) {
        store.set(k, v);
      }
      return result;
    });
    txQueueRef.current = run.catch(() => {});
    return run;
  }),
}));

import {
  ELIGIBLE_PROGRAMME_GROUPS,
  buildTeamKey,
  resolveDepartmentIdentity,
} from '../src/utils/departmentEligibility';
import { allocateGlobalTeamLot, buildAllocationKey } from '../src/firebase/lotAllocation';
import { createMultiEventRegistrations } from '../src/firebase/firestore';

describe('Combined UG + PG Programme Groups Eligibility & Allocation', () => {
  beforeEach(() => {
    store.clear();
  });

  it('keeps standalone UG and PG separate while pairing explicit Combined UG + PG groups without merging unrelated courses', () => {
    expect(ELIGIBLE_PROGRAMME_GROUPS).toHaveLength(4);

    // Standalone CS UG vs PG resolve as independent teams; Combined label shares canonical group ID
    const bscCs = resolveDepartmentIdentity('B.Sc. Computer Science');
    const mscCs = resolveDepartmentIdentity('MSc CS');
    const combinedCs = resolveDepartmentIdentity('B.Sc CS and M.Sc CS');
    expect(bscCs.departmentId).toBe('bsc-cs');
    expect(mscCs.departmentId).toBe('msc-cs');
    expect(bscCs.isCombinedTeam).toBe(false);
    expect(mscCs.isCombinedTeam).toBe(false);
    expect(combinedCs.departmentId).toBe('computer-science');
    expect(combinedCs.isCombinedTeam).toBe(true);

    // Standalone IT vs Combined IT
    const bscIt = resolveDepartmentIdentity('BSc IT');
    const mscIt = resolveDepartmentIdentity('M.Sc Information Technology');
    const combinedIt = resolveDepartmentIdentity('B.Sc IT and M.Sc IT');
    expect(bscIt.departmentId).toBe('bsc-it');
    expect(mscIt.departmentId).toBe('msc-it');
    expect(combinedIt.departmentId).toBe('bsc-msc-it');
    expect(combinedIt.isCombinedTeam).toBe(true);

    // Standalone DS vs Combined DS
    const bscDs = resolveDepartmentIdentity('BSc DS');
    const mscDs = resolveDepartmentIdentity('M.Sc. Data Science');
    const combinedDs = resolveDepartmentIdentity('B.Sc DS and M.Sc DS');
    expect(bscDs.departmentId).toBe('bsc-ds');
    expect(mscDs.departmentId).toBe('msc-ds');
    expect(combinedDs.departmentId).toBe('data-science');

    // Standalone BCA/MCA vs Combined BCA & MCA
    const bca = resolveDepartmentIdentity('BCA');
    const mca = resolveDepartmentIdentity('MCA');
    const combinedCa = resolveDepartmentIdentity('BCA and MCA');
    expect(bca.departmentId).toBe('bca');
    expect(mca.departmentId).toBe('mca');
    expect(combinedCa.departmentId).toBe('computer-applications');

    // Unrelated programmes stay independent (never merged blindly)
    const aiDs = resolveDepartmentIdentity('Artificial Intelligence & Data Science');
    const cse = resolveDepartmentIdentity('Computer Science & Engineering');
    expect(aiDs.isCombinedTeam).toBe(false);
    expect(aiDs.departmentId).toBe('artificial-intelligence-data-science');
    expect(cse.isCombinedTeam).toBe(false);
    expect(cse.departmentId).toBe('computer-science-engineering');

    // Same college: standalone UG and PG have different keys; Combined option shares its group key
    expect(buildTeamKey('ANJAC', 'BSc CS')).toBe('anjac__bsc-cs');
    expect(buildTeamKey('ANJAC', 'MSc CS')).toBe('anjac__msc-cs');
    expect(buildTeamKey('ANJAC', 'B.Sc CS and M.Sc CS')).toBe('anjac__computer-science');
    expect(buildAllocationKey('ANJAC', 'BCA and MCA')).toBe(buildAllocationKey('ANJAC', 'Computer Applications'));
    expect(buildTeamKey('ANJAC', 'BSc CS')).not.toBe(buildTeamKey('ANJAC', 'BSc IT'));
    expect(buildTeamKey('ANJAC', 'BSc CS')).not.toBe(buildTeamKey('Mepco College', 'BSc CS'));
  });

  it('allocates separate lots for standalone UG/PG teams and ONE shared lot for explicit Combined UG + PG teams', async () => {
    const bscCsAlloc = await allocateGlobalTeamLot({
      collegeName: 'ANJAC',
      departmentName: 'BSc CS',
      assignedBy: 'uid_ug_cs',
    });
    expect(bscCsAlloc.newlyAllocated).toBe(true);
    expect(bscCsAlloc.allocationId).toBe('anjac__bsc-cs');
    expect(bscCsAlloc.dexusNumber).toBe('DEXUS-01');

    // MSc CS from ANJAC (selected separately) gets its own distinct team & lot (DEXUS-02)
    const mscCsAlloc = await allocateGlobalTeamLot({
      collegeName: 'ANJAC',
      departmentName: 'MSc CS',
      assignedBy: 'uid_pg_cs',
    });
    expect(mscCsAlloc.newlyAllocated).toBe(true);
    expect(mscCsAlloc.allocationId).toBe('anjac__msc-cs');
    expect(mscCsAlloc.dexusNumber).toBe('DEXUS-02');
    expect(mscCsAlloc.lotName).not.toBe(bscCsAlloc.lotName);

    // Explicit Combined option (BCA and MCA) at Mepco shares ONE lot across reloads/re-runs
    const combinedFirst = await allocateGlobalTeamLot({
      collegeName: 'Mepco',
      departmentName: 'BCA and MCA',
      assignedBy: 'uid_ca_team',
    });
    const combinedSecond = await allocateGlobalTeamLot({
      collegeName: 'Mepco',
      departmentName: 'BCA and MCA',
      assignedBy: 'uid_ca_team',
    });
    expect(combinedFirst.newlyAllocated).toBe(true);
    expect(combinedSecond.newlyAllocated).toBe(false);
    expect(combinedFirst.dexusNumber).toBe('DEXUS-03');
    expect(combinedSecond.lotName).toBe(combinedFirst.lotName);

    // BSc CS from a different college stays separate (DEXUS-04)
    const secondCollegeCs = await allocateGlobalTeamLot({
      collegeName: 'Second College',
      departmentName: 'BSc CS',
      assignedBy: 'uid_second_cs',
    });
    expect(secondCollegeCs.dexusNumber).toBe('DEXUS-04');
    expect(store.get('lotMeta/global')?.allocatedCount).toBe(4);
  });

  it('registers combined UG + PG members under one team account, preserves individual programmes, and blocks duplicate or split UG/PG accounts', async () => {
    const first = await createMultiEventRegistrations({
      userId: 'uid_anjac_cs',
      userEmail: 'cs-squad@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { name: 'Karthik BSc CS', phone: '9876543210', programme: 'BSc CS' },
            { name: 'Meena MSc CS', phone: '9876543211', programme: 'MSc CS' },
          ],
        },
      ],
      transactionId: 'UPI20260001',
    });

    expect(first.registrations[0].departmentId).toBe('computer-science');
    expect(first.registrations[0].programmeName).toBe('B.Sc CS and M.Sc CS');
    expect(first.registrations[0].isCombinedTeam).toBe(true);
    expect(first.registrations[0].members).toEqual([
      expect.objectContaining({
        participantId: expect.stringMatching(/^PRT-/),
        name: 'Karthik BSc CS',
        phone: '9876543210',
        programme: 'BSc CS',
      }),
      expect.objectContaining({
        participantId: expect.stringMatching(/^PRT-/),
        name: 'Meena MSc CS',
        phone: '9876543211',
        programme: 'MSc CS',
      }),
    ]);

    // Teammate using the SAME shared combined account registers another event -> shares DEXUS-01 & lot
    const second = await createMultiEventRegistrations({
      userId: 'uid_anjac_cs',
      userEmail: 'cs-squad@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Arjun MSc CS', phone: '9876543212', programme: 'MSc CS' }],
        },
      ],
      transactionId: 'UPI20260002',
    });

    expect(second.allocation.dexusNumber).toBe(first.allocation.dexusNumber);
    expect(second.allocation.lotName).toBe(first.allocation.lotName);
    expect(store.get('lotMeta/global')?.allocatedCount).toBe(1);

    // Another account cannot create a separate MSc CS or BSc CS team once Combined UG + PG is registered
    await expect(
      createMultiEventRegistrations({
        userId: 'uid_duplicate_msc_cs',
        userEmail: 'split-msc@anjac.edu',
        collegeName: 'ANJAC',
        departmentName: 'MSc CS',
        eventEntries: [
          {
            event: { id: 'ai-director', name: 'AI DIRECTOR', category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
            members: [{ name: 'Duplicate Student', phone: '9876543219', programme: 'MSc CS' }],
          },
        ],
        transactionId: 'UPI20260003',
      })
    ).rejects.toMatchObject({ code: 'COMBINED_TEAM_ALREADY_EXISTS' });
  });
});
