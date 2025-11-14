const admin = require('firebase-admin');

// ✅ Initialize Firebase Admin SDK
let firebaseApp = null;

const initializeFirebase = () => {
  try {
    // Check if already initialized
    if (firebaseApp) {
      return firebaseApp;
    }

    // Option 1: Using service account JSON file (recommended for production)
    // Uncomment and use this if you have a service account file
    /*
    const serviceAccount = require('./serviceAccountKey.json');
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    */

    // Option 2: Using environment variables (recommended for security)
    if (process.env.FIREBASE_PROJECT_ID && 
        process.env.FIREBASE_PRIVATE_KEY && 
        process.env.FIREBASE_CLIENT_EMAIL) {
      
      const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
      
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey
        }),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${process.env.FIREBASE_PROJECT_ID}.appspot.com`
      });
      
      console.log('✅ Firebase Admin initialized successfully');
      console.log('📦 Storage Bucket:', process.env.FIREBASE_STORAGE_BUCKET || `${process.env.FIREBASE_PROJECT_ID}.appspot.com`);
    } else {
      console.warn('⚠️  Firebase credentials not found. FCM notifications will be disabled.');
      console.warn('Add FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, and FIREBASE_CLIENT_EMAIL to .env file');
    }

    return firebaseApp;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error.message);
    return null;
  }
};

// ✅ Get Firebase Messaging instance
const getMessaging = () => {
  if (!firebaseApp) {
    initializeFirebase();
  }
  return firebaseApp ? admin.messaging() : null;
};

// ✅ Get Firebase Storage bucket
const getStorageBucket = () => {
  if (!firebaseApp) {
    initializeFirebase();
  }
  return firebaseApp ? admin.storage().bucket() : null;
};

module.exports = {
  initializeFirebase,
  getMessaging,
  getStorageBucket,
  admin
};
