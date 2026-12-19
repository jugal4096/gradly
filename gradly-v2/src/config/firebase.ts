import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB-qbNN79kFiKDyH658RfX_78T6FTwNOTg",
  // Keep Firebase's auth helper on the same origin as the Vercel-hosted app.
  // vercel.json transparently proxies /__/auth/* to the Firebase project.
  authDomain: "gradly-v2.vercel.app",
  projectId: "gradly-v2",
  storageBucket: "gradly-v2.firebasestorage.app",
  messagingSenderId: "165177753541",
  appId: "1:165177753541:web:7741e8d320bf14358a55ac",
  measurementId: "G-443GJWY707",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
