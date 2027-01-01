import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { authService, formatAuthError } from "../../services/authService";
import { firestoreService } from "../../services/firestoreService";
import { isFirebaseConfigured } from "../../config/firebase";

async function syncUserProfileToFirestore(user, { includeCreatedAt = false } = {}) {
  if (!user?.uid) return;
  const profile = {
    displayName: user.displayName,
    email: user.email,
  };
  if (user.photoURL) {
    profile.photoURL = user.photoURL;
  }
  if (includeCreatedAt) {
    profile.createdAt = new Date().toISOString();
  }
  try {
    await firestoreService.saveUserProfile(user.uid, profile);
  } catch {
    // Non-fatal: keep Firebase Auth session active even if Firestore write fails transiently
  }
}

export const signInUser = createAsyncThunk(
  "auth/signIn",
  async (credentials, { rejectWithValue }) => {
    try {
      const user = await authService.signInWithEmail(credentials);
      await syncUserProfileToFirestore(user);
      return user;
    } catch (err) {
      return rejectWithValue(formatAuthError(err));
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (details, { rejectWithValue }) => {
    try {
      const user = await authService.registerWithEmail(details);
      await syncUserProfileToFirestore(user, { includeCreatedAt: true });
      return user;
    } catch (err) {
      return rejectWithValue(formatAuthError(err));
    }
  }
);

export const signInWithGoogleUser = createAsyncThunk(
  "auth/googleSignIn",
  async (_, { rejectWithValue }) => {
    try {
      const user = await authService.signInWithGoogle();
      await syncUserProfileToFirestore(user);
      return user;
    } catch (err) {
      return rejectWithValue(formatAuthError(err));
    }
  }
);

export const signOutUser = createAsyncThunk("auth/signOut", async () => {
  await authService.logout();
  return null;
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    initialized: !isFirebaseConfigured,
    firebaseConfigured: isFirebaseConfigured,
    loading: false,
    error: null,
  },
  reducers: {
    setAuthUser(state, action) {
      state.user = action.payload;
      state.initialized = true;
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signInUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signInUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(signInUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(signInWithGoogleUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signInWithGoogleUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(signInWithGoogleUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.user = null;
        state.loading = false;
        state.error = null;
      });
  },
});

export const { setAuthUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
