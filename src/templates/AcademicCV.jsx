import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Academic CV — Scholarly university CV layout with centered serif masthead and hanging-indent publications.
 */
export const AcademicCVConfig = {
  id: "academic-cv",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ textAlign: "center", paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `1.5px solid ${tokens.primaryColor}` }}>
        <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.03em", lineHeight: 1.15, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1, fontStyle: "italic", color: tokens.secondaryColor, marginTop: 3 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" justify="center" style={{ marginTop: 6 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <h2
      style={{
        fontSize: tokens.headingPx,
        fontWeight: 700,
        color: tokens.headingColor,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        borderBottom: `1px solid ${tokens.primaryColor}`,
        paddingBottom: 2,
        marginBottom: 7,
      }}
    >
      {title}
    </h2>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      hangingPublications: true,
      italicRole: true,
      skillStyle: "inline",
      experienceStyle: "plain",
      projectStyle: "plain",
    }),
};

export default function AcademicCV() {
  return null;
}
