import React from "react";
import { AlertCircle } from "lucide-react";

export function AuthInput({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  helperText,
  placeholder,
  required,
  disabled,
  icon: Icon,
  rightSlot = null,
  autoComplete,
  id,
  className = "",
  ...rest
}) {
  const inputId = id || name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-[12px] font-semibold text-[#090909]">
          {label}
          {required && <span className="ml-0.5 text-[#991b1b]">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
              error ? "text-[#991b1b]" : "text-[#BCBCBC]"
            }`}
            strokeWidth={1.75}
          />
        )}
        <input
          id={inputId}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          className={`w-full rounded-[8px] border bg-[#FFFFFF] py-2.5 text-[13px] font-medium text-[#090909] placeholder:font-normal placeholder:text-[#BCBCBC] transition-colors duration-[180ms] focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:bg-[#F5F6F7] disabled:text-[#888888] ${
            Icon ? "pl-9" : "pl-3.5"
          } ${rightSlot ? "pr-10" : "pr-3.5"} ${
            error
              ? "border-[#991b1b] focus:border-[#991b1b] focus:ring-[#991b1b]"
              : "border-[#E5E5E5] focus:border-[#090909] focus:ring-[#090909]"
          }`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#991b1b]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={`${inputId}-helper`} className="mt-1.5 text-[11px] font-normal text-[#888888]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export default AuthInput;
