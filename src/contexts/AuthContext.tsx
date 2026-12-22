import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import type { UserProfile } from '../types';
import {
  fetchUserProfile,
  getFriendlyFirebaseError,
  isAdminEmail,
  upsertUserProfile,
} from '../services/firestoreService';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  firestorePermissionDenied: boolean;
  clearPermissionDenied: () => void;
  markPermissionDenied: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateLocalProfile: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

export function formatAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups or use email and password.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in your Firebase Console (Authentication → Sign-in method).';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).';
    default:
      return getFriendlyFirebaseError(error, 'Authentication failed. Please try again.');
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [firestorePermissionDenied, setFirestorePermissionDenied] = useState(false);
  const handlingExplicitAuthRef = useRef(false);

  const checkAdminRole = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setIsAdmin(false);
      return;
    }
    if (isAdminEmail(nextUser.email)) {
      setIsAdmin(true);
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'admins', nextUser.uid));
      setIsAdmin(snap.exists());
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const clearPermissionDenied = useCallback(() => {
    setFirestorePermissionDenied(false);
  }, []);

  const markPermissionDenied = useCallback(() => {
    setFirestorePermissionDenied(true);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setFirestorePermissionDenied(false);
        setAuthReady(true);
        return;
      }

      void checkAdminRole(nextUser);

      const fallbackProfile: UserProfile = {
        uid: nextUser.uid,
        fullName: nextUser.displayName ?? '',
        email: nextUser.email ?? '',
        phone: nextUser.phoneNumber ?? '',
      };

      // Avoid double read/race while explicit sign-up or sign-in handler writes the profile
      if (handlingExplicitAuthRef.current) {
        setProfile((prev) => prev ?? fallbackProfile);
        setAuthReady(true);
        return;
      }

      try {
        const stored = await fetchUserProfile(nextUser.uid);
        setFirestorePermissionDenied(false);
        if (stored) {
          setProfile(stored);
        } else {
          setProfile(fallbackProfile);
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          setFirestorePermissionDenied(true);
        }
        setProfile(fallbackProfile);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [checkAdminRole]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    handlingExplicitAuthRef.current = true;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await checkAdminRole(cred.user);
      try {
        const stored = await fetchUserProfile(cred.user.uid);
        setFirestorePermissionDenied(false);
        if (stored) {
          setProfile(stored);
        } else {
          const saved = await upsertUserProfile({
            uid: cred.user.uid,
            fullName: cred.user.displayName ?? email.split('@')[0],
            email: cred.user.email ?? email.trim(),
            phone: cred.user.phoneNumber ?? '',
          });
          setProfile(saved);
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          setFirestorePermissionDenied(true);
        }
        setProfile({
          uid: cred.user.uid,
          fullName: cred.user.displayName ?? email.split('@')[0],
          email: cred.user.email ?? email.trim(),
          phone: '',
        });
      }
    } finally {
      handlingExplicitAuthRef.current = false;
    }
  }, [checkAdminRole]);

  const signUpWithEmail = useCallback(
    async (input: { fullName: string; email: string; phone: string; password: string }) => {
      handlingExplicitAuthRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          input.email.trim(),
          input.password
        );
        await updateProfile(cred.user, { displayName: input.fullName.trim() });

        try {
          const saved = await upsertUserProfile({
            uid: cred.user.uid,
            fullName: input.fullName.trim(),
            email: input.email.trim(),
            phone: input.phone.trim(),
          });
          setFirestorePermissionDenied(false);
          setProfile(saved);
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            setFirestorePermissionDenied(true);
          }
          setProfile({
            uid: cred.user.uid,
            fullName: input.fullName.trim(),
            email: input.email.trim(),
            phone: input.phone.trim(),
          });
        }
      } finally {
        handlingExplicitAuthRef.current = false;
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    handlingExplicitAuthRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      try {
        const saved = await upsertUserProfile({
          uid: cred.user.uid,
          fullName: cred.user.displayName ?? cred.user.email?.split('@')[0] ?? 'Patient',
          email: cred.user.email ?? '',
          phone: cred.user.phoneNumber ?? '',
        });
        setFirestorePermissionDenied(false);
        setProfile(saved);
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          setFirestorePermissionDenied(true);
        }
        setProfile({
          uid: cred.user.uid,
          fullName: cred.user.displayName ?? 'Patient',
          email: cred.user.email ?? '',
          phone: cred.user.phoneNumber ?? '',
        });
      }
    } finally {
      handlingExplicitAuthRef.current = false;
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Please sign in first.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    setFirestorePermissionDenied(false);
  }, []);

  const updateLocalProfile = useCallback((next: UserProfile) => {
    setProfile(next);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        firestorePermissionDenied,
        clearPermissionDenied,
        markPermissionDenied,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        sendVerificationEmail,
        signOutUser,
        updateLocalProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
