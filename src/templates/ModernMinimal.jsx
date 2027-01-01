import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Modern Minimal — Clean typographic minimalism with crisp non-text diamond heading markers & generous rhythm.
 */
function DiamondMark({ color }) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="4" y="0.4" width="5.1" height="5.1" transform="rotate(45 4 0.4)" fill={color} />
    </svg>
  );
}

export const ModernMinimalConfig = {
  id: "modern-minimal",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ paddingBottom: 14, marginBottom: tokens.sectionSpacing, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <h1 style={{ fontSize: tokens.namePx + 4, fontWeight: 700, letterSpacing: "-0.035em", color: tokens.primaryColor, lineHeight: 1.05, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 2, color: tokens.secondaryColor, fontWeight: 400, marginTop: 5, letterSpacing: "0.01em" }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 9 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <DiamondMark color={tokens.accentColor} />
      <h2 style={{ fontSize: tokens.headingPx - 0.8, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.14em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "leftRule",
      skillStyle: "inline",
      accentTitle: false,
    }),
};

export default function ModernMinimal() {
  return null;
}
