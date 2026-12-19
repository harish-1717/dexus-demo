import { DEPARTMENT_INFO, YEARS_OF_STUDY } from '../data/symposiumData';
import {
  isCombinedGroupLabel,
  isEligibleCombinedProgramme,
} from './departmentEligibility';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^[6-9]\d{9}$/;
const TRANSACTION_RE = /^[A-Za-z0-9\-_]{6,40}$/;

export const PAYMENT_MODES = ['online', 'offline'];

export function normalizePaymentMode(mode) {
  if (mode === undefined || mode === null || mode === '') return 'online';
  return String(mode).trim().toLowerCase();
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function validateParticipantStep(data) {
  const errors = {};
  if (!data.participantName || data.participantName.trim().length < 2) {
    errors.participantName = 'Enter your full name (at least 2 characters).';
  }
  if (!data.email || !EMAIL_RE.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  const cleanMobile = (data.mobile || '').replace(/\s+/g, '').replace(/^\+91/, '');
  if (!MOBILE_RE.test(cleanMobile)) {
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  }
  if (!DEPARTMENT_INFO.eligibleStreams.includes(data.department) && !isEligibleCombinedProgramme(data.department)) {
    errors.department = 'Select one of the eligible departments.';
  }
  if (!YEARS_OF_STUDY.includes(data.year)) {
    errors.year = 'Select your current year of study.';
  }
  if (!data.collegeName || data.collegeName.trim().length < 3) {
    errors.collegeName = 'Enter your college name.';
  }
  return errors;
}

export function validateCollegeStep(data) {
  const errors = {};
  if (!data.collegeName || data.collegeName.trim().length < 3) {
    errors.collegeName = 'College name is required.';
  }
  if (!data.collegeLocation || data.collegeLocation.trim().length < 2) {
    errors.collegeLocation = 'Enter college city / district.';
  }
  if (!data.collegeContact || data.collegeContact.trim().length < 6) {
    errors.collegeContact = 'Enter college / HOD contact email or phone.';
  }
  return errors;
}

export function validateEventsStep(selectedEvents) {
  const errors = {};
  if (!Array.isArray(selectedEvents) || selectedEvents.length === 0) {
    errors.selectedEvents = 'Select at least one symposium event to continue.';
  }
  return errors;
}

export function validatePaymentStep(data = {}) {
  const errors = {};
  const paymentMode = normalizePaymentMode(data.paymentMode);
  if (!PAYMENT_MODES.includes(paymentMode)) {
    errors.paymentMode = 'Select a valid payment mode (Online or Offline).';
    return errors;
  }

  const tx = (data.transactionId || '').trim();
  if (paymentMode === 'online') {
    if (!TRANSACTION_RE.test(tx)) {
      errors.transactionId =
        'Enter a valid UPI / Bank transaction reference ID (6–40 alphanumeric characters).';
    }
  } else if (tx.length > 40) {
    errors.transactionId = 'Reference ID must be 40 characters or fewer.';
  }
  return errors;
}

export function validateImageFile(file, label = 'Image') {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `${label} must be a PNG, JPG, or WebP file.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `${label} must be smaller than 5 MB.`;
  }
  return null;
}

export function formatMobile(raw = '') {
  return raw.replace(/\D/g, '').slice(-10);
}

export function isValidIndianMobile(phone = '') {
  const clean = String(phone).replace(/\s+/g, '').replace(/^\+91/, '');
  return MOBILE_RE.test(clean);
}

export function validateTeamMembersStep({
  members = [],
  event = null,
  isCombinedTeam = false,
  combinedProgrammes = [],
}) {
  const errors = {};
  const min = Math.max(1, Number(event?.minMembers) || 1);
  const max = Math.max(min, Number(event?.maxMembers) || 1);

  if (!Array.isArray(members) || members.length < min || members.length > max) {
    errors.membersCount =
      min === max
        ? `This event requires exactly ${min} participant${min > 1 ? 's' : ''}.`
        : `This event requires ${min} to ${max} participants.`;
  }

  const memberErrors = [];
  const seenPhones = new Set();
  const seenParticipantIds = new Set();

  (members || []).forEach((member, idx) => {
    const mErr = {};
    const name = (member?.name || '').trim();
    const phone = formatMobile(member?.phone || '');
    const pid = (member?.participantId || '').trim();
    const indProg = (member?.individualProgramme ?? member?.programme ?? '').trim();

    // Identical names (e.g., two participants named "Arun") are explicitly allowed
    if (name.length < 2) {
      mErr.name = 'Enter full name (min 2 chars).';
    }

    if (!MOBILE_RE.test(phone)) {
      mErr.phone = 'Enter valid 10-digit mobile number (starts 6–9).';
    } else if (seenPhones.has(phone)) {
      mErr.phone = 'Duplicate mobile number within team.';
    } else {
      seenPhones.add(phone);
    }

    if (pid) {
      if (seenParticipantIds.has(pid)) {
        mErr.participantId = 'Same participant cannot be added twice to the same event.';
        if (!mErr.name) mErr.name = 'Participant already added to this event.';
      } else {
        seenParticipantIds.add(pid);
      }
    }

    if (isCombinedTeam) {
      if (!indProg || isCombinedGroupLabel(indProg)) {
        mErr.individualProgramme =
          combinedProgrammes.length > 0
            ? `Select participant's individual programme (${combinedProgrammes.join(' / ')}).`
            : "Select participant's individual programme.";
      }
    }

    memberErrors[idx] = mErr;
  });

  if (memberErrors.some((e) => Object.keys(e).length > 0)) {
    errors.memberErrors = memberErrors;
  }

  return errors;
}
