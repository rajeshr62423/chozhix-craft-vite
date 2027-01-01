import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

const MONO = "Consolas, 'Courier New', monospace";

/**
 * Data Scientist — Analytical two-column layout with crisp accent header bar and right-side tools/metrics sidebar.
 */
export const DataScientistConfig = {
  id: "data-scientist",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "certifications", "languages", "publications"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ borderTop: `4px solid ${tokens.accentColor}`, paddingTop: 10, paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.accentColor, fontWeight: 600, marginTop: 2 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" fontSize={tokens.baseFontPx - 1} style={{ marginTop: 6 }} />
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ marginBottom: 7, borderBottom: `1.5px solid ${tokens.accentColor}`, paddingBottom: 2 }}>
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1.2 : tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.09em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      monoFont: MONO,
      skillStyle: "chips",
      experienceStyle: "leftRule",
      projectStyle: "caseStudy",
    }),
};

export default function DataScientist() {
  return null;
}
