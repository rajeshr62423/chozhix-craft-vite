import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksStacked, renderStandardEntry } from "./shared/templatePrimitives";

const MONO = "Consolas, 'Courier New', monospace";

/**
 * Cloud & DevOps — Modular bordered card header, crisp stacked role cards, mono metadata tags.
 */
export const CloudDevOpsConfig = {
  id: "cloud-devops",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", backgroundColor: "#f8fafc", border: `1px solid ${tokens.dividerColor}`, borderTop: `3px solid ${tokens.accentColor}`, borderRadius: 4, padding: "12px 16px", marginBottom: tokens.sectionSpacing * 0.85 }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 0.5, color: tokens.accentColor, fontWeight: 600, marginTop: 3 }}>
              {p.title}
            </div>
          )}
        </div>
        <div style={{ borderLeft: `1px dashed ${tokens.dividerColor}`, paddingLeft: 12, maxWidth: "46%" }}>
          <ContactLinksStacked contacts={getContactEntries(p)} tokens={tokens} fontSize={tokens.baseFontPx - 1.2} style={{ fontFamily: MONO }} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 7 }}>
      <span style={{ display: "inline-block", width: 4, height: 13, backgroundColor: tokens.accentColor, borderRadius: 1 }} aria-hidden="true" />
      <h2 style={{ fontFamily: MONO, fontSize: tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      monoFont: MONO,
      experienceStyle: "card",
      projectStyle: "card",
      skillStyle: "chips",
    }),
};

export default function CloudDevOps() {
  return null;
}
