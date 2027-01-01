import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Classic Corporate — Traditional ATS-safe single-column with full-width thin-bordered section heading frames.
 */
export const ClassicCorporateConfig = {
  id: "classic-corporate",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.8, borderBottom: `2px solid ${tokens.primaryColor}`, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.01em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.accentColor, fontWeight: 600, marginTop: 2 }}>
              {p.title}
            </div>
          )}
        </div>
        <div style={{ maxWidth: "56%", minWidth: 0 }}>
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" justify="flex-end" fontSize={tokens.baseFontPx - 0.9} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ border: `1px solid ${tokens.dividerColor}`, borderLeft: `3px solid ${tokens.primaryColor}`, padding: "2.5px 8px", marginBottom: 7, backgroundColor: "#ffffff" }}>
      <h2 style={{ fontSize: tokens.headingPx - 0.8, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "plain",
      skillStyle: "inline",
    }),
};

export default function ClassicCorporate() {
  return null;
}
