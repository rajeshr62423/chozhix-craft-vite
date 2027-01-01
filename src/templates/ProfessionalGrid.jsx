import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksStacked, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Professional Grid — Framed two-column header card + 2-column skill matrix & structured pill headings.
 */
export const ProfessionalGridConfig = {
  id: "professional-grid",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, alignItems: "center", border: `1px solid ${tokens.dividerColor}`, borderTop: `3px solid ${tokens.accentColor}`, padding: "14px 16px", marginBottom: tokens.sectionSpacing * 0.9, backgroundColor: "#ffffff" }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.accentColor, fontWeight: 600, marginTop: 3 }}>
              {p.title}
            </div>
          )}
        </div>
        <div style={{ borderLeft: `1px solid ${tokens.dividerColor}`, paddingLeft: 14, minWidth: 0 }}>
          <ContactLinksStacked contacts={getContactEntries(p)} tokens={tokens} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <span style={{ backgroundColor: tokens.accentColor, color: "#ffffff", fontSize: tokens.headingPx - 2.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", padding: "2px 8px", borderRadius: 2 }}>
        {title}
      </span>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      skillStyle: "grid",
      experienceStyle: "plain",
      projectStyle: "card",
    }),
};

export default function ProfessionalGrid() {
  return null;
}
