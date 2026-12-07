import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Replace this object with the firebaseConfig
// object copied from your Firebase console.
const firebaseConfig = {
    apiKey: "AIzaSyCH7z5a0JUhxwPE1D-aRy2KuzNKmNPRM-c",
    authDomain: "foodresource-99460.firebaseapp.com",
    projectId: "foodresource-99460",
    storageBucket: "foodresource-99460.firebasestorage.app",
    messagingSenderId: "825200104480",
    appId: "1:825200104480:web:76fd85dcf3042ed3031845",
    measurementId: "G-QP29GJS3QY"
  };
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication and Database
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };