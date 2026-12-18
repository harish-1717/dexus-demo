import { describe, it, expect } from 'vitest';
import { buildResultsDashboardModel, normalizeTeamName } from '../src/utils/resultsData';

describe('Results & Championship Rankings Engine', () => {
  it('Scenario A: handles both result collections empty while keeping all 7 configured events', () => {
    const model = buildResultsDashboardModel({
      events: [],
      summaries: [],
      results: [],
      registrations: [],
      lotAllocations: [],
    });

    expect(model.hasAnySummaries).toBe(false);
    expect(model.hasAnyResults).toBe(false);
    expect(model.overviewStats.totalEvents).toBe(7);
    expect(model.overviewStats.eventsWithResults).toBe(0);
    expect(model.overviewStats.totalParticipatingTeams).toBe(0);
    expect(model.overviewStats.totalConfirmedWinners).toBe(0);
    expect(model.overviewStats.totalAwardPointsDistributed).toBe(0);
    expect(model.overviewStats.highestScoringTeam).toBeNull();
    expect(model.eventOverviews).toHaveLength(7);
    expect(model.eventOverviews[0].confirmationStatus).toBe('Results not published');
    expect(model.overallRankings).toHaveLength(0);
    expect(model.teamPerformances).toHaveLength(0);
  });

  it('Scenario B: handles only event result summaries populated without inventing individual results', () => {
    const model = buildResultsDashboardModel({
      summaries: [
        {
          id: 'python-clash',
          eventId: 'python-clash',
          eventName: 'Python Clash',
          totalParticipatingTeams: 12,
          totalScoredTeams: 12,
          firstPlaceWinner: 'PHOENIX',
          secondPlaceWinner: 'METEORS',
          totalAwardPoints: 30,
          confirmationStatus: 'Confirmed',
        },
      ],
      results: [],
    });

    const pythonEv = model.eventOverviews.find((e) => e.eventId === 'python-clash');
    expect(pythonEv.hasSummary).toBe(true);
    expect(pythonEv.hasResults).toBe(false);
    expect(pythonEv.results).toHaveLength(0);
    expect(pythonEv.firstPlaceWinner).toBe('PHOENIX');
    expect(pythonEv.secondPlaceWinner).toBe('METEORS');
    expect(pythonEv.totalAwardPoints).toBe(30);
    expect(model.overviewStats.eventsWithResults).toBe(1);
    expect(model.overviewStats.totalAwardPointsDistributed).toBe(30);
    expect(model.overallRankings).toHaveLength(0);
  });

  it('Scenario C: derives event overview from individual results when summaries are missing', () => {
    const model = buildResultsDashboardModel({
      summaries: [],
      results: [
        {
          id: 'res-1',
          eventId: 'python-clash',
          teamName: 'PHOENIX',
          rank: 1,
          judgeScore: 95,
          award: { overallPoints: 20, position: 'First Place', confirmed: true },
        },
        {
          id: 'res-2',
          eventId: 'python-clash',
          teamName: 'METEORS',
          rank: 2,
          judgeScore: 88,
          award: { overallPoints: 10, position: 'Second Place', confirmed: true },
        },
      ],
    });

    const pythonEv = model.eventOverviews.find((e) => e.eventId === 'python-clash');
    expect(pythonEv.hasSummary).toBe(false);
    expect(pythonEv.hasResults).toBe(true);
    expect(pythonEv.firstPlaceWinner).toBe('PHOENIX');
    expect(pythonEv.secondPlaceWinner).toBe('METEORS');
    expect(pythonEv.totalAwardPoints).toBe(30);
    expect(pythonEv.confirmationStatus).toBe('Confirmed');
  });

  it('accumulates award.overallPoints across multiple events without double-counting summaries or adding judgeScore', () => {
    const model = buildResultsDashboardModel({
      summaries: [
        {
          id: 'python-clash',
          eventId: 'python-clash',
          totalParticipatingTeams: 3,
          totalAwardPoints: 30,
          confirmationStatus: 'Confirmed',
        },
      ],
      results: [
        {
          id: 'p1',
          eventId: 'python-clash',
          teamName: ' PHOENIX ',
          rank: 1,
          judgeScore: 99,
          award: { overallPoints: 20, confirmed: true },
        },
        // Duplicate team/event record should be ignored
        {
          id: 'p1-dup',
          eventId: 'python-clash',
          teamName: 'phoenix',
          rank: 1,
          judgeScore: 99,
          award: { overallPoints: 20, confirmed: true },
        },
        {
          id: 'p2',
          eventId: 'python-clash',
          teamName: 'METEORS',
          rank: 2,
          judgeScore: 85,
          award: { overallPoints: 10, confirmed: true },
        },
        {
          id: 'a1',
          eventId: 'innovator-auction',
          teamName: 'phoenix',
          rank: 2,
          judgeScore: 78,
          award: { overallPoints: 10, confirmed: true },
        },
        {
          id: 'a2',
          eventId: 'innovator-auction',
          teamName: 'METEORS',
          rank: 1,
          judgeScore: 91,
          award: { overallPoints: 20, confirmed: true },
        },
        {
          id: 'd1',
          eventId: 'digital-detectives',
          teamName: 'Phoenix',
          rank: 1,
          judgeScore: 94,
          award: { overallPoints: 20, confirmed: true },
        },
        {
          id: 'd2',
          eventId: 'digital-detectives',
          teamName: 'HYDRAS',
          rank: 3,
          judgeScore: 70,
          award: { overallPoints: 0 },
        },
      ],
    });

    expect(model.overviewStats.totalAwardPointsDistributed).toBe(80);
    expect(model.overviewStats.highestScoringTeam).toEqual({
      teamName: 'PHOENIX',
      totalAwardPoints: 50,
    });

    const phoenix = model.overallRankings.find((t) => normalizeTeamName(t.teamName) === 'phoenix');
    const meteors = model.overallRankings.find((t) => normalizeTeamName(t.teamName) === 'meteors');
    const hydras = model.overallRankings.find((t) => normalizeTeamName(t.teamName) === 'hydras');

    expect(phoenix.overallRank).toBe(1);
    expect(phoenix.totalAwardPoints).toBe(50);
    expect(phoenix.eventsParticipated).toBe(3);
    expect(phoenix.firstPlaces).toBe(2);
    expect(phoenix.secondPlaces).toBe(1);

    expect(meteors.overallRank).toBe(2);
    expect(meteors.totalAwardPoints).toBe(30);
    expect(hydras.overallRank).toBe(3);
    expect(hydras.totalAwardPoints).toBe(0);
  });

  it('assigns equal overallRank for equal overall award points without inventing tie-breakers', () => {
    const model = buildResultsDashboardModel({
      results: [
        { id: '1', eventId: 'python-clash', teamName: 'ALPHA', rank: 1, award: { overallPoints: 20 } },
        { id: '2', eventId: 'innovator-auction', teamName: 'BETA', rank: 1, award: { overallPoints: 20 } },
        { id: '3', eventId: 'python-clash', teamName: 'GAMMA', rank: 2, award: { overallPoints: 10 } },
      ],
    });

    expect(model.overallRankings.map((t) => [t.teamName, t.overallRank, t.totalAwardPoints])).toEqual([
      ['ALPHA', 1, 20],
      ['BETA', 1, 20],
      ['GAMMA', 3, 10],
    ]);
  });

  it('handles missing member emails, missing optional judging fields, unmatched teams, and registered 0-point teams', () => {
    const model = buildResultsDashboardModel({
      registrations: [
        {
          id: 'reg-1',
          eventId: 'python-clash',
          lotName: 'PHOENIX',
          collegeName: 'ANJAC',
          departmentName: 'Data Science',
          registrationStatus: 'confirmed',
          paymentStatus: 'verified',
        },
        {
          id: 'reg-2',
          eventId: 'prompt-wars',
          lotName: 'ORION',
          collegeName: 'ANJAC',
          departmentName: 'CS',
          registrationStatus: 'confirmed',
          paymentStatus: 'verified',
        },
      ],
      results: [
        {
          id: 'r1',
          eventId: 'python-clash',
          teamName: 'PHOENIX',
          rank: 1,
          members: [{ name: 'Alice', individualProgramme: 'B.Sc DS' }],
          award: { overallPoints: 20 },
        },
        {
          id: 'r2',
          eventId: 'python-clash',
          teamName: 'UNMATCHED_SQUAD',
          rank: 2,
          award: { overallPoints: 10 },
        },
      ],
    });

    // Unmatched team is flagged but never discarded
    expect(model.unmatchedResultTeams.map((t) => t.teamName)).toEqual(['UNMATCHED_SQUAD']);
    expect(model.overallRankings).toHaveLength(2);

    // Registered team without results appears in Team Performance with 0 points
    const orion = model.teamPerformances.find((t) => t.teamName === 'ORION');
    expect(orion).toBeDefined();
    expect(orion.totalAwardPoints).toBe(0);
    expect(orion.eventsParticipated).toBe(0);

    // Missing optional fields handled safely without null/undefined strings
    const phoenixRes = model.eventOverviews.find((e) => e.eventId === 'python-clash').results[0];
    expect(phoenixRes.members[0].email).toBe('');
    expect(phoenixRes.judgeScore).toBeNull();
    expect(phoenixRes.completedAt).toBeNull();
    expect(phoenixRes.collegeName).toBe('ANJAC');
  });

  it('handles large event result lists cleanly', () => {
    const results = Array.from({ length: 60 }, (_, idx) => ({
      id: `res-${idx + 1}`,
      eventId: 'python-clash',
      teamName: `TEAM-${String(idx + 1).padStart(2, '0')}`,
      rank: idx + 1,
      judgeScore: 100 - idx,
      award: { overallPoints: idx === 0 ? 20 : idx === 1 ? 10 : 0 },
    }));

    const model = buildResultsDashboardModel({ results });
    expect(model.overallRankings).toHaveLength(60);
    expect(model.overviewStats.totalAwardPointsDistributed).toBe(30);
    expect(model.eventOverviews.find((e) => e.eventId === 'python-clash').results).toHaveLength(60);
  });

  it('normalizes nested registration, judging, award, and summary structures accurately', () => {
    const model = buildResultsDashboardModel({
      summaries: [
        {
          id: 'python-clash',
          eventId: 'python-clash',
          eventName: 'Python Clash',
          totals: { participatingTeams: 2, scoredTeams: 2, awardPoints: 30 },
          winners: { firstPlace: 'PHOENIX', secondPlace: 'METEORS' },
          confirmationStatus: 'Confirmed',
        },
      ],
      results: [
        {
          id: 'pc-phoenix',
          eventId: 'python-clash',
          eventName: 'Python Clash',
          teamName: 'PHOENIX',
          teamKey: 'anjac__ds',
          registration: {
            collegeName: 'ANJAC, Sivakasi',
            department: 'Data Science',
          },
          members: [
            { name: 'Arun', email: 'arun@example.com', individualProgramme: 'B.Sc DS' },
          ],
          judging: {
            judgeScore: 96,
            maxJudgeScore: 100,
            rank: 1,
            scoringStatus: 'Evaluated',
            completedAt: '2026-12-17T10:15:00.000Z',
            questionScores: [
              {
                questionTitle: 'Q1: Array Merge',
                judgeScore: 50,
                maxJudgeScore: 50,
                testCaseMarks: 30,
                timeComplexityMarks: 10,
                spaceComplexityMarks: 5,
                explanationMarks: 5,
              },
            ],
          },
          award: {
            prizePosition: 'First Place',
            overallPoints: 20,
            confirmationStatus: 'Confirmed',
            confirmedAt: '2026-12-17T11:00:00.000Z',
          },
        },
      ],
    });

    const pythonEv = model.eventOverviews.find((e) => e.eventId === 'python-clash');
    expect(pythonEv.results).toHaveLength(1);
    const r = pythonEv.results[0];
    expect(r.collegeName).toBe('ANJAC, Sivakasi');
    expect(r.department).toBe('Data Science');
    expect(r.judgeScore).toBe(96);
    expect(r.maxJudgeScore).toBe(100);
    expect(r.rank).toBe(1);
    expect(r.scoringStatus).toBe('Evaluated');
    expect(r.prizePosition).toBe('First Place');
    expect(r.overallPoints).toBe(20);
    expect(r.isConfirmed).toBe(true);
    expect(r.questionScores).toHaveLength(1);
    expect(r.questionScores[0].testCaseMarks).toBe(30);
    expect(model.overallRankings[0].totalAwardPoints).toBe(20);
  });
});
