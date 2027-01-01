import React, { useState } from "react";
import { useFormik } from "formik";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthInput } from "../../components/auth/AuthInput";
import { AuthPasswordInput } from "../../components/auth/AuthPasswordInput";
import { AuthCheckbox } from "../../components/auth/AuthCheckbox";
import { AuthPrimaryButton, GoogleSignInButton, AuthDivider } from "../../components/auth/AuthButtons";
import { AuthErrorAlert, AuthSuccessAlert, AuthPlaceholderBanner } from "../../components/auth/AuthAlerts";
import { loginSchema } from "../../validations/authSchemas";

/**
 * Login screen — pure frontend UI.
 * Pass existing Firebase handlers via `onSignIn` and `onGoogleSignIn` when connecting auth logic.
 */
export function LoginPage({ onSignIn, onGoogleSignIn }) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const form = useFormik({
    initialValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
    validationSchema: loginSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setErrorMessage("");
      setSuccessMessage("");
      try {
        if (onSignIn) {
          await onSignIn(values);
        } else {
          // UI-only placeholder feedback (no Firebase/auth call)
          await new Promise((r) => setTimeout(r, 650));
          setSuccessMessage(
            `Form validated for ${values.email}. Connect your existing Firebase sign-in handler to complete authentication.`
          );
        }
      } catch (err) {
        setErrorMessage(err?.message || "Unable to sign in. Please check your credentials and try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleGoogleClick = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setGoogleLoading(true);
    try {
      if (onGoogleSignIn) {
        await onGoogleSignIn();
      } else {
        await new Promise((r) => setTimeout(r, 600));
        setSuccessMessage("Google Sign-In button ready. Connect your existing Firebase GoogleAuthProvider handler.");
      }
    } catch (err) {
      setErrorMessage(err?.message || "Google sign-in could not be completed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your saved resumes, templates, and cover letters."
      footer={
        <span>
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-semibold text-[#090909] hover:text-[#090909] hover:underline">
            Create an account
          </Link>
        </span>
      }
    >
      <div className="space-y-4">
        <AuthErrorAlert message={errorMessage} onDismiss={() => setErrorMessage("")} />
        <AuthSuccessAlert message={successMessage} onDismiss={() => setSuccessMessage("")} />

        <GoogleSignInButton
          label="Continue with Google"
          loading={googleLoading}
          disabled={form.isSubmitting}
          onClick={handleGoogleClick}
        />

        <AuthDivider />

        <form onSubmit={form.handleSubmit} className="space-y-4" noValidate>
          <AuthInput
            label="Email address"
            name="email"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            value={form.values.email}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.email && form.errors.email}
            disabled={form.isSubmitting || googleLoading}
            required
          />

          <AuthPasswordInput
            label="Password"
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={form.values.password}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.password && form.errors.password}
            disabled={form.isSubmitting || googleLoading}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <AuthCheckbox
              name="rememberMe"
              checked={form.values.rememberMe}
              onChange={form.handleChange}
              disabled={form.isSubmitting || googleLoading}
            >
              Remember me
            </AuthCheckbox>

            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#090909] hover:text-[#090909] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <AuthPrimaryButton loading={form.isSubmitting} disabled={googleLoading}>
            {form.isSubmitting ? "Signing in..." : "Sign In"}
          </AuthPrimaryButton>
        </form>

        <AuthPlaceholderBanner />

        <p className="text-center text-[11px] leading-relaxed text-[#888888]">
          By signing in, you agree to our{" "}
          <a href="#terms" onClick={(e) => e.preventDefault()} className="underline hover:text-[#090909]">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="underline hover:text-[#090909]">
            Privacy Policy
          </a>
          .
        </p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
