import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";

import { auth } from "../../config/firebase";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isGuest: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  continueAsGuest: () => void;\n  returnToLogin: () => void;
  logout: () => Promise<void>;
  signOut: () => Promise<void>;
}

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
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(
    () => sessionStorage.getItem(GUEST_SESSION_KEY) === "true" || hasRememberedGuestSession(),
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        sessionStorage.removeItem(GUEST_SESSION_KEY);
        localStorage.removeItem(GUEST_REMEMBER_KEY);
        setIsGuest(false);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function syncUserWithBackend(firebaseUser: FirebaseUser) {
    const idToken = await firebaseUser.getIdToken();
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "https://gradly-backend-1q7s.onrender.com";
    const response = await fetch(`${apiBaseUrl}/api/auth/sync`, { method: "POST", headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" } });
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.message || "Failed to synchronize user with Gradly backend.");
    }
  }

  async function loginWithEmail(email: string, password: string) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    sessionStorage.removeItem(GUEST_SESSION_KEY); setIsGuest(false);
    try {
      await syncUserWithBackend(result.user);
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }

  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const firebaseUser = result.user;
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    setIsGuest(false);
    try {
      await syncUserWithBackend(firebaseUser);
    } catch (error) {
      // Do not leave a deleted/disabled Firebase identity signed in locally.
      await signOut(auth);
      throw error;
    }
  }

  function returnToLogin() {\n    sessionStorage.removeItem(GUEST_SESSION_KEY);\n    localStorage.removeItem(GUEST_REMEMBER_KEY);\n    setIsGuest(false);\n  }\n\n  function continueAsGuest() {
    sessionStorage.setItem(GUEST_SESSION_KEY, "true");
    // Reuse a completed guest workspace on this browser instead of asking for its ID again.
    if (hasRememberedGuestSession()) localStorage.setItem(GUEST_REMEMBER_KEY, "true");
    setIsGuest(true);
  }

  async function logout() {
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    localStorage.removeItem(GUEST_ID_KEY);
    localStorage.removeItem("gradly_guest_session_token");
    localStorage.removeItem("gradly_guest_institute");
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
        continueAsGuest,\n        returnToLogin,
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
