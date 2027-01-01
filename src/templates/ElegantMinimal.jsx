import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Elegant Minimal — Centered editorial serif masthead with double hairline rule and airy italic hierarchy.
 */
export const ElegantMinimalConfig = {
  id: "elegant-minimal",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ textAlign: "center", paddingTop: 4, paddingBottom: 14, marginBottom: tokens.sectionSpacing, borderTop: `1px solid ${tokens.dividerColor}`, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: tokens.primaryColor, lineHeight: 1.18, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 0.5, fontStyle: "italic", color: tokens.accentColor, marginTop: 4 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" justify="center" style={{ marginTop: 7 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ marginBottom: 8 }}>
      <h2
        style={{
          fontSize: tokens.headingPx - 0.5,
          fontWeight: 700,
          color: tokens.headingColor,
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          marginBottom: 4,
        }}
      >
        {title}
      </h2>
      <div aria-hidden="true" style={{ width: 32, height: 1.5, backgroundColor: tokens.accentColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      italicRole: true,
      skillStyle: "inline",
      experienceStyle: "plain",
      projectStyle: "plain",
    }),
};

export default function ElegantMinimal() {
  return null;
}
