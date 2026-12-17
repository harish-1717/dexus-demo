import { describe, expect, it } from 'vitest';
import { validateAndPlanParticipantNamesUpdate } from '../src/firebase/firestore.js';

function makeSampleRegistrations(overrides = {}) {
  return [
    {
      id: 'DX26-REG001',
      registrationId: 'DX26-REG001',
      userId: 'team-user-1',
      eventId: 'python-clash',
      eventName: 'PYTHON CLASH',
      collegeId: 'anjac',
      collegeName: 'ANJAC Sivakasi',
      departmentId: 'bsc-it-msc-it',
      departmentName: 'B.Sc IT + M.Sc IT',
      programmeGroup: 'B.Sc IT + M.Sc IT',
      programmeId: 'bsc-it-msc-it',
      programmeName: 'B.Sc IT + M.Sc IT',
      isCombinedTeam: true,
      combinedProgrammes: ['B.Sc IT', 'M.Sc IT'],
      allocationId: 'anjac__bsc-it-msc-it',
      lotId: 'phoenix',
      lotName: 'Phoenix',
      teamName: 'Phoenix',
      dexusNumber: 'DEXUS-01',
      paymentStatus: 'pending',
      registrationStatus: 'pending',
      totalAmount: 200,
      participantCount: 2,
      members: [
        {
          participantId: 'PRT-11111111',
          name: 'Arun Kumar',
          phone: '9876543210',
          individualProgramme: 'B.Sc IT',
        },
        {
          participantId: 'PRT-22222222',
          name: 'Divya Sri',
          phone: '9876543211',
          individualProgramme: 'M.Sc IT',
        },
      ],
      ...overrides,
    },
  ];
}

describe('validateAndPlanParticipantNamesUpdate', () => {
  it('updates ONLY trimmed participant names and preserves all other fields', () => {
    const registrations = makeSampleRegistrations();
    const plan = validateAndPlanParticipantNamesUpdate({
      userId: 'team-user-1',
      registrations,
      participantEdits: [
        {
          participantId: 'PRT-11111111',
          phone: '9876543210',
          name: '  Arun   Kumar S  ',
        },
        {
          participantId: 'PRT-22222222',
          phone: '9876543211',
          name: ' Divya Sri R ',
        },
      ],
    });

    expect(plan.registrationUpdates).toHaveLength(1);
    const payload = plan.registrationUpdates[0].payload;

    // Only members array is in payload
    expect(Object.keys(payload)).toEqual(['members']);
    expect(payload.members).toEqual([
      {
        participantId: 'PRT-11111111',
        name: 'Arun Kumar S',
        phone: '9876543210',
        individualProgramme: 'B.Sc IT',
      },
      {
        participantId: 'PRT-22222222',
        name: 'Divya Sri R',
        phone: '9876543211',
        individualProgramme: 'M.Sc IT',
      },
    ]);

    // Lot, college, department, event, and identity fields are never modified
    expect(payload.lotName).toBeUndefined();
    expect(payload.lotId).toBeUndefined();
    expect(payload.teamName).toBeUndefined();
    expect(payload.collegeName).toBeUndefined();
    expect(payload.departmentName).toBeUndefined();
    expect(payload.eventId).toBeUndefined();
    expect(payload.registrationId).toBeUndefined();
  });

  it('rejects empty or whitespace-only participant names', () => {
    const registrations = makeSampleRegistrations();
    expect(() =>
      validateAndPlanParticipantNamesUpdate({
        userId: 'team-user-1',
        registrations,
        participantEdits: [
          { participantId: 'PRT-11111111', phone: '9876543210', name: '   ' },
          { participantId: 'PRT-22222222', phone: '9876543211', name: 'Divya Sri' },
        ],
      })
    ).toThrow(/cannot be empty/i);
  });

  it('rejects single-character participant names', () => {
    const registrations = makeSampleRegistrations();
    expect(() =>
      validateAndPlanParticipantNamesUpdate({
        userId: 'team-user-1',
        registrations,
        participantEdits: [
          { participantId: 'PRT-11111111', phone: '9876543210', name: 'A' },
        ],
      })
    ).toThrow(/at least 2 characters/i);
  });

  it('rejects cross-team edits when userId does not match registration owner', () => {
    const registrations = makeSampleRegistrations({ userId: 'other-team-uid' });
    expect(() =>
      validateAndPlanParticipantNamesUpdate({
        userId: 'team-user-1',
        registrations,
        participantEdits: [
          { participantId: 'PRT-11111111', phone: '9876543210', name: 'Arun Kumar' },
        ],
      })
    ).toThrow(/permission/i);
  });

  it('ignores cancelled registrations and requires at least one active registration', () => {
    const cancelledRegs = makeSampleRegistrations({ registrationStatus: 'cancelled' });
    expect(() =>
      validateAndPlanParticipantNamesUpdate({
        userId: 'team-user-1',
        registrations: cancelledRegs,
        participantEdits: [
          { participantId: 'PRT-11111111', phone: '9876543210', name: 'Arun Kumar' },
        ],
      })
    ).toThrow(/No active registrations/i);
  });
});
