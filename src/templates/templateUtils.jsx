import React from "react";
import { sanitizeHtml, sanitizeUrl, formatDisplayUrl } from "../utils/sanitize";
import { hasRichHtml, splitLines } from "../utils/resumeHelpers";

export function SafeText({ text, className = "", style, as: Tag = "div", ...rest }) {
  if (!text) return null;
  const mergedStyle = { overflowWrap: "anywhere", wordBreak: "break-word", ...style };
  if (hasRichHtml(text)) {
    return (
      <Tag
        className={`resume-prose ${className}`}
        style={mergedStyle}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
        {...rest}
      />
    );
  }
  const paragraphs = String(text)
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <Tag className={className} style={mergedStyle} {...rest}>
      {paragraphs.map((p, i) => (
        <p key={i} className={i > 0 ? "mt-1.5" : ""}>
          {p}
        </p>
      ))}
    </Tag>
  );
}

export function BulletList({ text, className = "", markerColor }) {
  const lines = splitLines(text);
  if (!lines.length) return null;
  if (hasRichHtml(text)) {
    return (
      <div
        className={`resume-prose ${className}`}
        style={{ overflowWrap: "anywhere" }}
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
      />
    );
  }
  return (
    <ul className={`list-disc pl-4 space-y-0.5 ${className}`} style={{ overflowWrap: "anywhere" }}>
      {lines.map((line, i) => (
        <li key={i} style={markerColor ? { color: "inherit" } : undefined}>
          {line}
        </li>
      ))}
    </ul>
  );
}

export function SafeLink({ url, label, className = "", style }) {
  const href = sanitizeUrl(url);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      style={{ overflowWrap: "anywhere", ...style }}
    >
      {label || formatDisplayUrl(url)}
    </a>
  );
}

export function getReadableTextColor(hex = "#1e3a8a") {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6 && clean.length !== 3) return "#ffffff";
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? "#0f172a" : "#ffffff";
}

export function getContactEntries(personal = {}) {
  const list = [];
  if (personal.email) list.push({ key: "email", label: personal.email, href: `mailto:${personal.email}` });
  if (personal.phone) list.push({ key: "phone", label: personal.phone, href: `tel:${personal.phone}` });
  if (personal.location) list.push({ key: "location", label: personal.location, href: "" });
  if (personal.website) list.push({ key: "website", label: formatDisplayUrl(personal.website), href: sanitizeUrl(personal.website) });
  if (personal.linkedin) list.push({ key: "linkedin", label: formatDisplayUrl(personal.linkedin), href: sanitizeUrl(personal.linkedin) });
  if (personal.github) list.push({ key: "github", label: formatDisplayUrl(personal.github), href: sanitizeUrl(personal.github) });
  if (personal.portfolio) list.push({ key: "portfolio", label: formatDisplayUrl(personal.portfolio), href: sanitizeUrl(personal.portfolio) });
  return list;
}

export function getStyleTokens(customization = {}, templateDefaults = {}) {
  const compact = Boolean(customization.compactMode);
  const scale = compact ? 0.92 : 1;
  const baseFontPx = Math.round((customization.fontSize || 10) * 1.3 * scale * 10) / 10;
  const headingPx = Math.round((customization.headingSize || 12) * 1.2 * scale * 10) / 10;
  const namePx = Math.round((customization.nameSize || 24) * 1.15 * scale * 10) / 10;
  const lineHeight = compact ? Math.max(1.22, (customization.lineHeight || 1.45) - 0.14) : customization.lineHeight || 1.45;
  const sectionSpacing = Math.round((customization.sectionSpacing ?? 16) * (compact ? 0.72 : 1));
  const contentSpacing = Math.round((customization.contentSpacing ?? 10) * (compact ? 0.72 : 1));
  const pageMargin = Math.round((customization.pageMargin ?? 42) * (compact ? 0.8 : 1));

  return {
    baseFontPx,
    headingPx,
    namePx,
    lineHeight,
    fontWeight: customization.fontWeight || "400",
    primaryColor: customization.primaryTextColor || "#0f172a",
    secondaryColor: customization.secondaryTextColor || "#475569",
    accentColor: customization.accentColor || templateDefaults.accentColor || "#1d4ed8",
    headingColor: customization.headingColor || templateDefaults.headingColor || "#0f172a",
    dividerColor: customization.dividerColor || templateDefaults.dividerColor || "#cbd5e1",
    pageBackground: customization.pageBackground || "#ffffff",
    sectionSpacing,
    contentSpacing,
    pageMargin,
    sidebarWidth: customization.sidebarWidth || 34,
    compact,
  };
}
