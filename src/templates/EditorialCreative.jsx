import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksStacked, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Editorial Creative — Asymmetric magazine-inspired serif display masthead with bold vertical accent bar.
 */
export const EditorialCreativeConfig = {
  id: "editorial-creative",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.65fr 1fr", gap: 20, alignItems: "end", paddingBottom: 16, marginBottom: tokens.sectionSpacing, borderBottom: `2px solid ${tokens.primaryColor}` }}>
        <div style={{ borderLeft: `5px solid ${tokens.accentColor}`, paddingLeft: 14, minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx + 5, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.025em", lineHeight: 1.02, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, fontStyle: "italic", color: tokens.accentColor, marginTop: 5 }}>
              {p.title}
            </div>
          )}
        </div>
        <ContactLinksStacked contacts={getContactEntries(p)} tokens={tokens} align="right" fontSize={tokens.baseFontPx - 0.9} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
      <h2 style={{ fontSize: tokens.headingPx + 1, fontWeight: 700, fontStyle: "italic", color: tokens.accentColor, whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      italicRole: true,
      experienceStyle: "plain",
      projectStyle: "caseStudy",
      skillStyle: "grid",
    }),
};

export default function EditorialCreative() {
  return null;
}
