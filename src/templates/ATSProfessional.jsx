import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 1. ATS Professional
 * Classic single-column, parser-friendly centered header with solid uppercase section dividers.
 */
export function renderATSHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  return (
    <div style={{ textAlign: "center", paddingBottom: 10, marginBottom: tokens.sectionSpacing * 0.75, borderBottom: `1.5px solid ${tokens.dividerColor}` }}>
      <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "0.02em", lineHeight: 1.15, textTransform: "uppercase", overflowWrap: "anywhere" }}>
        {p.fullName || "Your Name"}
      </h1>
      {p.title && (
        <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.secondaryColor, marginTop: 3, fontWeight: 500, overflowWrap: "anywhere" }}>
          {p.title}
        </div>
      )}
      {contacts.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "3px 10px", marginTop: 6, fontSize: tokens.baseFontPx - 0.5, color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
          {contacts.map((c, idx) => (
            <React.Fragment key={c.key}>
              {idx > 0 && <span aria-hidden="true" style={{ color: tokens.dividerColor }}>|</span>}
              {c.href ? (
                <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>
                  {c.label}
                </a>
              ) : (
                <span>{c.label}</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

export function renderATSHeading(title, tokens) {
  return (
    <div style={{ borderBottom: `1px solid ${tokens.dividerColor}`, paddingBottom: 3, marginBottom: 7 }}>
      <h2 style={{ fontSize: tokens.headingPx, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.08em", lineHeight: 1.2 }}>
        {title}
      </h2>
    </div>
  );
}

export function renderATSEntry(sectionType, item, tokens) {
  const muted = { color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.5 };
  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" style={{ color: tokens.primaryColor }} />;
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div>
            {item._label && (
              <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.5, marginTop: 2, marginBottom: 1 }}>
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ fontWeight: 700, color: tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.jobTitle}
              {item.company ? <span style={{ fontWeight: 400 }}> — {item.company}</span> : null}
            </div>
            <div style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </div>
          </div>
          {(item.location || item.employmentType) && (
            <div style={{ ...muted, marginBottom: item._isHeaderOnly ? 2 : 3 }}>
              {[item.location, item.employmentType].filter(Boolean).join(" · ")}
            </div>
          )}
          {!item._isHeaderOnly && (
            <>
              <BulletList text={item.responsibilities} />
              {item.achievements && (
                <div style={{ marginTop: 3 }}>
                  <span style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.5 }}>Key Achievements:</span>
                  <BulletList text={item.achievements} />
                </div>
              )}
            </>
          )}
        </div>
      );
    case "education":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.degree}
              {item.fieldOfStudy ? ` in ${item.fieldOfStudy}` : ""}
            </div>
            <div style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate)}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, ...muted }}>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.institution}</span>
            {item.grade && <span style={{ whiteSpace: "nowrap", flexShrink: 0 }}>{item.grade}</span>}
          </div>
          {item.description && <SafeText text={item.description} className="mt-1" />}
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {groups.map((g) => (
            <div key={g.category} style={{ lineHeight: 1.45, overflowWrap: "anywhere" }}>
              <span style={{ fontWeight: 700, color: tokens.primaryColor }}>{g.category}: </span>
              <span style={{ color: tokens.secondaryColor }}>
                {g.items.map((s) => (s.proficiency ? `${s.name} (${s.proficiency})` : s.name)).join(", ")}
              </span>
            </div>
          ))}
        </div>
      );
    }
    case "projects":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.name}
              {item.technologies && (
                <span style={{ fontWeight: 400, fontStyle: "italic", color: tokens.secondaryColor }}> | {item.technologies}</span>
              )}
            </div>
            <div style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</div>
          </div>
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
          {(item.projectUrl || item.githubUrl) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", marginTop: 2, fontSize: tokens.baseFontPx - 0.8 }}>
              {item.projectUrl && <SafeLink url={item.projectUrl} label={`Live: ${item.projectUrl.replace(/^https?:\/\//i, "")}`} style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.githubUrl && <SafeLink url={item.githubUrl} label={`GitHub: ${item.githubUrl.replace(/^https?:\/\//i, "")}`} style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          )}
        </div>
      );
    case "certifications":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <span style={{ fontWeight: 700 }}>{item.name}</span>
            {item.issuer && <span style={{ color: tokens.secondaryColor }}> — {item.issuer}</span>}
            {item.credentialId && <span style={{ ...muted }}> (ID: {item.credentialId})</span>}
          </div>
          <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
        </div>
      );
    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.title}
              {item.issuer ? <span style={{ fontWeight: 400, color: tokens.secondaryColor }}> — {item.issuer}</span> : null}
            </span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, marginTop: 1, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px" }}>
          {(item.items || []).map((lang) => (
            <span key={lang.id}>
              <strong>{lang.name}</strong>
              {lang.proficiency ? <span style={{ color: tokens.secondaryColor }}> ({lang.proficiency})</span> : null}
            </span>
          ))}
        </div>
      );
    case "interests":
      return (
        <div style={{ color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
          {(item.items || []).map((x) => x.name).filter(Boolean).join(", ")}
        </div>
      );
    case "publications":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.publisher && <div style={muted}>{item.publisher}</div>}
          {item.description && <div style={{ marginTop: 1, overflowWrap: "anywhere" }}>{item.description}</div>}
          {item.url && <SafeLink url={item.url} style={{ fontSize: tokens.baseFontPx - 0.8, color: tokens.accentColor, textDecoration: "underline" }} />}
        </div>
      );
    case "volunteer":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.role} <span style={{ fontWeight: 400 }}>— {item.organization}</span>
            </span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</span>
          </div>
          {item.description && <BulletList text={item.description} />}
        </div>
      );
    default:
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.title}
              {item.subtitle ? <span style={{ fontWeight: 400, color: tokens.secondaryColor }}> — {item.subtitle}</span> : null}
            </span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
        </div>
      );
  }
}

export const ATSProfessionalConfig = {
  id: "ats-professional",
  isTwoColumn: false,
  renderHeader: renderATSHeader,
  renderHeading: renderATSHeading,
  renderEntry: renderATSEntry,
};

export default function ATSProfessional() {
  return null;
}
