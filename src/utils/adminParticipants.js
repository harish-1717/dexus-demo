import { EVENTS } from '../data/symposiumData';
import { buildAllocationKey } from '../firebase/lotAllocation';
import { sanitizeIndividualProgramme } from './departmentEligibility';
import { normalizeCollegeSlug } from './idGenerator';

/**
 * Canonical 7 DEXUS events in official display order.
 */
export const DEXUS_CANONICAL_EVENTS = [
  { id: 'digital-detectives', name: 'Treasure Hunt' },
  { id: 'prompt-wars', name: 'Prompt Wars' },
  { id: 'human-vs-ai', name: 'Human vs AI' },
  { id: 'pixel-perfect', name: 'Pixel Perfect' },
  { id: 'innovator-auction', name: 'Innovator Auction' },
  { id: 'python-clash', name: 'Python Clash' },
  { id: 'ai-director', name: 'AI Director' },
];

/**
 * Returns all 7 DEXUS events, merging any matching Firestore event metadata
 * while guaranteeing all 7 canonical events are always available.
 */
export function getAdminEventOptions(firestoreEvents = []) {
  const byId = new Map();
  (Array.isArray(firestoreEvents) ? firestoreEvents : []).forEach((ev) => {
    if (ev && ev.id) byId.set(ev.id, ev);
  });

  const staticById = new Map();
  (Array.isArray(EVENTS) ? EVENTS : []).forEach((ev) => {
    if (ev && ev.id) staticById.set(ev.id, ev);
  });

  return DEXUS_CANONICAL_EVENTS.map((canonical) => {
    const dbEv = byId.get(canonical.id);
    const staticEv = staticById.get(canonical.id);
    return {
      id: canonical.id,
      name: (dbEv?.name || staticEv?.name || canonical.name).trim(),
      displayName: canonical.name,
      teamBased: dbEv?.teamBased ?? staticEv?.teamBased ?? true,
      category: dbEv?.category || staticEv?.category || 'Technical',
    };
  });
}

/**
 * Checks whether a registration is active (excludes cancelled and rejected records).
 */
export function isActiveRegistration(reg) {
  if (!reg) return false;
  const regStatus = String(reg.registrationStatus || '').trim().toLowerCase();
  const payStatus = String(reg.paymentStatus || '').trim().toLowerCase();
  if (regStatus === 'cancelled' || regStatus === 'rejected' || payStatus === 'rejected') {
    return false;
  }
  return true;
}

/**
 * Builds the deduplicated team & participant list for a selected event.
 * Reflects latest participant names from `students` (My Pass edits),
 * preserves individual UG/PG programmes, and avoids duplicate teams or members.
 */
export function buildEventParticipantRows({
  eventId,
  registrations = [],
  students = [],
  lotAllocations = [],
} = {}) {
  if (!eventId) {
    return { teams: [], totalTeams: 0, totalParticipants: 0 };
  }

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

  const allocByKey = new Map();
  (Array.isArray(lotAllocations) ? lotAllocations : []).forEach((alloc) => {
    if (!alloc) return;
    const key =
      alloc.allocationId ||
      alloc.id ||
      buildAllocationKey(
        alloc.collegeId || alloc.collegeName,
        alloc.departmentId || alloc.departmentName
      );
    if (key) allocByKey.set(key, alloc);
  });

  const eventRegs = (Array.isArray(registrations) ? registrations : []).filter(
    (r) => r && r.eventId === eventId && isActiveRegistration(r)
  );

  const teamsMap = new Map();

  eventRegs.forEach((reg) => {
    const resolvedCollegeId = reg.collegeId || normalizeCollegeSlug(reg.collegeName) || '';
    const resolvedTeamKey =
      reg.allocationId ||
      (resolvedCollegeId && reg.departmentId
        ? `${resolvedCollegeId}__${reg.departmentId}`
        : buildAllocationKey(
            resolvedCollegeId || reg.collegeName,
            reg.departmentId || reg.departmentName || reg.department
          )) ||
      reg.registrationId ||
      reg.id;

    const liveAlloc = allocByKey.get(resolvedTeamKey) || null;
    const lotName = String(liveAlloc?.lotName || reg.lotName || '').trim();
    const rawTeamName = String(reg.teamName || '').trim();
    const teamName = rawTeamName || lotName || reg.registrationId || 'Unnamed Team';
    const department = String(
      liveAlloc?.departmentName || reg.departmentName || reg.department || '—'
    ).trim();
    const college = String(liveAlloc?.collegeName || reg.collegeName || '—').trim();

    if (!teamsMap.has(resolvedTeamKey)) {
      teamsMap.set(resolvedTeamKey, {
        teamKey: resolvedTeamKey,
        registrationId: reg.registrationId || reg.id || '',
        teamName,
        lotName,
        dexusNumber: String(liveAlloc?.dexusNumber || reg.dexusNumber || '').trim(),
        department,
        college,
        registrationStatus: reg.registrationStatus || 'pending',
        paymentStatus: reg.paymentStatus || 'pending',
        participants: [],
        _seenParticipantKeys: new Set(),
      });
    }

    const bucket = teamsMap.get(resolvedTeamKey);
    const linkedStudents = studentsByRegId.get(reg.registrationId || reg.id) || [];
    const regMembers = Array.isArray(reg.members) ? reg.members : [];

    const addParticipant = ({ participantId, name, programme, phone, fallbackIndex }) => {
      const cleanName = String(name || '').trim();
      const cleanProg = sanitizeIndividualProgramme(programme || '');
      const cleanPhone = String(phone || '').trim();
      const dedupeKey =
        participantId ||
        `${cleanName.toLowerCase()}::${cleanPhone}` ||
        `idx::${fallbackIndex}`;

      if (!cleanName || bucket._seenParticipantKeys.has(dedupeKey)) return;
      bucket._seenParticipantKeys.add(dedupeKey);

      bucket.participants.push({
        participantId: participantId || dedupeKey,
        name: cleanName,
        programme: cleanProg || '',
      });
    };

    if (regMembers.length > 0) {
      regMembers.forEach((member, idx) => {
        const rawPid = member?.participantId ? String(member.participantId).trim() : '';
        let studentDoc = rawPid ? studentById.get(rawPid) || null : null;
        if (!studentDoc && !rawPid && linkedStudents[idx]) {
          studentDoc = linkedStudents[idx];
        }
        const pid = rawPid || studentDoc?.participantId || studentDoc?.id || '';
        const resolvedName = studentDoc?.name ?? member?.name ?? '';
        const resolvedProg =
          studentDoc?.individualProgramme ??
          member?.individualProgramme ??
          studentDoc?.programme ??
          member?.programme ??
          '';
        const resolvedPhone =
          studentDoc?.phone ?? studentDoc?.mobile ?? member?.phone ?? member?.mobile ?? '';

        addParticipant({
          participantId: pid,
          name: resolvedName,
          programme: resolvedProg,
          phone: resolvedPhone,
          fallbackIndex: idx,
        });
      });
    } else if (linkedStudents.length > 0) {
      linkedStudents.forEach((studentDoc, idx) => {
        addParticipant({
          participantId: studentDoc.participantId || studentDoc.id || '',
          name: studentDoc.name || '',
          programme: studentDoc.individualProgramme ?? studentDoc.programme ?? '',
          phone: studentDoc.phone || studentDoc.mobile || '',
          fallbackIndex: idx,
        });
      });
    }
  });

  const teams = Array.from(teamsMap.values())
    .map(({ _seenParticipantKeys, ...team }) => team)
    .sort((a, b) => {
      const collegeCmp = a.college.localeCompare(b.college);
      if (collegeCmp !== 0) return collegeCmp;
      return a.teamName.localeCompare(b.teamName);
    })
    .map((team, idx) => ({
      ...team,
      serialNo: idx + 1,
    }));

  const totalParticipants = teams.reduce((sum, t) => sum + t.participants.length, 0);

  return {
    teams,
    totalTeams: teams.length,
    totalParticipants,
  };
}

/**
 * Filters team rows by team name, lot name, participant name, college, or department.
 */
export function filterParticipantTeams(teams = [], query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return teams;

  return teams.filter((team) => {
    if (team.teamName?.toLowerCase().includes(q)) return true;
    if (team.lotName?.toLowerCase().includes(q)) return true;
    if (team.college?.toLowerCase().includes(q)) return true;
    if (team.department?.toLowerCase().includes(q)) return true;
    return (team.participants || []).some(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.programme?.toLowerCase().includes(q)
    );
  });
}

/**
 * Formats a participant's display line, preserving individual UG/PG programme if present.
 */
export function formatParticipantLine(participant) {
  if (!participant) return '';
  return participant.programme
    ? `${participant.name} (${participant.programme})`
    : participant.name;
}
