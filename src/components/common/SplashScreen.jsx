import React, { useEffect, useState } from "react";
import { BRAND } from "../../constants/brand";
import { ChozhixMark } from "./BrandLogo";

export function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState("visible");

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const holdMs = prefersReduced ? 180 : 850;
    const fadeMs = prefersReduced ? 120 : 340;

    const fadeTimer = setTimeout(() => setPhase("fading"), holdMs);
    const doneTimer = setTimeout(() => {
      setPhase("done");
      onComplete?.();
    }, holdMs + fadeMs);
    const safetyTimer = setTimeout(() => {
      setPhase("done");
      onComplete?.();
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
      clearTimeout(safetyTimer);
    };
  }, [onComplete]);

  if (phase === "done") return null;

  return (
    <div
      role="status"
      aria-label={`Loading ${BRAND.name}`}
      className={`no-print fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#090909] px-6 text-center transition-opacity duration-300 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #888888 1px, transparent 1px), linear-gradient(to bottom, #888888 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative flex flex-col items-center">
        <div className="splash-logo-enter">
          <ChozhixMark size={64} variant="light" className="shadow-md" />
        </div>

        <h1 className="splash-text-enter mt-5 text-[26px] tracking-[-0.02em] text-[#FFFFFF] sm:text-[30px]">
          <span className="font-bold">Chozhix</span>
          <span className="font-medium text-[#BCBCBC]">-Craft</span>
        </h1>

        <p className="splash-tagline-enter mt-2 max-w-sm text-[13px] font-medium tracking-[0.02em] text-[#888888]">
          {BRAND.tagline}
        </p>

        <div className="mt-7 h-[2px] w-40 overflow-hidden rounded-full bg-[#1f1f1f]">
          <div className="splash-progress-bar h-full rounded-full bg-[#FFFFFF]" />
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;
