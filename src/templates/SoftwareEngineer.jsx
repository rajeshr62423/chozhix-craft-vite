import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

const MONO = "Consolas, 'Courier New', monospace";

/**
 * Software Engineer — Clean ATS-safe technical single-column layout with crisp inline stack grid & mono dates.
 */
export const SoftwareEngineerConfig = {
  id: "software-engineer",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `2px solid ${tokens.accentColor}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <span style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 0.5, color: tokens.accentColor, fontWeight: 600 }}>
              {p.title}
            </span>
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" fontSize={tokens.baseFontPx - 1} style={{ marginTop: 6, fontFamily: MONO }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
      <div aria-hidden="true" style={{ width: 8, height: 8, backgroundColor: tokens.accentColor, borderRadius: 1, flexShrink: 0 }} />
      <h2 style={{ fontSize: tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      monoFont: MONO,
      skillStyle: "grid",
      experienceStyle: "plain",
      projectStyle: "leftRule",
    }),
};

export default function SoftwareEngineer() {
  return null;
}
