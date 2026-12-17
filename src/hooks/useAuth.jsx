import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  subscribeToAuth,
  checkIsAdmin,
  logoutUser,
  registerWithEmail,
  signInWithEmail,
  resetPasswordWithEmail,
  signInAdminWithGoogle,
  completeGoogleRedirectSignIn,
  fetchUserProfile,
} from '../firebase/auth';
import { isFirebaseConfigured } from '../firebase/firebase';
import { fetchUserRegistrations } from '../firebase/firestore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userRegistrations, setUserRegistrations] = useState([]);

  const refreshRegistrations = useCallback(async (uid) => {
    const targetUid = uid || user?.uid;
    if (!targetUid || !isFirebaseConfigured) {
      setUserRegistrations([]);
      setUserProfile(null);
      return [];
    }
    try {
      const needsProfile = !userProfile || userProfile.uid !== targetUid;
      const [list, profile] = await Promise.all([
        fetchUserRegistrations(targetUid),
        needsProfile ? fetchUserProfile(targetUid) : Promise.resolve(userProfile),
      ]);
      setUserRegistrations(list);
      if (needsProfile) {
        setUserProfile(profile);
      }
      return list;
    } catch {
      setUserRegistrations([]);
      return [];
    }
  }, [user?.uid, userProfile]);

  useEffect(() => {
    let mounted = true;

    const unsubscribe = subscribeToAuth(async (currentUser) => {
      if (!mounted) return;
      setUser(currentUser);
      if (currentUser) {
        const [adminStatus, regs, profile] = await Promise.all([
          checkIsAdmin(currentUser),
          fetchUserRegistrations(currentUser.uid).catch(() => []),
          fetchUserProfile(currentUser.uid).catch(() => null),
        ]);
        if (!mounted) return;
        setIsAdmin(adminStatus);
        setUserRegistrations(regs);
        setUserProfile(profile);
      } else {
        setIsAdmin(false);
        setUserRegistrations([]);
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const existingRegistration =
    userRegistrations.find((r) => r.registrationStatus !== 'cancelled') ||
    userRegistrations[0] ||
    null;

  const teamIdentity = existingRegistration
    ? {
        teamKey:
          existingRegistration.allocationId ||
          `${existingRegistration.collegeId}__${existingRegistration.departmentId}`,
        collegeId: existingRegistration.collegeId || '',
        collegeName: existingRegistration.collegeName || '',
        collegeLocation: existingRegistration.collegeLocation || '',
        departmentId: existingRegistration.departmentId || '',
        departmentName: existingRegistration.departmentName || '',
        lotId: existingRegistration.lotId || '',
        lotName: existingRegistration.lotName || '',
      }
    : userProfile?.teamKey
    ? {
        teamKey: userProfile.teamKey,
        collegeId: userProfile.collegeId || '',
        collegeName: userProfile.collegeName || '',
        collegeLocation: userProfile.collegeLocation || '',
        departmentId: userProfile.departmentId || '',
        departmentName: userProfile.departmentName || '',
        lotId: userProfile.lotId || '',
        lotName: userProfile.lotName || '',
      }
    : null;

  const value = {
    user,
    userProfile,
    teamIdentity,
    isAdmin,
    authLoading,
    isFirebaseConfigured,
    userRegistrations,
    existingRegistration,
    refreshRegistration: refreshRegistrations,
    refreshRegistrations,
    signInWithEmail,
    registerWithEmail,
    resetPasswordWithEmail,
    signInAdminWithGoogle,
    completeGoogleRedirectSignIn,
    logout: logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
