// config/firebase.js
const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.resolve(__dirname, '../firebaseServiceAccountKey.json');

// Check if service account key exists before initializing
let db = null;
if (!fs.existsSync(serviceAccountPath)) {
  console.warn('⚠️ WARNING: firebaseServiceAccountKey.json not found...');
  console.warn('⚠️ Please download it from Firebase Console and place it at backend/firebaseServiceAccountKey.json');
} else {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log('Firebase Admin initialized successfully');
  db = admin.firestore();
}

module.exports = { admin, db };
