// Import the functions you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
//import { getFirestore } from "firebase/firestore";


// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAihb7VwillQieTp03uaJ6Fvg1jg3sZLx4",
  authDomain: "wara-management.firebaseapp.com",
  projectId: "wara-management",
  storageBucket: "wara-management.firebasestorage.app",
  messagingSenderId: "331333304334",
  appId: "1:331333304334:web:1bd5cd0521540b97cf7c5f",
  measurementId: "G-ESLL4Z0VPG"
};

// Initialize Firebase app (do this ONCE in your app)
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
//export const db = getFirestore(app);