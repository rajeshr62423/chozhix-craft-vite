import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 2. Minimal Clean
 * Airy Swiss-style layout: left-aligned light header + split-rail (date/category label visually on left,
 * while DOM order puts Title/Company FIRST for cleaner ATS text extraction!).
 */
export function renderMinimalHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, paddingBottom: 14, marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `1px solid ${tokens.dividerColor}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 600, letterSpacing: "-0.03em", color: tokens.primaryColor, lineHeight: 1.08, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ marginTop: 4, fontSize: tokens.baseFontPx + 1.5, color: tokens.secondaryColor, fontWeight: 400, overflowWrap: "anywhere" }}>
            {p.title}
          </div>
        )}
      </div>
      <div style={{ textAlign: "right", fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, lineHeight: 1.5, flexShrink: 0, maxWidth: "46%", overflowWrap: "anywhere" }}>
        {contacts.map((c) => (
          <div key={c.key}>
            {c.href ? (
              <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>
                {c.label}
              </a>
            ) : (
              c.label
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function renderMinimalHeading(title, tokens) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
      <h2 style={{ fontSize: tokens.headingPx - 1, fontWeight: 600, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.14em", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  );
}

export function renderMinimalEntry(sectionType, item, tokens, isSidebar = false) {
  const railWidth = isSidebar ? 90 : 138;
  const railStyle = {
    width: railWidth,
    flexShrink: 0,
    fontSize: tokens.baseFontPx - 0.8,
    color: tokens.secondaryColor,
    lineHeight: 1.4,
    overflowWrap: "anywhere",
  };
  const rowStyle = { display: "flex", flexDirection: "row-reverse", gap: 14 };

  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" style={{ color: tokens.primaryColor }} />;
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div style={rowStyle}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {item._label && (
                <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.6, marginTop: 2, marginBottom: 1, color: tokens.primaryColor }}>
                  {item._label}
                </div>
              )}
              <ul className="list-disc pl-4" style={{ overflowWrap: "anywhere", margin: 0 }}>
                <li>{item._text}</li>
              </ul>
            </div>
            <div style={railStyle} aria-hidden="true" />
          </div>
        );
      }
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, color: tokens.primaryColor, overflowWrap: "anywhere" }}>{item.jobTitle}</div>
            <div style={{ color: tokens.secondaryColor, marginBottom: item._isHeaderOnly ? 2 : 4, fontWeight: 500, overflowWrap: "anywhere" }}>
              {item.company}
            </div>
            {!item._isHeaderOnly && (
              <>
                <BulletList text={item.responsibilities} />
                {item.achievements && <BulletList text={item.achievements} className="mt-1.5" />}
              </>
            )}
          </div>
          <div style={railStyle}>
            <div style={{ fontWeight: 500, color: tokens.primaryColor }}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</div>
            {item.location && <div>{item.location}</div>}
            {item.employmentType && <div>{item.employmentType}</div>}
          </div>
        </div>
      );
    case "education":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>
              {item.degree}
              {item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}
            </div>
            <div style={{ color: tokens.secondaryColor, overflowWrap: "anywhere" }}>{item.institution}</div>
            {item.description && <SafeText text={item.description} className="mt-1" />}
          </div>
          <div style={railStyle}>
            <div>{formatDateRange(item.startDate, item.endDate)}</div>
            {item.grade && <div style={{ marginTop: 2 }}>{item.grade}</div>}
          </div>
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {groups.map((g) => (
            <div key={g.category} style={isSidebar ? { display: "flex", flexDirection: "column", gap: 2 } : { display: "flex", gap: 14 }}>
              <div style={{ ...(isSidebar ? { fontWeight: 600, fontSize: tokens.baseFontPx - 0.8, color: tokens.primaryColor } : { ...railStyle, fontWeight: 500, color: tokens.primaryColor }) }}>
                {g.category}
              </div>
              <div style={{ flex: 1, color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
                {g.items.map((s) => s.name).join("  ·  ")}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "projects":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, color: tokens.primaryColor, overflowWrap: "anywhere" }}>{item.name}</div>
            {item.technologies && <div style={{ fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, marginBottom: 2, overflowWrap: "anywhere" }}>{item.technologies}</div>}
            {item.description && <SafeText text={item.description} />}
          </div>
          <div style={railStyle}>
            <div>{formatDateRange(item.startDate, item.endDate)}</div>
            {item.projectUrl && <SafeLink url={item.projectUrl} label="Live Demo" style={{ display: "block", color: tokens.accentColor, marginTop: 2 }} />}
            {item.githubUrl && <SafeLink url={item.githubUrl} label="Source Code" style={{ display: "block", color: tokens.accentColor }} />}
          </div>
        </div>
      );
    case "certifications":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <span style={{ fontWeight: 600 }}>{item.name}</span>
            {item.issuer && <span style={{ color: tokens.secondaryColor }}> · {item.issuer}</span>}
          </div>
          <div style={railStyle}>{formatMonthYear(item.date)}</div>
        </div>
      );
    case "achievements":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <div style={{ fontWeight: 600 }}>{item.title}</div>
            {item.description && <div style={{ color: tokens.secondaryColor }}>{item.description}</div>}
          </div>
          <div style={railStyle}>{formatMonthYear(item.date)}</div>
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 20px" }}>
          {(item.items || []).map((l) => (
            <span key={l.id}>
              <span style={{ fontWeight: 600 }}>{l.name}</span>
              {l.proficiency && <span style={{ color: tokens.secondaryColor }}> — {l.proficiency}</span>}
            </span>
          ))}
        </div>
      );
    case "interests":
      return <div style={{ color: tokens.secondaryColor }}>{(item.items || []).map((x) => x.name).join("  ·  ")}</div>;
    case "publications":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <div style={{ fontWeight: 600 }}>{item.title}</div>
            {item.publisher && <div style={{ color: tokens.secondaryColor }}>{item.publisher}</div>}
            {item.description && <div>{item.description}</div>}
          </div>
          <div style={railStyle}>{formatMonthYear(item.date)}</div>
        </div>
      );
    case "volunteer":
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <div style={{ fontWeight: 600 }}>{item.role} — {item.organization}</div>
            {item.description && <div style={{ color: tokens.secondaryColor }}>{item.description}</div>}
          </div>
          <div style={railStyle}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</div>
        </div>
      );
    default:
      return (
        <div style={rowStyle}>
          <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <div style={{ fontWeight: 600 }}>{item.title}</div>
            {item.subtitle && <div style={{ color: tokens.secondaryColor }}>{item.subtitle}</div>}
            {item.description && <SafeText text={item.description} />}
          </div>
          <div style={railStyle}>{formatMonthYear(item.date)}</div>
        </div>
      );
  }
}

export const MinimalCleanConfig = {
  id: "minimal-clean",
  isTwoColumn: false,
  renderHeader: renderMinimalHeader,
  renderHeading: renderMinimalHeading,
  renderEntry: renderMinimalEntry,
};

export default function MinimalClean() {
  return null;
}
