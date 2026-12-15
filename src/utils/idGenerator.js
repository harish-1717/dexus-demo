/**
 * Generates a unique, human-readable DEXUS 2K26 Registration ID.
 * Format: DX26-XXXXXX (uppercase alphanumeric excluding ambiguous O/0/I/1)
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(length = 6) {
  const bytes = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

export function generateRegistrationId() {
  return `DX26-${randomCode(6)}`;
}

/**
 * Generates an opaque, stable participant identity ID independent of name/mobile.
 * Format: PRT-XXXXXXXX
 */
export function generateParticipantId() {
  return `PRT-${randomCode(8)}`;
}

/**
 * Generates a unique team name/code for the team (not per event).
 * Format: DX-TEAM-XXXX
 */
export function generateUniqueTeamName() {
  return `DX-TEAM-${randomCode(4)}`;
}

/**
 * Team name is hidden from participants until 23 December 2026 at 9:00 AM IST.
 */
export const TEAM_REVEAL_ISO = '2026-12-23T09:00:00+05:30';

export function isTeamNameRevealed(nowMs = Date.now()) {
  return nowMs >= new Date(TEAM_REVEAL_ISO).getTime();
}

export function normalizeCollegeSlug(collegeName = '') {
  return collegeName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
