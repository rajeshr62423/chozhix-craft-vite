import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../config/firebase";
import { sanitizePhotoUrl } from "../utils/sanitize";

function requireAuth() {
  if (!isFirebaseConfigured || !auth) {
    const err = new Error(
      "Firebase is not configured yet. Add your Chozhix-Craft web app credentials to .env and restart the dev server."
    );
    err.code = "auth/not-configured";
    throw err;
  }
  return auth;
}

export function formatAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email address or password. Please try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Please choose a stronger password (at least 8 characters with letters and numbers).";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Please allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google Sign-In. Add 'localhost' under Firebase Authentication > Settings > Authorized domains.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";
    case "auth/not-configured":
      return error.message;
    default:
      return error?.message || "Authentication failed. Please try again.";
  }
}

export function serializeUser(user) {
  if (!user) return null;
  const email = (user.email || "").trim();
  const displayName = (user.displayName || "").trim() || email.split("@")[0] || "User";
  return {
    uid: user.uid,
    email,
    displayName,
    photoURL: sanitizePhotoUrl(user.photoURL),
    emailVerified: Boolean(user.emailVerified),
    providerId: user.providerData?.[0]?.providerId || "password",
  };
}

export const authService = {
  isConfigured() {
    return isFirebaseConfigured;
  },

  subscribe(callback) {
    if (!isFirebaseConfigured || !auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (user) => {
      callback(serializeUser(user));
    });
  },

  async signInWithEmail({ email, password, rememberMe = true }) {
    const firebaseAuth = requireAuth();
    await setPersistence(firebaseAuth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    return serializeUser(cred.user);
  },

  async registerWithEmail({ fullName, email, password }) {
    const firebaseAuth = requireAuth();
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
    if (fullName?.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
      try {
        await cred.user.reload();
      } catch {
        // Non-fatal; fallback to cred.user below
      }
    }
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-fatal if verification email rate-limited
    }
    return serializeUser(firebaseAuth.currentUser || cred.user);
  },

  async signInWithGoogle() {
    const firebaseAuth = requireAuth();
    const cred = await signInWithPopup(firebaseAuth, googleProvider);
    return serializeUser(cred.user);
  },

  async sendPasswordReset(email) {
    const firebaseAuth = requireAuth();
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  },

  async resendVerificationEmail() {
    const firebaseAuth = requireAuth();
    if (!firebaseAuth.currentUser) {
      throw new Error("Sign in first to resend the verification email.");
    }
    await sendEmailVerification(firebaseAuth.currentUser);
  },

  async updateAuthProfilePhoto(photoURL) {
    const firebaseAuth = requireAuth();
    if (!firebaseAuth.currentUser) {
      throw new Error("Sign in first to update your profile photo.");
    }
    const clean = sanitizePhotoUrl(photoURL);
    await updateProfile(firebaseAuth.currentUser, { photoURL: clean });
    return serializeUser(firebaseAuth.currentUser);
  },

  async logout() {
    if (!isFirebaseConfigured || !auth) return;
    await signOut(auth);
  },
};
