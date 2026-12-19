import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  generateRegistrationId,
  generateParticipantId,
  normalizeCollegeSlug,
} from '../utils/idGenerator';
import {
  resolveDepartmentIdentity,
  cleanDepartmentDisplayName,
  normalizeDepartmentComparisonKey,
  findEquivalentDepartmentOption,
  sanitizeIndividualProgramme,
  getDepartmentConflictSpecs,
} from '../utils/departmentEligibility';
import {
  DEFAULT_EVENTS_SEED,
  DEFAULT_PAYMENT_SETTINGS,
  EVENT_ENQUIRY_CONTACTS,
  EVENT_RICH_DETAILS,
  EVENTS,
} from '../data/symposiumData';
import { allocateGlobalTeamLot, initializeLotPoolAdmin } from './lotAllocation';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Cloud Firestore is not configured. Check your .env Firebase settings.');
  }
}

export function calculateRegistrationTotal({ pricingModel = 'per_person', unitFee = 0, participantCount = 1 }) {
  const fee = Number(unitFee) || 0;
  const count = Math.max(1, Number(participantCount) || 1);
  if (pricingModel === 'per_team') {
    return fee;
  }
  return fee * count;
}

export async function fetchTeamParticipants(userId) {
  if (!isFirebaseConfigured || !db || !userId) return [];
  const q = query(collection(db, 'students'), where('userId', '==', userId));
  const snap = await getDocs(q);
  const byId = new Map();
  snap.docs.forEach((d) => {
    const data = d.data() || {};
    const participantId = data.participantId || d.id;
    if (!byId.has(participantId)) {
      const indProg = sanitizeIndividualProgramme(
        data.individualProgramme || data.programme || ''
      );
      byId.set(participantId, {
        id: d.id,
        participantId,
        name: data.name || '',
        phone: data.phone || '',
        individualProgramme: indProg,
        programme: indProg,
        collegeId: data.collegeId || '',
        departmentId: data.departmentId || '',
      });
    }
  });
  return Array.from(byId.values()).sort((a, b) =>
    (a.name || '').localeCompare(b.name || '')
  );
}
// ============================================================================
export async function fetchActiveColleges() {
  requireDb();
  const q = query(collection(db, 'colleges'), where('active', '==', true));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function fetchAllCollegesAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'colleges'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function createCollegeAdmin({ name, code, location = '', active = true }) {
  requireDb();
  const ref = await addDoc(collection(db, 'colleges'), {
    name: name.trim(),
    code: code.trim().toUpperCase(),
    location: location.trim(),
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCollegeAdmin(collegeId, updates) {
  requireDb();
  await updateDoc(doc(db, 'colleges', collegeId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// DEPARTMENTS
// ============================================================================
export async function fetchActiveDepartmentsByCollege(collegeId) {
  requireDb();
  if (!collegeId) return [];
  const q = query(
    collection(db, 'departments'),
    where('collegeId', '==', collegeId),
    where('active', '==', true)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

const departmentCache = new Map();
const departmentInFlight = new Map();

export function invalidateDepartmentCache(collegeId = '') {
  if (!collegeId) {
    departmentCache.clear();
    departmentInFlight.clear();
    return;
  }
  for (const key of departmentCache.keys()) {
    if (key.split('|').includes(collegeId)) {
      departmentCache.delete(key);
    }
  }
}

export async function fetchDepartmentsForCollege({ collegeId = '', collegeName = '' } = {}) {
  if (!isFirebaseConfigured || !db) return [];
  const candidateIds = Array.from(
    new Set([collegeId, normalizeCollegeSlug(collegeName)].filter(Boolean))
  );
  if (candidateIds.length === 0) return [];

  const cacheKey = [...candidateIds].sort().join('|');
  if (departmentCache.has(cacheKey)) {
    return departmentCache.get(cacheKey);
  }
  if (departmentInFlight.has(cacheKey)) {
    return departmentInFlight.get(cacheKey);
  }

  const fetchPromise = (async () => {
    const snapshots = await Promise.all(
      candidateIds.map((id) =>
        getDocs(
          query(
            collection(db, 'departments'),
            where('collegeId', '==', id),
            where('active', '==', true)
          )
        )
      )
    );

    const byId = new Map();
    snapshots.forEach((snap) => {
      snap.docs.forEach((d) => {
        if (!byId.has(d.id)) {
          byId.set(d.id, { id: d.id, ...d.data() });
        }
      });
    });

    const result = Array.from(byId.values()).sort((a, b) =>
      (a.name || '').localeCompare(b.name || '')
    );
    departmentCache.set(cacheKey, result);
    return result;
  })().finally(() => {
    departmentInFlight.delete(cacheKey);
  });

  departmentInFlight.set(cacheKey, fetchPromise);
  return fetchPromise;
}

export async function createCustomDepartmentForCollege({
  collegeId = '',
  collegeName = '',
  departmentName = '',
  userId = '',
  existingOptions = [],
} = {}) {
  requireDb();
  const displayName = cleanDepartmentDisplayName(departmentName);
  if (!displayName || displayName.length < 2) {
    throw new Error('Please enter a valid department or programme combination name (at least 2 characters).');
  }
  if (displayName.length > 120) {
    throw new Error('Department or combination name must be 120 characters or fewer.');
  }
  if (!userId) {
    throw new Error('Please sign in to create a new department or programme combination.');
  }

  const resolvedCollegeId = (collegeId || normalizeCollegeSlug(collegeName) || '').trim();
  if (!resolvedCollegeId) {
    throw new Error('Please enter or select your college before creating a department.');
  }

  const existingDocs = await fetchDepartmentsForCollege({
    collegeId: resolvedCollegeId,
    collegeName,
  });

  const duplicate = findEquivalentDepartmentOption(displayName, existingOptions, existingDocs);
  if (duplicate) {
    const err = new Error(
      `"${duplicate.label || duplicate.name}" already exists for this college. Please select it from the dropdown.`
    );
    err.code = 'DUPLICATE_DEPARTMENT';
    err.existingOption = duplicate;
    throw err;
  }

  const customIdentity = resolveDepartmentIdentity(displayName, {
    optionType: 'custom',
    isCustom: true,
  });

  const conflictCheck = await checkDepartmentConflictForCollege({
    collegeId: resolvedCollegeId,
    collegeName,
    departmentName: displayName,
    departmentSelection: customIdentity,
    userId,
    collegeDepartments: existingDocs,
  });
  if (conflictCheck.hasConflict) {
    const err = new Error(conflictCheck.message);
    err.code = conflictCheck.code;
    err.conflict = conflictCheck.conflict;
    throw err;
  }

  const docId = `${resolvedCollegeId}__${customIdentity.departmentId}`;
  const docRef = doc(db, 'departments', docId);
  try {
    const existingExactSnap = await getDoc(docRef);
    if (existingExactSnap.exists()) {
      const existingData = { id: existingExactSnap.id, ...existingExactSnap.data() };
      const err = new Error(
        `"${existingData.name || displayName}" is already registered for this college.`
      );
      err.code = 'DUPLICATE_DEPARTMENT';
      err.existingOption = {
        value: existingData.id,
        label: existingData.name || displayName,
        departmentId: existingData.departmentId || customIdentity.departmentId,
        optionType: existingData.isCustom ? 'custom' : 'college',
        isCustom: Boolean(existingData.isCustom),
        ...existingData,
      };
      throw err;
    }
  } catch (snapErr) {
    // Rules evaluating `resource.data.active` without `resource == null` reject getDoc on non-existent docs;
    // allow create rules (`!exists(...)`) still enforce uniqueness authoritatively on setDoc below.
    if (snapErr?.code !== 'permission-denied') {
      throw snapErr;
    }
  }

  const payload = {
    name: displayName,
    normalizedKey: normalizeDepartmentComparisonKey(displayName),
    collegeId: resolvedCollegeId,
    collegeName: (collegeName || '').trim(),
    departmentId: customIdentity.departmentId,
    optionType: 'custom',
    isCustom: true,
    isCombinedTeam: Boolean(customIdentity.isCombinedTeam),
    combinedProgrammes: Array.isArray(customIdentity.combinedProgrammes)
      ? customIdentity.combinedProgrammes
      : [],
    constituentKeys: (customIdentity.combinedProgrammes || [])
      .map((p) => normalizeDepartmentComparisonKey(p))
      .filter(Boolean),
    isSelfOnly: Boolean(customIdentity.isSelfOnly),
    active: true,
    createdBy: userId,
    createdAtIso: new Date().toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(docRef, payload);
  invalidateDepartmentCache(resolvedCollegeId);

  return {
    id: docId,
    ...payload,
  };
}

export async function fetchAllDepartmentsAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'departments'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function createDepartmentAdmin({ name, collegeId, active = true }) {
  requireDb();
  const ref = await addDoc(collection(db, 'departments'), {
    name: name.trim(),
    collegeId,
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDepartmentAdmin(departmentId, updates) {
  requireDb();
  await updateDoc(doc(db, 'departments', departmentId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// EVENTS (Dynamic from Firestore)
// ============================================================================
export function normalizeEvent(docSnap) {
  const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap;
  const id = docSnap.id || data.id;
  const seedFallback = DEFAULT_EVENTS_SEED.find((e) => e.id === id) || {};
  const metaFallback = EVENTS.find((e) => e.id === id) || {};
  const richDetails = EVENT_RICH_DETAILS[id] || {};
  const teamBased = Boolean(data.teamBased ?? seedFallback.teamBased ?? (data.maxMembers && data.maxMembers > 1));
  const minMembers = Math.max(1, Number(data.minMembers ?? seedFallback.minMembers) || 1);
  const maxMembers = Math.max(minMembers, Number(data.maxMembers ?? seedFallback.maxMembers) || 1);

  // Preserve custom admin renames while upgrading the legacy DIGITAL DETECTIVES label to TREASURE HUNT
  const rawName = String(data.name || '').trim();
  const isLegacyTreasureHuntAlias =
    id === 'digital-detectives' && rawName.toUpperCase() === 'DIGITAL DETECTIVES';
  const resolvedName =
    (!rawName || isLegacyTreasureHuntAlias ? richDetails.name || seedFallback.name : rawName) ||
    'Untitled Event';

  const modeBadge =
    richDetails.modeBadge ||
    data.modeBadge ||
    metaFallback.modeBadge ||
    seedFallback.modeBadge ||
    (teamBased
      ? minMembers === maxMembers
        ? `Team · ${minMembers} Members`
        : `Team · ${minMembers}–${maxMembers} Members`
      : 'Individual');
  const participationType =
    richDetails.participationType ||
    data.participationType ||
    metaFallback.participationType ||
    seedFallback.participationType ||
    (teamBased
      ? `Team Event (${minMembers === maxMembers ? minMembers : `${minMembers}–${maxMembers}`} Members)`
      : 'Individual Participation');

  // Ensure updated official descriptions/instructions surface cleanly even if Firestore holds pre-update seed docs
  const isRichManagedNonDirector = Boolean(richDetails.id && id !== 'ai-director');
  const resolvedShortDescription = isRichManagedNonDirector
    ? richDetails.shortDescription || seedFallback.description || data.shortDescription || data.description || ''
    : data.shortDescription || data.description || seedFallback.description || '';
  const resolvedDescription = isRichManagedNonDirector
    ? richDetails.shortDescription || seedFallback.description || data.description || ''
    : data.description || data.shortDescription || seedFallback.description || '';
  const resolvedRules = isRichManagedNonDirector
    ? metaFallback.rules || seedFallback.rules || data.rules || []
    : Array.isArray(data.rules) && data.rules.length > 0
    ? data.rules
    : seedFallback.rules || [];

  return {
    ...metaFallback,
    ...seedFallback,
    ...data,
    ...richDetails,
    id,
    name: resolvedName,
    category: data.category || seedFallback.category || 'Technical',
    description: resolvedDescription,
    shortDescription: resolvedShortDescription,
    registrationFee: Number(data.registrationFee ?? seedFallback.registrationFee ?? 200),
    pricingModel: (data.pricingModel || seedFallback.pricingModel) === 'per_team' ? 'per_team' : 'per_person',
    teamBased,
    minMembers,
    maxMembers,
    registrationOpen: data.registrationOpen !== false,
    modeBadge,
    participationType,
    teamSizeNote: data.teamSizeNote || metaFallback.teamSizeNote || seedFallback.teamSizeNote || '',
    subCategory: richDetails.subCategory || data.subCategory || seedFallback.subCategory || '',
    topics: Array.isArray(data.topics) && data.topics.length > 0 ? data.topics : metaFallback.topics || seedFallback.topics || [],
    topicsNote: data.topicsNote || metaFallback.topicsNote || seedFallback.topicsNote || '',
    image: data.image || seedFallback.image || '',
    fallbackImage: data.fallbackImage || seedFallback.fallbackImage || '',
    accentColor: data.accentColor || seedFallback.accentColor || '#04D2FD',
    secondaryColor: data.secondaryColor || seedFallback.secondaryColor || '#D946EF',
    rules: resolvedRules,
    highlights: isRichManagedNonDirector
      ? metaFallback.highlights || seedFallback.highlights || []
      : Array.isArray(data.highlights) && data.highlights.length > 0
      ? data.highlights
      : seedFallback.highlights || [],
    enquiries:
      Array.isArray(richDetails.enquiries) && richDetails.enquiries.length > 0
        ? richDetails.enquiries
        : EVENT_ENQUIRY_CONTACTS,
  };
}

export async function fetchEvents() {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
  }
  try {
    const snap = await Promise.race([
      getDocs(collection(db, 'events')),
      new Promise((_, reject) => setTimeout(() => reject(new Error('events_timeout')), 4000)),
    ]);
    if (snap.empty) {
      return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
    }
    return snap.docs
      .map((d) => normalizeEvent(d))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.name || '').localeCompare(b.name || ''));
  } catch {
    return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
  }
}

export async function fetchEventById(eventId) {
  if (!eventId) return null;
  if (!isFirebaseConfigured || !db) {
    const fallback = DEFAULT_EVENTS_SEED.find((e) => e.id === eventId);
    return fallback ? normalizeEvent(fallback) : null;
  }
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    if (snap.exists()) return normalizeEvent(snap);
  } catch {
    // Fall back to seed if Firestore rules block or offline
  }
  const fallback = DEFAULT_EVENTS_SEED.find((e) => e.id === eventId);
  return fallback ? normalizeEvent(fallback) : null;
}

export async function createEventAdmin(eventData) {
  requireDb();
  const slug = (eventData.id || eventData.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const eventRef = slug ? doc(db, 'events', slug) : doc(collection(db, 'events'));
  await setDoc(eventRef, {
    name: eventData.name.trim(),
    category: eventData.category || 'Technical',
    description: eventData.description?.trim() || '',
    registrationFee: Number(eventData.registrationFee) || 0,
    pricingModel: eventData.pricingModel === 'per_team' ? 'per_team' : 'per_person',
    teamBased: Boolean(eventData.teamBased),
    minMembers: Math.max(1, Number(eventData.minMembers) || 1),
    maxMembers: Math.max(1, Number(eventData.maxMembers) || 1),
    registrationOpen: eventData.registrationOpen !== false,
    venue: eventData.venue?.trim() || '',
    schedule: eventData.schedule?.trim() || '',
    rules: Array.isArray(eventData.rules) ? eventData.rules : [],
    highlights: Array.isArray(eventData.highlights) ? eventData.highlights : [],
    image: eventData.image || '',
    fallbackImage: eventData.fallbackImage || '',
    accentColor: eventData.accentColor || '#04D2FD',
    secondaryColor: eventData.secondaryColor || '#D946EF',
    order: Number(eventData.order) || 10,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return eventRef.id;
}

export async function updateEventAdmin(eventId, updates) {
  requireDb();
  await updateDoc(doc(db, 'events', eventId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEventAdmin(eventId) {
  requireDb();
  await deleteDoc(doc(db, 'events', eventId));
}

// ============================================================================
// SETTINGS (Payment UPI, Instructions, User Edit/Cancel Policy)
// ============================================================================
export async function fetchPaymentSettings() {
  if (!isFirebaseConfigured || !db) return DEFAULT_PAYMENT_SETTINGS;
  try {
    const snap = await getDoc(doc(db, 'settings', 'payment'));
    if (!snap.exists()) return DEFAULT_PAYMENT_SETTINGS;
    const data = snap.data();
    const resolvedUpiId =
      !data.upiId || data.upiId === 'dexus2k26@okaxis'
        ? DEFAULT_PAYMENT_SETTINGS.upiId
        : data.upiId;
    return { ...DEFAULT_PAYMENT_SETTINGS, ...data, upiId: resolvedUpiId };
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export async function updatePaymentSettingsAdmin(settings, adminUid) {
  requireDb();
  await setDoc(
    doc(db, 'settings', 'payment'),
    {
      ...settings,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// ============================================================================
// REGISTRATIONS & STUDENTS
// ============================================================================
export async function fetchUserRegistrations(userId) {
  if (!isFirebaseConfigured || !db || !userId) return [];
  const q = query(collection(db, 'registrations'), where('userId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || Date.parse(a.createdAtIso || 0) || 0;
      const tb = b.createdAt?.toMillis?.() || Date.parse(b.createdAtIso || 0) || 0;
      return tb - ta;
    });
}

export async function fetchRegistrationById(registrationDocId) {
  if (!isFirebaseConfigured || !db || !registrationDocId) return null;
  const snap = await getDoc(doc(db, 'registrations', registrationDocId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createRegistrationRecord({
  userId,
  userEmail,
  userName,
  userPhotoUrl = '',
  collegeId = '',
  collegeName,
  collegeLocation = '',
  departmentId = '',
  departmentName,
  eventId,
  eventName,
  eventCategory,
  teamName = '',
  members,
  pricingModel = 'per_person',
  unitFee,
  paymentMode = 'online',
  transactionId = null,
}) {
  requireDb();

  const resolvedPaymentMode = String(paymentMode || 'online').trim().toLowerCase();
  if (resolvedPaymentMode !== 'online' && resolvedPaymentMode !== 'offline') {
    throw new Error('Invalid payment mode. Choose online or offline.');
  }
  const trimmedTx = typeof transactionId === 'string' ? transactionId.trim() : '';
  if (resolvedPaymentMode === 'online' && !trimmedTx) {
    throw new Error('Transaction ID is required for online payment.');
  }
  const resolvedTransactionId =
    resolvedPaymentMode === 'offline' ? (trimmedTx || null) : trimmedTx;

  const resolvedCollegeId = collegeId || normalizeCollegeSlug(collegeName) || 'college';
  const resolvedDepartmentId = departmentId || normalizeCollegeSlug(departmentName) || 'department';

  // Check duplicate active registration for this user and event
  const dupQuery = query(
    collection(db, 'registrations'),
    where('userId', '==', userId),
    where('eventId', '==', eventId)
  );
  const dupSnap = await getDocs(dupQuery);
  const activeDuplicate = dupSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .find((r) => r.registrationStatus !== 'cancelled');

  if (activeDuplicate) {
    const err = new Error(
      `You already have an active registration for ${eventName} (${activeDuplicate.registrationId}).`
    );
    err.code = 'DUPLICATE_REGISTRATION';
    err.existingRegistration = activeDuplicate;
    throw err;
  }

  const sanitizedMembers = members.map((m) => ({
    participantId: (m.participantId || '').trim() || generateParticipantId(),
    name: m.name.trim(),
    phone: m.phone.trim(),
  }));

  const participantCount = sanitizedMembers.length;
  const totalAmount = calculateRegistrationTotal({
    pricingModel,
    unitFee,
    participantCount,
  });

  const registrationId = generateRegistrationId();
  const nowIso = new Date().toISOString();

  const registrationPayload = {
    registrationId,
    userId,
    userEmail: (userEmail || '').trim().toLowerCase(),
    userName: (userName || '').trim(),
    userPhotoUrl: userPhotoUrl || '',
    collegeId: resolvedCollegeId,
    collegeName: collegeName.trim(),
    collegeLocation: collegeLocation.trim(),
    departmentId: resolvedDepartmentId,
    departmentName: departmentName.trim(),
    eventId,
    eventName: eventName.trim(),
    eventCategory: eventCategory || 'Technical',
    teamName: teamName ? teamName.trim() : '',
    members: sanitizedMembers,
    participantCount,
    pricingModel,
    unitFee: Number(unitFee) || 0,
    registrationFee: totalAmount,
    totalAmount,
    paymentMode: resolvedPaymentMode,
    transactionId: resolvedTransactionId,
    paymentStatus: 'pending',
    registrationStatus: 'pending',
    adminRemarks: '',
    verifiedBy: null,
    verifiedAt: null,
    statusHistory: [
      {
        action: 'submitted',
        paymentStatus: 'pending',
        registrationStatus: 'pending',
        by: userId,
        at: nowIso,
      },
    ],
    createdAtIso: nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'registrations', registrationId), registrationPayload);

  // Create student records linked to college -> department -> registration
  sanitizedMembers.forEach((member) => {
    const studentRef = doc(db, 'students', member.participantId);
    batch.set(studentRef, {
      participantId: member.participantId,
      name: member.name,
      phone: member.phone,
      userId,
      collegeId: resolvedCollegeId,
      collegeName: collegeName.trim(),
      departmentId: resolvedDepartmentId,
      departmentName: departmentName.trim(),
      registrationId,
      eventId,
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return { id: registrationId, ...registrationPayload };
}

/**
 * Checks whether registering `departmentName` / `departmentSelection` for a college
 * conflicts with an existing mutually exclusive team in `teamAccounts`:
 *   - Standalone UG/PG (`bsc-ds`, `msc-ds`) is blocked ONLY when Combined UG+PG (`data-science`) exists.
 *   - Combined UG+PG (`data-science`) is blocked when standalone UG (`bsc-ds`) or PG (`msc-ds`) exists.
 *   - Standalone `- Self` and `custom-*` departments never conflict.
 */
export async function checkDepartmentConflictForCollege({
  collegeId = '',
  collegeName = '',
  departmentName = '',
  departmentSelection = null,
  userId = null,
  collegeDepartments = null,
}) {
  if (!isFirebaseConfigured || !db) {
    return { hasConflict: false, conflict: null };
  }

  const resolvedCollegeId = (collegeId || normalizeCollegeSlug(collegeName) || '').trim();
  const displayCollege = (collegeName || resolvedCollegeId || 'this college').trim();
  const rawDept = (departmentName || departmentSelection?.label || '').trim();
  if (!resolvedCollegeId || !rawDept) {
    return { hasConflict: false, conflict: null };
  }

  const resolvedCollegeDepts = Array.isArray(collegeDepartments)
    ? collegeDepartments
    : await fetchDepartmentsForCollege({ collegeId: resolvedCollegeId, collegeName }).catch(
        () => []
      );

  const { identity, conflicts } = getDepartmentConflictSpecs(
    departmentSelection || rawDept,
    departmentSelection || {},
    resolvedCollegeDepts
  );
  if (!conflicts.length) {
    return { hasConflict: false, conflict: null, identity };
  }

  const conflictChecks = await Promise.all(
    conflicts.map(async (item) => {
      const conflictTeamKey = `${resolvedCollegeId}__${item.departmentId}`;
      try {
        const snap = await getDoc(doc(db, 'teamAccounts', conflictTeamKey));
        return { item, snap, conflictTeamKey };
      } catch {
        return { item, snap: null, conflictTeamKey };
      }
    })
  );

  const blocking = conflictChecks.find(
    ({ snap }) => snap && snap.exists() && (!userId || snap.data()?.ownerUid !== userId)
  );
  if (!blocking) {
    return { hasConflict: false, conflict: null, identity };
  }

  const existingData = blocking.snap.data() || {};
  const existingLabel = existingData.departmentName || blocking.item.label;
  let code = 'TEAM_ELIGIBILITY_CONFLICT';
  let message = '';

  if (blocking.item.type === 'combined') {
    code = 'COMBINED_TEAM_ALREADY_EXISTS';
    message = `${displayCollege} already has a combined UG + PG team (${existingLabel}) registered. You cannot register a separate ${identity.departmentName} email account. Sign in with the combined team email, or choose a "- Self" option or create a new department.`;
  } else {
    code = 'STANDALONE_TEAM_ALREADY_EXISTS';
    message = `${displayCollege} already has a separate ${existingLabel} team registered under another email account, so you cannot register a Combined UG + PG team (${identity.programmeName || identity.departmentName}). Register the other programme separately (UG or PG only), choose "- Self", or create a new department.`;
  }

  return {
    hasConflict: true,
    code,
    message,
    conflict: {
      teamKey: blocking.conflictTeamKey,
      departmentId: blocking.item.departmentId,
      departmentName: existingLabel,
      type: blocking.item.type,
    },
    identity,
  };
}

export async function createMultiEventRegistrations({
  userId,
  userEmail,
  userName,
  userPhotoUrl = '',
  collegeId = '',
  collegeName,
  collegeLocation = '',
  departmentName,
  departmentSelection = null,
  eventEntries,
  paymentMode = 'online',
  transactionId = null,
}) {
  requireDb();

  const resolvedPaymentMode = String(paymentMode || 'online').trim().toLowerCase();
  if (resolvedPaymentMode !== 'online' && resolvedPaymentMode !== 'offline') {
    throw new Error('Invalid payment mode. Choose online or offline.');
  }
  const trimmedTx = typeof transactionId === 'string' ? transactionId.trim() : '';
  if (resolvedPaymentMode === 'online' && !trimmedTx) {
    throw new Error('Transaction ID is required for online payment.');
  }
  const resolvedTransactionId =
    resolvedPaymentMode === 'offline' ? (trimmedTx || null) : trimmedTx;

  if (!Array.isArray(eventEntries) || eventEntries.length === 0) {
    throw new Error('Select at least one event to register.');
  }

  const resolvedCollegeId = (collegeId || normalizeCollegeSlug(collegeName) || 'college').trim();
  const collegeDepartments = await fetchDepartmentsForCollege({
    collegeId: resolvedCollegeId,
    collegeName,
  }).catch(() => []);
  const { identity: deptIdentity, conflicts } = getDepartmentConflictSpecs(
    departmentSelection || departmentName,
    departmentSelection || {},
    collegeDepartments
  );
  const resolvedDepartmentId = deptIdentity.departmentId;
  const resolvedDepartmentName = deptIdentity.isCombinedTeam
    ? deptIdentity.departmentName
    : departmentName.trim();
  const teamKey = `${resolvedCollegeId}__${resolvedDepartmentId}`;

  // Enforce 1 shared team account per college + canonical department teamKey,
  // plus UG/PG vs Combined UG+PG mutual exclusion within the same college.
  const teamAccountRef = doc(db, 'teamAccounts', teamKey);
  const userRef = doc(db, 'users', userId);
  const [teamAccountSnap, userSnap, existingSnap, existingStudentsSnap, ...conflictSnaps] =
    await Promise.all([
      getDoc(teamAccountRef),
      getDoc(userRef),
      getDocs(query(collection(db, 'registrations'), where('userId', '==', userId))),
      getDocs(query(collection(db, 'students'), where('userId', '==', userId))),
      ...conflicts.map((item) =>
        getDoc(doc(db, 'teamAccounts', `${resolvedCollegeId}__${item.departmentId}`)).catch(
          () => null
        )
      ),
    ]);

  if (teamAccountSnap.exists() && teamAccountSnap.data()?.ownerUid !== userId) {
    const err = new Error(
      deptIdentity.isCombinedTeam
        ? `A shared team account (${deptIdentity.departmentName}) is already registered for ${collegeName.trim()}. ${deptIdentity.combinedProgrammes.join(' and ')} from the same college participate as one combined team — please sign in with your existing team email and password.`
        : `A shared team account is already registered for ${collegeName.trim()} (${departmentName.trim()}). Please sign out and sign in with your team's existing email and password instead of creating a second account.`
    );
    err.code = 'TEAM_ACCOUNT_ALREADY_EXISTS';
    throw err;
  }

  if (userSnap.exists() && userSnap.data()?.teamKey && userSnap.data().teamKey !== teamKey) {
    const prev = userSnap.data();
    const err = new Error(
      `This team account is already bound to ${prev.collegeName || prev.collegeId} (${prev.departmentName || prev.departmentId}). Sign out and register a dedicated team account for ${collegeName.trim()} (${resolvedDepartmentName}).`
    );
    err.code = 'TEAM_ACCOUNT_MISMATCH';
    throw err;
  }

  const blockingConflictIdx = conflictSnaps.findIndex(
    (snap) => snap.exists() && snap.data()?.ownerUid !== userId
  );
  if (blockingConflictIdx !== -1) {
    const conflictSpec = conflicts[blockingConflictIdx];
    const existingLabel =
      conflictSnaps[blockingConflictIdx].data()?.departmentName || conflictSpec.label;
    const err = new Error(
      conflictSpec.type === 'combined'
        ? `${collegeName.trim()} already has a combined UG + PG team (${existingLabel}) registered. You cannot register a separate ${resolvedDepartmentName} email account. Sign in with the combined team email, or choose a "- Self" option or create a new department.`
        : `${collegeName.trim()} already has a separate ${existingLabel} team registered under another email account, so you cannot register a Combined UG + PG team (${deptIdentity.programmeName || resolvedDepartmentName}). Register the other programme separately (UG or PG only), choose "- Self", or create a new department.`
    );
    err.code =
      conflictSpec.type === 'combined'
        ? 'COMBINED_TEAM_ALREADY_EXISTS'
        : 'STANDALONE_TEAM_ALREADY_EXISTS';
    throw err;
  }

  const existingRegs = existingSnap.docs.map((d) => d.data());
  const activeEventIds = new Set(
    existingRegs
      .filter((r) => r.registrationStatus !== 'cancelled')
      .map((r) => r.eventId)
  );

  for (const entry of eventEntries) {
    if (activeEventIds.has(entry.event.id)) {
      const err = new Error(
        `You already have an active registration for ${entry.event.name}.`
      );
      err.code = 'DUPLICATE_REGISTRATION';
      throw err;
    }
  }

  // Atomically resolve or allocate the global college-department lot & DEXUS number
  const allocation = await allocateGlobalTeamLot({
    collegeId: resolvedCollegeId,
    collegeName,
    departmentId: resolvedDepartmentId,
    departmentName: resolvedDepartmentName,
    departmentMeta: deptIdentity,
    assignedBy: userId,
  });

  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);
  const createdRecords = [];

  if (!teamAccountSnap.exists()) {
    batch.set(teamAccountRef, {
      teamKey,
      collegeId: resolvedCollegeId,
      departmentId: resolvedDepartmentId,
      collegeName: collegeName.trim(),
      departmentName: resolvedDepartmentName,
      isCombinedTeam: deptIdentity.isCombinedTeam,
      combinedProgrammes: deptIdentity.combinedProgrammes,
      ownerUid: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (!userSnap.exists()) {
    batch.set(userRef, {
      uid: userId,
      email: (userEmail || '').trim().toLowerCase(),
      displayName: (userName || '').trim(),
      role: 'participant',
      teamKey,
      collegeId: resolvedCollegeId,
      collegeName: collegeName.trim(),
      collegeLocation: collegeLocation.trim(),
      departmentId: resolvedDepartmentId,
      departmentName: resolvedDepartmentName,
      programmeId: deptIdentity.programmeId,
      programmeName: deptIdentity.programmeName,
      isCombinedTeam: deptIdentity.isCombinedTeam,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (!userSnap.data()?.teamKey) {
    batch.set(
      userRef,
      {
        teamKey,
        collegeId: resolvedCollegeId,
        collegeName: collegeName.trim(),
        collegeLocation: collegeLocation.trim(),
        departmentId: resolvedDepartmentId,
        departmentName: resolvedDepartmentName,
        programmeId: deptIdentity.programmeId,
        programmeName: deptIdentity.programmeName,
        isCombinedTeam: deptIdentity.isCombinedTeam,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  const grandTotal = eventEntries.reduce(
    (sum, entry) =>
      sum +
      calculateRegistrationTotal({
        pricingModel: entry.event.pricingModel || 'per_person',
        unitFee: entry.event.registrationFee ?? 200,
        participantCount: entry.members.length,
      }),
    0
  );

  const existingStudentMap = new Map();
  (existingStudentsSnap?.docs || []).forEach((d) => {
    const data = d.data() || {};
    const pid = data.participantId || d.id;
    existingStudentMap.set(pid, { id: d.id, ...data });
  });
  const stagedStudentIds = new Set();
  const batchParticipantProgMap = new Map();

  eventEntries.forEach((entry) => {
    const { event, members } = entry;
    const sanitizedMembers = members.map((m) => {
      const participantId = (m.participantId || '').trim() || generateParticipantId();
      const existingStu = existingStudentMap.get(participantId) || null;
      const existingValidProg = sanitizeIndividualProgramme(
        existingStu?.individualProgramme || existingStu?.programme || ''
      );
      const submittedProg = sanitizeIndividualProgramme(
        m.individualProgramme ?? m.programme ?? ''
      );
      const standaloneFallback = !deptIdentity.isCombinedTeam
        ? sanitizeIndividualProgramme(departmentName) ||
          sanitizeIndividualProgramme(resolvedDepartmentName)
        : '';

      // Preserve existing valid individualProgramme (never overwrite with empty/undefined or combined group)
      const resolvedIndividualProgramme =
        submittedProg ||
        batchParticipantProgMap.get(participantId) ||
        existingValidProg ||
        standaloneFallback ||
        '';

      if (resolvedIndividualProgramme) {
        batchParticipantProgMap.set(participantId, resolvedIndividualProgramme);
      }

      return {
        participantId,
        name: m.name.trim(),
        phone: m.phone.trim(),
        ...(resolvedIndividualProgramme
          ? {
              individualProgramme: resolvedIndividualProgramme,
              programme: resolvedIndividualProgramme,
            }
          : {}),
      };
    });
    const participantCount = sanitizedMembers.length;
    const eventTotal = calculateRegistrationTotal({
      pricingModel: event.pricingModel || 'per_person',
      unitFee: event.registrationFee ?? 200,
      participantCount,
    });

    const registrationId = generateRegistrationId();
    const registrationPayload = {
      registrationId,
      userId,
      userEmail: (userEmail || '').trim().toLowerCase(),
      userName: (userName || '').trim(),
      userPhotoUrl: userPhotoUrl || '',
      collegeId: resolvedCollegeId,
      collegeName: collegeName.trim(),
      collegeLocation: collegeLocation.trim(),
      departmentId: resolvedDepartmentId,
      departmentName: resolvedDepartmentName,
      programmeGroup: resolvedDepartmentName,
      programmeId: deptIdentity.programmeId,
      programmeName: deptIdentity.programmeName,
      isCombinedTeam: deptIdentity.isCombinedTeam,
      combinedProgrammes: deptIdentity.combinedProgrammes,
      allocationId: allocation.allocationId,
      lotId: allocation.lotId,
      lotName: allocation.lotName,
      dexusNumber: allocation.dexusNumber,
      eventId: event.id,
      eventName: event.name.trim(),
      eventCategory: event.category || 'Technical',
      // Team Name comes strictly from authoritative global allocation identity (never user/leader name)
      teamName: allocation.lotName || '',
      teamLocked: true,
      members: sanitizedMembers,
      participantCount,
      pricingModel: event.pricingModel || 'per_person',
      unitFee: Number(event.registrationFee) || 0,
      registrationFee: eventTotal,
      totalAmount: eventTotal,
      batchTotalAmount: grandTotal,
      paymentMode: resolvedPaymentMode,
      transactionId: resolvedTransactionId,
      paymentStatus: 'pending',
      registrationStatus: 'pending',
      adminRemarks: '',
      verifiedBy: null,
      verifiedAt: null,
      statusHistory: [
        {
          action: 'submitted',
          paymentStatus: 'pending',
          registrationStatus: 'pending',
          by: userId,
          at: nowIso,
        },
      ],
      createdAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'registrations', registrationId), registrationPayload);

    sanitizedMembers.forEach((member) => {
      const existingStu = existingStudentMap.get(member.participantId);
      const studentRef = doc(db, 'students', member.participantId);

      if (existingStu) {
        const existingValidProg = sanitizeIndividualProgramme(
          existingStu.individualProgramme || existingStu.programme || ''
        );
        // Backfill missing individualProgramme only if existing doc lacks one (never overwrite valid value)
        if (!existingValidProg && member.individualProgramme && !stagedStudentIds.has(member.participantId)) {
          stagedStudentIds.add(member.participantId);
          batch.update(studentRef, {
            individualProgramme: member.individualProgramme,
            programme: member.individualProgramme,
            updatedAt: serverTimestamp(),
          });
        }
        return;
      }

      if (stagedStudentIds.has(member.participantId)) {
        return;
      }
      stagedStudentIds.add(member.participantId);
      batch.set(studentRef, {
        participantId: member.participantId,
        name: member.name,
        phone: member.phone,
        ...(member.individualProgramme
          ? {
              individualProgramme: member.individualProgramme,
              programme: member.individualProgramme,
            }
          : {}),
        userId,
        collegeId: resolvedCollegeId,
        collegeName: collegeName.trim(),
        departmentId: resolvedDepartmentId,
        departmentName: resolvedDepartmentName,
        programmeGroup: resolvedDepartmentName,
        programmeId: deptIdentity.programmeId,
        programmeName: deptIdentity.programmeName,
        isCombinedTeam: deptIdentity.isCombinedTeam,
        registrationId,
        eventId: event.id,
        createdAt: serverTimestamp(),
      });
    });

    createdRecords.push({ id: registrationId, ...registrationPayload });
  });

  await batch.commit();
  return { registrations: createdRecords, allocation };
}

export async function cancelUserRegistration(registrationDocId) {
  requireDb();
  await updateDoc(doc(db, 'registrations', registrationDocId), {
    registrationStatus: 'cancelled',
    updatedAt: serverTimestamp(),
  });
}

/**
 * Pure validation and payload builder for editing ONLY participant names.
 * Trims names, rejects empty/short names, enforces ownership, and strictly
 * preserves college, department, individualProgramme, lotName, teamName,
 * events, registration IDs, and statuses.
 */
export function validateAndPlanParticipantNamesUpdate({
  userId,
  registrations = [],
  participantEdits = [],
}) {
  if (!userId) {
    throw new Error('You must be signed in to edit participant names.');
  }

  const activeRegistrations = (registrations || []).filter(
    (reg) => reg && reg.registrationStatus !== 'cancelled'
  );
  if (activeRegistrations.length === 0) {
    throw new Error('No active registrations found to update.');
  }

  for (const reg of activeRegistrations) {
    if (reg.userId && reg.userId !== userId) {
      throw new Error('You do not have permission to edit another team’s participant names.');
    }
  }

  if (!Array.isArray(participantEdits) || participantEdits.length === 0) {
    throw new Error('At least one participant is required.');
  }

  const normalizedEdits = participantEdits.map((item, idx) => {
    const trimmedName = String(item?.name || '').trim().replace(/\s+/g, ' ');
    if (!trimmedName) {
      throw new Error(`Participant ${idx + 1} name cannot be empty.`);
    }
    if (trimmedName.length < 2) {
      throw new Error(`Participant ${idx + 1} name must be at least 2 characters.`);
    }
    if (trimmedName.length > 80) {
      throw new Error(`Participant ${idx + 1} name must be 80 characters or fewer.`);
    }

    return {
      participantId: item?.participantId || '',
      phone: item?.phone || '',
      name: trimmedName,
    };
  });

  const editByParticipantId = new Map();
  const editByPhone = new Map();
  normalizedEdits.forEach((edit) => {
    if (edit.participantId) editByParticipantId.set(edit.participantId, edit);
    if (edit.phone) editByPhone.set(edit.phone, edit);
  });

  const changedParticipantIds = new Set();

  const registrationUpdates = activeRegistrations
    .map((reg) => {
      const regDocId = reg.id || reg.registrationId;
      let regChanged = false;
      const updatedMembers = (reg.members || []).map((member, mIdx) => {
        const matchedEdit =
          (member?.participantId && editByParticipantId.get(member.participantId)) ||
          (member?.phone && editByPhone.get(member.phone)) ||
          normalizedEdits[mIdx];

        if (!matchedEdit) return member;

        const prevName = String(member?.name || '').trim().replace(/\s+/g, ' ');
        if (prevName !== matchedEdit.name) {
          regChanged = true;
          if (member?.participantId) {
            changedParticipantIds.add(member.participantId);
          }
          if (matchedEdit.participantId) {
            changedParticipantIds.add(matchedEdit.participantId);
          }
        }

        return {
          ...member,
          name: matchedEdit.name,
        };
      });

      if (!regChanged) return null;

      return {
        regDocId,
        // Explicitly update ONLY members (with only member.name changed)
        payload: {
          members: updatedMembers,
        },
      };
    })
    .filter(Boolean);

  return {
    normalizedEdits,
    registrationUpdates,
    changedParticipantIds: Array.from(changedParticipantIds),
  };
}

/**
 * Updates ONLY participant names across existing registrations and student records
 * while preserving college, department, individualProgramme, lotName, teamName,
 * DEXUS number, event selections, and registration statuses.
 */
export async function updateTeamParticipantNames({
  userId,
  registrations = [],
  participantEdits = [],
}) {
  requireDb();

  const plan = validateAndPlanParticipantNamesUpdate({
    userId,
    registrations,
    participantEdits,
  });

  if (plan.registrationUpdates.length === 0 && plan.changedParticipantIds.length === 0) {
    return plan;
  }

  const batch = writeBatch(db);
  const nowTs = serverTimestamp();

  for (const regUpdate of plan.registrationUpdates) {
    if (!regUpdate.regDocId) continue;
    batch.update(doc(db, 'registrations', regUpdate.regDocId), {
      members: regUpdate.payload.members,
      updatedAt: nowTs,
    });
  }

  // Update only changed student records owned by this user (name + updatedAt only)
  const uniqueParticipantIds = plan.changedParticipantIds;
  for (const pid of uniqueParticipantIds) {
    const edit = plan.normalizedEdits.find((e) => e.participantId === pid);
    if (!edit) continue;
    const studentRef = doc(db, 'students', pid);
    const studentSnap = await getDoc(studentRef);
    if (
      studentSnap.exists() &&
      studentSnap.data()?.userId === userId &&
      studentSnap.data()?.name !== edit.name
    ) {
      batch.update(studentRef, {
        name: edit.name,
        updatedAt: nowTs,
      });
    }
  }

  await batch.commit();
  return plan;
}

// ============================================================================
// ADMIN QUERIES, PAGINATION & SEEDING
// ============================================================================
export async function fetchRegistrationsPaginatedAdmin({
  pageSize = 25,
  lastDoc = null,
} = {}) {
  requireDb();
  const constraints = [orderBy('createdAt', 'desc'), limit(pageSize)];
  if (lastDoc) {
    constraints.push(startAfter(lastDoc));
  }
  const q = query(collection(db, 'registrations'), ...constraints);
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;
  return { items, nextCursor };
}

export async function fetchAllRegistrationsAdmin() {
  requireDb();
  const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchAllStudentsAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'students'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchEventExportSourceDataAdmin(eventId) {
  requireDb();
  if (!eventId) {
    throw new Error('No event selected. Select an event before exporting.');
  }

  const safeAdminCollection = async (collName) => {
    try {
      return await getDocs(collection(db, collName));
    } catch (err) {
      if (err?.code === 'permission-denied') {
        return { docs: [] };
      }
      throw err;
    }
  };

  const [regsSnap, allocsSnap, accountsSnap, usersSnap, studentsSnap] = await Promise.all([
    getDocs(query(collection(db, 'registrations'), where('eventId', '==', eventId))),
    getDocs(collection(db, 'lotAllocations')),
    safeAdminCollection('teamAccounts'),
    safeAdminCollection('users'),
    getDocs(collection(db, 'students')),
  ]);

  return {
    registrations: regsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    lotAllocations: allocsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    teamAccounts: accountsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    // Only extract non-credential team login identifiers needed for export resolution
    users: usersSnap.docs.map((d) => {
      const data = d.data() || {};
      return {
        id: d.id,
        uid: data.uid || d.id,
        email: data.email || '',
        role: data.role || 'participant',
        teamKey: data.teamKey || '',
      };
    }),
    students: studentsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function updatePaymentVerificationAdmin({
  registrationDocId,
  paymentStatus,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  requireDb();
  const validPayment = ['pending', 'verified', 'rejected'];
  const normalizedPay = String(paymentStatus).toLowerCase();
  if (!validPayment.includes(normalizedPay)) {
    throw new Error(`Invalid payment status: ${paymentStatus}`);
  }

  const nextRegStatus =
    registrationStatus?.toLowerCase() ||
    (normalizedPay === 'verified'
      ? 'confirmed'
      : normalizedPay === 'rejected'
      ? 'rejected'
      : 'pending');

  await updateDoc(doc(db, 'registrations', registrationDocId), {
    paymentStatus: normalizedPay,
    registrationStatus: nextRegStatus,
    adminRemarks: remarks,
    verifiedBy: adminUid,
    verifiedAt: normalizedPay === 'pending' ? null : serverTimestamp(),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
    statusHistory: arrayUnion({
      action: 'payment_verification',
      paymentStatus: normalizedPay,
      registrationStatus: nextRegStatus,
      remarks,
      by: adminUid,
      at: new Date().toISOString(),
    }),
  });

  return { paymentStatus: normalizedPay, registrationStatus: nextRegStatus };
}

export async function updateRegistrationStatusAdmin({
  registrationDocId,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  requireDb();
  const normalizedReg = String(registrationStatus).toLowerCase();
  await updateDoc(doc(db, 'registrations', registrationDocId), {
    registrationStatus: normalizedReg,
    ...(remarks ? { adminRemarks: remarks } : {}),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
    statusHistory: arrayUnion({
      action: 'status_update',
      registrationStatus: normalizedReg,
      remarks,
      by: adminUid,
      at: new Date().toISOString(),
    }),
  });
}

export async function seedInitialDataAdmin(adminUid) {
  requireDb();
  const batch = writeBatch(db);

  // 1. Seed 7 DEXUS Events
  DEFAULT_EVENTS_SEED.forEach((ev, index) => {
    batch.set(
      doc(db, 'events', ev.id),
      {
        ...ev,
        order: index + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  // 2. Seed default Payment Settings if missing
  const settingsSnap = await getDoc(doc(db, 'settings', 'payment'));
  if (!settingsSnap.exists()) {
    batch.set(doc(db, 'settings', 'payment'), {
      ...DEFAULT_PAYMENT_SETTINGS,
      updatedBy: adminUid || 'system',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();

  // 3. Ensure global 30-lot pool is initialized if missing
  await initializeLotPoolAdmin();
}

async function fetchFirstNonEmptyCollection(names) {
  let primaryDocs = [];
  for (let i = 0; i < names.length; i += 1) {
    const colName = names[i];
    try {
      const snap = await getDocs(collection(db, colName));
      if (!snap.empty) {
        if (import.meta.env.DEV) {
          console.info(`[DEXUS Results Diagnostic] Matched collection "${colName}" (${snap.size} docs)`);
        }
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      if (i === 0) primaryDocs = [];
    } catch (err) {
      // Only rethrow if the primary collection name itself failed
      if (i === 0) throw err;
    }
  }
  return primaryDocs;
}

/**
 * Read-only fetch of all documents in `event result summaries` (with common naming fallbacks).
 * Returns an empty array if the collection does not exist or has no documents.
 */
export async function fetchEventResultSummariesAdmin() {
  requireDb();
  return fetchFirstNonEmptyCollection([
    'event result summaries',
    'event_result_summaries',
    'event-result-summaries',
    'eventResultSummaries',
  ]);
}

/**
 * Read-only fetch of all documents in `event results` (with common naming fallbacks).
 * Returns an empty array if the collection does not exist or has no documents.
 */
export async function fetchEventResultsAdmin() {
  requireDb();
  return fetchFirstNonEmptyCollection([
    'event results',
    'event_results',
    'event-results',
    'eventResults',
  ]);
}
