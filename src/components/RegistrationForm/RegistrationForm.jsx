import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Sparkles,
  Users,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Copy,
  Check,
  ShieldAlert,
  Lock,
  Calendar,
  MapPin,
  LayoutDashboard,
  LogOut,
  GraduationCap,
  Phone,
  Receipt,
  User,
  Clock,
  ArrowUpRight,
  Banknote,
  QrCode,
} from 'lucide-react';
import { ASSET_MANIFEST } from '../../assets/assetManifest';
import { useAuth } from '../../hooks/useAuth';
import { useEvents, usePaymentSettings } from '../../hooks/useEvents';
import {
  calculateRegistrationTotal,
  checkDepartmentConflictForCollege,
  createCustomDepartmentForCollege,
  fetchActiveColleges,
  fetchDepartmentsForCollege,
  fetchTeamParticipants,
} from '../../firebase/firestore';
import { submitSymposiumRegistration } from '../../services/registrationService';
import {
  formatMobile,
  isValidIndianMobile,
  validatePaymentStep,
  validateTeamMembersStep,
} from '../../utils/validators';
import { generateParticipantId, normalizeCollegeSlug } from '../../utils/idGenerator';
import {
  buildDepartmentDropdownOptions,
  findEquivalentDepartmentOption,
  getDefaultMemberProgramme,
  resolveDepartmentIdentity,
  sanitizeIndividualProgramme,
} from '../../utils/departmentEligibility';
import { stepSlide, scaleReveal } from '../../animations/variants';
import IdentityRevealModal from '../IdentityReveal/IdentityRevealModal';
import TeamIdentityCard from '../TeamIdentityCard/TeamIdentityCard';
import TeamAuthPanel from '../TeamAuthPanel/TeamAuthPanel';
import LotEmblem from '../LotEmblem/LotEmblem';
import SearchableSelect from '../common/SearchableSelect';
import EventModal from '../EventModal/EventModal';
import EventEnquirySection from '../EventDetails/EventEnquirySection';

const STEPS = [
  { id: 0, short: 'College', title: 'Institution & Department', icon: Building2 },
  { id: 1, short: 'Events', title: 'Select Events', icon: Sparkles },
  { id: 2, short: 'Members', title: 'Participant Details', icon: Users },
  { id: 3, short: 'Payment', title: 'Payment & Confirm', icon: CreditCard },
];

function createInitialMembersForEvent(ev, defaultProgramme = '') {
  const min = Math.max(1, Number(ev?.minMembers) || 1);
  return Array.from({ length: min }, () => ({
    participantId: generateParticipantId(),
    name: '',
    phone: '',
    individualProgramme: defaultProgramme,
    isReused: false,
  }));
}

export default function RegistrationForm({ preselectedEventId = null }) {
  const {
    user,
    teamIdentity,
    authLoading: globalAuthLoading,
    userRegistrations,
    refreshRegistrations,
    logout,
  } = useAuth();

  const { events, loading: eventsLoading, error: eventsError } = useEvents();
  const { settings: paymentSettings } = usePaymentSettings();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const [eventTypeFilter, setEventTypeFilter] = useState('All');

  // College & Department state
  const [activeColleges, setActiveColleges] = useState([]);
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [collegeLocation, setCollegeLocation] = useState('');
  const [collegeFocused, setCollegeFocused] = useState(false);

  const [collegeDepartments, setCollegeDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentName, setDepartmentName] = useState('');
  const [selectedDepartmentOption, setSelectedDepartmentOption] = useState(null);

  // Custom Department / Combination creator
  const [showCustomDeptCreator, setShowCustomDeptCreator] = useState(false);
  const [customDeptInput, setCustomDeptInput] = useState('');
  const [customDeptBusy, setCustomDeptBusy] = useState(false);
  const [customDeptError, setCustomDeptError] = useState('');
  const [customDeptExistingMatch, setCustomDeptExistingMatch] = useState(null);
  const [deptConflict, setDeptConflict] = useState(null);

  // Multi-event selection + per-event members state
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [eventTeams, setEventTeams] = useState({});
  const [savedParticipants, setSavedParticipants] = useState([]);

  const [paymentMode, setPaymentMode] = useState('online');
  const [transactionId, setTransactionId] = useState('');
  const [acceptedRules, setAcceptedRules] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitState, setSubmitState] = useState({
    loading: false,
    statusText: '',
    error: '',
  });
  const [completedRegistrations, setCompletedRegistrations] = useState(null);
  const [allocatedIdentity, setAllocatedIdentity] = useState(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState(null);

  const isTeamLocked = Boolean(teamIdentity?.teamKey);

  const matchedActiveCollege = useMemo(() => {
    if (selectedCollegeId) {
      const byId = activeColleges.find((c) => c.id === selectedCollegeId);
      if (byId) return byId;
    }
    const cleanTarget = collegeName.trim().toLowerCase();
    if (!cleanTarget) return null;
    return (
      activeColleges.find((c) => (c.name || '').trim().toLowerCase() === cleanTarget) || null
    );
  }, [activeColleges, selectedCollegeId, collegeName]);

  const resolvedCollegeId = useMemo(
    () => matchedActiveCollege?.id || selectedCollegeId || normalizeCollegeSlug(collegeName) || '',
    [matchedActiveCollege, selectedCollegeId, collegeName]
  );

  const collegeSuggestions = useMemo(() => {
    const q = collegeName.trim().toLowerCase();
    if (!q || isTeamLocked || !collegeFocused) return [];
    return activeColleges
      .filter((c) => {
        const name = (c.name || '').toLowerCase();
        const code = (c.code || '').toLowerCase();
        return (name.includes(q) || code.includes(q)) && name !== q;
      })
      .slice(0, 6);
  }, [activeColleges, collegeName, isTeamLocked, collegeFocused]);

  const departmentOptions = useMemo(
    () => buildDepartmentDropdownOptions({ collegeDepartments }),
    [collegeDepartments]
  );

  const deptIdentity = useMemo(
    () => resolveDepartmentIdentity(departmentName, selectedDepartmentOption || {}),
    [departmentName, selectedDepartmentOption]
  );

  const defaultIndividualProgramme = useMemo(
    () => getDefaultMemberProgramme(deptIdentity, departmentName),
    [deptIdentity, departmentName]
  );

  // Load active colleges once
  useEffect(() => {
    let active = true;
    fetchActiveColleges()
      .then((rows) => {
        if (active) setActiveColleges(rows);
      })
      .catch(() => {
        // Gracefully ignore when offline or unseeded
      });
    return () => {
      active = false;
    };
  }, []);

  // Load Firestore departments scoped to the selected/entered college
  useEffect(() => {
    const cId = resolvedCollegeId;
    const cName = collegeName.trim();
    if (!cId && !cName) {
      setCollegeDepartments([]);
      setDepartmentsLoading(false);
      return undefined;
    }

    let active = true;
    setDepartmentsLoading(true);
    const timer = setTimeout(() => {
      fetchDepartmentsForCollege({ collegeId: cId, collegeName: cName })
        .then((rows) => {
          if (active) setCollegeDepartments(rows);
        })
        .catch(() => {
          if (active) setCollegeDepartments([]);
        })
        .finally(() => {
          if (active) setDepartmentsLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [resolvedCollegeId, collegeName]);

  // Check UG/PG vs Combined mutual-exclusion conflict for the selected college + department
  useEffect(() => {
    if (
      !user ||
      isTeamLocked ||
      !resolvedCollegeId ||
      !departmentName.trim() ||
      showCustomDeptCreator
    ) {
      setDeptConflict(null);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(() => {
      checkDepartmentConflictForCollege({
        collegeId: resolvedCollegeId,
        collegeName,
        departmentName,
        departmentSelection: selectedDepartmentOption,
        userId: user.uid,
        collegeDepartments,
      })
        .then((res) => {
          if (active) {
            setDeptConflict(res?.hasConflict ? res : null);
          }
        })
        .catch(() => {
          if (active) setDeptConflict(null);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    user,
    isTeamLocked,
    resolvedCollegeId,
    collegeName,
    departmentName,
    selectedDepartmentOption,
    showCustomDeptCreator,
    collegeDepartments,
  ]);

  // Pre-fill & lock college & department when returning team account adds more events
  useEffect(() => {
    if (!user) {
      setStep(0);
      setErrors({});
      return;
    }
    if (teamIdentity?.teamKey) {
      if (teamIdentity.collegeId) setSelectedCollegeId(teamIdentity.collegeId);
      if (teamIdentity.collegeName) setCollegeName(teamIdentity.collegeName);
      if (teamIdentity.collegeLocation && !collegeLocation) {
        setCollegeLocation(teamIdentity.collegeLocation);
      }
      if (teamIdentity.departmentName) {
        setDepartmentName(teamIdentity.departmentName);
        const deptId = teamIdentity.departmentId || '';
        setSelectedDepartmentOption({
          value: deptId || teamIdentity.departmentName,
          label: teamIdentity.departmentName,
          departmentId: deptId,
          programmeId: teamIdentity.programmeId || '',
          programmeName: teamIdentity.programmeName || teamIdentity.departmentName,
          isCombinedTeam: Boolean(teamIdentity.isCombinedTeam),
          isSelfOnly: deptId.endsWith('-self'),
          isCustom: deptId.startsWith('custom-'),
          optionType: deptId.startsWith('custom-')
            ? 'custom'
            : deptId.endsWith('-self')
            ? 'self'
            : teamIdentity.isCombinedTeam
            ? 'combined'
            : 'standalone',
        });
      }
    }
  }, [user, teamIdentity, collegeLocation]);

  const activeRegisteredEventIds = useMemo(() => {
    return new Set(
      (userRegistrations || [])
        .filter((r) => r.registrationStatus !== 'cancelled')
        .map((r) => r.eventId)
    );
  }, [userRegistrations]);

  const remainingOpenEvents = useMemo(
    () =>
      events.filter(
        (ev) => ev.registrationOpen !== false && !activeRegisteredEventIds.has(ev.id)
      ),
    [events, activeRegisteredEventIds]
  );

  const hasInitializedEventsRef = useRef(false);
  const lastUserUidRef = useRef(null);
  const customDeptCardRef = useRef(null);
  const customDeptInputRef = useRef(null);

  // Reset event defaults & load saved team participants when switching accounts
  useEffect(() => {
    const uid = user?.uid || null;
    if (lastUserUidRef.current !== uid) {
      lastUserUidRef.current = uid;
      hasInitializedEventsRef.current = false;
      if (!uid) {
        setSelectedEvents([]);
        setEventTeams({});
        setSavedParticipants([]);
      }
    }
    if (!uid) return undefined;
    let active = true;
    fetchTeamParticipants(uid)
      .then((rows) => {
        if (active) setSavedParticipants(rows);
      })
      .catch(() => {
        if (active) setSavedParticipants([]);
      });
    return () => {
      active = false;
    };
  }, [user?.uid, userRegistrations]);

  // Ensure already-registered events never remain in selectedEvents
  useEffect(() => {
    if (activeRegisteredEventIds.size === 0) return;
    setSelectedEvents((prev) => {
      const next = prev.filter((ev) => !activeRegisteredEventIds.has(ev.id));
      return next.length === prev.length ? prev : next;
    });
  }, [activeRegisteredEventIds]);

  // Select all available events by default (or specific ?event=... if passed)
  useEffect(() => {
    if (globalAuthLoading || eventsLoading || events.length === 0) return;
    if (hasInitializedEventsRef.current) return;

    const available = remainingOpenEvents;
    if (available.length === 0) {
      hasInitializedEventsRef.current = true;
      return;
    }

    let initialList = available;
    if (preselectedEventId) {
      const target = available.find((ev) => ev.id === preselectedEventId);
      if (target) {
        initialList = [target];
      }
    }

    hasInitializedEventsRef.current = true;
    setSelectedEvents(initialList);
    setEventTeams((prev) => {
      const next = { ...prev };
      initialList.forEach((ev) => {
        if (!next[ev.id]) {
          next[ev.id] = {
            members: createInitialMembersForEvent(ev, defaultIndividualProgramme),
          };
        }
      });
      return next;
    });
  }, [
    preselectedEventId,
    events.length,
    eventsLoading,
    globalAuthLoading,
    remainingOpenEvents,
    defaultIndividualProgramme,
  ]);

  // Keep uncustomized / standalone member slots synced when Step 0 department changes
  useEffect(() => {
    setEventTeams((prev) => {
      let changed = false;
      const next = {};
      Object.entries(prev).forEach(([evId, teamData]) => {
        const updatedMembers = (teamData.members || []).map((m) => {
          const currentInd = sanitizeIndividualProgramme(
            m.individualProgramme ?? m.programme ?? ''
          );
          if (!deptIdentity.isCombinedTeam) {
            // Standalone: keep reused participant's existing valid programme if set, otherwise bind standalone programme
            const nextProg = (m.isReused && currentInd) ? currentInd : defaultIndividualProgramme;
            if (m.individualProgramme !== nextProg) {
              changed = true;
              return { ...m, individualProgramme: nextProg };
            }
            return m;
          }
          // Combined UG+PG: preserve valid selection belonging to this group; otherwise reset to default
          const belongsToGroup =
            currentInd && deptIdentity.combinedProgrammes.includes(currentInd);
          const nextProg = belongsToGroup ? currentInd : defaultIndividualProgramme;
          if (m.individualProgramme !== nextProg) {
            changed = true;
            return { ...m, individualProgramme: nextProg };
          }
          return m;
        });
        next[evId] = { ...teamData, members: updatedMembers };
      });
      return changed ? next : prev;
    });
  }, [deptIdentity.isCombinedTeam, deptIdentity.combinedProgrammes, defaultIndividualProgramme]);

  const filteredEvents = useMemo(() => {
    if (eventTypeFilter === 'Solo') return events.filter((e) => !e.teamBased);
    if (eventTypeFilter === 'Team') return events.filter((e) => Boolean(e.teamBased));
    return events;
  }, [events, eventTypeFilter]);

  const eventSummaries = useMemo(() => {
    return selectedEvents.map((ev) => {
      const teamData = eventTeams[ev.id] || {
        members: createInitialMembersForEvent(ev, defaultIndividualProgramme),
      };
      const subtotal = calculateRegistrationTotal({
        pricingModel: ev.pricingModel || 'per_person',
        unitFee: ev.registrationFee ?? 200,
        participantCount: teamData.members.length,
      });
      return {
        event: ev,
        members: teamData.members,
        subtotal,
      };
    });
  }, [selectedEvents, eventTeams, defaultIndividualProgramme]);

  const grandTotalAmount = useMemo(
    () => eventSummaries.reduce((sum, item) => sum + item.subtotal, 0),
    [eventSummaries]
  );

  // Build reusable roster from saved Firestore participants + completed current-form participants
  // Keyed strictly by stable participantId so identical names (e.g. two "Arun"s) stay distinct
  const reusableRoster = useMemo(() => {
    const byId = new Map();
    savedParticipants.forEach((p) => {
      if (!p?.participantId || !p?.name) return;
      const indProg = sanitizeIndividualProgramme(p.individualProgramme || p.programme || '');
      byId.set(p.participantId, {
        participantId: p.participantId,
        name: p.name.trim(),
        phone: formatMobile(p.phone || ''),
        individualProgramme: indProg,
        isSavedInDb: true,
      });
    });

    selectedEvents.forEach((ev) => {
      const members = eventTeams[ev.id]?.members || [];
      members.forEach((m) => {
        const cleanName = (m?.name || '').trim();
        const cleanPhone = formatMobile(m?.phone || '');
        const pid = m?.participantId;
        if (!pid || cleanName.length < 2 || !isValidIndianMobile(cleanPhone)) return;
        const indProg = sanitizeIndividualProgramme(m.individualProgramme ?? m.programme ?? '');
        const existing = byId.get(pid);
        if (!existing) {
          byId.set(pid, {
            participantId: pid,
            name: cleanName,
            phone: cleanPhone,
            individualProgramme: indProg,
            isSavedInDb: false,
          });
        } else if (!existing.individualProgramme && indProg) {
          byId.set(pid, { ...existing, individualProgramme: indProg });
        }
      });
    });

    return Array.from(byId.values());
  }, [savedParticipants, selectedEvents, eventTeams]);

  const handleToggleEvent = (ev) => {
    if (ev.registrationOpen === false || activeRegisteredEventIds.has(ev.id)) return;
    setErrors((prev) => ({ ...prev, events: undefined }));
    setSelectedEvents((prev) => {
      const exists = prev.some((item) => item.id === ev.id);
      if (exists) {
        return prev.filter((item) => item.id !== ev.id);
      }
      return [...prev, ev];
    });
    setEventTeams((prev) => {
      if (prev[ev.id]) return prev;
      return {
        ...prev,
        [ev.id]: {
          members: createInitialMembersForEvent(ev, defaultIndividualProgramme),
        },
      };
    });
  };

  const handleAddMember = (eventObj) => {
    const max = Math.max(1, Number(eventObj.maxMembers) || 1);
    setEventTeams((prev) => {
      const current = prev[eventObj.id] || {
        members: createInitialMembersForEvent(eventObj, defaultIndividualProgramme),
      };
      if (current.members.length >= max) return prev;
      return {
        ...prev,
        [eventObj.id]: {
          ...current,
          members: [
            ...current.members,
            {
              participantId: generateParticipantId(),
              name: '',
              phone: '',
              individualProgramme: defaultIndividualProgramme,
              isReused: false,
            },
          ],
        },
      };
    });
  };

  const handleRemoveMember = (eventObj, index) => {
    const min = Math.max(1, Number(eventObj.minMembers) || 1);
    setEventTeams((prev) => {
      const current = prev[eventObj.id];
      if (!current || current.members.length <= min) return prev;
      return {
        ...prev,
        [eventObj.id]: {
          ...current,
          members: current.members.filter((_, i) => i !== index),
        },
      };
    });
  };

  const handleReuseParticipant = (eventObj, participant) => {
    if (!eventObj || !participant) return;
    const max = Math.max(1, Number(eventObj.maxMembers) || 1);
    const preservedProg = sanitizeIndividualProgramme(
      participant.individualProgramme || participant.programme || ''
    );
    const resolvedProg =
      preservedProg || (!deptIdentity.isCombinedTeam ? defaultIndividualProgramme : '');

    setEventTeams((prev) => {
      const current = prev[eventObj.id] || {
        members: createInitialMembersForEvent(eventObj, defaultIndividualProgramme),
      };
      const alreadyInEvent = current.members.some(
        (m) =>
          m.participantId === participant.participantId ||
          (participant.phone && formatMobile(m.phone || '') === participant.phone)
      );
      if (alreadyInEvent) return prev;

      const emptyIdx = current.members.findIndex(
        (m) => !(m.name || '').trim() && !(m.phone || '').trim()
      );
      const reusedEntry = {
        participantId: participant.participantId,
        name: participant.name,
        phone: participant.phone,
        individualProgramme: resolvedProg,
        isReused: true,
      };

      let nextMembers;
      if (emptyIdx !== -1) {
        nextMembers = current.members.map((m, idx) => (idx === emptyIdx ? reusedEntry : m));
      } else if (current.members.length < max) {
        nextMembers = [...current.members, reusedEntry];
      } else {
        return prev;
      }

      return {
        ...prev,
        [eventObj.id]: {
          ...current,
          members: nextMembers,
        },
      };
    });

    setErrors((prev) => {
      const next = { ...(prev.eventTeamErrors || {}) };
      if (next[eventObj.id]) {
        next[eventObj.id] = { ...next[eventObj.id], memberErrors: undefined, membersCount: undefined };
      }
      return { ...prev, eventTeamErrors: next };
    });
  };

  const handleUnlinkReusedMember = (eventId, index) => {
    setEventTeams((prev) => {
      const current = prev[eventId];
      if (!current) return prev;
      return {
        ...prev,
        [eventId]: {
          ...current,
          members: current.members.map((m, idx) =>
            idx === index
              ? {
                  participantId: generateParticipantId(),
                  name: '',
                  phone: '',
                  individualProgramme: defaultIndividualProgramme,
                  isReused: false,
                }
              : m
          ),
        },
      };
    });
  };

  const handleMemberChange = (eventId, index, field, value) => {
    setEventTeams((prev) => {
      const current = prev[eventId] || {
        members: [
          {
            participantId: generateParticipantId(),
            name: '',
            phone: '',
            individualProgramme: defaultIndividualProgramme,
            isReused: false,
          },
        ],
      };
      const targetMember = current.members[index];
      const targetPid = targetMember?.participantId || generateParticipantId();
      const nextFieldVal = field === 'phone' ? formatMobile(value) : value;

      const updatedMembers = current.members.map((m, i) =>
        i === index
          ? {
              ...m,
              participantId: m.participantId || targetPid,
              [field]: nextFieldVal,
            }
          : m
      );

      // Keep the same participant's individualProgramme consistent across multiple events
      if (field === 'individualProgramme' && targetPid) {
        const nextState = { ...prev, [eventId]: { ...current, members: updatedMembers } };
        Object.keys(nextState).forEach((otherEvId) => {
          if (otherEvId === eventId) return;
          const otherMembers = nextState[otherEvId]?.members || [];
          let touched = false;
          const synced = otherMembers.map((m) => {
            if (m.participantId === targetPid && m.individualProgramme !== nextFieldVal) {
              touched = true;
              return { ...m, individualProgramme: nextFieldVal };
            }
            return m;
          });
          if (touched) {
            nextState[otherEvId] = { ...nextState[otherEvId], members: synced };
          }
        });
        return nextState;
      }

      return {
        ...prev,
        [eventId]: { ...current, members: updatedMembers },
      };
    });
    setErrors((prev) => {
      const next = { ...(prev.eventTeamErrors || {}) };
      if (next[eventId]) {
        next[eventId] = { ...next[eventId], memberErrors: undefined, membersCount: undefined };
      }
      return { ...prev, eventTeamErrors: next };
    });
  };

  const handleCopyMembersFrom = (targetEventObj, sourceEventId) => {
    const source = eventTeams[sourceEventId];
    if (!source) return;
    const min = Math.max(1, Number(targetEventObj.minMembers) || 1);
    const max = Math.max(min, Number(targetEventObj.maxMembers) || 1);
    const copied = source.members.slice(0, max).map((m) => ({
      ...m,
      participantId: m.participantId || generateParticipantId(),
      individualProgramme:
        sanitizeIndividualProgramme(m.individualProgramme ?? m.programme ?? '') ||
        defaultIndividualProgramme,
      isReused: Boolean((m.name || '').trim() && isValidIndianMobile(m.phone || '')),
    }));
    while (copied.length < min) {
      copied.push({
        participantId: generateParticipantId(),
        name: '',
        phone: '',
        individualProgramme: defaultIndividualProgramme,
        isReused: false,
      });
    }
    setEventTeams((prev) => ({
      ...prev,
      [targetEventObj.id]: {
        members: copied,
      },
    }));
  };

  const handleCopyUpi = () => {
    if (!paymentSettings.upiId) return;
    navigator.clipboard?.writeText(paymentSettings.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSelectCollegeSuggestion = (college) => {
    if (isTeamLocked || !college) return;
    setSelectedCollegeId(college.id);
    setCollegeName(college.name || '');
    if (college.location && !collegeLocation.trim()) {
      setCollegeLocation(college.location);
    }
    if (selectedDepartmentOption?.isCustom || selectedDepartmentOption?.optionType === 'college') {
      setDepartmentName('');
      setSelectedDepartmentOption(null);
    }
    setShowCustomDeptCreator(false);
    setCustomDeptError('');
    setCustomDeptExistingMatch(null);
    setCollegeFocused(false);
    setErrors((prev) => ({ ...prev, college: undefined }));
  };

  const handleSelectDepartmentOption = (option) => {
    if (isTeamLocked || !option) return;
    setSelectedDepartmentOption(option);
    setDepartmentName(option.label);
    setShowCustomDeptCreator(false);
    setCustomDeptError('');
    setCustomDeptExistingMatch(null);
    setErrors((prev) => ({ ...prev, department: undefined }));
  };

  const handleCreateCustomDepartment = async () => {
    if (isTeamLocked || !user) return;
    setCustomDeptError('');
    setCustomDeptExistingMatch(null);

    if (collegeName.trim().length < 3) {
      setCustomDeptError('Please enter your college name above before adding a new department.');
      setErrors((prev) => ({
        ...prev,
        college: 'Please enter your college name (at least 3 characters).',
      }));
      return;
    }

    const raw = customDeptInput.trim();
    if (raw.length < 2) {
      setCustomDeptError('Please enter a valid department or programme combination name.');
      return;
    }

    const localMatch = findEquivalentDepartmentOption(
      raw,
      departmentOptions,
      collegeDepartments
    );
    if (localMatch) {
      setCustomDeptError(
        `"${localMatch.label || localMatch.name}" already exists for this college.`
      );
      setCustomDeptExistingMatch(localMatch);
      return;
    }

    setCustomDeptBusy(true);
    try {
      const createdDoc = await createCustomDepartmentForCollege({
        collegeId: resolvedCollegeId,
        collegeName: collegeName.trim(),
        departmentName: raw,
        userId: user.uid,
        existingOptions: departmentOptions,
      });

      setCollegeDepartments((prev) => [...prev, createdDoc]);
      const createdOption = {
        value: createdDoc.id,
        label: createdDoc.name,
        categoryGroup: createdDoc.isCombinedTeam
          ? 'Added Combined UG & PG Teams'
          : 'Custom Departments',
        optionType: 'custom',
        departmentId: createdDoc.departmentId,
        programmeId: createdDoc.departmentId,
        programmeName: createdDoc.name,
        isCombinedTeam: Boolean(createdDoc.isCombinedTeam),
        isSelfOnly: Boolean(createdDoc.isSelfOnly),
        isCustom: true,
        combinedProgrammes: Array.isArray(createdDoc.combinedProgrammes)
          ? createdDoc.combinedProgrammes
          : [],
      };

      setSelectedDepartmentOption(createdOption);
      setDepartmentName(createdOption.label);
      setCustomDeptInput('');
      setShowCustomDeptCreator(false);
      setErrors((prev) => ({ ...prev, department: undefined }));
    } catch (err) {
      if (err?.existingOption) {
        setCustomDeptExistingMatch(err.existingOption);
      }
      setCustomDeptError(
        err?.message || 'Could not save the new department. Please try again.'
      );
    } finally {
      setCustomDeptBusy(false);
    }
  };

  const validateStep = (currentStep) => {
    const nextErrors = {};
    if (currentStep === 0) {
      if (!user) {
        nextErrors.auth = 'Please create or sign in to your team account to continue.';
      }
      if (collegeName.trim().length < 3) {
        nextErrors.college = 'Please enter your college name (at least 3 characters).';
      }
      if (departmentName.trim().length < 2) {
        nextErrors.department = showCustomDeptCreator
          ? 'Submit your new department / combination or select an option from the dropdown.'
          : 'Please select your department or programme combination.';
      } else if (deptConflict?.message) {
        nextErrors.department = deptConflict.message;
      }
    }
    if (currentStep === 1 && selectedEvents.length === 0) {
      nextErrors.events = 'Select at least one event to continue.';
    }
    if (currentStep === 2) {
      const eventTeamErrors = {};
      selectedEvents.forEach((ev) => {
        const teamData = eventTeams[ev.id] || { members: [] };
        const err = validateTeamMembersStep({
          members: teamData.members,
          event: ev,
          isCombinedTeam: deptIdentity.isCombinedTeam,
          combinedProgrammes: deptIdentity.combinedProgrammes,
        });
        if (Object.keys(err).length > 0) {
          eventTeamErrors[ev.id] = err;
        }
      });
      if (Object.keys(eventTeamErrors).length > 0) {
        nextErrors.eventTeamErrors = eventTeamErrors;
      }
    }
    if (currentStep === 3) {
      const payErrs = validatePaymentStep({ paymentMode, transactionId });
      Object.assign(nextErrors, payErrs);
      if (!acceptedRules) {
        nextErrors.acceptedRules =
          'Please confirm that all details are accurate and accept the symposium rules.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goToStep = (targetStep) => {
    if (targetStep === step) return;
    setDirection(targetStep > step ? 1 : -1);
    setErrors({});
    setStep(targetStep);
  };

  const handleNext = async () => {
    if (!validateStep(step)) return;
    if (step === 0 && user && !isTeamLocked && resolvedCollegeId && departmentName.trim()) {
      try {
        const res = await checkDepartmentConflictForCollege({
          collegeId: resolvedCollegeId,
          collegeName,
          departmentName,
          departmentSelection: selectedDepartmentOption,
          userId: user.uid,
          collegeDepartments,
        });
        if (res?.hasConflict) {
          setDeptConflict(res);
          setErrors((prev) => ({ ...prev, department: res.message }));
          return;
        }
        setDeptConflict(null);
      } catch {
        // Authoritative conflict enforcement also runs at submission time
      }
    }
    goToStep(Math.min(STEPS.length - 1, step + 1));
  };

  const handleBack = () => {
    goToStep(Math.max(0, step - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitState.loading) return;
    if (!validateStep(3)) return;

    setSubmitState({
      loading: true,
      statusText: 'Submitting registrations to Firestore...',
      error: '',
    });

    try {
      const { registrations: records, allocation } = await submitSymposiumRegistration(
        {
          collegeId: resolvedCollegeId,
          collegeName: collegeName.trim(),
          collegeLocation: collegeLocation.trim(),
          departmentName: departmentName.trim(),
          departmentSelection: selectedDepartmentOption,
          eventEntries: eventSummaries.map((s) => ({
            event: s.event,
            members: s.members,
          })),
          paymentMode,
          transactionId: paymentMode === 'offline' ? (transactionId.trim() || null) : transactionId.trim(),
        },
        {
          onStatus: (statusText) => setSubmitState((prev) => ({ ...prev, statusText })),
        }
      );

      await refreshRegistrations(user.uid);
      setAllocatedIdentity(allocation);
      setCompletedRegistrations(records);
      setSubmitState({ loading: false, statusText: '', error: '' });

      if (allocation) {
        const seenKey = user?.uid && allocation?.allocationId
          ? `dexus_reveal_seen_${user.uid}_${allocation.allocationId}`
          : null;
        let alreadySeen = false;
        try {
          alreadySeen = Boolean(seenKey && localStorage.getItem(seenKey));
          if (seenKey) localStorage.setItem(seenKey, 'true');
        } catch {
          // Ignore storage restrictions
        }
        if (allocation.newlyAllocated || !alreadySeen) {
          setRevealOpen(true);
        }
      }
    } catch (err) {
      setSubmitState({
        loading: false,
        statusText: '',
        error: err.message || 'Could not save your registration. Please try again.',
      });
    }
  };

  const handleRegisterRemaining = () => {
    hasInitializedEventsRef.current = false;
    setCompletedRegistrations(null);
    setSelectedEvents(remainingOpenEvents);
    setEventTeams((prev) => {
      const next = { ...prev };
      remainingOpenEvents.forEach((ev) => {
        if (!next[ev.id]) {
          next[ev.id] = {
            members: createInitialMembersForEvent(ev, defaultIndividualProgramme),
          };
        }
      });
      return next;
    });
    hasInitializedEventsRef.current = true;
    setPaymentMode('online');
    setTransactionId('');
    setAcceptedRules(false);
    setErrors({});
    goToStep(1);
  };

  // Animated success screen
  if (completedRegistrations) {
    const batchTotal = completedRegistrations.reduce(
      (sum, r) => sum + Number(r.totalAmount ?? r.registrationFee ?? 0),
      0
    );

    return (
      <motion.div
        variants={scaleReveal}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-3xl py-6 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.3)]"
        >
          <CheckCircle2 className="h-9 w-9" />
        </motion.div>

        <h2 className="mt-5 font-display text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
          {completedRegistrations.length} Event Registration{completedRegistrations.length > 1 ? 's' : ''} Submitted!
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {completedRegistrations[0]?.paymentMode === 'offline' ? (
            <>
              Recorded as <strong className="text-cyan-700 dark:text-cyan-300">Offline Payment</strong>
              {completedRegistrations[0]?.transactionId ? (
                <>
                  {' '}
                  (Ref:{' '}
                  <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                    {completedRegistrations[0].transactionId}
                  </span>
                  )
                </>
              ) : null}
            </>
          ) : (
            <>
              Recorded under Transaction ID{' '}
              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                {completedRegistrations[0]?.transactionId}
              </span>
            </>
          )}
          . Payment status is <strong className="text-amber-800 dark:text-amber-300">Pending</strong> until verified by an organizer.
        </p>

        {allocatedIdentity && (
          <div className="mt-6 text-left">
            <TeamIdentityCard
              allocation={allocatedIdentity}
              compact
              onReplayReveal={() => setRevealOpen(true)}
            />
          </div>
        )}

        <IdentityRevealModal
          open={revealOpen}
          allocation={allocatedIdentity}
          mode="full"
          ctaLabel="Enter My Dashboard"
          onComplete={() => {
            setRevealOpen(false);
            requestAnimationFrame(() => {
              navigate('/dashboard');
            });
          }}
          onClose={() => setRevealOpen(false)}
        />

        <div className="mt-6 space-y-3 text-left">
          {completedRegistrations.map((reg) => (
            <div
              key={reg.registrationId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/25 bg-white/95 dark:bg-[#070E23]/80 p-4"
            >
              <div>
                <span className="font-mono text-xs font-bold text-cyan-700 dark:text-[#40F0FF]">
                  {reg.registrationId}
                </span>
                <div className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {reg.eventName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {reg.participantCount} participant(s) · ₹{reg.totalAmount}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <Lock className="h-3 w-3" />
                Team Locked
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-5 py-3 text-sm">
          <span className="font-semibold text-emerald-700 dark:text-emerald-200">Total Amount Submitted</span>
          <span className="font-display text-xl font-black text-emerald-700 dark:text-emerald-300">₹{batchTotal}</span>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Link
            to="/dashboard"
            className="dexus-shimmer-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 py-3 text-sm font-bold text-white dark:bg-white dark:text-[#06070B] transition hover:bg-cyan-50 sm:w-auto"
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>My Pass Dashboard</span>
          </Link>
          {remainingOpenEvents.length > 0 && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleRegisterRemaining}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:border-white/30 hover:text-slate-950 dark:hover:text-white sm:w-auto"
            >
              <Plus className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
              <span>Add More Events ({remainingOpenEvents.length} left)</span>
            </motion.button>
          )}
        </div>
      </motion.div>
    );
  }

  // Gate 1: Auth Session Check (prevents login flash during persistence restore)
  if (globalAuthLoading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center gap-3 py-14 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-700 dark:text-cyan-300" />
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          Checking Team Session...
        </p>
      </div>
    );
  }

  // Gate 2: Dedicated Team Email & Password Authentication (Unauthenticated Users)
  if (!user) {
    return (
      <TeamAuthPanel
        defaultMode="register"
        stepLabel="Team Account Access"
        registerHeading="Create Team Account"
        loginHeading="Existing Team Sign In"
        subheading="Register a new shared account for your College & Department squad, or switch to Team Sign In if your college team already created an account."
      />
    );
  }

  // Gate 3: Already registered for all available open events — hide the entire registration section
  const hasRegisteredAllEvents = Boolean(
    !eventsLoading &&
      events.length > 0 &&
      activeRegisteredEventIds.size > 0 &&
      remainingOpenEvents.length === 0
  );

  const activeRegsList = (userRegistrations || []).filter(
    (r) => r.registrationStatus !== 'cancelled'
  );

  return (
    <div className="mx-auto max-w-4xl py-1 sm:py-2">
      {/* Compact Authenticated Shared Team Account Bar */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <LotEmblem
              lot={teamIdentity?.lotId || teamIdentity?.lotName || null}
              size={44}
              className="h-11 w-11 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  {teamIdentity?.collegeName
                    ? `${teamIdentity.collegeName} · ${teamIdentity.departmentName}`
                    : 'Shared Team Account'}
                </span>
                {teamIdentity?.lotName && (
                  <span className="rounded-full border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-200">
                    Team Name: {teamIdentity.lotName}
                  </span>
                )}
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Team Signed In
                </span>
              </div>
              <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-300 sm:text-xs">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200 sm:w-auto"
          >
            <LogOut className="h-3.5 w-3.5" />
            Switch Team Account
          </button>
        </div>

        {!hasRegisteredAllEvents && userRegistrations.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Your team has {userRegistrations.length} existing registration{userRegistrations.length > 1 ? 's' : ''}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {remainingOpenEvents.length} more event(s) available to add for this team.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#06070B] px-4 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300 transition hover:bg-cyan-400/15 sm:w-auto"
            >
              <LayoutDashboard className="h-4 w-4" />
              Team Dashboard
            </Link>
          </div>
        )}
      </div>

      {hasRegisteredAllEvents ? (
        <motion.div
          variants={scaleReveal}
          initial="hidden"
          animate="visible"
          className="space-y-6 rounded-2xl border border-cyan-400/30 bg-white/95 dark:bg-[#070E23]/80 p-5 text-center sm:p-8 lg:p-10"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.25)]">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div className="mx-auto max-w-xl space-y-2.5">
            <h3 className="font-display text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              You&apos;re in for every event!
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              Your team is registered for all events. You can provide the required participant details when managing each individual event.
            </p>
          </div>

          {/* Registered Events Summary */}
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#06070B]/80 p-4 text-left sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] dark:border-white/[0.08] pb-2.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                Registered Events Summary ({activeRegsList.length})
              </span>
              {teamIdentity?.lotName && (
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Team Name: {teamIdentity.lotName}
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {activeRegsList.map((reg) => (
                <div
                  key={reg.registrationId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-100/80 dark:bg-white/[0.03] px-3 py-2 text-xs"
                >
                  <span className="min-w-0 truncate font-semibold text-slate-900 dark:text-white">
                    {reg.eventName}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                    {reg.participantCount || reg.members?.length || 1}p
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
            <Link
              to="/dashboard"
              className="dexus-shimmer-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0B1220] px-7 py-3 text-sm font-bold text-white dark:bg-white dark:text-[#06070B] transition hover:bg-cyan-50"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Open My Pass Dashboard</span>
            </Link>
          </div>
        </motion.div>
      ) : (
        <>

      {/* Responsive Mobile-First Step Progress Header */}
      <div className="mb-7 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/70 p-4 sm:mb-8 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="min-w-0 truncate font-mono font-semibold uppercase tracking-[0.06em] text-cyan-700 dark:text-cyan-300 sm:tracking-[0.12em]">
            Step {step + 1} of {STEPS.length} — {STEPS[step].title}
          </span>
          <span className="shrink-0 font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {Math.round(((step + 1) / STEPS.length) * 100)}%
          </span>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"
            initial={false}
            animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:flex sm:items-center sm:justify-between sm:gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = s.id === step;
            const completed = s.id < step;
            const canClick = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!canClick}
                onClick={() => canClick && goToStep(s.id)}
                className={`relative flex min-h-[42px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition sm:flex-1 sm:flex-row sm:gap-2 sm:px-3 sm:text-xs ${
                  active
                    ? 'border border-cyan-400/40 bg-cyan-400/10 text-slate-900 dark:text-white'
                    : completed
                    ? 'border border-emerald-400/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400/50'
                    : 'border border-slate-900/[0.08] dark:border-white/[0.06] bg-slate-100/80 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-cyan-700 dark:text-cyan-300' : ''}`} />
                <span className="truncate">{s.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <form onSubmit={handleSubmit} noValidate>
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={stepSlide}
            initial="enter"
            animate="center"
            exit="exit"
            className="min-h-[260px]"
          >
            {/* STEP 1 (FORM): INSTITUTION & DEPARTMENT DETAILS */}
            {step === 0 && (
              <div className="space-y-6 py-1">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white sm:text-2xl">
                    College &amp; Department Details
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                    {isTeamLocked ? (
                      <>
                        Your shared team account (<span className="break-all font-mono text-cyan-700 dark:text-cyan-300">{user.email}</span>) is bound to{' '}
                        <strong className="text-slate-900 dark:text-white">{teamIdentity.collegeName}</strong> ({teamIdentity.departmentName}).
                      </>
                    ) : (
                      <>
                        Enter your institution and department. Your team email (<span className="break-all font-mono text-cyan-700 dark:text-cyan-300">{user.email}</span>) will be bound to this college-department team.
                      </>
                    )}
                  </p>
                </div>

                {/* College Selection Group */}
                <div className="space-y-4 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.09] bg-slate-50/95 dark:bg-[#06070B]/70 p-4 sm:p-5">
                  <div className="border-b border-slate-900/[0.08] dark:border-white/[0.07] pb-2.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      College Selection
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="relative min-w-0 sm:col-span-2">
                      <label className="dexus-label" htmlFor="college-name-input">
                        College / Institution Name <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                        <input
                          id="college-name-input"
                          type="text"
                          value={collegeName}
                          readOnly={isTeamLocked}
                          autoComplete="organization"
                          onFocus={() => setCollegeFocused(true)}
                          onBlur={() => setTimeout(() => setCollegeFocused(false), 160)}
                          onChange={(e) => {
                            if (isTeamLocked) return;
                            const nextVal = e.target.value;
                            setCollegeName(nextVal);
                            setSelectedCollegeId('');
                            if (
                              selectedDepartmentOption?.isCustom ||
                              selectedDepartmentOption?.optionType === 'college'
                            ) {
                              setDepartmentName('');
                              setSelectedDepartmentOption(null);
                            }
                            setShowCustomDeptCreator(false);
                            setCustomDeptError('');
                            setCustomDeptExistingMatch(null);
                            setErrors((prev) => ({ ...prev, college: undefined }));
                          }}
                          placeholder="e.g., Ayya Nadar Janaki Ammal College, Sivakasi"
                          className={`dexus-input pl-11 ${isTeamLocked ? 'cursor-not-allowed opacity-75' : ''}`}
                        />
                      </div>

                      {collegeSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-40 max-h-56 overflow-y-auto rounded-xl border border-slate-300/80 dark:border-white/15 bg-[#090B14] p-1.5 shadow-2xl">
                          {collegeSuggestions.map((college) => (
                            <button
                              key={college.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectCollegeSuggestion(college);
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 transition hover:bg-cyan-400/15 hover:text-slate-950 dark:hover:text-white sm:text-sm"
                            >
                              <span className="min-w-0 flex-1 break-words font-medium">
                                {college.name}
                              </span>
                              {college.location && (
                                <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                                  {college.location}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                      {errors.college && (
                        <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.college}</p>
                      )}
                    </div>

                    <div className="min-w-0 sm:col-span-2">
                      <label className="dexus-label" htmlFor="college-location-input">
                        City / Location (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                        <input
                          id="college-location-input"
                          type="text"
                          value={collegeLocation}
                          onChange={(e) => setCollegeLocation(e.target.value)}
                          placeholder="e.g., Sivakasi, Tamil Nadu"
                          className="dexus-input pl-11"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Department Selection Group */}
                <div className="space-y-4 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.09] bg-slate-50/95 dark:bg-[#06070B]/70 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] dark:border-white/[0.07] pb-2.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      Department / Programme Selection
                    </span>
                    {!isTeamLocked && collegeDepartments.length > 0 && (
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {collegeDepartments.length} college record{collegeDepartments.length === 1 ? '' : 's'} loaded
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label className="dexus-label" htmlFor="department-name-select">
                      Department / Programme Combination <span className="text-rose-400">*</span>
                    </label>

                    <SearchableSelect
                      id="department-name-select"
                      value={selectedDepartmentOption?.value || departmentName}
                      selectedLabel={departmentName}
                      options={departmentOptions}
                      onSelect={handleSelectDepartmentOption}
                      placeholder="Select department or programme combination..."
                      searchPlaceholder="Search (e.g., B.Sc CS, B.Sc CS - Self, MCA)..."
                      disabled={isTeamLocked}
                      error={Boolean(errors.department)}
                      loading={departmentsLoading}
                      icon={GraduationCap}
                      footerActionLabel={
                        !isTeamLocked ? 'Other – Create New Department / Combination' : ''
                      }
                      footerActionActive={showCustomDeptCreator}
                      onFooterAction={() => {
                        setShowCustomDeptCreator(true);
                        setCustomDeptError('');
                        setCustomDeptExistingMatch(null);
                        setTimeout(() => {
                          customDeptCardRef.current?.scrollIntoView({
                            block: 'center',
                            behavior: 'smooth',
                          });
                          customDeptInputRef.current?.focus({ preventScroll: true });
                        }, 80);
                      }}
                    />

                    {errors.department && (
                      <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">{errors.department}</p>
                    )}

                    {/* Inline Creator for "Other – Create New Department / Combination" */}
                    <AnimatePresence>
                      {!isTeamLocked && showCustomDeptCreator && (
                        <motion.div
                          ref={customDeptCardRef}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="mt-3 scroll-mb-24 space-y-3 rounded-xl border border-cyan-400/35 bg-white/95 dark:bg-[#090D18]/90 p-3.5 sm:p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                                Add New Department / Combination
                              </h4>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                Saved permanently for <strong className="text-slate-900 dark:text-white">{collegeName.trim() || 'your college'}</strong> so teammates and future logins can select it cleanly.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setShowCustomDeptCreator(false);
                                setCustomDeptError('');
                                setCustomDeptExistingMatch(null);
                              }}
                              className="rounded-lg border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="flex flex-col gap-2.5 sm:flex-row">
                            <input
                              ref={customDeptInputRef}
                              type="text"
                              value={customDeptInput}
                              onFocus={() => {
                                setTimeout(() => {
                                  customDeptCardRef.current?.scrollIntoView({
                                    block: 'center',
                                    behavior: 'smooth',
                                  });
                                }, 180);
                              }}
                              onChange={(e) => {
                                setCustomDeptInput(e.target.value);
                                setCustomDeptError('');
                                setCustomDeptExistingMatch(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCreateCustomDepartment();
                                }
                              }}
                              placeholder="e.g., B.Sc AI & ML or M.Sc Cyber Security"
                              disabled={customDeptBusy}
                              className="dexus-input min-h-[44px] flex-1"
                            />
                            <button
                              type="button"
                              disabled={customDeptBusy}
                              onClick={handleCreateCustomDepartment}
                              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#8B5CF6] px-4 py-2 text-xs font-bold text-[#04060D] transition hover:brightness-110 disabled:opacity-60 sm:text-sm"
                            >
                              {customDeptBusy ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  Saving...
                                </>
                              ) : (
                                <>
                                  <Plus className="h-4 w-4" />
                                  Save &amp; Select
                                </>
                              )}
                            </button>
                          </div>

                          {customDeptError && (
                            <div className="space-y-2 rounded-lg border border-rose-400/35 bg-rose-500/10 p-2.5 text-xs text-rose-700 dark:text-rose-200">
                              <p>{customDeptError}</p>
                              {customDeptExistingMatch && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const normalizedExisting = {
                                      value:
                                        customDeptExistingMatch.value ||
                                        customDeptExistingMatch.id ||
                                        customDeptExistingMatch.label ||
                                        customDeptExistingMatch.name,
                                      label:
                                        customDeptExistingMatch.label ||
                                        customDeptExistingMatch.name,
                                      departmentId:
                                        customDeptExistingMatch.departmentId || '',
                                      programmeId:
                                        customDeptExistingMatch.programmeId || '',
                                      programmeName:
                                        customDeptExistingMatch.programmeName ||
                                        customDeptExistingMatch.label ||
                                        customDeptExistingMatch.name,
                                      isCombinedTeam: Boolean(
                                        customDeptExistingMatch.isCombinedTeam
                                      ),
                                      isSelfOnly: Boolean(customDeptExistingMatch.isSelfOnly),
                                      isCustom: Boolean(customDeptExistingMatch.isCustom),
                                      optionType:
                                        customDeptExistingMatch.optionType ||
                                        (customDeptExistingMatch.isCustom ? 'custom' : 'college'),
                                      combinedProgrammes:
                                        customDeptExistingMatch.combinedProgrammes || [],
                                    };
                                    handleSelectDepartmentOption(normalizedExisting);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-200 hover:bg-cyan-400/25"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Use &ldquo;{customDeptExistingMatch.label || customDeptExistingMatch.name}&rdquo;
                                </button>
                              )}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {deptIdentity.isCombinedTeam && (
                      <div className="mt-3 rounded-xl border border-cyan-400/35 bg-cyan-400/[0.08] p-3.5 text-xs leading-relaxed text-cyan-100">
                        <strong className="font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                          Combined UG + PG Eligibility:
                        </strong>{' '}
                        <strong>{deptIdentity.combinedProgrammes.join(' & ')}</strong> students from the same college participate together as{' '}
                        <strong>{deptIdentity.departmentName}</strong> — sharing one team account, My Pass dashboard, and official Team Name.
                      </div>
                    )}

                    {deptIdentity.isSelfOnly && (
                      <div className="mt-3 rounded-xl border border-amber-400/35 bg-amber-400/[0.08] p-3.5 text-xs leading-relaxed text-amber-800 dark:text-amber-100">
                        <strong className="font-mono uppercase tracking-wider text-amber-800 dark:text-amber-300">
                          Standalone Self Participation:
                        </strong>{' '}
                        <strong>{deptIdentity.departmentName}</strong> registers as an independent team with its own dedicated Team Name, separate from any combined UG + PG team at your college.
                      </div>
                    )}

                    {deptIdentity.isCustom && (
                      <div className="mt-3 rounded-xl border border-fuchsia-400/35 bg-fuchsia-400/[0.08] p-3.5 text-xs leading-relaxed text-fuchsia-100">
                        <strong className="font-mono uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                          Dedicated Department Team:
                        </strong>{' '}
                        <strong>{deptIdentity.departmentName}</strong> uses its own dedicated college-department team account and official Team Name.
                      </div>
                    )}

                    {!deptIdentity.isCombinedTeam &&
                      !deptIdentity.isSelfOnly &&
                      !deptIdentity.isCustom &&
                      deptIdentity.parentGroupId &&
                      !deptConflict && (
                        <div className="mt-3 rounded-xl border border-sky-400/30 bg-sky-400/[0.07] p-3.5 text-xs leading-relaxed text-sky-100">
                          <strong className="font-mono uppercase tracking-wider text-sky-300">
                            Standalone Programme Team:
                          </strong>{' '}
                          <strong>{deptIdentity.departmentName}</strong> registers as its own team with a dedicated Team Name — the counterpart UG/PG programme can register separately. (To compete together as a single UG + PG squad, select{' '}
                          <strong>{deptIdentity.parentGroupName}</strong> instead.)
                        </div>
                      )}

                    {deptConflict?.message && (
                      <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-400/45 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-700 dark:text-rose-100">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        <div>
                          <strong className="font-mono uppercase tracking-wider text-rose-700 dark:text-rose-300">
                            Registration Conflict Detected:
                          </strong>{' '}
                          {deptConflict.message}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: MULTI-EVENT SELECTION */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-300/80 dark:border-white/10 pb-4 lg:flex-row lg:items-end">
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                      Select Your Symposium Events
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                      All available events are selected by default. Tap any card to deselect events you do not wish to enter.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {remainingOpenEvents.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setErrors((prev) => ({ ...prev, events: undefined }));
                          if (selectedEvents.length >= remainingOpenEvents.length) {
                            setSelectedEvents([]);
                          } else {
                            setSelectedEvents(remainingOpenEvents);
                            setEventTeams((prev) => {
                              const next = { ...prev };
                              remainingOpenEvents.forEach((ev) => {
                                if (!next[ev.id]) {
                                  next[ev.id] = {
                                    members: createInitialMembersForEvent(
                                      ev,
                                      defaultIndividualProgramme
                                    ),
                                  };
                                }
                              });
                              return next;
                            });
                          }
                        }}
                        className="inline-flex min-h-[40px] items-center rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.05] px-4 py-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 transition hover:border-cyan-400/40 hover:text-cyan-200"
                      >
                        {selectedEvents.length >= remainingOpenEvents.length ? 'Deselect All' : 'Select All'}
                      </button>
                    )}
                    <span className="inline-flex min-h-[40px] items-center rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1.5 font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                      {selectedEvents.length} Selected{selectedEvents.length > 0 ? ` · ₹${grandTotalAmount}` : ''}
                    </span>
                    <div
                      className="grid w-full grid-cols-3 gap-1 rounded-full border border-slate-300/80 dark:border-white/10 bg-[#06070B] p-1 text-xs font-semibold sm:inline-flex sm:w-auto"
                      role="group"
                      aria-label="Filter registration events by Solo or Team"
                    >
                      {[
                        { key: 'All', label: 'All' },
                        { key: 'Solo', label: 'Solo' },
                        { key: 'Team', label: 'Team' },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setEventTypeFilter(tab.key)}
                          aria-pressed={eventTypeFilter === tab.key}
                          className={`relative flex h-10 min-w-0 items-center justify-center whitespace-nowrap rounded-full px-3 transition sm:px-4 ${
                            eventTypeFilter === tab.key
                              ? 'text-[#06070B]'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                          }`}
                        >
                          {eventTypeFilter === tab.key && (
                            <motion.span
                              layoutId="reg-ev-type-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-white"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {eventsLoading ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-200/75 dark:bg-white/10" />
                    ))}
                  </div>
                ) : eventsError ? (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">
                    {eventsError}
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#06070B]/70 p-6 text-center text-sm text-slate-600 dark:text-slate-300">
                    No events available for this filter.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredEvents.map((ev) => {
                              const isSel = selectedEvents.some((s) => s.id === ev.id);
                              const alreadyReg = activeRegisteredEventIds.has(ev.id);
                              const isOpen = ev.registrationOpen !== false;
                              const disabled = !isOpen || alreadyReg;

                              return (
                                <motion.div
                                  key={ev.id}
                                  role="button"
                                  tabIndex={disabled ? -1 : 0}
                                  aria-disabled={disabled}
                                  aria-pressed={isSel}
                                  whileHover={!disabled ? { y: -2 } : undefined}
                                  whileTap={!disabled ? { scale: 0.99 } : undefined}
                                  onClick={() => {
                                    if (!disabled) handleToggleEvent(ev);
                                  }}
                                  onKeyDown={(e) => {
                                    if (disabled) return;
                                    if (e.target !== e.currentTarget) return;
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      handleToggleEvent(ev);
                                    }
                                  }}
                                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                                    isSel
                                      ? 'border-cyan-400/70 bg-cyan-400/[0.08] shadow-[0_0_20px_rgba(34,211,238,0.12)]'
                                      : disabled
                                      ? 'cursor-not-allowed border-white/5 bg-slate-50/95 dark:bg-[#06070B]/40 opacity-55'
                                      : 'cursor-pointer border-slate-900/[0.08] dark:border-white/[0.09] bg-slate-50/95 dark:bg-[#06070B]/75 hover:border-white/25'
                                  }`}
                                >
                                  <div>
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="min-w-0 flex-1">
                                        <span className="block font-display text-base font-bold text-slate-900 dark:text-white">
                                          {ev.name}
                                        </span>
                                        {ev.alternativeName && (
                                          <span className="mt-0.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                            Alt: {ev.alternativeName}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex shrink-0 items-center gap-1.5">
                                        {isSel ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1220] px-2.5 py-0.5 text-[10px] font-bold text-white dark:bg-white dark:text-[#06070B]">
                                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                            Selected
                                          </span>
                                        ) : alreadyReg ? (
                                          <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                            Registered
                                          </span>
                                        ) : isOpen ? (
                                          <span className="rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-300">
                                            Open
                                          </span>
                                        ) : (
                                          <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                            Closed
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {(ev.duration || ev.writingDuration) && (
                                      <div className="mt-2 flex flex-wrap gap-1.5">
                                        {ev.duration && (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-200">
                                            <Clock className="h-3 w-3 shrink-0 text-cyan-700 dark:text-cyan-300" />
                                            <span>{ev.writingDuration ? `${ev.duration} · ${ev.writingDuration} Writing` : ev.duration}</span>
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                                      {ev.shortDescription || ev.description}
                                    </p>
                                  </div>

                                  <div className="mt-4 space-y-3 border-t border-slate-900/[0.08] dark:border-white/[0.08] pt-3 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-mono font-semibold text-amber-800 dark:text-amber-300">
                                        ₹{ev.registrationFee} / {ev.pricingModel === 'per_team' ? 'team' : 'person'}
                                      </span>
                                      <span className="text-slate-600 dark:text-slate-300">
                                        {ev.teamBased
                                          ? ev.minMembers === ev.maxMembers
                                            ? `${ev.minMembers} members`
                                            : `${ev.minMembers}–${ev.maxMembers} members`
                                          : 'Solo (1 member)'}
                                      </span>
                                    </div>

                                    <EventEnquirySection
                                      contacts={ev.enquiries}
                                      compact
                                      stopPropagation
                                      className="pt-2.5"
                                    />

                                    <div className="flex items-center justify-end">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDetailEvent(ev);
                                        }}
                                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/10 hover:text-slate-950 dark:hover:text-white"
                                      >
                                        <span>View Details</span>
                                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                                      </button>
                                    </div>
                                  </div>
                            </motion.div>
                          );
                        })}
                  </div>
                )}

                {errors.events && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">{errors.events}</p>
                )}
              </div>
            )}

            {/* STEP 3: PARTICIPANT DETAILS FOR EACH EVENT */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                    Enter Participant Details
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                    Add participant names and mobile numbers for each of your {selectedEvents.length} selected event(s).
                  </p>
                </div>

                <div className="space-y-8">
                  {selectedEvents.map((ev, evIdx) => {
                    const existingMembers = eventTeams[ev.id]?.members;
                    const teamData = {
                      members:
                        Array.isArray(existingMembers) && existingMembers.length > 0
                          ? existingMembers
                          : createInitialMembersForEvent(ev, defaultIndividualProgramme),
                    };
                    const evErr = errors.eventTeamErrors?.[ev.id] || {};
                    const usedPidsInEvent = new Set(
                      teamData.members.map((m) => m.participantId).filter(Boolean)
                    );
                    const usedPhonesInEvent = new Set(
                      teamData.members.map((m) => formatMobile(m.phone || '')).filter(Boolean)
                    );
                    const availableToReuse = reusableRoster.filter(
                      (p) => !usedPidsInEvent.has(p.participantId) && !usedPhonesInEvent.has(p.phone)
                    );
                    const hasOpenSlotOrCapacity =
                      teamData.members.some((m) => !(m.name || '').trim() && !(m.phone || '').trim()) ||
                      teamData.members.length < Math.max(1, Number(ev.maxMembers) || 1);

                    return (
                      <div
                        key={ev.id}
                        className="border-l-2 border-cyan-400/60 pl-3.5 sm:pl-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                              Event #{evIdx + 1} · {ev.subCategory || (ev.category !== 'Technical' && ev.category !== 'Non-Technical' ? ev.category : ev.teamBased ? 'Team Arena' : 'Solo Arena')}
                            </span>
                            <h4 className="font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">{ev.name}</h4>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {evIdx > 0 && (
                              <button
                                type="button"
                                onClick={() => handleCopyMembersFrom(ev, selectedEvents[0].id)}
                                className="min-h-[38px] max-w-full rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-left text-[11px] font-semibold leading-snug text-slate-700 dark:text-slate-200 hover:border-cyan-400/40"
                              >
                                Copy from {selectedEvents[0].name}
                              </button>
                            )}
                            <span className="rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                              {teamData.members.length} / {ev.maxMembers} Members
                            </span>
                          </div>
                        </div>

                        {availableToReuse.length > 0 && hasOpenSlotOrCapacity && (
                          <div className="mb-3.5 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.04] p-3">
                            <span className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                              Reuse Existing Team Participant
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {availableToReuse.map((p) => (
                                <button
                                  key={p.participantId}
                                  type="button"
                                  onClick={() => handleReuseParticipant(ev, p)}
                                  className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-50/95 dark:bg-[#06070B]/90 px-2.5 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-slate-950 dark:hover:text-white"
                                >
                                  <Plus className="h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-300" />
                                  <span className="truncate font-semibold text-slate-900 dark:text-white">{p.name}</span>
                                  {(p.individualProgramme || p.programme) && (
                                    <span className="shrink-0 rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-200">
                                      {p.individualProgramme || p.programme}
                                    </span>
                                  )}
                                  <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                    · {p.phone}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-3">
                          {teamData.members.map((member, idx) => {
                            const mErr = evErr.memberErrors?.[idx] || {};
                            return (
                              <div
                                key={member.participantId || idx}
                                className="grid grid-cols-1 gap-3.5 rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#06070B]/75 p-3.5 sm:grid-cols-12 sm:p-4"
                              >
                                {member.isReused ? (
                                  <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-10">
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                                          Participant #{idx + 1} · Reused
                                        </span>
                                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                          ID: {member.participantId}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                        <span className="break-words font-bold text-slate-900 dark:text-white">
                                          {member.name}
                                        </span>
                                        <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300">
                                          {member.phone}
                                        </span>
                                      </div>
                                      {(mErr.name || mErr.phone || mErr.participantId) && (
                                        <p className="text-xs text-rose-700 dark:text-rose-300">
                                          {mErr.participantId || mErr.name || mErr.phone}
                                        </p>
                                      )}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleUnlinkReusedMember(ev.id, idx)}
                                      className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-white/30 hover:text-slate-950 dark:hover:text-white"
                                    >
                                      Change / Enter New
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="min-w-0 sm:col-span-5">
                                      <label className="dexus-label">
                                        Participant #{idx + 1} Name <span className="text-rose-400">*</span>
                                      </label>
                                      <div className="relative">
                                        <User className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                                        <input
                                          type="text"
                                          value={member.name}
                                          onChange={(e) =>
                                            handleMemberChange(ev.id, idx, 'name', e.target.value)
                                          }
                                          placeholder="Student full name"
                                          className="dexus-input pl-11"
                                        />
                                      </div>
                                      {mErr.name && (
                                        <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{mErr.name}</p>
                                      )}
                                    </div>

                                    <div className="min-w-0 sm:col-span-5">
                                      <label className="dexus-label">
                                        Mobile Number <span className="text-rose-400">*</span>
                                      </label>
                                      <div className="relative">
                                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                                        <input
                                          type="tel"
                                          inputMode="numeric"
                                          maxLength={10}
                                          value={member.phone}
                                          onChange={(e) =>
                                            handleMemberChange(ev.id, idx, 'phone', e.target.value)
                                          }
                                          placeholder="10-digit mobile"
                                          className="dexus-input pl-11 font-mono"
                                        />
                                      </div>
                                      {mErr.phone && (
                                        <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{mErr.phone}</p>
                                      )}
                                    </div>
                                  </>
                                )}

                                {deptIdentity.isCombinedTeam && deptIdentity.combinedProgrammes.length > 0 ? (
                                  <div className="min-w-0 sm:col-span-10">
                                    <label className="dexus-label">
                                      Individual Department / Programme <span className="text-rose-400">*</span>{' '}
                                      <span className="font-normal text-slate-500 dark:text-slate-400">
                                        ({deptIdentity.combinedProgrammes.join(' / ')} Combined Team)
                                      </span>
                                    </label>
                                    <select
                                      value={member.individualProgramme ?? member.programme ?? ''}
                                      onChange={(e) =>
                                        handleMemberChange(
                                          ev.id,
                                          idx,
                                          'individualProgramme',
                                          e.target.value
                                        )
                                      }
                                      className="dexus-input"
                                    >
                                      <option value="">
                                        Select participant&apos;s individual programme...
                                      </option>
                                      {deptIdentity.combinedProgrammes.map((progLabel) => (
                                        <option key={progLabel} value={progLabel}>
                                          {progLabel}
                                        </option>
                                      ))}
                                    </select>
                                    {mErr.individualProgramme && (
                                      <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
                                        {mErr.individualProgramme}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  (member.individualProgramme || defaultIndividualProgramme) && (
                                    <div className="flex flex-wrap items-center gap-2 sm:col-span-10">
                                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        Individual Programme:
                                      </span>
                                      <span className="rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                                        {member.individualProgramme || defaultIndividualProgramme}
                                      </span>
                                    </div>
                                  )
                                )}

                                <div className="flex items-end sm:col-span-2">
                                  {teamData.members.length > ev.minMembers && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveMember(ev, idx)}
                                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Remove
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {teamData.members.length < ev.maxMembers && (
                          <button
                            type="button"
                            onClick={() => handleAddMember(ev)}
                            className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-400/20"
                          >
                            <Plus className="h-4 w-4" />
                            Add Participant
                          </button>
                        )}

                        {evErr.membersCount && (
                          <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{evErr.membersCount}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT & CONFIRMATION */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                    Payment &amp; Final Confirmation
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                    {paymentMode === 'offline'
                      ? 'Review your fee summary and submit your registration for offline payment at the college.'
                      : 'Review your fee summary, scan & pay via UPI, and enter your Transaction ID to submit.'}
                  </p>
                </div>

                {/* Payment Mode Selector */}
                <div>
                  <span className="dexus-label mb-2 block">Select Payment Mode *</span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment Mode">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMode === 'online'}
                      onClick={() => {
                        setPaymentMode('online');
                        setErrors((prev) => ({
                          ...prev,
                          paymentMode: undefined,
                          transactionId: undefined,
                        }));
                      }}
                      className={`group flex min-h-[76px] items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 ${
                        paymentMode === 'online'
                          ? 'border-cyan-600 bg-cyan-50/90 ring-2 ring-cyan-500/25 dark:border-[#04D2FD] dark:bg-cyan-500/10 dark:ring-[#04D2FD]/25'
                          : 'border-slate-300/80 bg-slate-50/80 hover:border-cyan-500/50 hover:bg-white dark:border-white/10 dark:bg-[#06070B]/70 dark:hover:border-cyan-400/40 dark:hover:bg-[#070E23]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          paymentMode === 'online'
                            ? 'bg-cyan-600 text-white dark:bg-[#04D2FD] dark:text-[#050b1d]'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        <QrCode className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            Online Payment
                          </span>
                          <span className="rounded-full border border-cyan-600/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-800 dark:border-cyan-400/30 dark:text-cyan-200">
                            UPI / Bank
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          Pay via UPI QR or bank transfer and enter your Transaction ID.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMode === 'offline'}
                      onClick={() => {
                        setPaymentMode('offline');
                        setErrors((prev) => ({
                          ...prev,
                          paymentMode: undefined,
                          transactionId: undefined,
                        }));
                      }}
                      className={`group flex min-h-[76px] items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 ${
                        paymentMode === 'offline'
                          ? 'border-fuchsia-600 bg-fuchsia-50/85 ring-2 ring-fuchsia-500/25 dark:border-[#D946EF] dark:bg-fuchsia-500/10 dark:ring-[#D946EF]/25'
                          : 'border-slate-300/80 bg-slate-50/80 hover:border-fuchsia-500/50 hover:bg-white dark:border-white/10 dark:bg-[#06070B]/70 dark:hover:border-fuchsia-400/40 dark:hover:bg-[#070E23]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          paymentMode === 'offline'
                            ? 'bg-fuchsia-600 text-white dark:bg-[#D946EF] dark:text-white'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        <Banknote className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            Offline Payment
                          </span>
                          <span className="rounded-full border border-fuchsia-600/25 bg-fuchsia-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-fuchsia-800 dark:border-fuchsia-400/30 dark:text-fuchsia-200">
                            On-Campus
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          For registrations completed through offline payment at the college.
                        </p>
                      </div>
                    </button>
                  </div>
                  {errors.paymentMode && (
                    <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-300">{errors.paymentMode}</p>
                  )}
                </div>

                {/* Compact Institution + Fee Summary */}
                <div className="grid gap-4 rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#06070B]/75 p-4 sm:grid-cols-2 sm:p-5">
                  <div className="min-w-0 text-xs sm:text-sm">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        Account &amp; Institution
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(0)}
                        className="shrink-0 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="break-words text-slate-600 dark:text-slate-300">
                      Team Account:{' '}
                      <span className="break-all font-mono text-cyan-700 dark:text-cyan-200">{user?.email}</span>
                    </p>
                    <p className="mt-1 break-words text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">{collegeName}</strong>
                      {collegeLocation ? ` (${collegeLocation})` : ''} · <strong className="text-cyan-700 dark:text-cyan-200">{departmentName}</strong>
                    </p>
                    <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">
                      Team Name:{' '}
                      <strong className="font-mono uppercase tracking-wider text-slate-900 dark:text-white">
                        {teamIdentity?.lotName || 'Assigned automatically upon submission'}
                      </strong>
                    </p>
                  </div>

                  <div className="min-w-0 border-t border-slate-300/80 dark:border-white/10 pt-3 text-xs sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 sm:text-sm">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        Selected Events ({eventSummaries.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="shrink-0 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                      >
                        Edit Members
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {eventSummaries.map((item) => (
                        <div key={item.event.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate text-slate-700 dark:text-slate-200">
                            {item.event.name} <span className="text-slate-500 dark:text-slate-400">({item.members.length}p)</span>
                          </span>
                          <span className="shrink-0 font-mono font-bold text-cyan-700 dark:text-cyan-300">₹{item.subtotal}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-12">
                  {/* Left: Responsive QR Code + UPI ID (Online) OR Offline Payment Info */}
                  {paymentMode === 'online' ? (
                    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-50/95 dark:bg-[#06070B]/85 p-4 text-center transition-all duration-200 sm:p-6 md:col-span-6 lg:col-span-5">
                      <div className="aspect-square w-full max-w-[176px] rounded-2xl bg-white p-2 ring-1 ring-white/20 sm:max-w-[208px] sm:p-2.5 lg:max-w-[224px]">
                        <img
                          src={ASSET_MANIFEST.paymentQr}
                          alt="DEXUS 2K26 Official UPI QR Code"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = ASSET_MANIFEST.paymentQrFallback;
                          }}
                          className="h-full w-full select-none rounded-xl object-contain"
                          loading="lazy"
                        />
                      </div>

                      <p className="mt-3 text-[11px] font-medium text-slate-600 dark:text-slate-300 sm:text-xs">
                        Scan to pay with any UPI app
                      </p>

                      <div className="mt-3 flex w-full max-w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-300/80 dark:border-white/15 bg-[#0B0E16] px-3 py-2.5 text-left sm:px-3.5">
                        <div className="min-w-0 flex-1">
                          <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            UPI ID
                          </span>
                          <span className="mt-0.5 block break-all font-mono text-[11px] font-bold leading-snug text-cyan-700 dark:text-cyan-200 sm:text-xs">
                            {paymentSettings.upiId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-slate-200/75 dark:bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 transition hover:bg-white/15"
                          title="Copy UPI ID"
                          aria-label="Copy UPI ID"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-w-0 flex-col justify-center rounded-xl border border-fuchsia-500/25 bg-fuchsia-50/60 p-5 text-left transition-all duration-200 dark:border-fuchsia-400/25 dark:bg-[#0B0E16]/90 sm:p-6 md:col-span-6 lg:col-span-5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300">
                        <Banknote className="h-6 w-6" />
                      </div>
                      <h4 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                        On-Campus Offline Payment
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        For registrations completed through offline payment at the college.
                      </p>
                      <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-600 dark:text-fuchsia-300" />
                          <span>Complete the fee payment directly at the college registration desk.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-600 dark:text-fuchsia-300" />
                          <span>No UPI Transaction ID is required to submit this registration.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-600 dark:text-fuchsia-300" />
                          <span>An organizer will verify and confirm your offline payment at the desk.</span>
                        </li>
                      </ul>
                    </div>
                  )}

                  {/* Right: Payable Amount + Transaction ID + Rules Checkbox */}
                  <div className="flex min-w-0 flex-col justify-between space-y-4 md:col-span-6 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4">
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-200">
                          Final Total Payable
                        </span>
                        <span className="text-xs text-slate-600 dark:text-slate-300">
                          {eventSummaries.length} event(s) combined · {paymentMode === 'offline' ? 'Offline' : 'Online'} Mode
                        </span>
                      </div>
                      <span className="font-display text-3xl font-black text-emerald-700 dark:text-emerald-300 sm:text-4xl">
                        ₹{grandTotalAmount}
                      </span>
                    </div>

                    {paymentMode === 'online' ? (
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {paymentSettings.instructions}
                      </p>
                    ) : (
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Submit your team registration now and settle the total amount of{' '}
                        <strong className="text-slate-900 dark:text-white">₹{grandTotalAmount}</strong>{' '}
                        at the DEXUS registration counter on campus.
                      </p>
                    )}

                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-100">
                      <div className="flex items-start gap-2">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300" />
                        <span>
                          Payment status remains <strong>Pending</strong> until verified by an administrator.
                        </span>
                      </div>
                    </div>

                    {paymentMode === 'online' ? (
                      <div>
                        <label className="dexus-label" htmlFor="tx-id-input">
                          UPI Transaction / UTR Reference ID <span className="text-rose-400">*</span>
                        </label>
                        <div className="relative">
                          <Receipt className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                          <input
                            id="tx-id-input"
                            type="text"
                            value={transactionId}
                            onChange={(e) => {
                              setTransactionId(e.target.value);
                              setErrors((prev) => ({ ...prev, transactionId: undefined }));
                            }}
                            placeholder="e.g., 432890123456 or UPI-REF-12345"
                            className="dexus-input min-h-[44px] pl-11 font-mono"
                          />
                        </div>
                        {errors.transactionId && (
                          <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-300">{errors.transactionId}</p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="dexus-label" htmlFor="tx-id-input">
                          Receipt / Reference ID <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <Receipt className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                          <input
                            id="tx-id-input"
                            type="text"
                            value={transactionId}
                            onChange={(e) => {
                              setTransactionId(e.target.value);
                              setErrors((prev) => ({ ...prev, transactionId: undefined }));
                            }}
                            placeholder="Optional desk receipt number (leave blank if not issued)"
                            className="dexus-input min-h-[44px] pl-11 font-mono"
                          />
                        </div>
                        {errors.transactionId && (
                          <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-300">{errors.transactionId}</p>
                        )}
                      </div>
                    )}

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/60 p-3 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={acceptedRules}
                        onChange={(e) => {
                          setAcceptedRules(e.target.checked);
                          setErrors((prev) => ({ ...prev, acceptedRules: undefined }));
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-cyan-400/40 bg-[#050b1d] text-cyan-700 dark:text-[#04D2FD]"
                      />
                      <span>
                        {paymentMode === 'offline'
                          ? 'I confirm that all participant details are accurate, our team will complete offline payment at the college, and I agree to follow the official DEXUS 2K26 symposium rules.'
                          : 'I confirm that all participant details and the UPI Transaction ID are accurate, and I agree to follow the official DEXUS 2K26 symposium rules.'}
                      </span>
                    </label>
                    {errors.acceptedRules && (
                      <p className="text-xs font-medium text-rose-700 dark:text-rose-300">{errors.acceptedRules}</p>
                    )}

                    {submitState.error && (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{submitState.error}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Sticky-on-Mobile Navigation Footer */}
        <div className="sticky bottom-2 z-30 mt-6 flex items-center justify-between gap-2.5 rounded-2xl border border-slate-300/80 dark:border-white/15 bg-white/95 dark:bg-[#0B0E16]/95 p-2.5 backdrop-blur-xl shadow-[0_-10px_30px_rgba(0,0,0,0.65)] sm:static sm:mt-8 sm:rounded-none sm:border-0 sm:border-t sm:border-white/10 sm:bg-transparent sm:p-0 sm:pt-6 sm:shadow-none">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleBack}
            disabled={step === 0 || submitState.loading}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:bg-slate-200/80 dark:hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40 sm:flex-none sm:px-6"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Back</span>
          </motion.button>

          {step < STEPS.length - 1 ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleNext}
              className="dexus-shimmer-btn inline-flex min-h-[48px] flex-[1.5] items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-[#06070B] transition hover:bg-cyan-50 sm:flex-none sm:px-8"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </motion.button>
          ) : (
            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              disabled={submitState.loading}
              className="dexus-shimmer-btn inline-flex min-h-[48px] flex-[1.7] items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-[#06070B] transition hover:bg-emerald-50 disabled:opacity-60 sm:flex-none sm:px-8"
            >
              {submitState.loading ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span className="truncate">{submitState.statusText || 'Submitting...'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Confirm Registration</span>
                </>
              )}
            </motion.button>
          )}
        </div>
      </form>

      <EventModal
        event={detailEvent}
        isSelected={detailEvent ? selectedEvents.some((s) => s.id === detailEvent.id) : false}
        onClose={() => setDetailEvent(null)}
      />
        </>
      )}
    </div>
  );
}
