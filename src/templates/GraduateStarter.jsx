import React from "react";
import { getContactEntries, getReadableTextColor } from "./templateUtils";
import { ContactLinksInline, getInitials, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Graduate Starter — Friendly monogram badge header, clean project-first presentation for freshers & grads.
 */
export const GraduateStarterConfig = {
  id: "graduate-starter",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    const initials = getInitials(p.fullName);
    const badgeText = getReadableTextColor(tokens.accentColor);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 12, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `1.5px solid ${tokens.dividerColor}` }}>
        <div
          aria-hidden="true"
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            backgroundColor: tokens.accentColor,
            color: badgeText,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 18,
            flexShrink: 0,
            letterSpacing: "0.03em",
          }}
        >
          {initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.015em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.accentColor, fontWeight: 500, marginTop: 2 }}>{p.title}</div>}
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 4 }} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ marginBottom: 7 }}>
      <h2 style={{ fontSize: tokens.headingPx, fontWeight: 700, color: tokens.accentColor, borderBottom: `1px solid ${tokens.dividerColor}`, paddingBottom: 2 }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "caseStudy",
      skillStyle: "chips",
    }),
};

export default function GraduateStarter() {
  return null;
}
