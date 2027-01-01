import React, { useState } from "react";
import * as LucideIcons from "lucide-react";
import { getUserInitials, sanitizePhotoUrl } from "../../utils/sanitize";

const ICON_MAP = {
  User: LucideIcons.User,
  FileText: LucideIcons.FileText,
  Briefcase: LucideIcons.Briefcase,
  GraduationCap: LucideIcons.GraduationCap,
  Wrench: LucideIcons.Wrench,
  Code: LucideIcons.Code,
  BadgeCheck: LucideIcons.BadgeCheck,
  Award: LucideIcons.Award,
  Globe: LucideIcons.Globe,
  Heart: LucideIcons.Heart,
  BookOpen: LucideIcons.BookOpen,
  Users: LucideIcons.Users,
  Layers: LucideIcons.Layers,
};

export function SectionIcon({ name, className = "h-4 w-4" }) {
  const Icon = ICON_MAP[name] || LucideIcons.FileText;
  return <Icon className={className} strokeWidth={1.75} />;
}

export function TooltipButton({ tooltip, label, children, className = "btn-icon", onClick, disabled, type = "button", ...rest }) {
  return (
    <button
      type={type}
      title={tooltip || label}
      aria-label={label || tooltip}
      onClick={onClick}
      disabled={disabled}
      className={className}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Badges follow strict monochromatic identity by default;
 * restrained semantic hues appear only when communicating feedback status.
 */
export function Badge({ children, variant = "neutral", className = "" }) {
  const variants = {
    neutral: "bg-[#F4F4F7] text-[#090909] border-[#E5E5E5]",
    dark: "bg-[#090909] text-[#FFFFFF] border-[#090909]",
    blue: "bg-[#F4F4F7] text-[#090909] border-[#C5C5C5]",
    green: "bg-[#f0fdf4] text-[#166534] border-[#bbf7d0]",
    amber: "bg-[#fefce8] text-[#854d0e] border-[#fef08a]",
    red: "bg-[#fef2f2] text-[#991b1b] border-[#fecaca]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold tracking-[0.01em] ${variants[variant] || variants.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function UserAvatar({ src, name = "", email = "", size = "sm", className = "" }) {
  const validSrc = sanitizePhotoUrl(src);
  const [failedSrc, setFailedSrc] = useState("");
  const showImage = Boolean(validSrc && failedSrc !== validSrc);
  const initials = getUserInitials(name, email);

  const sizes = {
    sm: "h-6 w-6 text-[11px]",
    md: "h-9 w-9 text-[12px]",
    lg: "h-11 w-11 text-[14px]",
  };
  const iconSizes = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };
  const sizeClass = sizes[size] || sizes.sm;
  const iconClass = iconSizes[size] || iconSizes.sm;

  if (showImage) {
    return (
      <img
        src={validSrc}
        alt={name || email || "User profile"}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(validSrc)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#E5E5E5] bg-[#F4F4F7] object-cover ${className}`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name ? `${name} avatar` : "Default user avatar"}
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-[#090909] font-bold text-[#FFFFFF] ${className}`}
    >
      {initials || <LucideIcons.User className={iconClass} strokeWidth={1.75} aria-hidden="true" />}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#C5C5C5] bg-[#FDFDFD] px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#E5E5E5] bg-[#F5F6F8] text-[#888888]">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-[15px] font-bold text-[#090909]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-[13px] font-normal leading-relaxed text-[#888888]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
