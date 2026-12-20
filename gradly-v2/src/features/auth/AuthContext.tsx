import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reload,
  linkWithCredential,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  signOut,
  type AuthCredential,
  type User as FirebaseUser,
} from "firebase/auth";

import { FirebaseError } from "firebase/app";
import { auth } from "../../config/firebase";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isGuest: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  requestSignupOtp: (email: string) => Promise<void>;
  verifySignupOtp: (email: string, code: string) => Promise<string>;
  registerWithEmail: (email: string, password: string, proof: string) => Promise<void>;
  requestPasswordResetOtp: (email: string) => Promise<void>;
  verifyPasswordResetOtp: (email: string, code: string) => Promise<string>;
  confirmPasswordReset: (email: string, password: string, proof: string) => Promise<void>;
  linkPendingGoogleAccount: (email: string) => Promise<boolean>;
  continueAsGuest: () => void;
  returnToLogin: () => void;
  logout: () => Promise<void>;
  signOut: () => Promise<void>;
}

let pendingGoogleCredential: AuthCredential | null = null;
let pendingGoogleEmail = "";
let signupVerificationInProgress = false;

const GUEST_SESSION_KEY = "gradly_guest_session";
const GUEST_ID_KEY = "gradly_guest_id";
const GUEST_TOKEN_KEY = "gradly_guest_session_token";
const GUEST_INSTITUTE_KEY = "gradly_guest_institute";
const GUEST_REMEMBER_KEY = "gradly_guest_remembered_session";

function hasRememberedGuestSession() {
  return Boolean(
    localStorage.getItem(GUEST_REMEMBER_KEY) === "true" &&
    localStorage.getItem(GUEST_ID_KEY) &&
    localStorage.getItem(GUEST_TOKEN_KEY) &&
    localStorage.getItem(GUEST_INSTITUTE_KEY),
  );
}

const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || "https://gradly-backend-1q7s.onrender.com").replace(/\/+$/, "");
const apiBaseWithApi = configuredApiBase.endsWith("/api")
  ? configuredApiBase
  : `${configuredApiBase}/api`;
const authApiUrl = (path: string) => `${apiBaseWithApi}${path.startsWith("/") ? path : `/${path}`}`;

async function syncUserWithBackend(firebaseUser: FirebaseUser) {
  const idToken = await firebaseUser.getIdToken();
  const response = await fetch(authApiUrl("/auth/sync"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || "Failed to synchronize user with Gradly backend.");
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(
    () => sessionStorage.getItem(GUEST_SESSION_KEY) === "true" || hasRememberedGuestSession(),
  );

  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!mounted) return;
      if (firebaseUser && firebaseUser.providerData.some((provider) => provider.providerId === "password") && !firebaseUser.emailVerified) {
        setUser(null);
        setLoading(false);
        if (!signupVerificationInProgress) void signOut(auth);
        return;
      }
      setUser(firebaseUser);
      if (firebaseUser) {
        sessionStorage.removeItem(GUEST_SESSION_KEY);
        localStorage.removeItem(GUEST_REMEMBER_KEY);
        setIsGuest(false);
      }
      setLoading(false);
    });

    getRedirectResult(auth)
      .then(async (result) => {
        if (result?.user) {
          sessionStorage.removeItem(GUEST_SESSION_KEY);
          localStorage.removeItem(GUEST_REMEMBER_KEY);
          setIsGuest(false);
          await syncUserWithBackend(result.user);
        }
      })
      .catch(async (error) => {
        console.error("Google redirect sign-in could not be completed:", error);
        if (auth.currentUser) {
          await signOut(auth).catch(() => undefined);
        }
      });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  async function loginWithEmail(email: string, password: string) {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!result.user.emailVerified) {
      await signOut(auth);
      throw new Error("Please complete email verification before signing in.");
    }
    if (pendingGoogleCredential) {
      if (pendingGoogleEmail && pendingGoogleEmail.toLowerCase() !== email.trim().toLowerCase()) {
        await signOut(auth);
        throw new Error("Sign in using the same email address you entered for Google.");
      }
      await linkWithCredential(result.user, pendingGoogleCredential);
      pendingGoogleCredential = null;
      pendingGoogleEmail = "";
    }
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    setIsGuest(false);
    try {
      await syncUserWithBackend(result.user);
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }

  async function requestSignupOtp(email: string) {
    const response = await fetch(authApiUrl("/auth/email-otp/request"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not send verification code.");
  }

  async function verifySignupOtp(email: string, code: string) {
    const response = await fetch(authApiUrl("/auth/email-otp/verify"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.proof) throw new Error(data.message || "OTP verification failed.");
    return String(data.proof);
  }

  async function registerWithEmail(email: string, password: string, proof: string) {
    signupVerificationInProgress = true;
    let result: Awaited<ReturnType<typeof createUserWithEmailAndPassword>> | null = null;
    try {
      result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await result.user.getIdToken();
      const response = await fetch(authApiUrl("/auth/email-otp/confirm"), {
        method: "POST",
        headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" },
        body: JSON.stringify({ proof }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not confirm email verification.");
      await reload(result.user);
      await result.user.getIdToken(true);
    } catch (error) {
      if (result?.user) await deleteUser(result.user).catch(() => undefined);
      throw error;
    } finally {
      signupVerificationInProgress = false;
      await signOut(auth).catch(() => undefined);
    }
  }

  async function requestPasswordResetOtp(email: string) {
    const response = await fetch(authApiUrl("/auth/password-reset/request"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not send password reset code.");
  }

  async function verifyPasswordResetOtp(email: string, code: string) {
    const response = await fetch(authApiUrl("/auth/password-reset/verify"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.proof) throw new Error(data.message || "OTP verification failed.");
    return String(data.proof);
  }

  async function confirmPasswordReset(email: string, password: string, proof: string) {
    const response = await fetch(authApiUrl("/auth/password-reset/confirm"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password, proof }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not reset your password.");
  }

  async function linkPendingGoogleAccount(email: string) {
    if (!pendingGoogleCredential) return false;
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Sign in with your email and password first.");
    if (pendingGoogleEmail && pendingGoogleEmail.toLowerCase() !== email.trim().toLowerCase()) {
      throw new Error("Use the same email address you selected for Google.");
    }
    await linkWithCredential(currentUser, pendingGoogleCredential);
    pendingGoogleCredential = null;
    pendingGoogleEmail = "";
    await syncUserWithBackend(currentUser);
    return true;
  }

  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    let firebaseUser: FirebaseUser;
    try {
      const result = await signInWithPopup(auth, provider);
      firebaseUser = result.user;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === "auth/account-exists-with-different-credential") {
        pendingGoogleCredential = error instanceof FirebaseError
          ? GoogleAuthProvider.credentialFromError(error)
          : null;
        pendingGoogleEmail = String((error as { customData?: { email?: string } })?.customData?.email || "");
        throw error;
      }
      const shouldUseRedirect = [
        "auth/network-request-failed",
        "auth/popup-blocked",
        "auth/operation-not-supported-in-this-environment",
      ].includes(code || "");

      if (!shouldUseRedirect) throw error;

      await signInWithRedirect(auth, provider);
      return;
    }

    sessionStorage.removeItem(GUEST_SESSION_KEY);
    setIsGuest(false);
    try {
      await syncUserWithBackend(firebaseUser);
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }

  function returnToLogin() {
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    localStorage.removeItem(GUEST_REMEMBER_KEY);
    setIsGuest(false);
  }

  function continueAsGuest() {
    sessionStorage.setItem(GUEST_SESSION_KEY, "true");
    if (hasRememberedGuestSession()) localStorage.setItem(GUEST_REMEMBER_KEY, "true");
    setIsGuest(true);
  }

  async function logout() {
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    localStorage.removeItem(GUEST_ID_KEY);
    localStorage.removeItem(GUEST_TOKEN_KEY);
    localStorage.removeItem(GUEST_INSTITUTE_KEY);
    localStorage.removeItem(GUEST_REMEMBER_KEY);
    setIsGuest(false);
    await signOut(auth);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest,
        loginWithGoogle,
        loginWithEmail,
        requestSignupOtp,
        verifySignupOtp,
        registerWithEmail,
        requestPasswordResetOtp,
        verifyPasswordResetOtp,
        confirmPasswordReset,
        linkPendingGoogleAccount,
        continueAsGuest,
        returnToLogin,
        logout,
        signOut: logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
