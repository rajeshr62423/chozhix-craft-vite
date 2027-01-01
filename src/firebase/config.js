/**
 * Single source of truth Firebase exports.
 * Re-exports the initialized app, auth, Enterprise Firestore, Storage, and Analytics instances
 * from src/config/firebase.js — never creates a duplicate Firebase app.
 */
export {
  app,
  auth,
  db,
  storage,
  analytics,
  googleProvider,
  isFirebaseConfigured,
  FIRESTORE_DATABASE_ID,
} from "../config/firebase";
