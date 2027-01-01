import React from "react";
import { getContactEntries } from "./templateUtils";
import { renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Internship Resume — Approachable fresher single-column with rounded contact pill bar and crisp underlined headings.
 */
export const InternshipResumeConfig = {
  id: "internship-resume",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    const contacts = getContactEntries(p);
    return (
      <div style={{ textAlign: "center", marginBottom: tokens.sectionSpacing * 0.85 }}>
        <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.015em", overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1, color: tokens.accentColor, fontWeight: 600, marginTop: 2 }}>
            {p.title}
          </div>
        )}
        {contacts.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 6px", marginTop: 8 }}>
            {contacts.map((c) => (
              <span
                key={c.key}
                style={{
                  fontSize: tokens.baseFontPx - 1.1,
                  color: tokens.secondaryColor,
                  backgroundColor: "#f8fafc",
                  border: `1px solid ${tokens.dividerColor}`,
                  borderRadius: 999,
                  padding: "2px 8px",
                  overflowWrap: "anywhere",
                }}
              >
                {c.href ? (
                  <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>
                    {c.label}
                  </a>
                ) : (
                  c.label
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
      <h2 style={{ fontSize: tokens.headingPx - 0.5, fontWeight: 700, color: tokens.accentColor, textTransform: "uppercase", letterSpacing: "0.07em", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1.5, backgroundColor: tokens.dividerColor }} />
    </div>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      experienceStyle: "plain",
      projectStyle: "card",
      skillStyle: "chips",
    }),
};

export default function InternshipResume() {
  return null;
}
