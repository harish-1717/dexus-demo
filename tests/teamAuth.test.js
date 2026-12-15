import { describe, expect, it, vi, beforeEach } from 'vitest';

const {
  authMock,
  firestoreStore,
  setPersistenceMock,
  createUserMock,
  signInEmailMock,
  resetPasswordMock,
  updateProfileMock,
} = vi.hoisted(() => ({
  authMock: { currentUser: null },
  firestoreStore: new Map(),
  setPersistenceMock: vi.fn(async () => {}),
  createUserMock: vi.fn(async (_auth, email) => ({
    user: { uid: 'uid_new_team', email, displayName: '' },
  })),
  signInEmailMock: vi.fn(async (_auth, email) => ({
    user: { uid: 'uid_existing_team', email, displayName: '' },
  })),
  resetPasswordMock: vi.fn(async () => {}),
  updateProfileMock: vi.fn(async () => {}),
}));

vi.mock('../src/firebase/firebase', () => ({
  auth: authMock,
  googleProvider: { providerId: 'google.com' },
  db: { __mockDb: true },
  isFirebaseConfigured: true,
}));

vi.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: (...args) => createUserMock(...args),
  signInWithEmailAndPassword: (...args) => signInEmailMock(...args),
  sendPasswordResetEmail: (...args) => resetPasswordMock(...args),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(async () => null),
  setPersistence: (...args) => setPersistenceMock(...args),
  browserLocalPersistence: 'LOCAL',
  signOut: vi.fn(async () => {}),
  onAuthStateChanged: vi.fn(() => () => {}),
  updateProfile: (...args) => updateProfileMock(...args),
  getIdTokenResult: vi.fn(async () => ({ claims: {} })),
}));

vi.mock('../src/firebase/lotAllocation', () => ({
  allocateGlobalTeamLot: vi.fn(async ({ collegeId, departmentId, collegeName, departmentName }) => ({
    allocationId: `${collegeId}__${departmentId}`,
    collegeId,
    departmentId,
    collegeName,
    departmentName,
    lotId: 'phoenix',
    lotName: 'PHOENIX',
    dexusNumber: 'DEXUS-01',
    newlyAllocated: true,
  })),
  initializeLotPoolAdmin: vi.fn(async () => {}),
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db, name) => ({ __collection: name }),
  doc: (_db, coll, id) => ({
    path: `${coll}/${id || `auto_${firestoreStore.size + 1}`}`,
    id: id || `auto_${firestoreStore.size + 1}`,
    coll,
  }),
  serverTimestamp: () => 'SERVER_TIMESTAMP',
  getDoc: vi.fn(async (ref) => {
    const data = firestoreStore.get(ref.path);
    return {
      id: ref.id,
      exists: () => data !== undefined,
      data: () => (data ? { ...data } : undefined),
    };
  }),
  getDocs: vi.fn(async () => ({ docs: [], empty: true })),
  setDoc: vi.fn(async (ref, data, opts) => {
    const prev = firestoreStore.get(ref.path);
    firestoreStore.set(ref.path, opts?.merge && prev ? { ...prev, ...data } : { ...data });
  }),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  addDoc: vi.fn(),
  query: (ref) => ref,
  where: () => ({}),
  orderBy: () => ({}),
  limit: () => ({}),
  startAfter: () => ({}),
  arrayUnion: (v) => [v],
  writeBatch: () => {
    const ops = [];
    return {
      set: (ref, data, opts) => ops.push([ref.path, data, opts]),
      update: (ref, data) => ops.push([ref.path, data, { merge: true }]),
      commit: async () => {
        for (const [path, data, opts] of ops) {
          const prev = firestoreStore.get(path);
          firestoreStore.set(path, opts?.merge && prev ? { ...prev, ...data } : { ...data });
        }
      },
    };
  },
}));

import {
  registerWithEmail,
  signInWithEmail,
  resetPasswordWithEmail,
  getFriendlyAuthError,
} from '../src/firebase/auth';
import { createMultiEventRegistrations } from '../src/firebase/firestore';

describe('Participant Email & Password Team Authentication', () => {
  beforeEach(() => {
    firestoreStore.clear();
    setPersistenceMock.mockClear();
    createUserMock.mockClear();
    signInEmailMock.mockClear();
    resetPasswordMock.mockClear();
  });

  it('registers a team account with browser-local persistence and never stores passwords in Firestore', async () => {
    const user = await registerWithEmail({
      email: '  Team.DS@Anjac.EDU  ',
      password: 'StrongPassword123',
    });

    expect(setPersistenceMock).toHaveBeenCalledWith(authMock, 'LOCAL');
    expect(createUserMock).toHaveBeenCalledWith(authMock, 'team.ds@anjac.edu', 'StrongPassword123');
    expect(user.email).toBe('team.ds@anjac.edu');

    const storedUserDoc = firestoreStore.get('users/uid_new_team');
    expect(storedUserDoc).toMatchObject({
      uid: 'uid_new_team',
      email: 'team.ds@anjac.edu',
      role: 'participant',
    });
    expect(storedUserDoc.password).toBeUndefined();
  });

  it('signs in an existing shared team account with browser-local persistence and supports password reset', async () => {
    const user = await signInWithEmail({
      email: 'Team.DS@Anjac.EDU',
      password: 'StrongPassword123',
    });

    expect(setPersistenceMock).toHaveBeenCalledWith(authMock, 'LOCAL');
    expect(signInEmailMock).toHaveBeenCalledWith(authMock, 'team.ds@anjac.edu', 'StrongPassword123');
    expect(user.uid).toBe('uid_existing_team');

    await resetPasswordWithEmail('Team.DS@Anjac.EDU');
    expect(resetPasswordMock).toHaveBeenCalledWith(authMock, 'team.ds@anjac.edu');
  });

  it('returns clear messages for common email/password auth errors', () => {
    expect(getFriendlyAuthError({ code: 'auth/email-already-in-use' })).toContain('already exists');
    expect(getFriendlyAuthError({ code: 'auth/weak-password' })).toContain('6 characters');
    expect(getFriendlyAuthError({ code: 'auth/invalid-credential' })).toContain('Incorrect email or password');
    expect(getFriendlyAuthError({ code: 'auth/operation-not-allowed' })).toContain('Email/Password authentication');
  });
});

describe('Shared College-Department Team Binding Enforcement', () => {
  beforeEach(() => {
    firestoreStore.clear();
  });

  const sampleEventEntry = (id = 'python-clash', name = 'Python Clash') => [
    {
      event: { id, name, category: 'Technical', pricingModel: 'per_person', registrationFee: 200 },
      members: [{ name: 'Arun Kumar', phone: '9876543210' }],
    },
  ];

  it('binds a college-department to one shared team UID and blocks duplicate team accounts or cross-team misuse', async () => {
    // 1. Team 1 registers Mepco + MCA (standalone PG team key)
    const first = await createMultiEventRegistrations({
      userId: 'uid_team_mepco',
      userEmail: 'mca-team@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'MCA',
      eventEntries: sampleEventEntry('python-clash', 'Python Clash'),
      transactionId: 'UPI1234567890',
    });

    expect(first.registrations).toHaveLength(1);
    expect(firestoreStore.get('teamAccounts/mepco-college__mca')?.ownerUid).toBe('uid_team_mepco');
    expect(firestoreStore.get('users/uid_team_mepco')?.teamKey).toBe('mepco-college__mca');

    // 2. Same shared team account (teammate on another phone) can add another event for Mepco + MCA
    const second = await createMultiEventRegistrations({
      userId: 'uid_team_mepco',
      userEmail: 'mca-team@mepco.edu',
      collegeName: 'Mepco College',
      departmentName: 'MCA',
      eventEntries: sampleEventEntry('ai-director', 'AI Director'),
      transactionId: 'UPI9999999999',
    });
    expect(second.registrations).toHaveLength(1);

    // 3. Another student creating a separate account cannot register for Mepco + MCA
    await expect(
      createMultiEventRegistrations({
        userId: 'uid_duplicate_student',
        userEmail: 'other@student.com',
        collegeName: 'Mepco College',
        departmentName: 'MCA',
        eventEntries: sampleEventEntry('prompt-wars', 'Prompt Wars'),
        transactionId: 'UPI8888888888',
      })
    ).rejects.toMatchObject({ code: 'TEAM_ACCOUNT_ALREADY_EXISTS' });

    // 4. Same shared team account cannot register under a different college/department
    await expect(
      createMultiEventRegistrations({
        userId: 'uid_team_mepco',
        userEmail: 'mca-team@mepco.edu',
        collegeName: 'Other College',
        departmentName: 'BCA',
        eventEntries: sampleEventEntry('prompt-wars', 'Prompt Wars'),
        transactionId: 'UPI7777777777',
      })
    ).rejects.toMatchObject({ code: 'TEAM_ACCOUNT_MISMATCH' });
  });
});
