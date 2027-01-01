import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksStacked, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Director Profile — Asymmetric two-column executive header strip with shaded contact rail + right credentials sidebar.
 */
export const DirectorProfileConfig = {
  id: "director-profile",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "education", "certifications", "languages", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 18, alignItems: "stretch", marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `3px double ${tokens.accentColor}`, paddingBottom: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: tokens.primaryColor, lineHeight: 1.08, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.accentColor, fontWeight: 600, marginTop: 4, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              {p.title}
            </div>
          )}
        </div>
        <div style={{ backgroundColor: "#f8fafc", borderLeft: `3px solid ${tokens.accentColor}`, padding: "8px 12px", display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
          <ContactLinksStacked contacts={getContactEntries(p)} tokens={tokens} fontSize={tokens.baseFontPx - 1} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <h2
      style={{
        fontSize: isSidebar ? tokens.headingPx - 1.2 : tokens.headingPx - 0.5,
        fontWeight: 700,
        color: tokens.headingColor,
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        borderBottom: `1px solid ${tokens.accentColor}`,
        paddingBottom: 2,
        marginBottom: 7,
      }}
    >
      {title}
    </h2>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      companyFirst: true,
      experienceStyle: "tabular",
      skillStyle: "stacked",
      projectStyle: "plain",
    }),
};

export default function DirectorProfile() {
  return null;
}
