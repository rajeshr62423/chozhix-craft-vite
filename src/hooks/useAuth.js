import { useDispatch, useSelector } from "react-redux";
import { signInUser, registerUser, signInWithGoogleUser, signOutUser, clearAuthError } from "../features/auth/authSlice";
import { updateSettings } from "../features/settings/settingsSlice";

export function useAuth() {
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);

  const logout = async () => {
    await dispatch(signOutUser());
    dispatch(updateSettings({ userName: "Guest", userEmail: "" }));
  };

  return {
    user: authState.user,
    uid: authState.user?.uid || null,
    isAuthenticated: Boolean(authState.user?.uid),
    initialized: authState.initialized,
    firebaseConfigured: authState.firebaseConfigured,
    loading: authState.loading,
    error: authState.error,
    signIn: (creds) => dispatch(signInUser(creds)),
    register: (details) => dispatch(registerUser(details)),
    signInWithGoogle: () => dispatch(signInWithGoogleUser()),
    logout,
    clearError: () => dispatch(clearAuthError()),
  };
}

export default useAuth;
