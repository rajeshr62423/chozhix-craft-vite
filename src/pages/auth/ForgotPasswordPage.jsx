import React, { useEffect, useState } from "react";
import { useFormik } from "formik";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail, RotateCw } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthInput } from "../../components/auth/AuthInput";
import { AuthPrimaryButton } from "../../components/auth/AuthButtons";
import { AuthErrorAlert, AuthPlaceholderBanner } from "../../components/auth/AuthAlerts";
import { forgotPasswordSchema } from "../../validations/authSchemas";

/**
 * Forgot Password screen — pure frontend UI.
 * Pass existing Firebase password reset handler via `onSendReset` when connecting auth logic.
 */
export function ForgotPasswordPage({ onSendReset }) {
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const form = useFormik({
    initialValues: { email: "" },
    validationSchema: forgotPasswordSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setErrorMessage("");
      try {
        if (onSendReset) {
          await onSendReset(values.email);
        } else {
          await new Promise((r) => setTimeout(r, 650));
        }
        setSubmittedEmail(values.email.trim());
        setCooldown(30);
      } catch (err) {
        setErrorMessage(err?.message || "Could not send a reset link. Please check the email address and try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleResend = async () => {
    if (cooldown > 0 || resending || !submittedEmail) return;
    setErrorMessage("");
    setResending(true);
    try {
      if (onSendReset) {
        await onSendReset(submittedEmail);
      } else {
        await new Promise((r) => setTimeout(r, 550));
      }
      setCooldown(30);
    } catch (err) {
      setErrorMessage(err?.message || "Unable to resend reset email right now.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title={submittedEmail ? "Check your inbox" : "Forgot your password?"}
      subtitle={
        submittedEmail
          ? "We've prepared a password reset confirmation preview for your email address."
          : "Enter the email associated with your account and we'll send instructions to reset your password."
      }
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-[#090909] hover:text-[#090909]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      }
    >
      <div className="space-y-4">
        <AuthErrorAlert message={errorMessage} onDismiss={() => setErrorMessage("")} />

        {!submittedEmail ? (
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
              disabled={form.isSubmitting}
              required
            />

            <AuthPrimaryButton loading={form.isSubmitting}>
              {form.isSubmitting ? "Sending reset link..." : "Send Reset Link"}
            </AuthPrimaryButton>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-[12px] border border-[#bbf7d0] bg-[#f0fdf4]/70 px-4 py-6 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-[#166534]">
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <p className="text-sm font-semibold text-[#090909]">Reset instructions sent</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#888888]">
                If an account exists for{" "}
                <strong className="font-semibold text-[#090909]">{submittedEmail}</strong>, a password reset link will arrive shortly.
              </p>
            </div>

            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || resending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#C5C5C5] bg-white px-4 py-2.5 text-sm font-medium text-[#090909] transition-colors hover:bg-[#F5F6F8] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <RotateCw className={`h-4 w-4 ${resending ? "animate-spin" : ""}`} />
              <span>
                {resending
                  ? "Resending..."
                  : cooldown > 0
                    ? `Resend link in ${cooldown}s`
                    : "Resend reset link"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubmittedEmail("")}
              className="w-full text-center text-xs font-medium text-[#090909] hover:underline"
            >
              Try a different email address
            </button>
          </div>
        )}

        <AuthPlaceholderBanner />
      </div>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
