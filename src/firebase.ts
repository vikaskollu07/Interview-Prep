import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  type User as FirebaseUser,
} from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";

// Firebase is retained for Google Authentication only.
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export type { FirebaseUser };
