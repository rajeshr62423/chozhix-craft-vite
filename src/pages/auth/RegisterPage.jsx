import React, { useState } from "react";
import { useFormik } from "formik";
import { Link, useNavigate } from "react-router-dom";
import { Mail, User } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthInput } from "../../components/auth/AuthInput";
import { AuthPasswordInput } from "../../components/auth/AuthPasswordInput";
import { AuthCheckbox } from "../../components/auth/AuthCheckbox";
import { AuthPrimaryButton, GoogleSignInButton, AuthDivider } from "../../components/auth/AuthButtons";
import { AuthErrorAlert, AuthSuccessAlert, AuthPlaceholderBanner } from "../../components/auth/AuthAlerts";
import { PasswordStrengthMeter } from "../../components/auth/PasswordStrengthMeter";
import { registerSchema } from "../../validations/authSchemas";

/**
 * Registration screen — pure frontend UI.
 * Pass existing Firebase handlers via `onRegister` and `onGoogleSignIn` when connecting auth logic.
 */
export function RegisterPage({ onRegister, onGoogleSignIn }) {
  const navigate = useNavigate();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const form = useFormik({
    initialValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
    validationSchema: registerSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setErrorMessage("");
      setSuccessMessage("");
      try {
        if (onRegister) {
          await onRegister(values);
        } else {
          // UI-only placeholder transition to verification screen preview
          await new Promise((r) => setTimeout(r, 700));
          setSuccessMessage(
            `Account details validated for ${values.email}. Previewing the Email Verification screen...`
          );
          setTimeout(() => {
            navigate("/verify-email", { state: { email: values.email } });
          }, 900);
        }
      } catch (err) {
        setErrorMessage(err?.message || "Could not create your account. Please review your details and try again.");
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
        setSuccessMessage("Google Sign-Up button ready. Connect your existing Firebase GoogleAuthProvider handler.");
      }
    } catch (err) {
      setErrorMessage(err?.message || "Google sign-up could not be completed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start building clean, structured resumes and cover letters in minutes."
      headline="From blank page to interview-ready."
      promoText="Switch across 32 professionally structured templates without retyping a single line, and export crisp PDFs with exact pagination."
      footer={
        <span>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#090909] hover:text-[#090909] hover:underline">
            Sign in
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

        <form onSubmit={form.handleSubmit} className="space-y-3.5" noValidate>
          <AuthInput
            label="Full name"
            name="fullName"
            icon={User}
            placeholder="Alex Morgan"
            autoComplete="name"
            value={form.values.fullName}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.fullName && form.errors.fullName}
            disabled={form.isSubmitting || googleLoading}
            required
          />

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

          <div className="space-y-2">
            <AuthPasswordInput
              label="Password"
              name="password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              value={form.values.password}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              error={form.touched.password && form.errors.password}
              disabled={form.isSubmitting || googleLoading}
              required
            />
            <PasswordStrengthMeter password={form.values.password} />
          </div>

          <AuthPasswordInput
            label="Confirm password"
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={form.values.confirmPassword}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.confirmPassword && form.errors.confirmPassword}
            disabled={form.isSubmitting || googleLoading}
            required
          />

          <AuthCheckbox
            name="acceptTerms"
            checked={form.values.acceptTerms}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            error={form.touched.acceptTerms && form.errors.acceptTerms}
            disabled={form.isSubmitting || googleLoading}
          >
            I agree to the{" "}
            <a href="#terms" onClick={(e) => e.preventDefault()} className="font-medium text-[#090909] underline">
              Terms and Conditions
            </a>{" "}
            and{" "}
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="font-medium text-[#090909] underline">
              Privacy Policy
            </a>
            .
          </AuthCheckbox>

          <AuthPrimaryButton loading={form.isSubmitting} disabled={googleLoading}>
            {form.isSubmitting ? "Creating account..." : "Create Account"}
          </AuthPrimaryButton>
        </form>

        <AuthPlaceholderBanner />
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
