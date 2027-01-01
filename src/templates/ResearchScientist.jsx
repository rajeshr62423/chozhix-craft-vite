import React from "react";
import { getContactEntries } from "./templateUtils";
import { ContactLinksInline, renderStandardEntry } from "./shared/templatePrimitives";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { SafeText, BulletList } from "./templateUtils";

/**
 * Research Scientist — Formal academic layout with double-rule university header, ATS-safe left year rail,
 * and hanging-indent scholarly publications.
 */
export const ResearchScientistConfig = {
  id: "research-scientist",
  isTwoColumn: false,
  renderHeader: (resume, tokens) => {
    const p = resume.personal || {};
    return (
      <div style={{ textAlign: "center", borderTop: `2px solid ${tokens.primaryColor}`, borderBottom: `3px double ${tokens.primaryColor}`, padding: "12px 0 10px", marginBottom: tokens.sectionSpacing * 0.9 }}>
        <h1 style={{ fontSize: tokens.namePx + 1, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.04em", overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1, fontStyle: "italic", color: tokens.secondaryColor, marginTop: 3 }}>
            {p.title}
          </div>
        )}
        <ContactLinksInline contacts={getContactEntries(p)} tokens={tokens} separator="|" justify="center" style={{ marginTop: 6 }} />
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
        letterSpacing: "0.1em",
        borderBottom: `1px solid ${tokens.dividerColor}`,
        paddingBottom: 2,
        marginBottom: 7,
      }}
    >
      {title}
    </h2>
  ),
  renderEntry: (sectionType, item, tokens, isSidebar) => {
    const rail = { width: 132, flexShrink: 0, fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, lineHeight: 1.4 };
    const row = { display: "flex", flexDirection: "row-reverse", gap: 14 };

    if (sectionType === "experience") {
      if (item._isBulletBlock) {
        return (
          <div style={row}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {item._label && <div style={{ fontWeight: 600, fontStyle: "italic", fontSize: tokens.baseFontPx - 0.5 }}>{item._label}</div>}
              <ul className="list-disc pl-4" style={{ margin: 0, overflowWrap: "anywhere" }}><li>{item._text}</li></ul>
            </div>
            <div style={rail} aria-hidden="true" />
          </div>
        );
      }
      return (
        <div style={row}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: tokens.primaryColor, overflowWrap: "anywhere" }}>{item.jobTitle}</div>
            <div style={{ fontStyle: "italic", color: tokens.secondaryColor, marginBottom: item._isHeaderOnly ? 1 : 3, overflowWrap: "anywhere" }}>{item.company}</div>
            {!item._isHeaderOnly && (
              <>
                <BulletList text={item.responsibilities} />
                {item.achievements && <BulletList text={item.achievements} className="mt-1" />}
              </>
            )}
          </div>
          <div style={rail}>
            <div>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</div>
            {item.location && <div>{item.location}</div>}
          </div>
        </div>
      );
    }

    if (sectionType === "education") {
      return (
        <div style={row}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{item.degree}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</div>
            <div style={{ fontStyle: "italic", color: tokens.secondaryColor }}>{item.institution}</div>
            {item.description && <SafeText text={item.description} className="mt-0.5" />}
          </div>
          <div style={rail}>
            <div>{formatDateRange(item.startDate, item.endDate)}</div>
            {item.grade && <div>{item.grade}</div>}
          </div>
        </div>
      );
    }

    if (sectionType === "certifications" || sectionType === "achievements") {
      return (
        <div style={row}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <strong>{sectionType === "certifications" ? item.name : item.title}</strong>
            {item.issuer ? `, ${item.issuer}` : ""}
            {item.description ? <div style={{ color: tokens.secondaryColor }}>{item.description}</div> : null}
          </div>
          <div style={rail}>{formatMonthYear(item.date)}</div>
        </div>
      );
    }

    return renderStandardEntry(sectionType, item, tokens, isSidebar, {
      hangingPublications: true,
      italicRole: true,
      skillStyle: "inline",
      experienceStyle: "plain",
      projectStyle: "plain",
    });
  },
};

export default function ResearchScientist() {
  return null;
}
