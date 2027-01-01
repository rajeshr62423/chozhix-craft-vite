import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Graphic Designer — Asymmetric editorial two-column layout with bold color block accent beside name and airy left rail.
 */
export const GraphicDesignerConfig = {
  id: "graphic-designer",
  isTwoColumn: true,
  sidebarPosition: "left",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "languages", "certifications", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "flex", alignItems: "stretch", gap: 16, marginBottom: tokens.sectionSpacing * 0.9 }}>
        <div aria-hidden="true" style={{ width: 12, backgroundColor: tokens.accentColor, borderRadius: 2, flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0, borderBottom: `1px solid ${tokens.dividerColor}`, paddingBottom: 12 }}>
          <h1 style={{ fontSize: tokens.namePx + 5, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.025em", lineHeight: 1.02, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, fontStyle: "italic", color: tokens.accentColor, fontWeight: 500, marginTop: 4 }}>
              {p.title}
            </div>
          )}
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 7 }} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ marginBottom: 7 }}>
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1.5 : tokens.headingPx - 0.3, fontWeight: 700, color: tokens.primaryColor, textTransform: "uppercase", letterSpacing: "0.14em" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ width: 22, height: 2, backgroundColor: tokens.accentColor, marginTop: 3 }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      italicRole: true,
      experienceStyle: "plain",
      projectStyle: "caseStudy",
      skillStyle: "chips",
    }),
};

export default function GraphicDesigner() {
  return null;
}
