import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, getInitials, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * UI/UX & Product Designer — Minimalist monogram frame, case-study project cards, crisp right sidebar for tools & skills.
 */
export const UIUXDesignerConfig = {
  id: "uiux-designer",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "languages", "certifications", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, paddingBottom: 14, marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 700, letterSpacing: "-0.03em", color: tokens.primaryColor, lineHeight: 1.08, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.accentColor, fontWeight: 500, marginTop: 3 }}>
              {p.title}
            </div>
          )}
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 6 }} />
        </div>
        <div
          aria-hidden="true"
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: `2px solid ${tokens.accentColor}`,
            color: tokens.accentColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {getInitials(p.fullName)}
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 7 }}>
      <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: tokens.accentColor, flexShrink: 0 }} />
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1.2 : tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "leftRule",
      projectStyle: "caseStudy",
      skillStyle: "chips",
    }),
};

export default function UIUXDesigner() {
  return null;
}
