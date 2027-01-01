import React from "react";
import { Loader2 } from "lucide-react";

export function AuthPrimaryButton({ children, loading = false, disabled = false, type = "submit", onClick, className = "" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#090909] px-4 py-2.5 text-[13px] font-semibold text-[#FFFFFF] transition-colors duration-[180ms] hover:bg-[#1f1f1f] active:bg-[#000000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#090909] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#F5F6F7] disabled:text-[#BCBCBC] ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      <span>{children}</span>
    </button>
  );
}

export function GoogleSignInButton({ label = "Continue with Google", loading = false, disabled = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="inline-flex w-full items-center justify-center gap-2.5 rounded-[8px] border border-[#E5E5E5] bg-[#FFFFFF] px-4 py-2.5 text-[13px] font-semibold text-[#090909] transition-colors duration-[180ms] hover:border-[#C5C5C5] hover:bg-[#F4F4F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#090909] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#F5F6F7] disabled:text-[#BCBCBC]"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#888888]" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#090909"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#444444"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#888888"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
          />
          <path
            fill="#222222"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
      )}
      <span>{label}</span>
    </button>
  );
}

export function AuthDivider({ label = "or continue with email" }) {
  return (
    <div className="relative flex items-center py-1">
      <div className="flex-1 border-t border-[#F0F0F2]" />
      <span className="px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#BCBCBC]">{label}</span>
      <div className="flex-1 border-t border-[#F0F0F2]" />
    </div>
  );
}
