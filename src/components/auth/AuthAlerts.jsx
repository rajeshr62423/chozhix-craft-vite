import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { isFirebaseConfigured } from "../../config/firebase";

export function AuthErrorAlert({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#991b1b]">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="opacity-60 hover:opacity-100" aria-label="Dismiss error">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function AuthSuccessAlert({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div role="status" className="flex items-start gap-2.5 rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[12px] font-medium text-[#166534]">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="opacity-60 hover:opacity-100" aria-label="Dismiss notice">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function AuthPlaceholderBanner() {
  if (isFirebaseConfigured) return null;
  return (
    <div className="flex items-start gap-2 rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] px-3 py-2 text-[11px] font-medium leading-snug text-[#888888]">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#BCBCBC]" strokeWidth={1.75} />
      <span>
        Powered by Firebase Authentication (project: <strong className="font-semibold text-[#090909]">chozhix-craft</strong>). Add your web app keys in <code className="font-semibold text-[#090909]">.env</code> to activate live sign-in.
      </span>
    </div>
  );
}
