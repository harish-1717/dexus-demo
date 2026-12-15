import admin from 'firebase-admin';

function getServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } catch {
      throw new Error('Invalid Firebase service account configuration.');
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin credentials are not configured on the server.');
  }

  return { projectId, clientEmail, privateKey };
}

export function getAdminApp() {
  if (admin.apps.length > 0) {
    return admin.app();
  }
  const serviceAccount = getServiceAccount();
  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

function extractBearerToken(req) {
  const authHeader = req.headers?.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const err = new Error('Missing Authorization Bearer token.');
    err.statusCode = 401;
    throw err;
  }
  return match[1];
}

export async function verifyUserRequest(req) {
  const token = extractBearerToken(req);
  const app = getAdminApp();
  let decoded;
  try {
    decoded = await admin.auth(app).verifyIdToken(token, true);
  } catch {
    const err = new Error('Invalid or expired authentication token.');
    err.statusCode = 401;
    throw err;
  }

  return {
    app,
    uid: decoded.uid,
    email: (decoded.email || '').trim().toLowerCase(),
    decoded,
    db: admin.firestore(app),
  };
}

export async function verifyAdminRequest(req) {
  const { app, uid, decoded, db } = await verifyUserRequest(req);

  let authorized = decoded.admin === true;
  if (!authorized) {
    const adminDoc = await db.doc(`admins/${uid}`).get();
    authorized = adminDoc.exists && adminDoc.data()?.active === true;
  }

  if (!authorized) {
    const err = new Error('Forbidden: caller does not hold admin privileges.');
    err.statusCode = 403;
    throw err;
  }

  return { app, uid, db };
}

export function sendApiError(res, err, fallbackMessage = 'Internal server error') {
  const status = Number(err?.statusCode);
  if (status >= 400 && status < 500) {
    const payload = { error: err.message || 'Bad request' };
    if (err.code) payload.code = err.code;
    return res.status(status).json(payload);
  }
  console.error('[API Error]', err);
  return res.status(500).json({ error: fallbackMessage });
}
