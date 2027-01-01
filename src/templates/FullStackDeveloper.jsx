import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

const MONO = "Consolas, 'Courier New', monospace";

/**
 * Full Stack Developer — Technical single-column with dashed rules, mono metadata bars, and clean chip skill matrix.
 */
export const FullStackDeveloperConfig = {
  id: "fullstack-developer",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ marginBottom: tokens.sectionSpacing * 0.85, borderTop: `3px solid ${tokens.accentColor}`, borderBottom: `1px dashed ${tokens.dividerColor}`, padding: "10px 0 9px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <span style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 0.8, color: "#ffffff", backgroundColor: tokens.accentColor, padding: "2px 8px", borderRadius: 2, fontWeight: 600 }}>
              {p.title}
            </span>
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" fontSize={tokens.baseFontPx - 1} style={{ marginTop: 6, fontFamily: MONO }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
      <h2 style={{ fontFamily: MONO, fontSize: tokens.headingPx - 0.8, fontWeight: 700, color: tokens.accentColor, textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, borderBottom: `1px dashed ${tokens.dividerColor}` }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      monoFont: MONO,
      skillStyle: "chips",
      experienceStyle: "leftRule",
      projectStyle: "card",
    }),
};

export default function FullStackDeveloper() {
  return null;
}
