import React from "react";
import { FormField } from "./FormField";

export function Input({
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
  loading,
  className = "",
  inputClassName = "",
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
        placeholder={placeholder}
        disabled={disabled || loading}
        aria-invalid={Boolean(error)}
        className={`input-base ${error ? "input-error" : ""} ${inputClassName}`}
        {...rest}
      />
    </FormField>
  );
}

export default Input;
