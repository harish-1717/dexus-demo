import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  OFFICIAL_LOT_NAMES,
  LOT_IDENTITIES,
  LOT_BY_ID,
  LOT_BY_NAME,
  getLotIdentity,
  slugifyLotName,
} from '../src/data/lotIdentities';
import { exportLotAllocationsCsv } from '../src/utils/csvExport';

// In-memory serialized Firestore mock for atomic lot allocation testing
const store = new Map();
let txQueue = Promise.resolve();

vi.mock('../src/firebase/firebase', () => ({
  db: { __mockDb: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db, name) => ({ __collection: name }),
  doc: (_db, coll, id) => ({ path: `${coll}/${id}`, id, coll }),
  serverTimestamp: () => 'SERVER_TIMESTAMP',
  addDoc: vi.fn(async (collRef, data) => {
    const id = `auto_${store.size + 1}`;
    store.set(`${collRef.__collection}/${id}`, { ...data, id });
    return { id };
  }),
  getDoc: vi.fn(async (docRef) => {
    const data = store.get(docRef.path);
    return {
      id: docRef.id,
      exists: () => data !== undefined,
      data: () => (data ? { ...data } : undefined),
    };
  }),
  getDocs: vi.fn(async (collOrQuery) => {
    const collName = collOrQuery.__collection || '';
    const docs = [];
    for (const [k, v] of store.entries()) {
      if (k.startsWith(`${collName}/`)) {
        docs.push({ id: k.split('/')[1], ref: { path: k }, data: () => ({ ...v }) });
      }
    }
    return { docs, empty: docs.length === 0 };
  }),
  query: (collRef) => collRef,
  where: () => ({}),
  writeBatch: () => {
    const ops = [];
    return {
      set: (ref, data) => ops.push(['set', ref.path, data]),
      update: (ref, data) => ops.push(['update', ref.path, data]),
      commit: async () => {
        for (const [type, path, data] of ops) {
          if (type === 'set') store.set(path, { ...data });
          if (type === 'update') store.set(path, { ...(store.get(path) || {}), ...data });
        }
      },
    };
  },
  runTransaction: vi.fn(async (_db, fn) => {
    // Serialize concurrent transactions as Firestore optimistic concurrency control does
    const run = txQueue.then(async () => {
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
    txQueue = run.catch(() => {});
    return run;
  }),
}));

import {
  allocateGlobalTeamLot,
  buildAllocationKey,
  formatDexusNumber,
  selectRandomAvailableLot,
} from '../src/firebase/lotAllocation';

const EXPECTED_APPROVED_30 = [
  'PHOENIX',
  'DRAGONS',
  'PEGASUS',
  'THUNDERBIRD',
  'UNICORNS',
  'TITANS',
  'GUARDIANS',
  'WARRIORS',
  'SENTINELS',
  'AVENGERS',
  'HURRICANES',
  'GLACIERS',
  'BLAZE',
  'FALCONS',
  'PANTHERS',
  'GRIFFINS',
  'FROST WOLVES',
  'HYDRAS',
  'CYCLOPS',
  'CELESTIALS',
  'STORMBREAKERS',
  'VIPERS',
  'BEYONDERS',
  'METEORS',
  'TERMINATORS',
  'ASGARDIANS',
  'LIGHTBRINGERS',
  'IMMORTALS',
  'SCORPIONS',
  'DEFENDERS',
];

describe('DEXUS Global Lot Identities & Pool Rules', () => {
  it('defines the exact 30 approved lot names in order without duplicates', () => {
    expect(OFFICIAL_LOT_NAMES).toEqual(EXPECTED_APPROVED_30);
    expect(LOT_IDENTITIES).toHaveLength(30);
    expect(new Set(OFFICIAL_LOT_NAMES).size).toBe(30);
    expect(new Set(LOT_IDENTITIES.map((l) => l.id)).size).toBe(30);
    expect(new Set(LOT_IDENTITIES.map((l) => l.name)).size).toBe(30);
  });

  it('gives every lot a unique visual identity (colors, tagline, motif)', () => {
    LOT_IDENTITIES.forEach((lot) => {
      expect(lot.id).toBe(slugifyLotName(lot.name));
      expect(LOT_BY_ID[lot.id]).toBe(lot);
      expect(LOT_BY_NAME[lot.name]).toBe(lot);
      expect(lot.tagline).toBeTruthy();
      expect(lot.primaryColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(lot.secondaryColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(lot.motif).toBeTruthy();
    });
    expect(getLotIdentity('FROST WOLVES').id).toBe('frost-wolves');
    expect(getLotIdentity({ lotName: 'FROST WOLVES' }).id).toBe('frost-wolves');
    expect(getLotIdentity({ lotId: 'frost-wolves' }).name).toBe('FROST WOLVES');
  });

  it('formats sequential DEXUS numbers and stable college-department keys', () => {
    expect(formatDexusNumber(1)).toBe('DEXUS-01');
    expect(formatDexusNumber(9)).toBe('DEXUS-09');
    expect(formatDexusNumber(30)).toBe('DEXUS-30');
    expect(buildAllocationKey('Mepco College', 'MCA')).toBe('mepco-college__mca');
    expect(buildAllocationKey('Mepco College', 'BCA')).toBe('mepco-college__bca');
    expect(buildAllocationKey('Mepco College', 'BCA and MCA')).toBe('mepco-college__computer-applications');
    expect(buildAllocationKey('ANJAC', 'Computer Science')).toBe('anjac__computer-science');
  });

  it('selects only from available lots or returns null when empty', () => {
    expect(selectRandomAvailableLot([])).toBeNull();
    const pool = LOT_IDENTITIES.slice(0, 3);
    const chosen = selectRandomAvailableLot(pool);
    expect(pool).toContain(chosen);
  });
});

describe('DEXUS Atomic Global Allocation Logic', () => {
  beforeEach(() => {
    store.clear();
    txQueue = Promise.resolve();
  });

  it('assigns one permanent lot and DEXUS number per college-department and reuses it for multiple students', async () => {
    const first = await allocateGlobalTeamLot({
      collegeName: 'Mepco Schlenk Engineering College',
      departmentName: 'MCA',
      assignedBy: 'student_1',
    });
    const second = await allocateGlobalTeamLot({
      collegeName: 'Mepco Schlenk Engineering College',
      departmentName: 'MCA',
      assignedBy: 'student_2',
    });

    expect(first.newlyAllocated).toBe(true);
    expect(first.dexusNumber).toBe('DEXUS-01');
    expect(OFFICIAL_LOT_NAMES).toContain(first.lotName);

    // Second student from same college + dept MUST receive identical allocation
    expect(second.newlyAllocated).toBe(false);
    expect(second.lotId).toBe(first.lotId);
    expect(second.lotName).toBe(first.lotName);
    expect(second.dexusNumber).toBe('DEXUS-01');

    // Different department in same college gets a distinct lot + DEXUS-02
    const mepcoCs = await allocateGlobalTeamLot({
      collegeName: 'Mepco Schlenk Engineering College',
      departmentName: 'Computer Science',
      assignedBy: 'student_3',
    });
    expect(mepcoCs.newlyAllocated).toBe(true);
    expect(mepcoCs.dexusNumber).toBe('DEXUS-02');
    expect(mepcoCs.lotId).not.toBe(first.lotId);

    // Same department (MCA) in another college gets a distinct lot + DEXUS-03
    const anjacMca = await allocateGlobalTeamLot({
      collegeName: 'Ayya Nadar Janaki Ammal College',
      departmentName: 'MCA',
      assignedBy: 'student_4',
    });
    expect(anjacMca.newlyAllocated).toBe(true);
    expect(anjacMca.dexusNumber).toBe('DEXUS-03');
    expect(new Set([first.lotId, mepcoCs.lotId, anjacMca.lotId]).size).toBe(3);
  });

  it('prevents duplicates under concurrent registration and handles pool exhaustion cleanly', async () => {
    // Launch 10 simultaneous allocations: 2 pairs for same college+dept, plus 28 other unique teams -> 30 unique total
    const firstTen = await Promise.all([
      allocateGlobalTeamLot({ collegeName: 'College 1', departmentName: 'MCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 1', departmentName: 'MCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 2', departmentName: 'BCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 2', departmentName: 'BCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 3', departmentName: 'CS' }),
      allocateGlobalTeamLot({ collegeName: 'College 4', departmentName: 'DS' }),
      allocateGlobalTeamLot({ collegeName: 'College 5', departmentName: 'IT' }),
      allocateGlobalTeamLot({ collegeName: 'College 6', departmentName: 'MCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 7', departmentName: 'BCA' }),
      allocateGlobalTeamLot({ collegeName: 'College 8', departmentName: 'CS' }),
    ]);

    expect(firstTen[0].lotId).toBe(firstTen[1].lotId);
    expect(firstTen[0].dexusNumber).toBe(firstTen[1].dexusNumber);
    expect(firstTen[2].lotId).toBe(firstTen[3].lotId);
    expect(firstTen[2].dexusNumber).toBe(firstTen[3].dexusNumber);

    // Allocate remaining 22 unique college-departments to fill all 30 lots
    const remaining = await Promise.all(
      Array.from({ length: 22 }, (_, i) =>
        allocateGlobalTeamLot({
          collegeName: `College ${i + 9}`,
          departmentName: 'Data Science',
        })
      )
    );

    const allUniqueAllocations = [
      firstTen[0],
      firstTen[2],
      ...firstTen.slice(4),
      ...remaining,
    ];
    expect(allUniqueAllocations).toHaveLength(30);
    expect(new Set(allUniqueAllocations.map((a) => a.lotName)).size).toBe(30);
    expect(new Set(allUniqueAllocations.map((a) => a.dexusNumber)).size).toBe(30);
    expect(allUniqueAllocations.map((a) => a.dexusSequence).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1)
    );

    // 31st unique college-department must fail with LOT_POOL_EXHAUSTED and log an alert
    await expect(
      allocateGlobalTeamLot({ collegeName: 'College 31', departmentName: 'MCA' })
    ).rejects.toMatchObject({ code: 'LOT_POOL_EXHAUSTED' });

    const alertKeys = Array.from(store.keys()).filter((k) => k.startsWith('lotAlerts/'));
    expect(alertKeys.length).toBeGreaterThanOrEqual(1);

    // Existing team STILL resolves to its permanent allocation even after pool exhaustion
    const existingAfterFull = await allocateGlobalTeamLot({
      collegeName: 'College 1',
      departmentName: 'MCA',
    });
    expect(existingAfterFull.newlyAllocated).toBe(false);
    expect(existingAfterFull.lotId).toBe(firstTen[0].lotId);
    expect(existingAfterFull.dexusNumber).toBe(firstTen[0].dexusNumber);
  });
});

describe('DEXUS Global Lot CSV Export', () => {
  it('exports lot allocation columns without private student info', () => {
    let capturedCsv = '';
    globalThis.Blob = class MockBlob {
      constructor(parts) {
        capturedCsv = parts.join('');
      }
    };
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    globalThis.document = {
      createElement: vi.fn(() => ({ setAttribute: vi.fn(), click: vi.fn() })),
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    };

    exportLotAllocationsCsv([
      {
        dexusNumber: 'DEXUS-01',
        lotName: 'PHOENIX',
        collegeName: 'Mepco College',
        departmentName: 'MCA',
        allocationStatus: 'allocated',
        assignedAtIso: '2026-12-12T10:00:00.000Z',
        email: 'secret@example.com',
        mobile: '9999999999',
      },
    ]);

    expect(capturedCsv).toContain('"DEXUS ID","Lot Name","College","Department","Status","Assigned At"');
    expect(capturedCsv).toContain('"DEXUS-01","PHOENIX","Mepco College","MCA","allocated"');
    expect(capturedCsv).not.toContain('secret@example.com');
    expect(capturedCsv).not.toContain('9999999999');
  });
});
