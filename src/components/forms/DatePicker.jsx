import React from "react";
import { FormField } from "./FormField";

export function DatePicker({
  label,
  name,
  type = "month",
  value,
  onChange,
  onBlur,
  error,
  helperText,
  required,
  disabled,
  className = "",
  id,
  ...rest
}) {
  const inputId = id || name;
  return (
    <FormField label={label} htmlFor={inputId} required={required} helperText={helperText} error={error} className={className}>
      <input
        id={inputId}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={`input-base ${error ? "input-error" : ""}`}
        {...rest}
      />
    </FormField>
  );
}

export default DatePicker;
