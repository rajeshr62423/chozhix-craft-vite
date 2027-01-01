import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

const MONO = "Consolas, 'Courier New', monospace";

/**
 * Cybersecurity Professional — Crisp high-contrast header with left sidebar emphasizing Certifications & Technical Skills.
 */
export const CybersecurityProConfig = {
  id: "cybersecurity-pro",
  isTwoColumn: true,
  sidebarPosition: "left",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["certifications", "skills", "languages", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ borderTop: `5px solid ${tokens.primaryColor}`, borderBottom: `1.5px solid ${tokens.accentColor}`, padding: "10px 0 10px", marginBottom: tokens.sectionSpacing * 0.85 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.02em", textTransform: "uppercase", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <span style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 0.6, color: tokens.accentColor, fontWeight: 700 }}>
              {p.title}
            </span>
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" fontSize={tokens.baseFontPx - 1} style={{ marginTop: 6 }} />
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ borderLeft: `3px solid ${isSidebar ? tokens.primaryColor : tokens.accentColor}`, paddingLeft: 7, marginBottom: 7 }}>
      <h2 style={{ fontFamily: MONO, fontSize: isSidebar ? tokens.headingPx - 1.5 : tokens.headingPx - 0.8, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      monoFont: MONO,
      skillStyle: "stacked",
      experienceStyle: "plain",
      projectStyle: "card",
    }),
};

export default function CybersecurityPro() {
  return null;
}
