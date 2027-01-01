import React, { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { AuthInput } from "./AuthInput";

export function AuthPasswordInput({
  label = "Password",
  name = "password",
  placeholder = "Enter your password",
  autoComplete = "current-password",
  ...rest
}) {
  const [visible, setVisible] = useState(false);

  return (
    <AuthInput
      label={label}
      name={name}
      type={visible ? "text" : "password"}
      icon={Lock}
      placeholder={placeholder}
      autoComplete={autoComplete}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={rest.disabled}
          className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#888888] transition-colors duration-[180ms] hover:bg-[#F4F4F7] hover:text-[#090909] disabled:opacity-40"
          aria-label={visible ? "Hide password" : "Show password"}
          title={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
        </button>
      }
      {...rest}
    />
  );
}

export default AuthPasswordInput;
