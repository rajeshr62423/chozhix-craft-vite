import React from "react";
import { Link } from "react-router-dom";
import { Check, FileText, Layers, Download } from "lucide-react";
import { AuthLogo } from "./AuthLogo";

function ResumePreviewGraphic() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[340px] rounded-[12px] border border-[#262626] bg-[#FFFFFF] p-5 text-[#090909] shadow-md"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#F0F0F2] pb-3">
        <div className="space-y-1.5">
          <div className="h-3 w-32 rounded-[3px] bg-[#090909]" />
          <div className="h-2 w-24 rounded-[3px] bg-[#888888]" />
          <div className="mt-1 flex gap-1.5">
            <div className="h-1.5 w-14 rounded-[3px] bg-[#E5E5E5]" />
            <div className="h-1.5 w-12 rounded-[3px] bg-[#E5E5E5]" />
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] bg-[#F4F4F7] px-2 py-0.5 text-[10px] font-semibold text-[#090909]">
          <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
          ATS Ready
        </span>
      </div>

      {/* Body */}
      <div className="mt-3.5 grid grid-cols-3 gap-3">
        <div className="col-span-2 space-y-3">
          <div>
            <div className="mb-1.5 h-1.5 w-16 rounded-[3px] bg-[#888888]" />
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-[3px] bg-[#E5E5E5]" />
              <div className="h-1.5 w-11/12 rounded-[3px] bg-[#E5E5E5]" />
              <div className="h-1.5 w-4/5 rounded-[3px] bg-[#F0F0F2]" />
            </div>
          </div>

          <div className="border-l-2 border-[#090909] pl-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-2 w-20 rounded-[3px] bg-[#090909]" />
              <div className="h-1.5 w-10 rounded-[3px] bg-[#C5C5C5]" />
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 w-full rounded-[3px] bg-[#E5E5E5]" />
              <div className="h-1.5 w-5/6 rounded-[3px] bg-[#F0F0F2]" />
            </div>
          </div>

          <div className="border-l-2 border-[#C5C5C5] pl-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-2 w-24 rounded-[3px] bg-[#888888]" />
              <div className="h-1.5 w-10 rounded-[3px] bg-[#C5C5C5]" />
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 w-11/12 rounded-[3px] bg-[#E5E5E5]" />
              <div className="h-1.5 w-3/4 rounded-[3px] bg-[#F0F0F2]" />
            </div>
          </div>
        </div>

        <div className="space-y-2.5 rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-2.5">
          <div className="h-1.5 w-10 rounded-[3px] bg-[#888888]" />
          <div className="flex flex-wrap gap-1">
            <span className="h-3 w-10 rounded-[3px] bg-[#E5E5E5]" />
            <span className="h-3 w-8 rounded-[3px] bg-[#E5E5E5]" />
            <span className="h-3 w-12 rounded-[3px] bg-[#E5E5E5]" />
            <span className="h-3 w-9 rounded-[3px] bg-[#F0F0F2]" />
          </div>
          <div className="pt-1">
            <div className="mb-1.5 h-1.5 w-12 rounded-[3px] bg-[#888888]" />
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-[3px] bg-[#E5E5E5]" />
              <div className="h-1.5 w-3/4 rounded-[3px] bg-[#F0F0F2]" />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3.5 flex items-center justify-between border-t border-[#F0F0F2] pt-2.5 text-[10px] font-medium text-[#888888]">
        <span>Page 1 of 1</span>
        <span>A4 · Selectable PDF</span>
      </div>
    </div>
  );
}

const BENEFITS = [
  { icon: Layers, text: "32 distinct ATS-friendly & modern templates" },
  { icon: FileText, text: "Live editor with real multi-page pagination" },
  { icon: Download, text: "Crisp, selectable-text A4 & US Letter PDF export" },
];

export function AuthLayout({
  title,
  subtitle,
  headline = "Build resumes that stand out clearly.",
  promoText = "Craft structured, ATS-aware resumes with real-time pagination, clean templates, and consistent PDF export — all in one focused workspace.",
  children,
  footer = null,
}) {
  return (
    <div className="min-h-screen bg-[#F5F6F8] lg:grid lg:grid-cols-2">
      {/* Desktop Split-Screen Left Panel */}
      <aside className="hidden flex-col justify-between bg-[#090909] p-10 text-[#FFFFFF] lg:flex xl:p-14">
        <AuthLogo variant="light" />

        <div className="my-10 space-y-8">
          <div className="max-w-md space-y-3">
            <h2 className="text-[30px] font-bold leading-tight tracking-[-0.025em] text-[#FFFFFF] xl:text-[34px]">
              {headline}
            </h2>
            <p className="text-[14px] font-normal leading-relaxed text-[#BCBCBC]">{promoText}</p>
          </div>

          <ResumePreviewGraphic />

          <ul className="mx-auto max-w-md space-y-2.5 pt-2">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[13px] font-medium text-[#FFFFFF]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[#262626] bg-[#141414] text-[#FFFFFF]">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span className="text-[#E5E5E5]">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[12px] font-normal text-[#888888]">
          © {new Date().getFullYear()} Chozhix-Craft. Craft Your Career. Shape Your Future.
        </p>
      </aside>

      {/* Right Form Panel */}
      <div className="flex min-h-screen flex-col justify-between px-5 py-8 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <AuthLogo variant="dark" size="sm" />
          </div>
          <Link
            to="/"
            className="text-[12px] font-semibold text-[#888888] transition-colors duration-[180ms] hover:text-[#090909]"
          >
            Back to Workspace
          </Link>
        </div>

        <main className="mx-auto my-8 w-full max-w-[420px]">
          <div className="rounded-[12px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 shadow-xs sm:p-8">
            <div className="mb-6">
              <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#090909]">{title}</h1>
              {subtitle && <p className="mt-1.5 text-[13px] font-normal leading-relaxed text-[#888888]">{subtitle}</p>}
            </div>

            {children}
          </div>

          {footer && <div className="mt-5 text-center text-[13px] font-medium text-[#888888]">{footer}</div>}
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] font-medium text-[#888888]">
          <span>Chozhix-Craft</span>
          <span aria-hidden="true">·</span>
          <button type="button" className="transition-colors hover:text-[#090909]" onClick={(e) => e.preventDefault()}>
            Terms of Service
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" className="transition-colors hover:text-[#090909]" onClick={(e) => e.preventDefault()}>
            Privacy Policy
          </button>
        </footer>
      </div>
    </div>
  );
}

export default AuthLayout;
