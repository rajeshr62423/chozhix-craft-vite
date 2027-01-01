import React from "react";

export function FormField({ label, htmlFor, required, helperText, error, className = "", children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label-base">
          {label}
          {required && <span className="ml-0.5 text-[#991b1b]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-[11px] font-medium text-[#991b1b]">
          {error}
        </p>
      ) : helperText ? (
        <p className="mt-1 text-[11px] font-normal text-[#888888]">{helperText}</p>
      ) : null}
    </div>
  );
}

export default FormField;
