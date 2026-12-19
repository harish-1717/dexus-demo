import { describe, expect, it, vi, beforeEach } from 'vitest';

const {
  mockVerifyIdToken,
  mockDocStore,
  mockEventsList,
  mockUserRegs,
  mockUserStudents,
  mockAdminDocUpdate,
  mockLotAlertsAdd,
} = vi.hoisted(() => ({
  mockVerifyIdToken: vi.fn(),
  mockDocStore: new Map(),
  mockEventsList: [],
  mockUserRegs: [],
  mockUserStudents: [],
  mockAdminDocUpdate: vi.fn(async () => {}),
  mockLotAlertsAdd: vi.fn(async () => ({ id: 'alert_1' })),
}));

vi.mock('firebase-admin', () => {
  const makeSnap = (id, data) => ({
    id,
    exists: data !== undefined,
    data: () => (data ? { ...data } : undefined),
  });

  const makeCollectionQuery = (name, filters = []) => ({
    __collection: name,
    __filters: filters,
    where(field, _op, value) {
      return makeCollectionQuery(name, [...filters, { field, value }]);
    },
    async get() {
      let rows = [];
      if (name === 'events') {
        rows = mockEventsList;
      } else if (name === 'registrations') {
        rows = mockUserRegs;
      } else if (name === 'students') {
        rows = mockUserStudents;
      } else {
        for (const [k, v] of mockDocStore.entries()) {
          if (k.startsWith(`${name}/`)) {
            rows.push({ id: k.split('/')[1], ...v });
          }
        }
      }
      const matched = filters.length
        ? rows.filter((r) => filters.every((f) => r[f.field] === f.value))
        : rows;
      return {
        empty: matched.length === 0,
        docs: matched.map((r) => ({ id: r.id, data: () => ({ ...r }) })),
      };
    },
    add: mockLotAlertsAdd,
  });

  const firestoreFn = () => ({
    doc: (p) => ({
      path: p,
      id: p.split('/').pop(),
      get: async () => makeSnap(p.split('/').pop(), mockDocStore.get(p)),
      update: (data) => mockAdminDocUpdate(p, data),
    }),
    collection: (name) => makeCollectionQuery(name),
    runTransaction: async (fn) => {
      const staged = new Map();
      const tx = {
        get: async (refOrQuery) => {
          if (refOrQuery.__collection) {
            return refOrQuery.get();
          }
          const val = staged.has(refOrQuery.path)
            ? staged.get(refOrQuery.path)
            : mockDocStore.get(refOrQuery.path);
          return makeSnap(refOrQuery.id, val);
        },
        set: (ref, data, opts) => {
          const prev = staged.has(ref.path) ? staged.get(ref.path) : mockDocStore.get(ref.path);
          staged.set(ref.path, opts?.merge && prev ? { ...prev, ...data } : { ...data });
        },
        update: (ref, data) => {
          const prev = staged.has(ref.path) ? staged.get(ref.path) : mockDocStore.get(ref.path);
          staged.set(ref.path, { ...(prev || {}), ...data });
        },
      };
      const result = await fn(tx);
      for (const [k, v] of staged.entries()) {
        mockDocStore.set(k, v);
      }
      return result;
    },
  });

  firestoreFn.FieldValue = {
    serverTimestamp: () => 'SERVER_TIMESTAMP',
    arrayUnion: (v) => [v],
  };

  const authFn = () => ({
    verifyIdToken: mockVerifyIdToken,
  });

  return {
    default: {
      apps: [],
      app: () => ({}),
      initializeApp: vi.fn(() => ({})),
      credential: { cert: vi.fn() },
      auth: authFn,
      firestore: firestoreFn,
    },
  };
});

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Vercel Admin & Registration API Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDocStore.clear();
    mockEventsList.length = 0;
    mockUserRegs.length = 0;
    mockUserStudents.length = 0;
    process.env.FIREBASE_PROJECT_ID = 'demo-project';
    process.env.FIREBASE_CLIENT_EMAIL = 'firebase-adminsdk@demo-project.iam.gserviceaccount.com';
    process.env.FIREBASE_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\\nFAKE\\n-----END PRIVATE KEY-----\\n';
  });

  it('rejects unauthenticated requests with 401', async () => {
    const { default: handler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await handler({ method: 'POST', headers: {}, body: {} }, res);
    expect(res.statusCode).toBe(401);
  });

  it('rejects non-admin users with 403', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'student-1', admin: false });

    const { default: handler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-student-token' },
        body: { registrationDocId: 'DX26-123456', paymentStatus: 'verified' },
      },
      res
    );
    expect(res.statusCode).toBe(403);
  });

  it('allows verified admin with claim to approve payment using lowercase statuses and sanitizes 500 errors', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'admin-1', admin: true });

    const { default: verifyHandler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await verifyHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-token' },
        body: {
          registrationDocId: 'DX26-123456',
          paymentStatus: 'verified',
          remarks: 'UTR matched',
        },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      paymentStatus: 'verified',
      registrationStatus: 'confirmed',
    });
    expect(mockAdminDocUpdate).toHaveBeenCalledTimes(1);
    expect(mockAdminDocUpdate).toHaveBeenCalledWith(
      'registrations/DX26-123456',
      expect.objectContaining({
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
        adminRemarks: 'UTR matched',
      })
    );

    // Ensure raw internal exceptions are not leaked in HTTP 500
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockAdminDocUpdate.mockRejectedValueOnce(new Error('SECRET_INTERNAL_STACK_DETAIL'));
    const errRes = createRes();
    await verifyHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-token' },
        body: { registrationDocId: 'DX26-123456', paymentStatus: 'verified' },
      },
      errRes
    );
    consoleErrSpy.mockRestore();
    expect(errRes.statusCode).toBe(500);
    expect(errRes.body).toEqual({ error: 'Internal server error' });
  });

  it('validates and updates registration status in lowercase on /api/admin/update-status', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'admin-1', admin: true });
    const { default: statusHandler } = await import('../api/admin/update-status.js');

    const badRes = createRes();
    await statusHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-token' },
        body: { registrationDocId: 'DX26-123456', registrationStatus: 'bogus' },
      },
      badRes
    );
    expect(badRes.statusCode).toBe(400);

    const okRes = createRes();
    await statusHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-token' },
        body: {
          registrationDocId: 'DX26-123456',
          registrationStatus: 'confirmed',
          remarks: 'Approved by desk',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body).toEqual({ ok: true, registrationStatus: 'confirmed' });
  });

  it('computes fees server-side, enforces conflicts, allocates lot atomically, and hides dexusNumber in /api/registrations/submit', async () => {
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockEventsList.push({
      id: 'prompt-wars',
      name: 'PROMPT WARS',
      category: 'Technical',
      pricingModel: 'per_person',
      registrationFee: 200,
      minMembers: 2,
      maxMembers: 2,
      registrationOpen: true,
    });

    const { default: submitHandler } = await import('../api/registrations/submit.js');

    // 1. Unauthenticated -> 401
    const unauthRes = createRes();
    await submitHandler({ method: 'POST', headers: {}, body: {} }, unauthRes);
    expect(unauthRes.statusCode).toBe(401);

    // 2. Valid submission ignores any forged totalAmount and computes 2 * 200 = 400
    mockVerifyIdToken.mockResolvedValue({ uid: 'uid_team_1', email: 'test1@gmail.com' });
    const okRes = createRes();
    await submitHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer token_1' },
        body: {
          collegeName: 'ANJAC',
          departmentName: 'B.Sc CS',
          transactionId: 'UTR123456789',
          eventEntries: [
            {
              event: { id: 'prompt-wars', registrationFee: 0, totalAmount: 0 },
              members: [
                { name: 'Arun Kumar', phone: '9876543210' },
                { name: 'Bala Murugan', phone: '9876543211' },
              ],
            },
          ],
        },
      },
      okRes
    );

    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.registrations).toHaveLength(1);
    expect(okRes.body.registrations[0].totalAmount).toBe(400);
    expect(okRes.body.registrations[0].dexusNumber).toBeUndefined();
    expect(okRes.body.allocation.dexusNumber).toBeUndefined();
    expect(mockDocStore.get('lotAllocations/anjac__bsc-cs')?.dexusNumber).toBe('DEXUS-01');
    expect(mockDocStore.get('teamAccounts/anjac__bsc-cs')?.ownerUid).toBe('uid_team_1');

    // 3. Conflicting combined team from another UID -> 409
    mockVerifyIdToken.mockResolvedValue({ uid: 'uid_team_2', email: 'test2@gmail.com' });
    const conflictRes = createRes();
    await submitHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer token_2' },
        body: {
          collegeName: 'ANJAC',
          departmentName: 'B.Sc CS and M.Sc CS',
          transactionId: 'UTR999999999',
          eventEntries: [
            {
              event: { id: 'prompt-wars' },
              members: [
                { name: 'Charan', phone: '9876543220', individualProgramme: 'B.Sc CS' },
                { name: 'Deepak', phone: '9876543221', individualProgramme: 'M.Sc CS' },
              ],
            },
          ],
        },
      },
      conflictRes
    );
    expect(conflictRes.statusCode).toBe(409);
    expect(conflictRes.body.code).toBe('STANDALONE_TEAM_ALREADY_EXISTS');

    // 4. Offline payment without transactionId -> 200 with paymentMode: 'offline' and transactionId: null
    mockVerifyIdToken.mockResolvedValue({ uid: 'uid_team_3', email: 'test3@gmail.com' });
    const offlineRes = createRes();
    await submitHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer token_3' },
        body: {
          collegeName: 'Mepco College',
          departmentName: 'MCA',
          paymentMode: 'offline',
          transactionId: null,
          eventEntries: [
            {
              event: { id: 'prompt-wars' },
              members: [
                { name: 'Eswar', phone: '9876543230' },
                { name: 'Farhan', phone: '9876543231' },
              ],
            },
          ],
        },
      },
      offlineRes
    );
    expect(offlineRes.statusCode).toBe(200);
    expect(offlineRes.body.registrations[0].paymentMode).toBe('offline');
    expect(offlineRes.body.registrations[0].transactionId).toBeNull();

    // 5. Duplicate transactionId for another online team -> 200 (allowed)
    mockVerifyIdToken.mockResolvedValue({ uid: 'uid_team_4', email: 'test4@gmail.com' });
    const dupTxRes = createRes();
    await submitHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer token_4' },
        body: {
          collegeName: 'Thiagarajar College',
          departmentName: 'B.Sc CS',
          paymentMode: 'online',
          transactionId: 'UTR123456789',
          eventEntries: [
            {
              event: { id: 'prompt-wars' },
              members: [
                { name: 'Gopi', phone: '9876543240' },
                { name: 'Hari', phone: '9876543241' },
              ],
            },
          ],
        },
      },
      dupTxRes
    );
    expect(dupTxRes.statusCode).toBe(200);
    expect(dupTxRes.body.registrations[0].paymentMode).toBe('online');
    expect(dupTxRes.body.registrations[0].transactionId).toBe('UTR123456789');

    // 6. Invalid paymentMode -> 400
    const badModeRes = createRes();
    await submitHandler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer token_4' },
        body: {
          collegeName: 'Thiagarajar College',
          departmentName: 'B.Sc CS',
          paymentMode: 'crypto',
          transactionId: 'UTR123456789',
          eventEntries: [{ event: { id: 'prompt-wars' }, members: [{ name: 'Gopi', phone: '9876543240' }, { name: 'Hari', phone: '9876543241' }] }],
        },
      },
      badModeRes
    );
    expect(badModeRes.statusCode).toBe(400);

    consoleErrSpy.mockRestore();
  });
});
