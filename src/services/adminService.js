import {
  fetchAllRegistrationsAdmin,
  fetchRegistrationsPaginatedAdmin,
  updatePaymentVerificationAdmin,
  updateRegistrationStatusAdmin,
  fetchAllCollegesAdmin,
  createCollegeAdmin,
  updateCollegeAdmin,
  fetchAllDepartmentsAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
  fetchEvents,
  createEventAdmin,
  updateEventAdmin,
  deleteEventAdmin,
  fetchAllStudentsAdmin,
  fetchEventExportSourceDataAdmin,
  fetchPaymentSettings,
  updatePaymentSettingsAdmin,
  seedInitialDataAdmin,
  fetchEventResultSummariesAdmin,
  fetchEventResultsAdmin,
} from '../firebase/firestore';
import {
  initializeLotPoolAdmin,
  fetchGlobalLotOverviewAdmin,
  manualAllocateLotAdmin,
  reassignLotAdmin,
} from '../firebase/lotAllocation';
import { auth, app } from '../firebase/firebase';
import { checkIsAdmin } from '../firebase/auth';
import { buildEventParticipantsExport } from '../utils/eventParticipantsExport';

const USE_ADMIN_API = import.meta.env.VITE_USE_ADMIN_API === 'true';

async function callAdminApi(endpoint, payload) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Authentication required');
  const idToken = await user.getIdToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Server error (${res.status})`);
  }
  return data;
}

export async function getAdminRegistrations() {
  return fetchAllRegistrationsAdmin();
}

export async function getAdminRegistrationsPage(opts) {
  return fetchRegistrationsPaginatedAdmin(opts);
}

export async function verifyOrRejectPayment({
  registrationDocId,
  paymentStatus,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  if (USE_ADMIN_API) {
    return callAdminApi('/api/admin/verify-payment', {
      registrationDocId,
      paymentStatus,
      registrationStatus,
      remarks,
    });
  }
  return updatePaymentVerificationAdmin({
    registrationDocId,
    paymentStatus,
    registrationStatus,
    adminUid,
    remarks,
  });
}

export async function setRegistrationStatus({
  registrationDocId,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  if (USE_ADMIN_API) {
    return callAdminApi('/api/admin/update-status', {
      registrationDocId,
      registrationStatus,
      remarks,
    });
  }
  return updateRegistrationStatusAdmin({
    registrationDocId,
    registrationStatus,
    adminUid,
    remarks,
  });
}

export async function exportEventParticipantsJsonAdmin({ event }) {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Administrator sign-in is required to export event participants.');
  }
  const authorized = await checkIsAdmin(currentUser);
  if (!authorized) {
    throw new Error('Unauthorized: only approved DEXUS administrators may export event data.');
  }
  if (!event || !event.id) {
    throw new Error('No event selected. Please select an event to export.');
  }

  const sourceData = await fetchEventExportSourceDataAdmin(event.id);
  return buildEventParticipantsExport({
    event,
    ...sourceData,
  });
}

/**
 * Fetches both `event result summaries` and `event results` once in parallel
 * for the Admin Results & Rankings dashboard (read-only).
 */
export async function fetchResultsDashboardDataAdmin() {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Administrator sign-in is required to view event results.');
  }
  const authorized = await checkIsAdmin(currentUser);
  if (!authorized) {
    throw new Error('Unauthorized: only approved DEXUS administrators may view results.');
  }

  const [summariesSettled, resultsSettled] = await Promise.allSettled([
    fetchEventResultSummariesAdmin(),
    fetchEventResultsAdmin(),
  ]);

  const errors = [];
  const summaries = summariesSettled.status === 'fulfilled' ? summariesSettled.value : [];
  if (summariesSettled.status === 'rejected') {
    errors.push(`event result summaries: ${summariesSettled.reason?.message || 'Read failed'}`);
  }

  const results = resultsSettled.status === 'fulfilled' ? resultsSettled.value : [];
  if (resultsSettled.status === 'rejected') {
    errors.push(`event results: ${resultsSettled.reason?.message || 'Read failed'}`);
  }

  if (errors.length === 2) {
    throw new Error(errors.join(' | '));
  }

  if (import.meta.env.DEV) {
    const sanitizeSample = (doc) => {
      if (!doc || typeof doc !== 'object') return doc;
      const clone = { ...doc };
      if (Array.isArray(clone.members)) {
        clone.members = clone.members.map((m, idx) => ({
          name: m?.name ? `[Member ${idx + 1}]` : '',
          individualProgramme: m?.individualProgramme || m?.programme || '',
        }));
      }
      if (clone.registration && typeof clone.registration === 'object') {
        clone.registration = {
          ...clone.registration,
          email: clone.registration.email ? '[REDACTED]' : undefined,
          phone: clone.registration.phone ? '[REDACTED]' : undefined,
        };
      }
      return clone;
    };

    console.group('[DEXUS Results Diagnostic] Firestore Fetch');
    console.log('Connected Firebase projectId:', app?.options?.projectId || 'unknown');
    console.log('Collections read:', ['event result summaries', 'event results']);
    console.log('event result summaries count:', summaries.length, 'IDs:', summaries.map((d) => d.id));
    if (summaries[0]) {
      console.log('Summary field names:', Object.keys(summaries[0]));
      console.log('Sample summary:', sanitizeSample(summaries[0]));
    }
    console.log('event results count:', results.length, 'IDs:', results.map((d) => d.id));
    if (results[0]) {
      console.log('Result field names:', Object.keys(results[0]));
      console.log('Sample result (redacted):', sanitizeSample(results[0]));
    }
    console.groupEnd();
  }

  return {
    summaries,
    results,
    warning: errors.length > 0 ? errors.join(' | ') : '',
    fetchedAt: new Date().toISOString(),
  };
}

export {
  fetchAllCollegesAdmin,
  createCollegeAdmin,
  updateCollegeAdmin,
  fetchAllDepartmentsAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
  fetchEvents,
  createEventAdmin,
  updateEventAdmin,
  deleteEventAdmin,
  fetchAllStudentsAdmin,
  fetchPaymentSettings,
  updatePaymentSettingsAdmin,
  seedInitialDataAdmin,
  initializeLotPoolAdmin,
  fetchGlobalLotOverviewAdmin,
  manualAllocateLotAdmin,
  reassignLotAdmin,
};
