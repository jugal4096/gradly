import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Use Firebase's own auth helper on localhost. The custom Vercel auth domain
// is reserved for the deployed site, where /__/auth/* is proxied to Firebase.
const authDomain = import.meta.env.DEV
  ? "gradly-v2.firebaseapp.com"
  : "gradly-v2.vercel.app";

const firebaseConfig = {
  apiKey: "AIzaSyB-qbNN79kFiKDyH658RfX_78T6FTwNOTg",
  authDomain,
  projectId: "gradly-v2",
  storageBucket: "gradly-v2.firebasestorage.app",
  messagingSenderId: "165177753541",
  appId: "1:165177753541:web:7741e8d320bf14358a55ac",
  measurementId: "G-443GJWY707",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
