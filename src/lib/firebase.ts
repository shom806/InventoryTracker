import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB7ZhqZ43Li5YYhJ6vFEHpBziLKqF7Pkok",
  authDomain: "eeeee-cccc4.firebaseapp.com",
  projectId: "eeeee-cccc4",
  storageBucket: "eeeee-cccc4.firebasestorage.app",
  messagingSenderId: "729144786207",
  appId: "1:729144786207:web:757259da0329f415a1c42a",
  measurementId: "G-Q4D6DDGXXN"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
