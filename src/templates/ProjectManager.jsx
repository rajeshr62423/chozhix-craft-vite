import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Project Manager — Structured delivery layout with accent-bordered header strip, milestone cards,
 * and right credentials/tools sidebar.
 */
export const ProjectManagerConfig = {
  id: "project-manager",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["certifications", "skills", "education", "languages", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ borderLeft: `5px solid ${tokens.accentColor}`, paddingLeft: 14, paddingTop: 2, paddingBottom: 8, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <span style={{ fontSize: tokens.baseFontPx + 0.5, fontWeight: 600, color: tokens.accentColor }}>
              {p.title}
            </span>
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 6 }} />
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ backgroundColor: isSidebar ? "transparent" : "#f8fafc", borderTop: isSidebar ? "none" : `2px solid ${tokens.accentColor}`, borderBottom: `1px solid ${tokens.dividerColor}`, padding: isSidebar ? "0 0 3px 0" : "3px 8px", marginBottom: 7 }}>
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1.2 : tokens.headingPx - 0.6, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "card",
      projectStyle: "leftRule",
      skillStyle: "stacked",
    }),
};

export default function ProjectManager() {
  return null;
}
