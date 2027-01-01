import React, { useEffect, useState } from "react";
import { useFormik } from "formik";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, MailCheck, Mail, RotateCw, Pencil } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthInput } from "../../components/auth/AuthInput";
import { AuthPrimaryButton } from "../../components/auth/AuthButtons";
import { AuthErrorAlert, AuthSuccessAlert, AuthPlaceholderBanner } from "../../components/auth/AuthAlerts";
import { changeEmailSchema } from "../../validations/authSchemas";

/**
 * Email Verification screen — pure frontend UI.
 * Pass existing Firebase handlers via `onResendVerification` and `onChangeEmail` when connecting auth logic.
 */
export function VerifyEmailPage({ defaultEmail = "alex.morgan@example.com", onResendVerification, onChangeEmail }) {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || defaultEmail);
  const [editingEmail, setEditingEmail] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setErrorMessage("");
    setSuccessMessage("");
    setResending(true);
    try {
      if (onResendVerification) {
        await onResendVerification(email);
      } else {
        await new Promise((r) => setTimeout(r, 600));
      }
      setSuccessMessage(`Verification email UI state triggered for ${email}.`);
      setCooldown(30);
    } catch (err) {
      setErrorMessage(err?.message || "Unable to resend verification email. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const form = useFormik({
    enableReinitialize: true,
    initialValues: { email },
    validationSchema: changeEmailSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setErrorMessage("");
      setSuccessMessage("");
      try {
        if (onChangeEmail) {
          await onChangeEmail(values.email);
        } else {
          await new Promise((r) => setTimeout(r, 550));
        }
        setEmail(values.email.trim());
        setEditingEmail(false);
        setSuccessMessage(`Email updated to ${values.email.trim()}. Connect Firebase to send a fresh verification link.`);
      } catch (err) {
        setErrorMessage(err?.message || "Could not update email address.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Almost there — confirm your email address to activate your Chozhix-Craft workspace."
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
        <AuthSuccessAlert message={successMessage} onDismiss={() => setSuccessMessage("")} />

        {/* Clean email verification visual */}
        <div className="flex flex-col items-center rounded-[12px] border border-[#E5E5E5] bg-[#F5F6F8] px-5 py-6 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#C5C5C5] bg-[#F4F4F7] text-[#090909]">
            <MailCheck className="h-7 w-7" strokeWidth={1.6} />
          </div>
          <p className="text-xs text-[#888888]">Verification link sent to</p>
          <p className="mt-1 break-all text-sm font-semibold text-[#090909]">{email}</p>
          <p className="mt-3 text-xs leading-relaxed text-[#888888]">
            Open the message in your inbox and click the verification link. If you don&apos;t see it, check your spam or promotions folder.
          </p>
        </div>

        {!editingEmail ? (
          <div className="space-y-2.5">
            <AuthPrimaryButton type="button" loading={resending} disabled={cooldown > 0} onClick={handleResend}>
              {resending ? (
                "Sending email..."
              ) : cooldown > 0 ? (
                `Resend verification email (${cooldown}s)`
              ) : (
                <span className="inline-flex items-center gap-2">
                  <RotateCw className="h-4 w-4" />
                  Resend verification email
                </span>
              )}
            </AuthPrimaryButton>

            <button
              type="button"
              onClick={() => {
                setErrorMessage("");
                setEditingEmail(true);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#C5C5C5] bg-white px-4 py-2.5 text-sm font-medium text-[#090909] transition-colors hover:bg-[#F5F6F8]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Change email address
            </button>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit} className="space-y-3 rounded-[10px] border border-[#E5E5E5] bg-white p-4" noValidate>
            <AuthInput
              label="New email address"
              name="email"
              type="email"
              icon={Mail}
              placeholder="new@example.com"
              value={form.values.email}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              error={form.touched.email && form.errors.email}
              disabled={form.isSubmitting}
              required
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  form.resetForm();
                  setEditingEmail(false);
                }}
                className="flex-1 rounded-[10px] border border-[#C5C5C5] bg-white px-3 py-2 text-xs font-medium text-[#090909] hover:bg-[#F5F6F8]"
              >
                Cancel
              </button>
              <div className="flex-1">
                <AuthPrimaryButton loading={form.isSubmitting} className="py-2 text-xs">
                  Update email
                </AuthPrimaryButton>
              </div>
            </div>
          </form>
        )}

        <AuthPlaceholderBanner />
      </div>
    </AuthLayout>
  );
}

export default VerifyEmailPage;
