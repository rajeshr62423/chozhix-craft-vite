import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";

/**
 * Finance & Banking — Conservative Wall Street single-column layout: crisp compact rules, company-first rows, zero decorative flair.
 */
export const FinanceBankingConfig = {
  id: "finance-banking",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ textAlign: "center", paddingBottom: 8, marginBottom: tokens.sectionSpacing * 0.7, borderBottom: `2px solid ${tokens.primaryColor}` }}>
        <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.03em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx, fontWeight: 600, color: tokens.secondaryColor, marginTop: 2, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" justify="center" fontSize={tokens.baseFontPx - 0.9} style={{ marginTop: 5 }} />
      </div>
    );
  },
  renderHeading: (title, tokens) => (
    <h2
      style={{
        fontSize: tokens.headingPx - 0.5,
        fontWeight: 700,
        color: tokens.headingColor,
        textTransform: "uppercase",
        letterSpacing: "0.09em",
        borderBottom: `1px solid ${tokens.primaryColor}`,
        paddingBottom: 1.5,
        marginBottom: 6,
      }}
    >
      {title}
    </h2>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) =>
    renderStandardEntry(sectionType, item, tokens, isSidebar, {
      companyFirst: true,
      italicRole: true,
      experienceStyle: "plain",
      projectStyle: "plain",
      skillStyle: "inline",
    }),
};

export default function FinanceBanking() {
  return null;
}
