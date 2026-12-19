import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';

let testEnv;

function validRegistrationData(userId, overrides = {}) {
  return {
    registrationId: 'DX26-A7K9M2',
    userId,
    userEmail: 'team@anjac.edu',
    userName: 'Priya Dharshini',
    collegeId: 'anjac',
    collegeName: 'Ayya Nadar Janaki Ammal College',
    departmentId: 'bsc-cs',
    departmentName: 'B.Sc CS',
    eventId: 'python-clash',
    eventName: 'PYTHON CLASH',
    members: [
      {
        participantId: 'PRT-12345678',
        name: 'Priya Dharshini',
        phone: '9876543210',
        individualProgramme: 'B.Sc CS',
      },
    ],
    participantCount: 1,
    pricingModel: 'per_person',
    unitFee: 200,
    registrationFee: 200,
    totalAmount: 200,
    paymentStatus: 'pending',
    registrationStatus: 'pending',
    paymentMode: 'online',
    transactionId: 'UPI435812904412',
    verifiedBy: null,
    verifiedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

describe('DEXUS 2K26 Firestore Security Rules', () => {
  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'dexus-2k26-test',
      firestore: { rules, host: '127.0.0.1', port: 8080 },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  it('denies unauthenticated access to private collections while allowing public event reads', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'events', 'python-clash')));
    await assertFails(getDoc(doc(anonDb, 'registrations', 'DX26-A7K9M2')));
    await assertFails(getDoc(doc(anonDb, 'lotAllocations', 'anjac__bsc-cs')));
    await assertFails(
      setDoc(doc(anonDb, 'registrations', 'DX26-A7K9M2'), validRegistrationData('user-1'))
    );
  });

  it('prevents role self-escalation on user profile', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        role: 'admin',
      })
    );
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        role: 'participant',
      })
    );
    await assertFails(updateDoc(doc(aliceDb, 'users', 'alice'), { role: 'admin' }));
  });

  it('blocks direct lotPool exhaustion, teamAccounts squatting, and forged registration fees', async () => {
    const malloryDb = testEnv.authenticatedContext('mallory').firestore();

    // Direct lotPool write without a matching lotAllocations doc must fail
    await assertFails(
      setDoc(doc(malloryDb, 'lotPool', 'phoenix'), {
        lotId: 'phoenix',
        status: 'allocated',
        allocationId: 'fake__dept',
      })
    );

    // Direct teamAccounts creation without matching lotAllocations + user binding must fail
    await assertFails(
      setDoc(doc(malloryDb, 'teamAccounts', 'anjac__bsc-cs'), {
        teamKey: 'anjac__bsc-cs',
        collegeId: 'anjac',
        departmentId: 'bsc-cs',
        ownerUid: 'mallory',
      })
    );

    // Seed authoritative event and valid allocation for Alice
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'events', 'python-clash'), {
        id: 'python-clash',
        name: 'PYTHON CLASH',
        pricingModel: 'per_person',
        registrationFee: 200,
        minMembers: 1,
        maxMembers: 1,
        registrationOpen: true,
      });
      await setDoc(doc(ctx.firestore(), 'lotAllocations', 'anjac__bsc-cs'), {
        allocationId: 'anjac__bsc-cs',
        collegeId: 'anjac',
        departmentId: 'bsc-cs',
        lotId: 'phoenix',
        lotName: 'PHOENIX',
        dexusSequence: 1,
        dexusNumber: 'DEXUS-01',
        allocationStatus: 'allocated',
      });
    });

    const aliceDb = testEnv.authenticatedContext('alice').firestore();

    // Forged status or fee must fail
    await assertFails(
      setDoc(
        doc(aliceDb, 'registrations', 'DX26-A7K9M2'),
        validRegistrationData('alice', { paymentStatus: 'verified' })
      )
    );
    await assertFails(
      setDoc(
        doc(aliceDb, 'registrations', 'DX26-A7K9M2'),
        validRegistrationData('alice', { totalAmount: 0, registrationFee: 0 })
      )
    );

    // Valid atomic registration batch succeeds
    const batch = writeBatch(aliceDb);
    batch.set(doc(aliceDb, 'registrations', 'DX26-A7K9M2'), validRegistrationData('alice'));
    batch.set(doc(aliceDb, 'teamAccounts', 'anjac__bsc-cs'), {
      teamKey: 'anjac__bsc-cs',
      collegeId: 'anjac',
      departmentId: 'bsc-cs',
      ownerUid: 'alice',
    });
    batch.set(doc(aliceDb, 'users', 'alice'), {
      uid: 'alice',
      email: 'team@anjac.edu',
      role: 'participant',
      teamKey: 'anjac__bsc-cs',
      collegeId: 'anjac',
      departmentId: 'bsc-cs',
    });
    await assertSucceeds(batch.commit());

    await assertFails(
      updateDoc(doc(aliceDb, 'registrations', 'DX26-A7K9M2'), { paymentStatus: 'verified' })
    );
    await assertFails(deleteDoc(doc(aliceDb, 'registrations', 'DX26-A7K9M2')));
  });

  it('prevents participant from listing registrations or lotAllocations', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'registrations', 'DX26-A7K9M2'), validRegistrationData('alice'));
      await setDoc(doc(ctx.firestore(), 'lotAllocations', 'anjac__bsc-cs'), {
        allocationId: 'anjac__bsc-cs',
        dexusNumber: 'DEXUS-01',
      });
    });

    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(getDoc(doc(bobDb, 'registrations', 'DX26-A7K9M2')));
    await assertFails(getDocs(collection(bobDb, 'registrations')));
    await assertFails(getDocs(collection(bobDb, 'lotAllocations')));
  });

  it('allows authorized Admin to list registrations, list allocations, and verify payments', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'registrations', 'DX26-A7K9M2'), validRegistrationData('alice'));
      await setDoc(doc(ctx.firestore(), 'lotAllocations', 'anjac__bsc-cs'), {
        allocationId: 'anjac__bsc-cs',
        dexusNumber: 'DEXUS-01',
      });
    });

    const adminDb = testEnv.authenticatedContext('admin-uid', { admin: true }).firestore();
    await assertSucceeds(getDocs(collection(adminDb, 'registrations')));
    await assertSucceeds(getDocs(collection(adminDb, 'lotAllocations')));
    await assertSucceeds(
      updateDoc(doc(adminDb, 'registrations', 'DX26-A7K9M2'), {
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
      })
    );
  });
});
