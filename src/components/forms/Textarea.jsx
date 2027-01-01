import React from "react";
import { FormField } from "./FormField";

export const Textarea = React.forwardRef(function Textarea(
  {
    label,
    name,
    value,
    onChange,
    onBlur,
    error,
    helperText,
    placeholder,
    rows = 4,
    required,
    disabled,
    loading,
    maxLength,
    showCount = false,
    className = "",
    id,
    ...rest
  },
  ref
) {
  const inputId = id || name;
  const charCount = (value || "").length;
  return (
    <div className={className}>
      <FormField label={label} htmlFor={inputId} required={required} error={error}>
        <textarea
          ref={ref}
          id={inputId}
          name={name}
          rows={rows}
          value={value ?? ""}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled || loading}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          className={`input-base resize-y leading-relaxed ${error ? "input-error" : ""}`}
          {...rest}
        />
      </FormField>
      {(helperText || showCount) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-normal text-[#888888]">
          <span>{helperText || ""}</span>
          {showCount && (
            <span className={maxLength && charCount > maxLength * 0.9 ? "font-semibold text-[#854d0e]" : ""}>
              {charCount}
              {maxLength ? ` / ${maxLength}` : ""} chars
            </span>
          )}
        </div>
      )}
    </div>
  );
});

export default Textarea;
