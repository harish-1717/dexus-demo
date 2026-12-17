import { describe, it, expect } from 'vitest';
import { validateAndPlanParticipantNamesUpdate } from '../src/firebase/firestore';
import {
  DEXUS_CANONICAL_EVENTS,
  getAdminEventOptions,
  buildEventParticipantRows,
  filterParticipantTeams,
  formatParticipantLine,
} from '../src/utils/adminParticipants';
import {
  createEventParticipantsPdfDoc,
  formatEventPdfFilename,
} from '../src/utils/pdfExport';

describe('adminParticipants & pdfExport', () => {
  it('returns all seven canonical DEXUS events even when Firestore events list is empty', () => {
    const options = getAdminEventOptions([]);
    expect(options).toHaveLength(7);
    expect(options.map((o) => o.id)).toEqual(DEXUS_CANONICAL_EVENTS.map((e) => e.id));
  });

  it('merges Firestore event names while preserving all 7 events', () => {
    const options = getAdminEventOptions([
      { id: 'digital-detectives', name: 'TREASURE HUNT', teamBased: true },
      { id: 'python-clash', name: 'PYTHON CLASH', teamBased: true },
    ]);
    expect(options).toHaveLength(7);
    expect(options.find((o) => o.id === 'digital-detectives')?.name).toBe('TREASURE HUNT');
    expect(options.find((o) => o.id === 'python-clash')?.name).toBe('PYTHON CLASH');
  });

  it('filters teams by event, handles multi-event teams, deduplicates teams/members, and reflects My Pass name edits', () => {
    const registrations = [
      {
        id: 'reg-1',
        registrationId: 'DX-001',
        eventId: 'python-clash',
        collegeId: 'anjac',
        collegeName: 'Ayya Nadar Janaki Ammal College, Sivakasi',
        departmentId: 'cs-combined',
        departmentName: 'B.Sc CS & M.Sc CS',
        allocationId: 'anjac__cs-combined',
        teamName: 'Phoenix Coders',
        lotName: 'Alpha-01',
        registrationStatus: 'confirmed',
        paymentStatus: 'verified',
        members: [
          { participantId: 'p1', name: 'Old Name One', individualProgramme: 'B.Sc CS' },
          { participantId: 'p2', name: 'Member Two', individualProgramme: 'M.Sc CS' },
        ],
      },
      // Same team also registered for Prompt Wars
      {
        id: 'reg-2',
        registrationId: 'DX-002',
        eventId: 'prompt-wars',
        collegeId: 'anjac',
        collegeName: 'Ayya Nadar Janaki Ammal College, Sivakasi',
        departmentId: 'cs-combined',
        departmentName: 'B.Sc CS & M.Sc CS',
        allocationId: 'anjac__cs-combined',
        teamName: 'Phoenix Coders',
        lotName: 'Alpha-01',
        registrationStatus: 'pending',
        paymentStatus: 'pending',
        members: [
          { participantId: 'p1', name: 'Old Name One', individualProgramme: 'B.Sc CS' },
        ],
      },
      // Cancelled registration should be excluded
      {
        id: 'reg-3',
        registrationId: 'DX-003',
        eventId: 'python-clash',
        collegeId: 'other-college',
        collegeName: 'Cancelled College',
        departmentId: 'it',
        departmentName: 'B.Sc IT',
        allocationId: 'other-college__it',
        teamName: 'Cancelled Team',
        registrationStatus: 'cancelled',
        paymentStatus: 'pending',
        members: [{ participantId: 'p99', name: 'Ghost Member' }],
      },
    ];

    const students = [
      // Edited via My Pass
      { id: 'p1', participantId: 'p1', name: 'Updated Name One', individualProgramme: 'B.Sc CS' },
      { id: 'p2', participantId: 'p2', name: 'Member Two', individualProgramme: 'M.Sc CS' },
    ];

    const pythonResult = buildEventParticipantRows({
      eventId: 'python-clash',
      registrations,
      students,
    });

    expect(pythonResult.totalTeams).toBe(1);
    expect(pythonResult.totalParticipants).toBe(2);
    expect(pythonResult.teams[0].teamName).toBe('Phoenix Coders');
    expect(pythonResult.teams[0].lotName).toBe('Alpha-01');
    expect(pythonResult.teams[0].participants[0].name).toBe('Updated Name One');
    expect(formatParticipantLine(pythonResult.teams[0].participants[0])).toBe(
      'Updated Name One (B.Sc CS)'
    );
    expect(formatParticipantLine(pythonResult.teams[0].participants[1])).toBe(
      'Member Two (M.Sc CS)'
    );

    const promptResult = buildEventParticipantRows({
      eventId: 'prompt-wars',
      registrations,
      students,
    });
    expect(promptResult.totalTeams).toBe(1);
    expect(promptResult.totalParticipants).toBe(1);

    const aiDirResult = buildEventParticipantRows({
      eventId: 'ai-director',
      registrations,
      students,
    });
    expect(aiDirResult.totalTeams).toBe(0);
    expect(aiDirResult.totalParticipants).toBe(0);
  });

  it('searches teams by team name, participant name, or college', () => {
    const teams = [
      {
        teamKey: '1',
        teamName: 'Phoenix',
        lotName: 'Lot-A',
        department: 'B.Sc CS',
        college: 'Madura College, Madurai',
        participants: [{ participantId: 'p1', name: 'Arun Kumar', programme: 'B.Sc CS' }],
      },
      {
        teamKey: '2',
        teamName: 'Titans',
        lotName: 'Lot-B',
        department: 'M.Sc DS',
        college: 'Thiagarajar College',
        participants: [{ participantId: 'p2', name: 'Priya Dharshini', programme: 'M.Sc DS' }],
      },
    ];

    expect(filterParticipantTeams(teams, 'phoenix')).toHaveLength(1);
    expect(filterParticipantTeams(teams, 'priya')).toHaveLength(1);
    expect(filterParticipantTeams(teams, 'madura')).toHaveLength(1);
    expect(filterParticipantTeams(teams, 'nonexistent')).toHaveLength(0);
  });

  it('generates a valid multi-page A4 landscape PDF document with wrapped text', () => {
    const teams = Array.from({ length: 30 }, (_, i) => ({
      serialNo: i + 1,
      teamName: `Team Phoenix ${i + 1}`,
      lotName: `DEXUS-LOT-${i + 1}`,
      department: 'B.Sc Computer Science & M.Sc Computer Science',
      college: `Sri Ramakrishna Mission Vidyalaya College of Arts and Science (Autonomous), Coimbatore - Campus ${i + 1}`,
      participants: [
        { participantId: `p-${i}-1`, name: `Participant Alpha ${i + 1}`, programme: 'B.Sc CS' },
        { participantId: `p-${i}-2`, name: `Participant Beta ${i + 1}`, programme: 'M.Sc CS' },
      ],
    }));

    const doc = createEventParticipantsPdfDoc({
      eventName: 'PYTHON CLASH',
      teams,
      totalTeams: teams.length,
      totalParticipants: teams.length * 2,
      logoDataUrl: null,
      generatedAt: new Date('2026-12-17T10:00:00Z'),
    });

    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    const pdfBytes = doc.output('arraybuffer');
    expect(pdfBytes.byteLength).toBeGreaterThan(2000);
    const headerStr = new TextDecoder().decode(new Uint8Array(pdfBytes).slice(0, 5));
    expect(headerStr).toBe('%PDF-');
    expect(formatEventPdfFilename('PYTHON CLASH', 'python-clash')).toBe(
      'dexus_python_clash_participants.pdf'
    );
  });

  it('skips unchanged registrations and unchanged participantIds when planning name updates', () => {
    const plan = validateAndPlanParticipantNamesUpdate({
      userId: 'team-1',
      registrations: [
        {
          id: 'REG-1',
          userId: 'team-1',
          members: [
            { participantId: 'P1', name: 'Alice', phone: '9876543210' },
            { participantId: 'P2', name: 'Bob', phone: '9876543211' },
          ],
        },
        {
          id: 'REG-2',
          userId: 'team-1',
          members: [
            { participantId: 'P2', name: 'Bob', phone: '9876543211' },
          ],
        },
      ],
      participantEdits: [
        { participantId: 'P1', phone: '9876543210', name: 'Alice Updated' },
        { participantId: 'P2', phone: '9876543211', name: 'Bob' },
      ],
    });

    // Only REG-1 changed; REG-2 had only Bob (unchanged) so it is skipped!
    expect(plan.registrationUpdates).toHaveLength(1);
    expect(plan.registrationUpdates[0].regDocId).toBe('REG-1');
    expect(plan.changedParticipantIds).toEqual(['P1']);
  });
});
