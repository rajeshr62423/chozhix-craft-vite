import React, { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppLayout } from "./components/layout/AppLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { MyResumesPage } from "./pages/MyResumesPage";
import { CreateResumePage } from "./pages/CreateResumePage";
import { EditorPage } from "./pages/EditorPage";
import { TemplatesPage } from "./pages/TemplatesPage";
import { CoverLetterPage } from "./pages/CoverLetterPage";
import { AIAssistantPage } from "./pages/AIAssistantPage";
import { ATSEvaluatorPage } from "./pages/ATSEvaluatorPage";
import { VersionsPage } from "./pages/VersionsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { VerifyEmailPage } from "./pages/auth/VerifyEmailPage";
import { SplashScreen } from "./components/common/SplashScreen";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { authService, formatAuthError } from "./services/authService";
import { firestoreService } from "./services/firestoreService";
import { setAuthUser, signInUser, registerUser, signInWithGoogleUser } from "./features/auth/authSlice";
import { importResumes } from "./features/resume/resumeSlice";
import { importEvaluations } from "./features/ats/atsSlice";
import { importVersionSnapshots, importExportHistory } from "./features/versions/versionsSlice";
import { importCoverLetters } from "./features/coverLetter/coverLetterSlice";
import { updateSettings } from "./features/settings/settingsSlice";
import { sanitizePhotoUrl } from "./utils/sanitize";

function WithLayout({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function AuthRouteWrappers() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSignIn = async (values) => {
    const res = await dispatch(signInUser(values));
    if (signInUser.rejected.match(res)) {
      throw new Error(res.payload || "Sign in failed.");
    }
    navigate("/");
  };

  const handleRegister = async (values) => {
    const res = await dispatch(registerUser(values));
    if (registerUser.rejected.match(res)) {
      throw new Error(res.payload || "Registration failed.");
    }
    navigate("/verify-email", { state: { email: values.email } });
  };

  const handleGoogleSignIn = async () => {
    const res = await dispatch(signInWithGoogleUser());
    if (signInWithGoogleUser.rejected.match(res)) {
      throw new Error(res.payload || "Google sign-in failed.");
    }
    navigate("/");
  };

  const handleSendReset = async (email) => {
    try {
      await authService.sendPasswordReset(email);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleResendVerification = async () => {
    try {
      await authService.resendVerificationEmail();
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <WithLayout>
            <DashboardPage />
          </WithLayout>
        }
      />
      <Route
        path="/resumes"
        element={
          <WithLayout>
            <MyResumesPage />
          </WithLayout>
        }
      />
      <Route
        path="/create"
        element={
          <WithLayout>
            <CreateResumePage />
          </WithLayout>
        }
      />
      <Route path="/editor/:id" element={<ProtectedRoute><EditorPage /></ProtectedRoute>} />
      <Route
        path="/templates"
        element={
          <WithLayout>
            <TemplatesPage />
          </WithLayout>
        }
      />
      <Route
        path="/cover-letters"
        element={
          <WithLayout>
            <CoverLetterPage />
          </WithLayout>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <WithLayout>
            <AIAssistantPage />
          </WithLayout>
        }
      />
      <Route
        path="/ats-analyzer"
        element={
          <WithLayout>
            <ATSEvaluatorPage />
          </WithLayout>
        }
      />
      <Route
        path="/versions"
        element={
          <WithLayout>
            <VersionsPage />
          </WithLayout>
        }
      />
      <Route
        path="/settings"
        element={
          <WithLayout>
            <SettingsPage />
          </WithLayout>
        }
      />
      <Route
        path="/login"
        element={<LoginPage onSignIn={handleSignIn} onGoogleSignIn={handleGoogleSignIn} />}
      />
      <Route
        path="/register"
        element={<RegisterPage onRegister={handleRegister} onGoogleSignIn={handleGoogleSignIn} />}
      />
      <Route
        path="/forgot-password"
        element={<ForgotPasswordPage onSendReset={handleSendReset} />}
      />
      <Route
        path="/verify-email"
        element={<VerifyEmailPage onResendVerification={handleResendVerification} />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth.user);

  // Observe Firebase Authentication state & sync profile/resumes when signed in
  useEffect(() => {
    let activeReq = 0;
    const unsubscribe = authService.subscribe((user) => {
      const reqId = ++activeReq;
      dispatch(setAuthUser(user));
      if (!user?.uid) return;

      dispatch(
        updateSettings({
          userName: user.displayName || user.email?.split("@")[0] || "User",
          userEmail: user.email || "",
        })
      );

      if (firestoreService.isConfigured()) {
        firestoreService
          .getUserProfile(user.uid)
          .then((profile) => {
            if (reqId !== activeReq || !profile) return;
            const mergedPhoto = user.photoURL || sanitizePhotoUrl(profile.photoURL);
            const emailPrefix = user.email?.split("@")[0] || "";
            const hasAuthName = user.displayName && user.displayName !== emailPrefix && user.displayName !== "User";
            const mergedName = hasAuthName
              ? user.displayName
              : (profile.displayName || "").trim() || user.displayName;
            if (mergedPhoto !== user.photoURL || mergedName !== user.displayName) {
              dispatch(setAuthUser({ ...user, photoURL: mergedPhoto, displayName: mergedName }));
              dispatch(updateSettings({ userName: mergedName }));
            }
          })
          .catch(() => {
            // Non-fatal: keep Firebase Auth user state
          });
      }
    });
    return () => {
      activeReq += 1;
      unsubscribe();
    };
  }, [dispatch]);

  // Load user's Firestore resumes & ATS evaluations when authenticated
  useEffect(() => {
    if (!authUser?.uid || !firestoreService.isConfigured()) return;
    firestoreService
      .fetchResumes(authUser.uid)
      .then((cloudResumes) => {
        if (cloudResumes.length > 0) {
          dispatch(importResumes(cloudResumes));
        }
      })
      .catch(() => {
        // Offline or rules pending deploy — gracefully keep local Redux Persist resumes
      });

    firestoreService
      .fetchAtsEvaluations(authUser.uid)
      .then((cloudEvaluations) => {
        if (cloudEvaluations.length > 0) {
          dispatch(importEvaluations(cloudEvaluations));
        }
      })
      .catch(() => {
        // Offline or rules pending deploy — gracefully keep local evaluation history
      });

    firestoreService
      .fetchResumeVersions(authUser.uid)
      .then((cloudVersions) => {
        if (cloudVersions.length > 0) {
          dispatch(importVersionSnapshots(cloudVersions));
        }
      })
      .catch(() => {});

    firestoreService
      .fetchExportHistory(authUser.uid)
      .then((cloudExports) => {
        if (cloudExports.length > 0) {
          dispatch(importExportHistory(cloudExports));
        }
      })
      .catch(() => {});

    firestoreService
      .fetchCoverLetters(authUser.uid)
      .then((cloudLetters) => {
        if (cloudLetters.length > 0) {
          dispatch(importCoverLetters(cloudLetters));
        }
      })
      .catch(() => {});

    firestoreService
      .getUserPreferences(authUser.uid)
      .then((prefs) => {
        if (prefs) {
          dispatch(updateSettings(prefs));
        }
      })
      .catch(() => {});
  }, [authUser?.uid, dispatch]);

  return (
    <BrowserRouter>
      <SplashScreen />
      <AuthRouteWrappers />
    </BrowserRouter>
  );
}

export default App;
