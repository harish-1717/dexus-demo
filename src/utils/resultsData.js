import { getAdminEventOptions, isActiveRegistration } from './adminParticipants';

/**
 * Normalizes a team name for case-insensitive, whitespace-trimmed matching.
 */
export function normalizeTeamName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Formats a Firestore Timestamp, ISO string, Date, or epoch ms into a readable string.
 * Returns null if missing or invalid so callers can render a clean fallback.
 */
export function formatResultTimestamp(value) {
  if (!value) return null;
  try {
    let date = null;
    if (typeof value?.toDate === 'function') {
      date = value.toDate();
    } else if (typeof value?.seconds === 'number') {
      date = new Date(value.seconds * 1000);
    } else if (value instanceof Date) {
      date = value;
    } else if (typeof value === 'string' || typeof value === 'number') {
      date = new Date(value);
    }
    if (!date || Number.isNaN(date.getTime())) return null;
    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return null;
  }
}

function safeText(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') return fallback;
  return s;
}

function safeNumber(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function extractWinnerName(winnerField) {
  if (!winnerField) return '';
  if (typeof winnerField === 'string') return safeText(winnerField);
  if (typeof winnerField === 'object') {
    return safeText(winnerField.teamName || winnerField.name || winnerField.lotName);
  }
  return '';
}

function normalizeMember(member, idx) {
  if (!member || typeof member !== 'object') {
    return {
      name: `Participant ${idx + 1}`,
      email: '',
      individualProgramme: '',
      mobile: '',
    };
  }
  return {
    name: safeText(member.name || member.studentName || member.fullName, `Participant ${idx + 1}`),
    email: safeText(member.email || member.mail),
    individualProgramme: safeText(member.individualProgramme || member.programme || member.course),
    mobile: safeText(member.mobile || member.phone),
  };
}

function normalizeQuestionScore(q, idx) {
  if (!q || typeof q !== 'object') return null;
  return {
    questionTitle: safeText(q.questionTitle || q.title || q.questionName || q.questionId || q.name, `Question ${idx + 1}`),
    judgeScore: safeNumber(q.judgeScore ?? q.score ?? q.totalMarks ?? q.marks),
    maxJudgeScore: safeNumber(q.maxJudgeScore ?? q.maxScore ?? q.maxMarks),
    testCaseMarks: safeNumber(q.testCaseMarks ?? q.testCasesMarks ?? q.testCases),
    timeComplexityMarks: safeNumber(q.timeComplexityMarks ?? q.timeComplexity),
    spaceComplexityMarks: safeNumber(q.spaceComplexityMarks ?? q.spaceComplexity),
    explanationMarks: safeNumber(q.explanationMarks ?? q.explanation),
    status: safeText(q.status || q.scoringStatus),
  };
}

/**
 * Normalizes a single document from `event results`.
 */
export function normalizeEventResult(doc, eventNameMap = new Map()) {
  if (!doc || typeof doc !== 'object') return null;

  const eventId = safeText(doc.eventId || doc.event?.id || doc.eventSlug);
  const resolvedEventName =
    safeText(doc.eventName || doc.event?.name) ||
    eventNameMap.get(eventId) ||
    eventId ||
    'Unknown Event';

  const teamName = safeText(doc.teamName || doc.lotName || doc.team?.teamName || doc.team?.name);
  const teamKey = safeText(doc.teamKey || doc.teamId || doc.allocationId || doc.team?.teamKey);
  const collegeName = safeText(doc.collegeName || doc.college || doc.team?.collegeName || doc.team?.college);
  const department = safeText(
    doc.department || doc.departmentName || doc.programme || doc.team?.department || doc.team?.departmentName
  );

  const rank = safeNumber(doc.rank ?? doc.position ?? doc.award?.rank);
  const judgeScore = safeNumber(doc.judgeScore ?? doc.totalScore ?? doc.score);
  const maxJudgeScore = safeNumber(doc.maxJudgeScore ?? doc.maxScore ?? doc.totalMaxScore);

  const rawPrize = safeText(
    doc.prizePosition || doc.award?.prizePosition || doc.award?.position || doc.positionLabel
  );
  const isFirstPlace =
    rank === 1 ||
    (/first|1st/i.test(rawPrize) && !/second|2nd/i.test(rawPrize));
  const isSecondPlace =
    !isFirstPlace && (rank === 2 || /second|2nd/i.test(rawPrize));

  const prizePosition =
    rawPrize || (isFirstPlace ? 'First Place' : isSecondPlace ? 'Second Place' : 'Participant');

  // Source of truth for award points is stored `award.overallPoints` (never judgeScore).
  const overallPoints = safeNumber(doc.award?.overallPoints ?? doc.overallPoints, 0) || 0;

  const confirmationStatus = safeText(
    doc.confirmationStatus ||
      doc.award?.confirmationStatus ||
      doc.winnerConfirmationStatus ||
      (doc.confirmed === true || doc.award?.confirmed === true ? 'Confirmed' : 'Pending'),
    'Pending'
  );

  const scoringStatus = safeText(doc.scoringStatus || doc.status, 'Completed');
  const membersRaw = Array.isArray(doc.members)
    ? doc.members
    : Array.isArray(doc.participants)
      ? doc.participants
      : [];
  const members = membersRaw.map(normalizeMember);

  const questionsRaw = Array.isArray(doc.questionScores)
    ? doc.questionScores
    : Array.isArray(doc.questions)
      ? doc.questions
      : [];
  const questionScores = questionsRaw.map(normalizeQuestionScore).filter(Boolean);

  return {
    id: safeText(doc.id, `${eventId}-${normalizeTeamName(teamName)}`),
    eventId,
    eventName: resolvedEventName,
    teamName: teamName || 'Unnamed Team',
    normalizedTeamName: normalizeTeamName(teamName),
    teamKey,
    collegeName,
    department,
    members,
    judgeScore,
    maxJudgeScore,
    rank,
    questionScores,
    scoringStatus,
    prizePosition,
    isFirstPlace,
    isSecondPlace,
    overallPoints,
    confirmationStatus,
    isConfirmed: /confirm|verified|published/i.test(confirmationStatus),
    completedAt: formatResultTimestamp(doc.completedAt || doc.submittedAt),
    confirmedAt: formatResultTimestamp(doc.confirmedAt || doc.award?.confirmedAt),
  };
}

/**
 * Normalizes a single document from `event result summaries`.
 */
export function normalizeEventSummary(doc, eventNameMap = new Map()) {
  if (!doc || typeof doc !== 'object') return null;
  const eventId = safeText(doc.eventId || doc.id);
  const eventName =
    safeText(doc.eventName) || eventNameMap.get(eventId) || eventId || 'Unknown Event';

  const firstPlaceWinner = extractWinnerName(
    doc.firstPlaceWinner || doc.firstPlace || doc.winners?.first
  );
  const secondPlaceWinner = extractWinnerName(
    doc.secondPlaceWinner || doc.secondPlace || doc.winners?.second
  );

  return {
    id: safeText(doc.id, eventId),
    eventId,
    eventName,
    totalParticipatingTeams: safeNumber(doc.totalParticipatingTeams ?? doc.totalTeams, 0) || 0,
    totalScoredTeams: safeNumber(doc.totalScoredTeams ?? doc.scoredTeams, 0) || 0,
    firstPlaceWinner,
    secondPlaceWinner,
    totalAwardPoints:
      safeNumber(doc.totalAwardPoints ?? doc.totalPointsDistributed ?? doc.awardPointsDistributed, 0) || 0,
    confirmationStatus: safeText(
      doc.confirmationStatus || doc.resultStatus || doc.status,
      'Published'
    ),
    updatedAt: formatResultTimestamp(doc.updatedAt || doc.confirmedAt || doc.importedAt),
  };
}

/**
 * Deduplicates normalized event results by `(eventId, normalizedTeamName)`.
 * Prevents double-counting the same team in the same event.
 */
export function deduplicateEventResults(normalizedResults = []) {
  const seen = new Map();
  normalizedResults.forEach((item) => {
    if (!item) return;
    const key = item.normalizedTeamName
      ? `${item.eventId}::${item.normalizedTeamName}`
      : `${item.eventId}::doc:${item.id}`;
    if (!seen.has(key)) {
      seen.set(key, item);
    }
  });
  return Array.from(seen.values());
}

/**
 * Builds a directory of registered teams keyed by normalized teamName.
 */
export function buildRegisteredTeamsDirectory(registrations = [], lotAllocations = []) {
  const directory = new Map();
  const lotByKey = new Map();

  (Array.isArray(lotAllocations) ? lotAllocations : []).forEach((alloc) => {
    if (!alloc) return;
    const lotName = safeText(alloc.lotName);
    if (!lotName) return;
    if (alloc.allocationId) lotByKey.set(alloc.allocationId, alloc);
    if (alloc.collegeId && alloc.departmentId) {
      lotByKey.set(`${alloc.collegeId}__${alloc.departmentId}`, alloc);
    }
    const norm = normalizeTeamName(lotName);
    if (norm && !directory.has(norm)) {
      directory.set(norm, {
        teamName: lotName,
        normalizedTeamName: norm,
        teamKey: safeText(alloc.allocationId),
        collegeName: safeText(alloc.collegeName),
        department: safeText(alloc.departmentName),
        registeredEventIds: new Set(),
      });
    }
  });

  (Array.isArray(registrations) ? registrations : []).forEach((reg) => {
    if (!isActiveRegistration(reg)) return;
    const alloc =
      lotByKey.get(reg.allocationId) ||
      lotByKey.get(`${reg.collegeId}__${reg.departmentId}`);
    const teamName = safeText(reg.lotName || alloc?.lotName || reg.teamName);
    const norm = normalizeTeamName(teamName);
    if (!norm) return;

    if (!directory.has(norm)) {
      directory.set(norm, {
        teamName,
        normalizedTeamName: norm,
        teamKey: safeText(reg.allocationId || reg.teamKey || reg.userId),
        collegeName: safeText(reg.collegeName),
        department: safeText(reg.departmentName || reg.department),
        registeredEventIds: new Set(),
      });
    }
    const entry = directory.get(norm);
    if (!entry.collegeName && reg.collegeName) entry.collegeName = safeText(reg.collegeName);
    if (!entry.department && (reg.departmentName || reg.department)) {
      entry.department = safeText(reg.departmentName || reg.department);
    }
    if (reg.eventId) entry.registeredEventIds.add(reg.eventId);
  });

  return directory;
}

function sortEventResults(a, b) {
  const rankA = a.rank ?? Number.MAX_SAFE_INTEGER;
  const rankB = b.rank ?? Number.MAX_SAFE_INTEGER;
  if (rankA !== rankB) return rankA - rankB;

  const scoreA = a.judgeScore ?? -Infinity;
  const scoreB = b.judgeScore ?? -Infinity;
  if (scoreA !== scoreB) return scoreB - scoreA;

  return a.teamName.localeCompare(b.teamName);
}

/**
 * Builds the complete derived model for the Results & Rankings admin dashboard.
 * Pure, deterministic, and safe when either or both Firestore collections are empty.
 */
export function buildResultsDashboardModel({
  events = [],
  summaries = [],
  results = [],
  registrations = [],
  lotAllocations = [],
} = {}) {
  const configuredEvents = getAdminEventOptions(events);
  const eventNameMap = new Map(configuredEvents.map((ev) => [ev.id, ev.name]));

  const normalizedSummaries = (Array.isArray(summaries) ? summaries : [])
    .map((s) => normalizeEventSummary(s, eventNameMap))
    .filter(Boolean);

  const summaryByEventId = new Map();
  normalizedSummaries.forEach((s) => {
    if (s.eventId && !summaryByEventId.has(s.eventId)) {
      summaryByEventId.set(s.eventId, s);
    }
  });

  const normalizedResultsRaw = (Array.isArray(results) ? results : [])
    .map((r) => normalizeEventResult(r, eventNameMap))
    .filter(Boolean);
  const deduplicatedResults = deduplicateEventResults(normalizedResultsRaw);

  const registeredDirectory = buildRegisteredTeamsDirectory(registrations, lotAllocations);

  // Enrich results with registration matching status & missing college/dept if registered
  const enrichedResults = deduplicatedResults.map((r) => {
    const regMatch = r.normalizedTeamName ? registeredDirectory.get(r.normalizedTeamName) : null;
    return {
      ...r,
      collegeName: r.collegeName || regMatch?.collegeName || '',
      department: r.department || regMatch?.department || '',
      isMatchedToRegistration: Boolean(regMatch),
    };
  });

  const resultsByEventId = new Map();
  enrichedResults.forEach((r) => {
    if (!r.eventId) return;
    if (!resultsByEventId.has(r.eventId)) resultsByEventId.set(r.eventId, []);
    resultsByEventId.get(r.eventId).push(r);
  });
  resultsByEventId.forEach((list) => list.sort(sortEventResults));

  // Union of configured events + any extra events present in summaries or results
  const allEventIds = [];
  const seenEventIds = new Set();
  configuredEvents.forEach((ev) => {
    if (!seenEventIds.has(ev.id)) {
      seenEventIds.add(ev.id);
      allEventIds.push({ id: ev.id, name: ev.name, category: ev.category });
    }
  });
  normalizedSummaries.forEach((s) => {
    if (s.eventId && !seenEventIds.has(s.eventId)) {
      seenEventIds.add(s.eventId);
      allEventIds.push({ id: s.eventId, name: s.eventName, category: 'Technical' });
    }
  });
  enrichedResults.forEach((r) => {
    if (r.eventId && !seenEventIds.has(r.eventId)) {
      seenEventIds.add(r.eventId);
      allEventIds.push({ id: r.eventId, name: r.eventName, category: 'Technical' });
    }
  });

  const eventOverviews = allEventIds.map((ev) => {
    const summary = summaryByEventId.get(ev.id) || null;
    const evResults = resultsByEventId.get(ev.id) || [];
    const hasResults = evResults.length > 0;
    const hasSummary = Boolean(summary);

    const firstResult = evResults.find((r) => r.isFirstPlace) || null;
    const secondResult = evResults.find((r) => r.isSecondPlace) || null;

    const firstPlaceWinner =
      summary?.firstPlaceWinner || firstResult?.teamName || '';
    const secondPlaceWinner =
      summary?.secondPlaceWinner || secondResult?.teamName || '';

    const totalParticipatingTeams =
      summary && summary.totalParticipatingTeams > 0
        ? summary.totalParticipatingTeams
        : evResults.length;

    const derivedScoredCount = evResults.filter(
      (r) => r.judgeScore !== null || /scored|completed|published|confirmed/i.test(r.scoringStatus)
    ).length;

    const totalScoredTeams =
      summary && summary.totalScoredTeams > 0
        ? summary.totalScoredTeams
        : derivedScoredCount;

    // Never sum summary + individual results together.
    const derivedAwardPoints = evResults.reduce((sum, r) => sum + (r.overallPoints || 0), 0);
    const totalAwardPoints = hasResults
      ? derivedAwardPoints
      : summary?.totalAwardPoints || 0;

    let confirmationStatus = 'Results not published';
    if (hasSummary) {
      confirmationStatus = summary.confirmationStatus || 'Published';
    } else if (hasResults) {
      const winners = evResults.filter((r) => r.isFirstPlace || r.isSecondPlace);
      if (winners.length > 0 && winners.every((w) => w.isConfirmed)) {
        confirmationStatus = 'Confirmed';
      } else {
        confirmationStatus = 'Derived from Results';
      }
    }

    return {
      eventId: ev.id,
      eventName: summary?.eventName || ev.name,
      category: ev.category,
      hasSummary,
      hasResults,
      isPublished: hasSummary || hasResults,
      totalParticipatingTeams,
      totalScoredTeams,
      firstPlaceWinner,
      secondPlaceWinner,
      totalAwardPoints,
      confirmationStatus,
      results: evResults,
      summary,
    };
  });

  // Overall DEXUS Championship Rankings (strictly from deduplicated event results)
  const teamAggMap = new Map();
  enrichedResults.forEach((r) => {
    const key = r.normalizedTeamName || `doc:${r.id}`;
    if (!teamAggMap.has(key)) {
      teamAggMap.set(key, {
        teamName: r.teamName,
        normalizedTeamName: key,
        teamKey: r.teamKey,
        collegeName: r.collegeName,
        department: r.department,
        eventsParticipated: 0,
        firstPlaces: 0,
        secondPlaces: 0,
        totalAwardPoints: 0,
        eventBreakdown: [],
        isMatchedToRegistration: r.isMatchedToRegistration,
        hasResults: true,
      });
    }
    const agg = teamAggMap.get(key);
    if (!agg.collegeName && r.collegeName) agg.collegeName = r.collegeName;
    if (!agg.department && r.department) agg.department = r.department;
    if (!agg.teamKey && r.teamKey) agg.teamKey = r.teamKey;
    agg.isMatchedToRegistration = agg.isMatchedToRegistration || r.isMatchedToRegistration;

    agg.eventsParticipated += 1;
    if (r.isFirstPlace) agg.firstPlaces += 1;
    if (r.isSecondPlace) agg.secondPlaces += 1;
    agg.totalAwardPoints += r.overallPoints || 0;
    agg.eventBreakdown.push({
      resultId: r.id,
      eventId: r.eventId,
      eventName: r.eventName,
      rank: r.rank,
      prizePosition: r.prizePosition,
      overallPoints: r.overallPoints || 0,
      judgeScore: r.judgeScore,
      maxJudgeScore: r.maxJudgeScore,
      confirmationStatus: r.confirmationStatus,
      resultRef: r,
    });
  });

  const sortedTeams = Array.from(teamAggMap.values()).sort((a, b) => {
    if (b.totalAwardPoints !== a.totalAwardPoints) {
      return b.totalAwardPoints - a.totalAwardPoints;
    }
    return a.teamName.localeCompare(b.teamName);
  });

  // Standard competition ranking (1, 1, 3): equal points => equal rank, no invented tie-breaker
  let currentRank = 0;
  let lastPoints = null;
  const overallRankings = sortedTeams.map((team, index) => {
    if (lastPoints === null || team.totalAwardPoints !== lastPoints) {
      currentRank = index + 1;
      lastPoints = team.totalAwardPoints;
    }
    return {
      ...team,
      overallRank: currentRank,
    };
  });

  // Team Performance: all ranked teams + registered teams without results (with 0 points)
  const performanceMap = new Map();
  overallRankings.forEach((t) => {
    performanceMap.set(t.normalizedTeamName, t);
  });
  registeredDirectory.forEach((regTeam, key) => {
    if (!performanceMap.has(key)) {
      performanceMap.set(key, {
        teamName: regTeam.teamName,
        normalizedTeamName: key,
        teamKey: regTeam.teamKey,
        collegeName: regTeam.collegeName,
        department: regTeam.department,
        eventsParticipated: 0,
        firstPlaces: 0,
        secondPlaces: 0,
        totalAwardPoints: 0,
        eventBreakdown: [],
        isMatchedToRegistration: true,
        hasResults: false,
        overallRank: null,
      });
    }
  });

  const teamPerformances = Array.from(performanceMap.values()).sort((a, b) => {
    if (b.totalAwardPoints !== a.totalAwardPoints) {
      return b.totalAwardPoints - a.totalAwardPoints;
    }
    if (b.eventsParticipated !== a.eventsParticipated) {
      return b.eventsParticipated - a.eventsParticipated;
    }
    return a.teamName.localeCompare(b.teamName);
  });

  const unmatchedResultTeams = overallRankings.filter((t) => !t.isMatchedToRegistration);

  // Overview Stat Cards
  const eventsWithResults = eventOverviews.filter((e) => e.isPublished).length;
  const totalParticipatingTeams =
    enrichedResults.length > 0
      ? overallRankings.length
      : eventOverviews.reduce((sum, e) => sum + (e.totalParticipatingTeams || 0), 0);

  const confirmedWinnersFromResults = enrichedResults.filter(
    (r) => (r.isFirstPlace || r.isSecondPlace) && r.isConfirmed
  ).length;
  const confirmedWinnersFromSummaries = eventOverviews.reduce((sum, e) => {
    let count = 0;
    if (e.firstPlaceWinner) count += 1;
    if (e.secondPlaceWinner) count += 1;
    return sum + count;
  }, 0);
  const totalConfirmedWinners =
    enrichedResults.length > 0 ? confirmedWinnersFromResults : confirmedWinnersFromSummaries;

  const totalAwardPointsDistributed =
    enrichedResults.length > 0
      ? overallRankings.reduce((sum, t) => sum + t.totalAwardPoints, 0)
      : eventOverviews.reduce((sum, e) => sum + (e.totalAwardPoints || 0), 0);

  const highestScoringTeam =
    overallRankings.length > 0 && overallRankings[0].totalAwardPoints > 0
      ? {
          teamName: overallRankings[0].teamName,
          totalAwardPoints: overallRankings[0].totalAwardPoints,
        }
      : null;

  return {
    overviewStats: {
      totalEvents: eventOverviews.length,
      eventsWithResults,
      totalParticipatingTeams,
      totalConfirmedWinners,
      totalAwardPointsDistributed,
      highestScoringTeam,
    },
    eventOverviews,
    overallRankings,
    teamPerformances,
    unmatchedResultTeams,
    hasAnySummaries: normalizedSummaries.length > 0,
    hasAnyResults: enrichedResults.length > 0,
    hasAnyRegistrations: registeredDirectory.size > 0,
  };
}
