import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { UserProfile, UserRoleType } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: UserRoleType;
  isAdmin: boolean;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'state' | 'city' | 'address' | 'preferredHubId'>>) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  role: 'customer',
  isAdmin: false,
  authReady: false,
  signingIn: false,
  authError: null,
  signInWithGoogle: async () => {},
  signOut: async () => {},
  saveProfile: async () => {},
  clearAuthError: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRoleType>('customer');
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
  }, []);

  const hydrateUser = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const isBootstrappedAdmin =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    // Load or initialize profile PII doc
    try {
      const profileRef = doc(db, 'profiles', uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else if (firebaseUser.emailVerified && firebaseUser.email) {
        const newProfile: Record<string, unknown> = {
          uid,
          displayName: (firebaseUser.displayName || firebaseUser.email.split('@')[0] || 'Customer').slice(0, 120),
          email: firebaseUser.email.slice(0, 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(profileRef, newProfile);
        setProfile({
          uid,
          displayName: String(newProfile.displayName),
          email: String(newProfile.email),
        });
      }
    } catch (error) {
      console.warn('Profile hydration warning:', error);
    }

    // Determine trusted role
    let resolvedRole: UserRoleType = isBootstrappedAdmin ? 'admin' : 'customer';
    let adminFlag = isBootstrappedAdmin;

    try {
      const roleSnap = await getDoc(doc(db, 'user_roles', uid));
      if (roleSnap.exists()) {
        const data = roleSnap.data() as { role?: UserRoleType };
        if (data.role) {
          resolvedRole = data.role;
          if (data.role === 'admin') adminFlag = true;
        }
      }
    } catch {
      // Non-admin or no role document yet defaults to customer.
    }

    if (!adminFlag && firebaseUser.emailVerified) {
      try {
        const adminDoc = await getDoc(doc(db, 'admins', uid));
        if (adminDoc.exists()) {
          adminFlag = true;
          resolvedRole = 'admin';
        }
      } catch {
        // Not an admin.
      }
    }

    setRole(resolvedRole);
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await hydrateUser(firebaseUser);
      } else {
        setProfile(null);
        setRole('customer');
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in right now.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was cancelled before completing.');
      } else {
        setAuthError('Sign-in could not be completed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }, []);

  const saveProfile = useCallback(
    async (
      updates: Partial<
        Pick<UserProfile, 'displayName' | 'phone' | 'state' | 'city' | 'address' | 'preferredHubId'>
      >
    ) => {
      if (!user) throw new Error('Please sign in first.');
      const path = `profiles/${user.uid}`;
      try {
        const profileRef = doc(db, 'profiles', user.uid);
        const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (updates.displayName !== undefined) sanitized.displayName = updates.displayName.trim().slice(0, 120);
        if (updates.phone !== undefined) sanitized.phone = updates.phone.trim().slice(0, 32);
        if (updates.state !== undefined) sanitized.state = updates.state.trim().slice(0, 64);
        if (updates.city !== undefined) sanitized.city = updates.city.trim().slice(0, 80);
        if (updates.address !== undefined) sanitized.address = updates.address.trim().slice(0, 240);
        if (updates.preferredHubId !== undefined) sanitized.preferredHubId = updates.preferredHubId.trim().slice(0, 128);
        await updateDoc(profileRef, sanitized);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                ...updates,
              }
            : null
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        isAdmin,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOut,
        saveProfile,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
