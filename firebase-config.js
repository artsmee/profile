/**
 * Firebase Configuration
 * Replace these values with your own Firebase project config
 * Get it from: Firebase Console > Project Settings > General > Your Apps > Config
 */

const firebaseConfig = {
  apiKey: "AIzaSyD58xz6HE12XvndYQo8oJi2W7s9QgEwoiY",
  authDomain: "artsmee-33f8d.firebaseapp.com",
  projectId: "artsmee-33f8d",
  storageBucket: "artsmee-33f8d.firebasestorage.app",
  messagingSenderId: "464986732423",
  appId: "1:464986732423:web:4e75ecd0e320fd60170522"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const db = firebase.firestore();
const storage = firebase.storage();
const galleryCollection = db.collection('gallery');

console.log('🔥 Firebase initialized successfully');
