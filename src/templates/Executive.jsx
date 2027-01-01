import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries, getReadableTextColor } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 4. Executive
 * Authoritative solid-band header, refined serif hierarchy, centered double-rule headings,
 * tailored for senior leadership, directors, and VPs.
 */
export function renderExecutiveHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  const bannerText = getReadableTextColor(tokens.accentColor);
  return (
    <div style={{ marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `3px double ${tokens.dividerColor}`, paddingBottom: 12 }}>
      <div style={{ backgroundColor: tokens.accentColor, color: bannerText, padding: "16px 20px", borderRadius: 2 }}>
        <h1 style={{ fontSize: tokens.namePx + 2, fontWeight: 700, letterSpacing: "0.04em", lineHeight: 1.12, textTransform: "uppercase", overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1.5, marginTop: 4, opacity: 0.92, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 400, overflowWrap: "anywhere" }}>
            {p.title}
          </div>
        )}
      </div>
      {contacts.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "3px 12px", paddingTop: 8, fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
          {contacts.map((c) => (
            <span key={c.key} style={{ overflowWrap: "anywhere" }}>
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
}

export function renderExecutiveHeading(title, tokens) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
      <h2 style={{ fontSize: tokens.headingPx, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.14em", whiteSpace: "nowrap" }}>
        {title}
      </h2>
      <div aria-hidden="true" style={{ flex: 1, height: 1, backgroundColor: tokens.dividerColor }} />
    </div>
  );
}

export function renderExecutiveEntry(sectionType, item, tokens, isSidebar = false) {
  const muted = { color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.6 };
  switch (sectionType) {
    case "summary":
      return (
        <div style={{ textAlign: "center", maxWidth: "94%", margin: "0 auto", fontStyle: "italic", color: tokens.primaryColor, lineHeight: 1.55 }}>
          <SafeText text={item.text} />
        </div>
      );
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div>
            {item._label && (
              <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.5, fontStyle: "italic", marginTop: 2, marginBottom: 1 }}>
                {item._label}
              </div>
            )}
            <ul className="list-disc pl-4" style={{ overflowWrap: "anywhere", margin: 0 }}>
              <li>{item._text}</li>
            </ul>
          </div>
        );
      }
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, borderBottom: `1px solid #e2e8f0`, paddingBottom: 2, marginBottom: 4 }}>
            <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <span style={{ fontWeight: 700, color: tokens.primaryColor, fontSize: tokens.baseFontPx + 0.5 }}>{item.company}</span>
              {item.location && <span style={{ ...muted }}> — {item.location}</span>}
            </div>
            <span style={{ ...muted, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </span>
          </div>
          <div style={{ fontStyle: "italic", fontWeight: 600, color: tokens.accentColor, marginBottom: item._isHeaderOnly ? 2 : 3, overflowWrap: "anywhere" }}>
            {item.jobTitle}
            {item.employmentType ? ` (${item.employmentType})` : ""}
          </div>
          {!item._isHeaderOnly && (
            <>
              <BulletList text={item.responsibilities} />
              {item.achievements && <BulletList text={item.achievements} className="mt-1" />}
            </>
          )}
        </div>
      );
    case "education":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <div style={{ fontWeight: 700 }}>{item.institution}</div>
            <div style={{ fontStyle: "italic", color: tokens.secondaryColor }}>
              {item.degree}
              {item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}
              {item.grade ? ` — ${item.grade}` : ""}
            </div>
            {item.description && <SafeText text={item.description} className="mt-0.5" />}
          </div>
          <div style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</div>
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "grid", gridTemplateColumns: isSidebar ? "1fr" : "1fr 1fr", gap: "6px 20px" }}>
          {groups.map((g) => (
            <div key={g.category} style={{ overflowWrap: "anywhere" }}>
              <div style={{ fontWeight: 700, fontSize: tokens.baseFontPx - 0.5, color: tokens.accentColor, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {g.category}
              </div>
              <div style={{ color: tokens.primaryColor }}>{g.items.map((s) => s.name).join(" · ")}</div>
            </div>
          ))}
        </div>
      );
    }
    case "projects":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          {item.technologies && <div style={{ fontStyle: "italic", ...muted, overflowWrap: "anywhere" }}>{item.technologies}</div>}
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
          {(item.projectUrl || item.githubUrl) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", marginTop: 2, fontSize: tokens.baseFontPx - 1 }}>
              {item.projectUrl && <SafeLink url={item.projectUrl} style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.githubUrl && <SafeLink url={item.githubUrl} style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          )}
        </div>
      );
    case "certifications":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}><strong>{item.name}</strong>{item.issuer ? `, ${item.issuer}` : ""}</span>
          <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
        </div>
      );
    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</strong>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: isSidebar ? "flex-start" : "center", gap: "4px 22px" }}>
          {(item.items || []).map((l) => (
            <span key={l.id}><strong>{l.name}</strong>{l.proficiency ? ` — ${l.proficiency}` : ""}</span>
          ))}
        </div>
      );
    case "interests":
      return <div style={{ textAlign: isSidebar ? "left" : "center", color: tokens.secondaryColor }}>{(item.items || []).map((x) => x.name).join(", ")}</div>;
    case "publications":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0, overflowWrap: "anywhere" }}><strong>{item.title}</strong>{item.publisher ? `, ${item.publisher}` : ""}</div>
          <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
        </div>
      );
    case "volunteer":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div style={{ minWidth: 0, overflowWrap: "anywhere" }}><strong>{item.role}</strong>, {item.organization}{item.description ? ` — ${item.description}` : ""}</div>
          <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</span>
        </div>
      );
    default:
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}{item.subtitle ? ` — ${item.subtitle}` : ""}</strong>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <SafeText text={item.description} />}
        </div>
      );
  }
}

export const ExecutiveConfig = {
  id: "executive",
  isTwoColumn: false,
  renderHeader: renderExecutiveHeader,
  renderHeading: renderExecutiveHeading,
  renderEntry: renderExecutiveEntry,
};

export default function Executive() {
  return null;
}
