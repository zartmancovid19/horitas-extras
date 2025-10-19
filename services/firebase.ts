import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration.
const firebaseConfig = {
  apiKey: "AIzaSyDFN91_BfT-Vp1C8yL0s-sJ2bF8_8HnQJg",
  authDomain: "control-de-horas-db0a2.firebaseapp.com",
  projectId: "control-de-horas-db0a2",
  storageBucket: "control-de-horas-db0a2.appspot.com",
  messagingSenderId: "1012385837831",
  appId: "1:1012385837831:web:e05844431e285a8647ac2b"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
