import { createMultiEventRegistrations } from '../firebase/firestore';
import { auth, isFirebaseConfigured } from '../firebase/firebase';

const USE_REGISTRATION_API = import.meta.env.VITE_USE_REGISTRATION_API === 'true';

async function callRegistrationApi(payload) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Authentication required');
  const idToken = await user.getIdToken();
  const res = await fetch('/api/registrations/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Server error (${res.status})`);
    if (data.code) err.code = data.code;
    throw err;
  }
  return data;
}

export async function submitSymposiumRegistration(formData, callbacks = {}) {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured yet. Check your .env Firebase settings.'
    );
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with your team email and password before submitting your registration.');
  }

  callbacks.onStatus?.('Allocating global team identity & generating pass IDs...');

  if (USE_REGISTRATION_API) {
    return callRegistrationApi({
      userEmail: currentUser.email || '',
      userName: currentUser.displayName || formData.eventEntries?.[0]?.members?.[0]?.name || '',
      collegeId: formData.collegeId || '',
      collegeName: formData.collegeName,
      collegeLocation: formData.collegeLocation || '',
      departmentName: formData.departmentName,
      departmentSelection: formData.departmentSelection || null,
      eventEntries: formData.eventEntries,
      paymentMode: formData.paymentMode || 'online',
      transactionId: formData.transactionId ?? null,
    });
  }

  const result = await createMultiEventRegistrations({
    userId: currentUser.uid,
    userEmail: currentUser.email || '',
    userName: currentUser.displayName || formData.eventEntries?.[0]?.members?.[0]?.name || '',
    userPhotoUrl: currentUser.photoURL || '',
    collegeId: formData.collegeId || '',
    collegeName: formData.collegeName,
    collegeLocation: formData.collegeLocation || '',
    departmentName: formData.departmentName,
    departmentSelection: formData.departmentSelection || null,
    eventEntries: formData.eventEntries,
    paymentMode: formData.paymentMode || 'online',
    transactionId: formData.transactionId ?? null,
  });

  return result;
}
