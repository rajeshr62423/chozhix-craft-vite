import React, { useMemo } from "react";
import { Check } from "lucide-react";

const RULES = [
  { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "num", label: "One number", test: (p) => /[0-9]/.test(p) },
  { id: "sym", label: "One special character", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export function PasswordStrengthMeter({ password = "" }) {
  const analysis = useMemo(() => {
    const passed = RULES.map((r) => ({ ...r, ok: r.test(password) }));
    const score = passed.filter((r) => r.ok).length;
    const meta =
      score <= 1
        ? { label: "Weak", color: "bg-[#991b1b]", text: "text-[#991b1b]" }
        : score === 2
          ? { label: "Fair", color: "bg-[#888888]", text: "text-[#888888]" }
          : score === 3
            ? { label: "Good", color: "bg-[#444444]", text: "text-[#090909]" }
            : { label: "Strong", color: "bg-[#090909]", text: "text-[#090909]" };
    return { passed, score, meta };
  }, [password]);

  if (!password) return null;

  return (
    <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3" aria-live="polite">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#888888]">Password strength</span>
        <span className={`font-bold ${analysis.meta.text}`}>{analysis.meta.label}</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`h-1.5 rounded-full transition-colors duration-[180ms] ${
              level <= analysis.score ? analysis.meta.color : "bg-[#E5E5E5]"
            }`}
          />
        ))}
      </div>
      <ul className="mt-2.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {analysis.passed.map((rule) => (
          <li
            key={rule.id}
            className={`flex items-center gap-1.5 text-[11px] ${
              rule.ok ? "font-semibold text-[#090909]" : "font-normal text-[#888888]"
            }`}
          >
            <span
              className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                rule.ok ? "bg-[#090909] text-[#FFFFFF]" : "bg-[#F0F0F2] text-[#BCBCBC]"
              }`}
            >
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordStrengthMeter;
