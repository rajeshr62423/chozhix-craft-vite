import React from "react";
import { FormField } from "./FormField";

export function RadioGroup({ label, name, value, onChange, options = [], error, helperText, inline = false, className = "" }) {
  return (
    <FormField label={label} error={error} helperText={helperText} className={className}>
      <div className={`mt-1 flex ${inline ? "flex-wrap gap-3" : "flex-col gap-2"}`} role="radiogroup">
        {options.map((opt) => {
          const val = typeof opt === "object" ? opt.value : opt;
          const lbl = typeof opt === "object" ? opt.label : opt;
          const desc = typeof opt === "object" ? opt.description : "";
          const checked = value === val;
          return (
            <label
              key={val}
              className={`flex cursor-pointer items-start gap-2.5 rounded-[8px] border px-3 py-2 text-[13px] transition-colors duration-[180ms] ${
                checked
                  ? "border-[#090909] bg-[#F4F4F7] text-[#090909]"
                  : "border-[#E5E5E5] bg-[#FFFFFF] text-[#090909] hover:bg-[#FBFBFB]"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={val}
                checked={checked}
                onChange={onChange}
                className="mt-0.5 h-4 w-4 border-[#C5C5C5] accent-[#090909] focus:ring-[#090909]"
              />
              <span>
                <span className="font-semibold">{lbl}</span>
                {desc && <span className="block text-[11px] font-normal text-[#888888]">{desc}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </FormField>
  );
}

export default RadioGroup;
