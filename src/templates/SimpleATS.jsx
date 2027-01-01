import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Simple ATS — Pure ultra-linear, left-aligned, zero-decoration single-column ATS template.
 */
export const SimpleATSConfig = {
  id: "simple-ats",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ marginBottom: tokens.sectionSpacing * 0.75, paddingBottom: 8, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, lineHeight: 1.15, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.secondaryColor, marginTop: 2 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" style={{ marginTop: 5 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <h2
      style={{
        fontSize: tokens.headingPx,
        fontWeight: 700,
        color: tokens.headingColor,
        borderBottom: `1px solid ${tokens.dividerColor}`,
        paddingBottom: 2,
        marginBottom: 6,
      }}
    >
      {title}
    </h2>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      skillStyle: "inline",
      experienceStyle: "plain",
      projectStyle: "plain",
    }),
};

export default function SimpleATS() {
  return null;
}
