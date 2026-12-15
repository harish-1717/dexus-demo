import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  setPersistence,
  browserLocalPersistence,
  signOut,
  onAuthStateChanged,
  updateProfile,
  getIdTokenResult,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db, isFirebaseConfigured } from './firebase';

function requireFirebase() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      'Firebase is not configured yet. Check your .env Firebase settings.'
    );
  }
}

export async function ensureUserProfile(user, extra = {}) {
  if (!user || !db) return null;
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  if (!existing.exists()) {
    const payload = {
      uid: user.uid,
      displayName: extra.displayName || user.displayName || '',
      email: (user.email || '').trim().toLowerCase(),
      role: 'participant',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    return payload;
  }
  const existingData = existing.data();
  await setDoc(
    userRef,
    {
      displayName: extra.displayName || user.displayName || existingData.displayName || '',
      email: (user.email || existingData.email || '').trim().toLowerCase(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return existingData;
}

export async function fetchUserProfile(uid) {
  if (!uid || !db || !isFirebaseConfigured) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

/**
 * Admin-only Google Sign-In redirect completion & popup login.
 * Participants must authenticate via Email and Password only.
 */
export async function completeGoogleRedirectSignIn() {
  if (!isFirebaseConfigured || !auth) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      await ensureUserProfile(result.user);
      return result.user;
    }
    return null;
  } catch (err) {
    if (err?.code && err.code !== 'auth/no-auth-event') {
      throw err;
    }
    return null;
  }
}

export async function signInAdminWithGoogle() {
  requireFirebase();
  await setPersistence(auth, browserLocalPersistence);
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(credential.user);
    return credential.user;
  } catch (error) {
    const code = error?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

export async function registerWithEmail({ name = '', email, password }) {
  requireFirebase();
  await setPersistence(auth, browserLocalPersistence);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  if (name && name.trim()) {
    await updateProfile(credential.user, { displayName: name.trim() });
  }
  await ensureUserProfile(credential.user, { displayName: name?.trim() || '' });
  return credential.user;
}

export async function signInWithEmail({ email, password }) {
  requireFirebase();
  await setPersistence(auth, browserLocalPersistence);
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function resetPasswordWithEmail(email) {
  requireFirebase();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function checkIsAdmin(user) {
  if (!user || !isFirebaseConfigured) return false;

  try {
    const tokenResult = await getIdTokenResult(user, true);
    if (tokenResult?.claims?.admin === true) {
      return true;
    }
  } catch {
    try {
      const cachedResult = await getIdTokenResult(user, false);
      if (cachedResult?.claims?.admin === true) {
        return true;
      }
    } catch {
      // Continue to Firestore admins roster check below
    }
  }

  if (db) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists() && adminSnap.data()?.active === true) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function getFriendlyAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In to access your shared team portal.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/missing-password':
      return 'Please enter your team password.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please verify your shared team credentials.';
    case 'auth/operation-not-allowed':
      return 'Email/Password authentication is not enabled in Firebase Console yet.';
    case 'auth/popup-closed-by-user':
      return 'Admin Google sign-in popup was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Redirecting to Google Sign-In...';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few moments and try again.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}
