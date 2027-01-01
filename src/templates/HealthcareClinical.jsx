import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Healthcare Professional — Calm, ultra-readable clinical single-column layout prioritizing clarity and certifications.
 */
export const HealthcareClinicalConfig = {
  id: "healthcare-clinical",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ paddingBottom: 11, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `2px solid ${tokens.accentColor}` }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.01em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.accentColor, fontWeight: 600, marginTop: 3 }}>
              {p.title}
            </div>
          )}
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" justify="center" style={{ marginTop: 6 }} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
      <h2 style={{ fontSize: tokens.headingPx - 0.3, fontWeight: 700, color: tokens.accentColor, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "plain",
      skillStyle: "inline",
      italicRole: true,
    }),
};

export default function HealthcareClinical() {
  return null;
}
