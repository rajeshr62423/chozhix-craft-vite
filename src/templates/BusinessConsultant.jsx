import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Business Consultant — Crisp consulting two-column layout with tabular-lined main roles and clean right sidebar.
 */
export const BusinessConsultantConfig = {
  id: "strategy-consultant",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "education", "certifications", "languages", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `2px solid ${tokens.primaryColor}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <span style={{ fontSize: tokens.baseFontPx + 1, fontWeight: 600, color: tokens.accentColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {p.title}
            </span>
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" style={{ marginTop: 5 }} />
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ borderLeft: isSidebar ? "none" : `3px solid ${tokens.accentColor}`, paddingLeft: isSidebar ? 0 : 7, borderBottom: `1px solid ${tokens.dividerColor}`, paddingBottom: 2, marginBottom: 7 }}>
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1.2 : tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      companyFirst: true,
      experienceStyle: "tabular",
      skillStyle: "stacked",
      projectStyle: "caseStudy",
    }),
};

export default function BusinessConsultant() {
  return null;
}
