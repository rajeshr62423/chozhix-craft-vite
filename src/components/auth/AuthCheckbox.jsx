import React from "react";
import { AlertCircle } from "lucide-react";

export function AuthCheckbox({ id, name, checked, onChange, onBlur, error, disabled, children, className = "" }) {
  const inputId = id || name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className={`flex items-start gap-2.5 ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
        <input
          id={inputId}
          name={name}
          type="checkbox"
          checked={Boolean(checked)}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className="mt-0.5 h-4 w-4 rounded-[4px] border-[#C5C5C5] accent-[#090909] focus:ring-1 focus:ring-[#090909]"
        />
        <span className="text-[12px] font-medium leading-relaxed text-[#888888]">{children}</span>
      </label>
      {error && (
        <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#991b1b]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default AuthCheckbox;
