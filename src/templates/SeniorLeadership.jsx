import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Senior Leadership — Classic bordered masthead with bold company-first rows for VPs, Directors, CxOs.
 */
export const SeniorLeadershipConfig = {
  id: "senior-leadership",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ borderTop: `4px solid ${tokens.accentColor}`, borderBottom: `1.5px solid ${tokens.accentColor}`, padding: "12px 0 10px", marginBottom: tokens.sectionSpacing * 0.9, textAlign: "center" }}>
        <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.05em", lineHeight: 1.15, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1.5, fontWeight: 700, color: tokens.accentColor, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" justify="center" style={{ marginTop: 7 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ borderTop: `1px solid ${tokens.dividerColor}`, borderBottom: `1px solid ${tokens.dividerColor}`, padding: "3px 0", marginBottom: 7, textAlign: "center" }}>
      <h2 style={{ fontSize: tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.14em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      companyFirst: true,
      italicRole: false,
      skillStyle: "grid",
      experienceStyle: "tabular",
      projectStyle: "plain",
    }),
};

export default function SeniorLeadership() {
  return null;
}
