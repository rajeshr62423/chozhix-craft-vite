import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Campus Placement — Compact one-page-ready single-column ATS template with framed academic summary bar.
 */
export const CampusPlacementConfig = {
  id: "campus-placement",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    const primaryEdu = resume.education?.[0];
    return (
      <div style={{ marginBottom: tokens.sectionSpacing * 0.75 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, paddingBottom: 7, borderBottom: `2px solid ${tokens.primaryColor}`, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: tokens.namePx - 1, fontWeight: 700, color: tokens.primaryColor, lineHeight: 1.12, overflowWrap: "anywhere" }}>
              {p.fullName || "Your Name"}
            </h1>
            {p.title && <div style={{ fontSize: tokens.baseFontPx + 0.5, color: tokens.secondaryColor, marginTop: 2 }}>{p.title}</div>}
          </div>
          {primaryEdu && (
            <div style={{ textAlign: "right", fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor }}>
              <div style={{ fontWeight: 700, color: tokens.primaryColor }}>{primaryEdu.institution}</div>
              <div>
                {[primaryEdu.degree, primaryEdu.grade].filter(Boolean).join(" · ")}
              </div>
            </div>
          )}
        </div>
        <div style={{ backgroundColor: "#f8fafc", borderBottom: `1px solid ${tokens.dividerColor}`, padding: "4px 8px" }}>
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" fontSize={tokens.baseFontPx - 1} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ backgroundColor: "#f1f5f9", borderLeft: `3px solid ${tokens.primaryColor}`, padding: "2px 8px", marginBottom: 6 }}>
      <h2 style={{ fontSize: tokens.headingPx - 1, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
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

export default function CampusPlacement() {
  return null;
}
