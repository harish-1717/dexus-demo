import admin from 'firebase-admin';
import { verifyAdminRequest, sendApiError } from './_firebaseAdmin.js';

const VALID_REG_STATUSES = ['pending', 'confirmed', 'approved', 'rejected', 'cancelled'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { uid, db } = await verifyAdminRequest(req);
    const { registrationDocId, registrationStatus, remarks = '' } = req.body || {};

    if (!registrationDocId || typeof registrationDocId !== 'string') {
      return res.status(400).json({ error: 'registrationDocId is required.' });
    }

    const normalizedStatus = String(registrationStatus || '').trim().toLowerCase();
    if (!VALID_REG_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({ error: 'Invalid registrationStatus value.' });
    }

    const safeRemarks = String(remarks ?? '').slice(0, 500);
    const updateData = {
      registrationStatus: normalizedStatus,
      updatedBy: uid,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      statusHistory: admin.firestore.FieldValue.arrayUnion({
        action: 'status_update',
        registrationStatus: normalizedStatus,
        remarks: safeRemarks,
        by: uid,
        at: new Date().toISOString(),
      }),
    };
    if (safeRemarks) {
      updateData.adminRemarks = safeRemarks;
    }

    await db.doc(`registrations/${registrationDocId}`).update(updateData);

    return res.status(200).json({ ok: true, registrationStatus: normalizedStatus });
  } catch (err) {
    return sendApiError(res, err);
  }
}
