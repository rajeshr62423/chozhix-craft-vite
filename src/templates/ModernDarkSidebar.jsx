import React from "react";
import { getContactEntries, getReadableTextColor } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Modern Dark Sidebar — Crisp full-width dark top identity card + shaded accent left sidebar.
 */
export const ModernDarkSidebarConfig = {
  id: "modern-sidebar-dark",
  isTwoColumn: true,
  sidebarPosition: "left",
  sidebarBackground: "#f1f5f9",
  sidebarSections: ["skills", "languages", "certifications", "interests"],
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    const headerBg = tokens.headingColor || "#0f172a";
    const textCol = getReadableTextColor(headerBg);
    const mutedCol = textCol === "#ffffff" ? "rgba(255,255,255,0.82)" : "#334155";
    return (
      <div style={{ backgroundColor: headerBg, color: textCol, padding: "18px 20px", borderRadius: 4, marginBottom: tokens.sectionSpacing * 0.9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
              {p.fullName || "Your Name"}
            </h1>
            {p.title && (
              <div style={{ fontSize: tokens.baseFontPx + 1.5, color: mutedCol, marginTop: 3, fontWeight: 500 }}>
                {p.title}
              </div>
            )}
          </div>
          {p.photoUrl && (
            <img src={p.photoUrl} alt={p.fullName || "Profile"} style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(255,255,255,0.35)", flexShrink: 0 }} />
          )}
        </div>
        <ContactLinksInline contacts={getContactEntries(p)} tokens={{ ...tokens, dividerColor: mutedCol }} separator="·" color={mutedCol} style={{ marginTop: 8 }} />
      </div>
    );
  },
  renderHeading: (title, tokens, isSidebar = false) => (
    <div style={{ marginBottom: 7 }}>
      <h2
        style={{
          fontSize: isSidebar ? tokens.headingPx - 1 : tokens.headingPx,
          fontWeight: 700,
          color: tokens.accentColor,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          borderBottom: `1.5px solid ${isSidebar ? tokens.dividerColor : tokens.accentColor}`,
          paddingBottom: 2,
        }}
      >
        {title}
      </h2>
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "plain",
      skillStyle: "stacked",
    }),
};

export default function ModernDarkSidebar() {
  return null;
}
