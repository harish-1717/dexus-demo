import { beforeEach, describe, expect, it, vi } from 'vitest';

const { authState, isAdminMock, sourceDataRef } = vi.hoisted(() => ({
  authState: { currentUser: null },
  isAdminMock: vi.fn(async () => false),
  sourceDataRef: {
    registrations: [],
    lotAllocations: [],
    teamAccounts: [],
    users: [],
    students: [],
  },
}));

vi.mock('../src/firebase/firebase', () => ({
  auth: authState,
  googleProvider: { providerId: 'google.com' },
  db: { __mockDb: true },
  isFirebaseConfigured: true,
}));

vi.mock('../src/firebase/auth', () => ({
  checkIsAdmin: isAdminMock,
}));

vi.mock('firebase/firestore', () => {
  const mkSnap = (items) => ({
    docs: items.map((item) => ({
      id: item.id,
      data: () => ({ ...item }),
    })),
  });
  return {
    collection: (_db, name) => ({ __collection: name, __filters: [] }),
    doc: (_db, coll, id) => ({ path: `${coll}/${id}`, id }),
    query: (ref, ...clauses) => ({
      __collection: ref.__collection,
      __filters: [...(ref.__filters || []), ...clauses.filter((c) => c && c.field)],
    }),
    where: (field, op, value) => ({ field, op, value }),
    orderBy: () => ({}),
    limit: () => ({}),
    startAfter: () => ({}),
    arrayUnion: (v) => [v],
    serverTimestamp: () => 'SERVER_TIMESTAMP',
    getDoc: vi.fn(async () => ({ exists: () => false, data: () => undefined })),
    getDocs: vi.fn(async (collOrQuery) => {
      const name = collOrQuery.__collection;
      const filters = collOrQuery.__filters || [];
      const rows = sourceDataRef[name] || [];
      const matched = filters.length
        ? rows.filter((r) => filters.every((f) => r[f.field] === f.value))
        : rows;
      return mkSnap(matched);
    }),
  };
});

import {
  buildEventParticipantsExport,
  formatEventExportFilename,
} from '../src/utils/eventParticipantsExport';
import { exportEventParticipantsJsonAdmin } from '../src/services/adminService';

describe('DEXUS Admin Event-wise Participants JSON Export', () => {
  beforeEach(() => {
    authState.currentUser = null;
    isAdminMock.mockResolvedValue(false);
    sourceDataRef.registrations = [];
    sourceDataRef.lotAllocations = [];
    sourceDataRef.teamAccounts = [];
    sourceDataRef.users = [];
    sourceDataRef.students = [];
  });

  it('formats filenames cleanly as dexus_<event-name>_participants.json', () => {
    expect(formatEventExportFilename('Python Clash', 'python-clash')).toBe(
      'dexus_python_clash_participants.json'
    );
    expect(formatEventExportFilename('Human vs AI', 'human-vs-ai')).toBe(
      'dexus_human_vs_ai_participants.json'
    );
  });

  it('exports only approved registrations, uses global allocation & shared team login email, keeps duplicate names, and omits DEXUS numbers & PII', () => {
    const event = { id: 'python-clash', name: 'Python Clash' };
    const { payload, warnings } = buildEventParticipantsExport({
      event,
      exportedAt: '2026-12-23T08:00:00.000Z',
      lotAllocations: [
        {
          id: 'college-a__computer-science',
          allocationId: 'college-a__computer-science',
          collegeId: 'college-a',
          collegeName: 'College A',
          departmentId: 'computer-science',
          departmentName: 'Computer Science (B.Sc CS and M.Sc CS)',
          isCombinedTeam: true,
          lotName: 'PHOENIX',
          dexusNumber: 'DEXUS-01',
        },
        {
          id: 'college-b__bsc-cs-self',
          allocationId: 'college-b__bsc-cs-self',
          collegeId: 'college-b',
          collegeName: 'College B',
          departmentId: 'bsc-cs-self',
          departmentName: 'B.Sc CS - Self',
          isCombinedTeam: false,
          lotName: 'DRAGONS',
          dexusNumber: 'DEXUS-02',
        },
      ],
      teamAccounts: [
        { id: 'college-a__computer-science', teamKey: 'college-a__computer-science', ownerUid: 'uid_team_a' },
        { id: 'college-b__bsc-cs-self', teamKey: 'college-b__bsc-cs-self', ownerUid: 'uid_team_b' },
      ],
      users: [
        { id: 'uid_team_a', uid: 'uid_team_a', email: 'cs-shared@collegea.edu', role: 'participant', teamKey: 'college-a__computer-science' },
        { id: 'uid_team_b', uid: 'uid_team_b', email: 'selfcs@collegeb.edu', role: 'participant', teamKey: 'college-b__bsc-cs-self' },
      ],
      students: [
        { id: 'PRT-001', participantId: 'PRT-001', name: 'Arun', phone: '9876543210', individualProgramme: 'B.Sc CS' },
        { id: 'PRT-002', participantId: 'PRT-002', name: 'Arun', phone: '9876543211', individualProgramme: 'M.Sc CS' },
        { id: 'PRT-003', participantId: 'PRT-003', name: 'Kumar', phone: '9876543212', individualProgramme: 'B.Sc CS' },
        { id: 'PRT-999', participantId: 'PRT-999', name: 'Pending Student', phone: '9000000000', individualProgramme: 'B.Sc CS - Self' },
      ],
      registrations: [
        // Approved team A reg #1
        {
          id: 'DX26-A1',
          registrationId: 'DX26-A1',
          eventId: 'python-clash',
          collegeId: 'college-a',
          collegeName: 'College A',
          departmentId: 'computer-science',
          departmentName: 'Computer Science (B.Sc CS and M.Sc CS)',
          allocationId: 'college-a__computer-science',
          userEmail: 'wrong-stale@collegea.edu',
          teamName: 'Personal Name Should Be Ignored',
          paymentStatus: 'verified',
          registrationStatus: 'confirmed',
          members: [
            { participantId: 'PRT-001', name: 'Arun', phone: '9876543210' },
            { participantId: 'PRT-002', name: 'Arun', phone: '9876543211' },
          ],
        },
        // Second approved reg for same team A (reuses PRT-001, adds PRT-003 -> grouped into single team entry & deduplicated by participantId)
        {
          id: 'DX26-A2',
          registrationId: 'DX26-A2',
          eventId: 'python-clash',
          collegeId: 'college-a',
          collegeName: 'College A',
          departmentId: 'computer-science',
          allocationId: 'college-a__computer-science',
          paymentStatus: 'verified',
          registrationStatus: 'confirmed',
          members: [
            { participantId: 'PRT-001', name: 'Arun', phone: '9876543210' },
            { participantId: 'PRT-003', name: 'Kumar', phone: '9876543212' },
          ],
        },
        // Pending registration for College B (MUST be excluded)
        {
          id: 'DX26-B1',
          registrationId: 'DX26-B1',
          eventId: 'python-clash',
          collegeId: 'college-b',
          collegeName: 'College B',
          departmentId: 'bsc-cs-self',
          allocationId: 'college-b__bsc-cs-self',
          paymentStatus: 'pending',
          registrationStatus: 'pending',
          members: [{ participantId: 'PRT-999', name: 'Pending Student', phone: '9000000000' }],
        },
        // Cancelled & rejected registrations (MUST be excluded)
        {
          id: 'DX26-B2',
          registrationId: 'DX26-B2',
          eventId: 'python-clash',
          collegeId: 'college-b',
          allocationId: 'college-b__bsc-cs-self',
          paymentStatus: 'rejected',
          registrationStatus: 'rejected',
          members: [{ participantId: 'PRT-999', name: 'Pending Student', phone: '9000000000' }],
        },
        {
          id: 'DX26-B3',
          registrationId: 'DX26-B3',
          eventId: 'python-clash',
          collegeId: 'college-b',
          allocationId: 'college-b__bsc-cs-self',
          paymentStatus: 'verified',
          registrationStatus: 'cancelled',
          members: [{ participantId: 'PRT-999', name: 'Pending Student', phone: '9000000000' }],
        },
      ],
    });

    expect(warnings).toEqual([]);
    expect(payload).toEqual({
      eventId: 'python-clash',
      eventName: 'Python Clash',
      exportedAt: '2026-12-23T08:00:00.000Z',
      totalTeams: 1,
      totalParticipants: 3,
      teams: [
        {
          teamId: 'college-a__computer-science',
          teamName: 'PHOENIX',
          email: 'cs-shared@collegea.edu',
          college: 'College A',
          programme: 'Computer Science (B.Sc CS and M.Sc CS)',
          participants: [
            { participantId: 'PRT-001', name: 'Arun', mobile: '9876543210', individualProgramme: 'B.Sc CS' },
            { participantId: 'PRT-002', name: 'Arun', mobile: '9876543211', individualProgramme: 'M.Sc CS' },
            { participantId: 'PRT-003', name: 'Kumar', mobile: '9876543212', individualProgramme: 'B.Sc CS' },
          ],
        },
      ],
    });

    // Must never leak DEXUS-XX numbers anywhere in serialized JSON
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain('DEXUS-01');
    expect(serialized).not.toContain('DEXUS-02');
  });

  it('throws NO_EVENT_SELECTED and NO_APPROVED_REGISTRATIONS appropriately and reports incomplete record warnings without fabricating data', () => {
    expect(() => buildEventParticipantsExport({ event: null })).toThrow(/No event selected/);

    expect(() =>
      buildEventParticipantsExport({
        event: { id: 'prompt-wars', name: 'Prompt Wars' },
        registrations: [
          { id: 'DX26-P1', eventId: 'prompt-wars', paymentStatus: 'pending', registrationStatus: 'pending' },
        ],
      })
    ).toThrow(/No approved\/confirmed registrations/);

    const { payload, warnings } = buildEventParticipantsExport({
      event: { id: 'prompt-wars', name: 'Prompt Wars' },
      lotAllocations: [], // missing allocation for team
      teamAccounts: [],
      users: [], // missing shared email
      students: [], // missing student doc for PRT-MISSING
      registrations: [
        {
          id: 'DX26-CONF1',
          registrationId: 'DX26-CONF1',
          eventId: 'prompt-wars',
          collegeId: 'anjac',
          collegeName: 'ANJAC',
          departmentId: 'bsc-ds',
          departmentName: 'B.Sc DS',
          allocationId: 'anjac__data-science',
          paymentStatus: 'verified',
          registrationStatus: 'confirmed',
          members: [{ participantId: 'PRT-MISSING', name: 'Divya', phone: '9876501234' }],
        },
      ],
    });

    expect(payload.teams[0].teamName).toBeNull();
    expect(payload.teams[0].email).toBeNull();
    expect(warnings.map((w) => w.type)).toEqual(
      expect.arrayContaining([
        'missing_team_info',
        'missing_team_email',
        'missing_participant_record',
      ])
    );
  });

  it('enforces admin-only authorization in exportEventParticipantsJsonAdmin and keeps multi-event participants isolated per event', async () => {
    // Reject unauthenticated caller
    await expect(
      exportEventParticipantsJsonAdmin({ event: { id: 'python-clash', name: 'Python Clash' } })
    ).rejects.toThrow(/Administrator sign-in is required/);

    // Reject non-admin participant user
    authState.currentUser = { uid: 'participant_1' };
    isAdminMock.mockResolvedValue(false);
    await expect(
      exportEventParticipantsJsonAdmin({ event: { id: 'python-clash', name: 'Python Clash' } })
    ).rejects.toThrow(/Unauthorized/);

    // Allow verified admin and scope cleanly per event
    authState.currentUser = { uid: 'admin_1' };
    isAdminMock.mockResolvedValue(true);
    sourceDataRef.lotAllocations = [
      { id: 'anjac__bsc-cs-self', allocationId: 'anjac__bsc-cs-self', collegeId: 'anjac', collegeName: 'ANJAC', departmentId: 'bsc-cs-self', departmentName: 'B.Sc CS - Self', lotName: 'TITANS', dexusNumber: 'DEXUS-05' },
    ];
    sourceDataRef.teamAccounts = [
      { id: 'anjac__bsc-cs-self', teamKey: 'anjac__bsc-cs-self', ownerUid: 'uid_t1' },
    ];
    sourceDataRef.users = [
      { id: 'uid_t1', uid: 'uid_t1', email: 'titans@anjac.edu', role: 'participant', teamKey: 'anjac__bsc-cs-self' },
    ];
    sourceDataRef.students = [
      { id: 'PRT-SHARED', participantId: 'PRT-SHARED', name: 'Meena', phone: '9876543222' },
    ];
    sourceDataRef.registrations = [
      {
        id: 'DX26-EV1',
        registrationId: 'DX26-EV1',
        eventId: 'python-clash',
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentId: 'bsc-cs-self',
        departmentName: 'B.Sc CS - Self',
        allocationId: 'anjac__bsc-cs-self',
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
        members: [{ participantId: 'PRT-SHARED', name: 'Meena', phone: '9876543222' }],
      },
      {
        id: 'DX26-EV2',
        registrationId: 'DX26-EV2',
        eventId: 'ai-director',
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentId: 'bsc-cs-self',
        departmentName: 'B.Sc CS - Self',
        allocationId: 'anjac__bsc-cs-self',
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
        members: [{ participantId: 'PRT-SHARED', name: 'Meena', phone: '9876543222' }],
      },
    ];

    const resPy = await exportEventParticipantsJsonAdmin({ event: { id: 'python-clash', name: 'Python Clash' } });
    const resAi = await exportEventParticipantsJsonAdmin({ event: { id: 'ai-director', name: 'AI Director' } });
    expect(resPy.payload.eventId).toBe('python-clash');
    expect(resPy.payload.teams[0].participants[0].participantId).toBe('PRT-SHARED');
    expect(resAi.payload.eventId).toBe('ai-director');
    expect(resAi.payload.teams[0].participants[0].participantId).toBe('PRT-SHARED');
  });

  it('includes admin-confirmed registrations (even before separate payment verification) and exports custom combined team programmes accurately', async () => {
    authState.currentUser = { uid: 'admin_1' };
    isAdminMock.mockResolvedValue(true);

    sourceDataRef.lotAllocations = [
      {
        id: 'anjac__custom-b-sc-ai-and-m-sc-ai',
        allocationId: 'anjac__custom-b-sc-ai-and-m-sc-ai',
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentId: 'custom-b-sc-ai-and-m-sc-ai',
        departmentName: 'B.Sc AI and M. Sc AI',
        isCombinedTeam: true,
        isCustom: true,
        lotName: 'TITANS',
        dexusNumber: 'DEXUS-07',
      },
    ];
    sourceDataRef.teamAccounts = [];
    sourceDataRef.users = [
      {
        id: 'uid_ai_team',
        uid: 'uid_ai_team',
        email: 'ai-squad@anjac.edu',
        role: 'participant',
        teamKey: 'anjac__custom-b-sc-ai-and-m-sc-ai',
      },
    ];
    sourceDataRef.students = [
      { id: 'PRT-AI-1', participantId: 'PRT-AI-1', name: 'Riya', phone: '9876543001', individualProgramme: 'B.Sc AI' },
      { id: 'PRT-AI-2', participantId: 'PRT-AI-2', name: 'Karthik', phone: '9876543002', individualProgramme: 'M.Sc AI' },
    ];
    sourceDataRef.registrations = [
      {
        id: 'DX26-AI01',
        registrationId: 'DX26-AI01',
        userId: 'uid_ai_team',
        eventId: 'prompt-wars',
        collegeId: 'anjac',
        collegeName: 'ANJAC',
        departmentId: 'custom-b-sc-ai-and-m-sc-ai',
        departmentName: 'B.Sc AI and M. Sc AI',
        allocationId: 'anjac__custom-b-sc-ai-and-m-sc-ai',
        isCombinedTeam: true,
        isCustom: true,
        paymentStatus: 'pending',
        registrationStatus: 'confirmed',
        members: [
          { participantId: 'PRT-AI-1', name: 'Riya', phone: '9876543001', individualProgramme: 'B.Sc AI' },
          { participantId: 'PRT-AI-2', name: 'Karthik', phone: '9876543002', individualProgramme: 'M.Sc AI' },
        ],
      },
    ];

    const { payload, warnings } = await exportEventParticipantsJsonAdmin({
      event: { id: 'prompt-wars', name: 'Prompt Wars' },
    });

    expect(warnings).toEqual([]);
    expect(payload.totalTeams).toBe(1);
    expect(payload.totalParticipants).toBe(2);
    expect(payload.teams[0]).toEqual({
      teamId: 'anjac__custom-b-sc-ai-and-m-sc-ai',
      teamName: 'TITANS',
      email: 'ai-squad@anjac.edu',
      college: 'ANJAC',
      programme: 'B.Sc AI and M. Sc AI',
      participants: [
        { participantId: 'PRT-AI-1', name: 'Riya', mobile: '9876543001', individualProgramme: 'B.Sc AI' },
        { participantId: 'PRT-AI-2', name: 'Karthik', mobile: '9876543002', individualProgramme: 'M.Sc AI' },
      ],
    });
  });
});
