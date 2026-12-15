import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDoc as firestoreGetDoc } from 'firebase/firestore';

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
  collection: (_db, name) => ({ __collection: name, __filters: [] }),
  doc: (_db, coll, id) => ({
    path: `${coll}/${id || `auto_${store.size + 1}`}`,
    id: id || `auto_${store.size + 1}`,
    coll,
  }),
  serverTimestamp: () => 'SERVER_TIMESTAMP',
  setDoc: vi.fn(async (ref, data, opts) => {
    const prev = store.get(ref.path);
    store.set(ref.path, opts?.merge && prev ? { ...prev, ...data } : { ...data });
  }),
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
    const filters = collOrQuery?.__filters || [];
    const docs = [];
    for (const [k, v] of store.entries()) {
      if (!collName || !k.startsWith(`${collName}/`)) continue;
      const matches = filters.every((f) => v[f.field] === f.value);
      if (matches) {
        docs.push({ id: k.split('/')[1], ref: { path: k }, data: () => ({ ...v }) });
      }
    }
    return { docs, empty: docs.length === 0 };
  }),
  query: (ref, ...clauses) => ({
    __collection: ref.__collection,
    __filters: [...(ref.__filters || []), ...clauses.filter((c) => c && c.field)],
  }),
  where: (field, op, value) => ({ field, op, value }),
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
  buildDepartmentDropdownOptions,
  findEquivalentDepartmentOption,
  isCombinedGroupLabel,
  normalizeDepartmentComparisonKey,
  parseCombinedProgrammes,
  resolveDepartmentIdentity,
} from '../src/utils/departmentEligibility';
import {
  checkDepartmentConflictForCollege,
  createCustomDepartmentForCollege,
  createMultiEventRegistrations,
  fetchDepartmentsForCollege,
  fetchTeamParticipants,
} from '../src/firebase/firestore';
import { generateParticipantId } from '../src/utils/idGenerator';

describe('Department Dropdown, Self Separation, & Custom Creation Persistence', () => {
  beforeEach(() => {
    store.clear();
  });

  it('generates academic dropdown options with - Self strictly for standalone options and never on combined options', () => {
    const options = buildDepartmentDropdownOptions({ collegeDepartments: [] });
    const labels = options.map((o) => o.label);

    expect(labels).toContain('B.Sc CS');
    expect(labels).toContain('B.Sc CS - Self');
    expect(labels).toContain('M.Sc CS');
    expect(labels).toContain('B.Sc CS and M.Sc CS');
    expect(labels).toContain('B.Sc IT and M.Sc IT');
    expect(labels).toContain('BCA and MCA');

    // Never allow "Combined - Self" labels
    const illegalCombinedSelf = labels.filter(
      (label) => /and/i.test(label) && /-\s*self/i.test(label)
    );
    expect(illegalCombinedSelf).toEqual([]);
  });

  it('scopes dropdown options to college-specific curated records + custom entries without leaking across colleges', () => {
    const collegeACurated = [
      { id: 'd1', name: 'BSc CS', collegeId: 'college-a', active: true },
      { id: 'd2', name: 'MSc CS', collegeId: 'college-a', active: true },
      {
        id: 'college-a__custom-ai-ml',
        name: 'B.Sc AI & ML',
        collegeId: 'college-a',
        isCustom: true,
        active: true,
      },
    ];
    const optsA = buildDepartmentDropdownOptions({ collegeDepartments: collegeACurated });
    const labelsA = optsA.map((o) => o.label);

    expect(labelsA).toContain('B.Sc CS');
    expect(labelsA).toContain('B.Sc CS - Self');
    expect(labelsA).toContain('M.Sc CS');
    expect(labelsA).toContain('B.Sc CS and M.Sc CS');
    expect(labelsA).toContain('B.Sc AI & ML');
    // IT / MCA not configured in College A's curated records
    expect(labelsA).not.toContain('B.Sc IT and M.Sc IT');
    expect(labelsA).not.toContain('BCA and MCA');

    // When a new college only has a student-created custom entry, default configured groups still appear alongside it
    const unseededWithCustom = [
      {
        id: 'college-b__custom-cyber',
        name: 'M.Sc Cyber Security',
        collegeId: 'college-b',
        isCustom: true,
        active: true,
      },
    ];
    const optsB = buildDepartmentDropdownOptions({ collegeDepartments: unseededWithCustom });
    const labelsB = optsB.map((o) => o.label);
    expect(labelsB).toContain('M.Sc Cyber Security');
    expect(labelsB).toContain('B.Sc CS and M.Sc CS');
    expect(labelsB).not.toContain('B.Sc AI & ML');
  });

  it('isolates B.Sc CS - Self as a separate team & lot from combined B.Sc CS + M.Sc CS', async () => {
    const combinedReg = await createMultiEventRegistrations({
      userId: 'uid_combined',
      userEmail: 'cs@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Student Combined', phone: '9876543210' }],
        },
      ],
      transactionId: 'UPI100001',
    });

    const selfReg = await createMultiEventRegistrations({
      userId: 'uid_self',
      userEmail: 'cs-self@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc CS - Self',
      eventEntries: [
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Student Self', phone: '9876543211' }],
        },
      ],
      transactionId: 'UPI100002',
    });

    expect(combinedReg.registrations[0].departmentId).toBe('computer-science');
    expect(selfReg.registrations[0].departmentId).toBe('bsc-cs-self');
    expect(selfReg.registrations[0].isCombinedTeam).toBe(false);
    expect(selfReg.allocation.allocationId).toBe('mepco-college__bsc-cs-self');
    expect(selfReg.allocation.dexusNumber).not.toBe(combinedReg.allocation.dexusNumber);
  });

  it('persists new custom departments cleanly, normalizes whitespace, rejects duplicates, and stays isolated from combined teams', async () => {
    const created = await createCustomDepartmentForCollege({
      collegeId: 'anjac',
      collegeName: 'ANJAC',
      departmentName: '  B.Sc   Artificial Intelligence  ',
      userId: 'uid_creator_1',
      existingOptions: buildDepartmentDropdownOptions(),
    });

    expect(created.name).toBe('B.Sc Artificial Intelligence');
    expect(created.isCustom).toBe(true);
    expect(created.collegeId).toBe('anjac');
    expect(created.id).toBe('anjac__custom-b-sc-artificial-intelligence');

    // Fetch persists it for ANJAC only
    const fetchedAnjac = await fetchDepartmentsForCollege({ collegeId: 'anjac', collegeName: 'ANJAC' });
    expect(fetchedAnjac.map((d) => d.name)).toContain('B.Sc Artificial Intelligence');

    const fetchedOther = await fetchDepartmentsForCollege({ collegeId: 'other-college', collegeName: 'Other College' });
    expect(fetchedOther).toHaveLength(0);

    // Reject duplicate with different spacing/casing/punctuation
    await expect(
      createCustomDepartmentForCollege({
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentName: 'bsc artificial   intelligence',
        userId: 'uid_creator_2',
        existingOptions: buildDepartmentDropdownOptions(),
      })
    ).rejects.toMatchObject({ code: 'DUPLICATE_DEPARTMENT' });

    // Reject duplicate matching an already configured option ("b sc cs" vs "B.Sc CS")
    await expect(
      createCustomDepartmentForCollege({
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentName: '  b sc   cs ',
        userId: 'uid_creator_2',
        existingOptions: buildDepartmentDropdownOptions(),
      })
    ).rejects.toMatchObject({ code: 'DUPLICATE_DEPARTMENT' });

    // Custom option must never auto-merge into an existing combined UG+PG group
    const customIdentity = resolveDepartmentIdentity('Custom B.Sc CS Track', {
      optionType: 'custom',
      isCustom: true,
    });
    expect(customIdentity.isCustom).toBe(true);
    expect(customIdentity.isCombinedTeam).toBe(false);
    expect(customIdentity.departmentId).toBe('custom-b-sc-cs-track');

    // Comparison key normalization check
    expect(normalizeDepartmentComparisonKey('B.Sc AI & ML')).toBe(
      normalizeDepartmentComparisonKey('BSc AI and ML')
    );
    expect(
      findEquivalentDepartmentOption('B.Sc CS and M.Sc CS', buildDepartmentDropdownOptions())
    ).not.toBeNull();
  });

  it('stores distinct participantIds for identical names, reuses participants without duplication, and sets teamName to global allocation lotName', async () => {
    const pidArun1 = generateParticipantId();
    const pidArun2 = generateParticipantId();
    const pidKumar = generateParticipantId();

    const first = await createMultiEventRegistrations({
      userId: 'uid_same_name_team',
      userEmail: 'team@anjac.edu',
      userName: 'Personal User Name Should Never Be Team Name',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'innovator-auction', name: 'INNOVATOR AUCTION', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { participantId: pidArun1, name: 'Arun', phone: '9876543210', individualProgramme: 'B.Sc CS' },
            { participantId: pidArun2, name: 'Arun', phone: '9876543211', individualProgramme: 'B.Sc CS' },
            { participantId: pidKumar, name: 'Kumar', phone: '9876543212', individualProgramme: 'M.Sc CS' },
          ],
        },
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            // Reuses pidArun1 and pidKumar across second event
            { participantId: pidArun1, name: 'Arun', phone: '9876543210', individualProgramme: 'B.Sc CS' },
            { participantId: pidKumar, name: 'Kumar', phone: '9876543212', individualProgramme: 'M.Sc CS' },
          ],
        },
      ],
      transactionId: 'UPI2026999',
    });

    // Team name must match the global allocation identity, never logged-in userName or members[0].name
    expect(first.registrations[0].teamName).toBe(first.allocation.lotName);
    expect(first.registrations[0].teamName).not.toBe('Personal User Name Should Never Be Team Name');
    expect(first.registrations[0].teamName).not.toBe('Arun');

    // Students collection holds exactly 3 distinct participant records (no duplicates on reuse, no overwrite across Aruns)
    const roster = await fetchTeamParticipants('uid_same_name_team');
    expect(roster).toHaveLength(3);
    const aruns = roster.filter((p) => p.name === 'Arun');
    expect(aruns).toHaveLength(2);
    expect(aruns.map((a) => a.participantId).sort()).toEqual([pidArun1, pidArun2].sort());
    expect(aruns.map((a) => a.phone).sort()).toEqual(['9876543210', '9876543211']);

    // Adding a subsequent registration reusing pidArun2 does not create a duplicate student doc
    const second = await createMultiEventRegistrations({
      userId: 'uid_same_name_team',
      userEmail: 'team@anjac.edu',
      userName: 'Different Login Display Name',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ participantId: pidArun2, name: 'Arun', phone: '9876543211', individualProgramme: 'B.Sc CS' }],
        },
      ],
      transactionId: 'UPI2026998',
    });

    expect(second.registrations[0].teamName).toBe(first.allocation.lotName);
    const rosterAfter = await fetchTeamParticipants('uid_same_name_team');
    expect(rosterAfter).toHaveLength(3);
  });

  it('saves individualProgramme per participant separately from combined team group, supports standalone, and never overwrites valid values with empty', async () => {
    const pidUg = 'PRT-UG-101';
    const pidPg = 'PRT-PG-102';

    const combinedRes = await createMultiEventRegistrations({
      userId: 'uid_cs_combined',
      userEmail: 'cs@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { participantId: pidUg, name: 'Arun', phone: '9876543210', individualProgramme: 'B.Sc CS' },
            { participantId: pidPg, name: 'Kumar', phone: '9876543211', individualProgramme: 'M.Sc CS' },
          ],
        },
      ],
      transactionId: 'UPI2026IND01',
    });

    // Team-level programmeGroup preserves combined group, while individual students store actual UG/PG department
    expect(combinedRes.registrations[0].programmeGroup).toBe('Computer Science (B.Sc CS and M.Sc CS)');
    expect(combinedRes.registrations[0].members[0].individualProgramme).toBe('B.Sc CS');
    expect(combinedRes.registrations[0].members[1].individualProgramme).toBe('M.Sc CS');
    expect(store.get(`students/${pidUg}`)?.individualProgramme).toBe('B.Sc CS');
    expect(store.get(`students/${pidPg}`)?.individualProgramme).toBe('M.Sc CS');

    // Registering a second event with omitted/empty OR accidental combined-group string must NOT overwrite valid individualProgramme
    const followUp = await createMultiEventRegistrations({
      userId: 'uid_cs_combined',
      userEmail: 'cs@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { participantId: pidPg, name: 'Kumar', phone: '9876543211', individualProgramme: '' },
          ],
        },
      ],
      transactionId: 'UPI2026IND02',
    });

    expect(followUp.registrations[0].members[0].individualProgramme).toBe('M.Sc CS');
    expect(store.get(`students/${pidPg}`)?.individualProgramme).toBe('M.Sc CS');

    // Standalone registration also saves individualProgramme accurately
    const standaloneRes = await createMultiEventRegistrations({
      userId: 'uid_self_stand',
      userEmail: 'self@mepco.edu',
      collegeName: 'Mepco',
      departmentName: 'B.Sc IT - Self',
      eventEntries: [
        {
          event: { id: 'ai-director', name: 'AI DIRECTOR', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ participantId: 'PRT-SELF-1', name: 'Divya', phone: '9876543299' }],
        },
      ],
      transactionId: 'UPI2026IND03',
    });

    expect(standaloneRes.registrations[0].members[0].individualProgramme).toBe('B.Sc IT - Self');
    expect(store.get('students/PRT-SELF-1')?.individualProgramme).toBe('B.Sc IT - Self');
  });

  it('allows separate UG and PG teams independently, enforces mutual exclusion with Combined UG + PG, and permits - Self or custom departments', async () => {
    // 1. Standalone UG (B.Sc DS) and standalone PG (M.Sc DS) register separately with distinct emails & lots
    const ugRes = await createMultiEventRegistrations({
      userId: 'uid_anjac_bsc_ds',
      userEmail: 'bsc-ds@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc DS',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'UG Student', phone: '9876500001' }],
        },
      ],
      transactionId: 'UPI_UG_DS_01',
    });

    const pgRes = await createMultiEventRegistrations({
      userId: 'uid_anjac_msc_ds',
      userEmail: 'msc-ds@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'M.Sc DS',
      eventEntries: [
        {
          event: { id: 'ai-director', name: 'AI DIRECTOR', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'PG Student', phone: '9876500002' }],
        },
      ],
      transactionId: 'UPI_PG_DS_01',
    });

    expect(ugRes.allocation.allocationId).toBe('anjac__bsc-ds');
    expect(pgRes.allocation.allocationId).toBe('anjac__msc-ds');
    expect(ugRes.allocation.dexusNumber).not.toBe(pgRes.allocation.dexusNumber);

    // Selecting Combined UG + PG when standalone UG or PG already exists must be flagged & rejected
    const combinedConflict = await checkDepartmentConflictForCollege({
      collegeName: 'ANJAC',
      departmentName: 'B.Sc DS and M.Sc DS',
      userId: 'uid_anjac_combined_ds',
    });
    expect(combinedConflict.hasConflict).toBe(true);
    expect(combinedConflict.code).toBe('STANDALONE_TEAM_ALREADY_EXISTS');

    await expect(
      createMultiEventRegistrations({
        userId: 'uid_anjac_combined_ds',
        userEmail: 'ds-both@anjac.edu',
        collegeName: 'ANJAC',
        departmentName: 'B.Sc DS and M.Sc DS',
        eventEntries: [
          {
            event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
            members: [
              { name: 'A', phone: '9876500003', individualProgramme: 'B.Sc DS' },
              { name: 'B', phone: '9876500004', individualProgramme: 'M.Sc DS' },
            ],
          },
        ],
        transactionId: 'UPI_COMB_DS_01',
      })
    ).rejects.toMatchObject({ code: 'STANDALONE_TEAM_ALREADY_EXISTS' });

    // 2. When Combined UG + PG is registered at another college (Mepco), separate UG/PG are blocked,
    //    while `- Self` and custom departments remain allowed.
    await createMultiEventRegistrations({
      userId: 'uid_mepco_comb_cs',
      userEmail: 'cs-combined@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc CS and M.Sc CS',
      eventEntries: [
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { name: 'CS UG', phone: '9876511111', individualProgramme: 'B.Sc CS' },
            { name: 'CS PG', phone: '9876511112', individualProgramme: 'M.Sc CS' },
          ],
        },
      ],
      transactionId: 'UPI_MEPCO_COMB_01',
    });

    const ugConflict = await checkDepartmentConflictForCollege({
      collegeName: 'Mepco College',
      departmentName: 'B.Sc CS',
      userId: 'uid_mepco_sep_ug',
    });
    expect(ugConflict.hasConflict).toBe(true);
    expect(ugConflict.code).toBe('COMBINED_TEAM_ALREADY_EXISTS');

    await expect(
      createMultiEventRegistrations({
        userId: 'uid_mepco_sep_ug',
        userEmail: 'bsc-cs@mepco.edu',
        collegeName: 'Mepco College',
        departmentName: 'B.Sc CS',
        eventEntries: [
          {
            event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
            members: [{ name: 'Separate UG', phone: '9876511113' }],
          },
        ],
        transactionId: 'UPI_MEPCO_SEP_01',
      })
    ).rejects.toMatchObject({ code: 'COMBINED_TEAM_ALREADY_EXISTS' });

    await expect(
      createMultiEventRegistrations({
        userId: 'uid_mepco_sep_pg',
        userEmail: 'msc-cs@mepco.edu',
        collegeName: 'Mepco College',
        departmentName: 'M.Sc CS',
        eventEntries: [
          {
            event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
            members: [{ name: 'Separate PG', phone: '9876511114' }],
          },
        ],
        transactionId: 'UPI_MEPCO_SEP_02',
      })
    ).rejects.toMatchObject({ code: 'COMBINED_TEAM_ALREADY_EXISTS' });

    // `- Self` stays allowed even when Combined UG + PG exists
    const selfRes = await createMultiEventRegistrations({
      userId: 'uid_mepco_self_cs',
      userEmail: 'bsc-cs-self@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc CS - Self',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Self Student', phone: '9876511115' }],
        },
      ],
      transactionId: 'UPI_MEPCO_SELF_01',
    });
    expect(selfRes.allocation.allocationId).toBe('mepco-college__bsc-cs-self');

    // Custom new department stays allowed even when Combined UG + PG exists
    const customDept = await createCustomDepartmentForCollege({
      collegeId: 'mepco-college',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc Cyber Security',
      userId: 'uid_mepco_custom',
    });
    const customRes = await createMultiEventRegistrations({
      userId: 'uid_mepco_custom',
      userEmail: 'cyber@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: customDept.name,
      departmentSelection: customDept,
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Custom Student', phone: '9876511116' }],
        },
      ],
      transactionId: 'UPI_MEPCO_CUST_01',
    });
    expect(customRes.allocation.allocationId).toBe(`mepco-college__${customDept.departmentId}`);
  });

  it('still creates a custom department if pre-check getDoc rejects with permission-denied on non-existent doc', async () => {
    vi.mocked(firestoreGetDoc).mockRejectedValueOnce(
      Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })
    );

    const created = await createCustomDepartmentForCollege({
      collegeId: 'anjac',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc Blockchain Tech',
      userId: 'uid_custom_fallback',
      existingOptions: buildDepartmentDropdownOptions(),
    });

    expect(created.id).toBe('anjac__custom-b-sc-blockchain-tech');
    expect(created.name).toBe('B.Sc Blockchain Tech');
    expect(store.get('departments/anjac__custom-b-sc-blockchain-tech')?.isCustom).toBe(true);
  });

  it('supports custom combined UG + PG departments like "B.Sc AI and M. Sc AI", stores individual programmes, and enforces mutual exclusion with standalone AI teams', async () => {
    // 1. Dynamic combined parsing distinguishes UG+PG pairs from compound standalone names like "B.Sc AI & ML"
    expect(parseCombinedProgrammes('B.Sc AI and M. Sc AI')).toEqual(['B.Sc AI', 'M.Sc AI']);
    expect(parseCombinedProgrammes('B.Sc AI & ML')).toEqual([]);
    expect(isCombinedGroupLabel('B.Sc AI and M. Sc AI')).toBe(true);

    // 2. User creates custom combined department "B.Sc AI and M. Sc AI" at ANJAC
    const aiCombinedDept = await createCustomDepartmentForCollege({
      collegeId: 'anjac',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc AI and M. Sc AI',
      userId: 'uid_anjac_ai_comb',
      existingOptions: buildDepartmentDropdownOptions(),
    });
    expect(aiCombinedDept.isCombinedTeam).toBe(true);
    expect(aiCombinedDept.combinedProgrammes).toEqual(['B.Sc AI', 'M.Sc AI']);

    // Rebuilding options from persisted college docs preserves isCombinedTeam & constituent programmes
    const fetchedDocs = await fetchDepartmentsForCollege({ collegeId: 'anjac', collegeName: 'ANJAC' });
    const optsWithCustom = buildDepartmentDropdownOptions({ collegeDepartments: fetchedDocs });
    const aiDropdownOpt = optsWithCustom.find((o) => o.label === 'B.Sc AI and M. Sc AI');
    expect(aiDropdownOpt?.isCombinedTeam).toBe(true);
    expect(aiDropdownOpt?.combinedProgrammes).toEqual(['B.Sc AI', 'M.Sc AI']);

    // 3. Register Combined "B.Sc AI and M. Sc AI" team -> preserves per-member individualProgramme
    const regCombined = await createMultiEventRegistrations({
      userId: 'uid_anjac_ai_comb',
      userEmail: 'ai-team@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: aiCombinedDept.name,
      departmentSelection: aiCombinedDept,
      eventEntries: [
        {
          event: { id: 'prompt-wars', name: 'PROMPT WARS', category: 'Team', pricingModel: 'per_person', registrationFee: 200 },
          members: [
            { participantId: 'PRT-AI-UG', name: 'Riya', phone: '9876540001', individualProgramme: 'B.Sc AI' },
            { participantId: 'PRT-AI-PG', name: 'Karthik', phone: '9876540002', individualProgramme: 'M.Sc AI' },
          ],
        },
      ],
      transactionId: 'UPI_AI_COMB_01',
    });

    expect(regCombined.registrations[0].isCombinedTeam).toBe(true);
    expect(store.get('students/PRT-AI-UG')?.individualProgramme).toBe('B.Sc AI');
    expect(store.get('students/PRT-AI-PG')?.individualProgramme).toBe('M.Sc AI');

    // 4. Separate UG ("B.Sc AI") or PG ("M.Sc AI") at ANJAC must now be blocked (both creation and registration)
    const aiUgConflict = await checkDepartmentConflictForCollege({
      collegeName: 'ANJAC',
      departmentName: 'B.Sc AI',
      userId: 'uid_anjac_ai_ug',
    });
    expect(aiUgConflict.hasConflict).toBe(true);
    expect(aiUgConflict.code).toBe('COMBINED_TEAM_ALREADY_EXISTS');

    await expect(
      createCustomDepartmentForCollege({
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentName: 'B.Sc AI',
        userId: 'uid_anjac_ai_ug',
        existingOptions: optsWithCustom,
      })
    ).rejects.toMatchObject({ code: 'COMBINED_TEAM_ALREADY_EXISTS' });

    await expect(
      createMultiEventRegistrations({
        userId: 'uid_anjac_ai_pg',
        userEmail: 'msc-ai@anjac.edu',
        collegeName: 'ANJAC',
        departmentName: 'M.Sc AI',
        eventEntries: [
          {
            event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
            members: [{ name: 'PG Solo Attempt', phone: '9876540003' }],
          },
        ],
        transactionId: 'UPI_AI_PG_01',
      })
    ).rejects.toMatchObject({ code: 'COMBINED_TEAM_ALREADY_EXISTS' });

    // `- Self` ("B.Sc AI - Self") remains allowed even when Combined AI team exists
    const selfAiRes = await createMultiEventRegistrations({
      userId: 'uid_anjac_ai_self',
      userEmail: 'bsc-ai-self@anjac.edu',
      collegeName: 'ANJAC',
      departmentName: 'B.Sc AI - Self',
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'AI Self', phone: '9876540004' }],
        },
      ],
      transactionId: 'UPI_AI_SELF_01',
    });
    expect(selfAiRes.allocation.allocationId).toBe('anjac__b-sc-ai-self');

    // 5. At another college (Mepco), if standalone "B.Sc AI" registers first, "M.Sc AI" can register separately,
    //    while creating/registering Combined "B.Sc AI and M.Sc AI" is blocked
    const mepcoUgDept = await createCustomDepartmentForCollege({
      collegeId: 'mepco-college',
      collegeName: 'Mepco College',
      departmentName: 'B.Sc AI',
      userId: 'uid_mepco_ai_ug',
      existingOptions: buildDepartmentDropdownOptions(),
    });
    const mepcoPgDept = await createCustomDepartmentForCollege({
      collegeId: 'mepco-college',
      collegeName: 'Mepco College',
      departmentName: 'M.Sc AI',
      userId: 'uid_mepco_ai_pg',
      existingOptions: buildDepartmentDropdownOptions(),
    });

    await createMultiEventRegistrations({
      userId: 'uid_mepco_ai_ug',
      userEmail: 'ug-ai@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: mepcoUgDept.name,
      departmentSelection: mepcoUgDept,
      eventEntries: [
        {
          event: { id: 'python-clash', name: 'PYTHON CLASH', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Mepco UG AI', phone: '9876540005' }],
        },
      ],
      transactionId: 'UPI_MEPCO_AI_UG',
    });

    const mepcoPgRes = await createMultiEventRegistrations({
      userId: 'uid_mepco_ai_pg',
      userEmail: 'pg-ai@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: mepcoPgDept.name,
      departmentSelection: mepcoPgDept,
      eventEntries: [
        {
          event: { id: 'ai-director', name: 'AI DIRECTOR', category: 'Solo', pricingModel: 'per_person', registrationFee: 200 },
          members: [{ name: 'Mepco PG AI', phone: '9876540006' }],
        },
      ],
      transactionId: 'UPI_MEPCO_AI_PG',
    });
    expect(mepcoPgRes.allocation.allocationId).toBe(`mepco-college__${mepcoPgDept.departmentId}`);

    await expect(
      createCustomDepartmentForCollege({
        collegeId: 'mepco-college',
        collegeName: 'Mepco College',
        departmentName: 'B.Sc AI and M.Sc AI',
        userId: 'uid_mepco_ai_comb',
        existingOptions: buildDepartmentDropdownOptions(),
      })
    ).rejects.toMatchObject({ code: 'STANDALONE_TEAM_ALREADY_EXISTS' });
  });
});
