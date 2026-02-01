import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC7_f_T01WTfiGqxDm4JBxBLeEDBv-XN5I",
  authDomain: "inventorytracker-6d664.firebaseapp.com",
  projectId: "inventorytracker-6d664",
  storageBucket: "inventorytracker-6d664.firebasestorage.app",
  messagingSenderId: "718546422814",
  appId: "1:718546422814:web:bc98ff7a7ba6e44596f20f",
  measurementId: "G-5ST9GXXKCX"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
