import React from "react";

export function Checkbox({ label, name, checked, onChange, onBlur, description, disabled, error, className = "", id }) {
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
          className="mt-0.5 h-4 w-4 rounded-[4px] border-[#C5C5C5] accent-[#090909] focus:ring-1 focus:ring-[#090909]"
        />
        <span className="text-[13px] leading-snug text-[#090909]">
          <span className="font-semibold">{label}</span>
          {description && <span className="mt-0.5 block text-[11px] font-normal text-[#888888]">{description}</span>}
        </span>
      </label>
      {error && (
        <p role="alert" className="mt-1 text-[11px] font-medium text-[#991b1b]">
          {error}
        </p>
      )}
    </div>
  );
}

export default Checkbox;
