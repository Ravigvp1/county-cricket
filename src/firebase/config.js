// src/firebase/config.js
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore"; // ✅ Firestore import

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC97nDrrC3piVOKJtjmUdiwvxtjqK840Qo",
  authDomain: "county-cricket.firebaseapp.com",
  projectId: "county-cricket",
  storageBucket: "county-cricket.appspot.com", 
  messagingSenderId: "1070846425848",
  appId: "1:1070846425848:web:767547735a16261217d90d",
  measurementId: "G-YGPBNSQ4FT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

export { app, analytics, db };
