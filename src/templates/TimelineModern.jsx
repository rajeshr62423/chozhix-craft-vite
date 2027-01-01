import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Timeline Modern — Continuous vertical timeline axis with circular node markers on Experience.
 */
export const TimelineModernConfig = {
  id: "timeline-modern",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ display: "flex", gap: 14, alignItems: "stretch", paddingBottom: 14, marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `1px solid ${tokens.dividerColor}` }}>
        <div aria-hidden="true" style={{ width: 5, borderRadius: 2, backgroundColor: tokens.accentColor, flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, letterSpacing: "-0.025em", color: tokens.primaryColor, lineHeight: 1.1, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.accentColor, fontWeight: 600, marginTop: 3 }}>
              {p.title}
            </div>
          )}
          <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="·" style={{ marginTop: 7 }} />
        </div>
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <h2 style={{ fontSize: tokens.headingPx, fontWeight: 700, color: tokens.headingColor, letterSpacing: "0.04em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "timeline",
      projectStyle: "leftRule",
      skillStyle: "chips",
    }),
};

export default function TimelineModern() {
  return null;
}
