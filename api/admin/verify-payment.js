import admin from 'firebase-admin';
import { verifyAdminRequest, sendApiError } from './_firebaseAdmin.js';

const VALID_PAYMENT_STATUSES = ['pending', 'verified', 'rejected'];
const VALID_REG_STATUSES = ['pending', 'confirmed', 'approved', 'rejected', 'cancelled'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { uid, db } = await verifyAdminRequest(req);
    const { registrationDocId, paymentStatus, registrationStatus, remarks = '' } = req.body || {};

    if (!registrationDocId || typeof registrationDocId !== 'string') {
      return res.status(400).json({ error: 'registrationDocId is required.' });
    }

    const normalizedPayment = String(paymentStatus || '').trim().toLowerCase();
    if (!VALID_PAYMENT_STATUSES.includes(normalizedPayment)) {
      return res.status(400).json({ error: 'Invalid paymentStatus value.' });
    }

    const normalizedReqReg = registrationStatus
      ? String(registrationStatus).trim().toLowerCase()
      : '';
    if (normalizedReqReg && !VALID_REG_STATUSES.includes(normalizedReqReg)) {
      return res.status(400).json({ error: 'Invalid registrationStatus value.' });
    }

    const nextRegStatus =
      normalizedReqReg ||
      (normalizedPayment === 'verified'
        ? 'confirmed'
        : normalizedPayment === 'rejected'
        ? 'rejected'
        : 'pending');

    const safeRemarks = String(remarks ?? '').slice(0, 500);
    const now = admin.firestore.FieldValue.serverTimestamp();

    await db.doc(`registrations/${registrationDocId}`).update({
      paymentStatus: normalizedPayment,
      registrationStatus: nextRegStatus,
      adminRemarks: safeRemarks,
      verifiedBy: uid,
      verifiedAt: normalizedPayment === 'pending' ? null : now,
      updatedBy: uid,
      updatedAt: now,
      statusHistory: admin.firestore.FieldValue.arrayUnion({
        action: 'payment_verification',
        paymentStatus: normalizedPayment,
        registrationStatus: nextRegStatus,
        remarks: safeRemarks,
        by: uid,
        at: new Date().toISOString(),
      }),
    });

    return res.status(200).json({
      ok: true,
      paymentStatus: normalizedPayment,
      registrationStatus: nextRegStatus,
    });
  } catch (err) {
    return sendApiError(res, err);
  }
}
