import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 5. Developer Portfolio
 * Clean technical layout with monospace metadata accents, non-text SVG double-slash heading marks
 * (ATS-clean extracted text!), bordered project cards, and categorized code-tag skills.
 */
const MONO = "Consolas, 'Courier New', monospace";

function SlashMark({ color }) {
  return (
    <svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M4.2 1L1 11M8.8 1L5.6 11" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PromptMark({ color }) {
  return (
    <svg width="8" height="10" viewBox="0 0 8 10" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M1.5 1.5L6 5L1.5 8.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function renderDevHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  return (
    <div style={{ border: `1px solid ${tokens.dividerColor}`, borderLeft: `4px solid ${tokens.accentColor}`, padding: "13px 16px", marginBottom: tokens.sectionSpacing * 0.9, backgroundColor: "#f8fafc" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.025em", lineHeight: 1.1, overflowWrap: "anywhere" }}>
            {p.fullName || "Your Name"}
          </h1>
          {p.title && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: MONO, fontSize: tokens.baseFontPx - 0.5, color: tokens.accentColor, marginTop: 4, fontWeight: 500, overflowWrap: "anywhere" }}>
              <PromptMark color={tokens.accentColor} />
              <span>{p.title}</span>
            </div>
          )}
        </div>
        <div style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1.5, color: tokens.secondaryColor, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, maxWidth: "100%", overflowWrap: "anywhere" }}>
          {contacts.slice(0, 4).map((c) => (
            <div key={c.key} style={{ overflowWrap: "anywhere" }}>
              {c.href ? <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>{c.label}</a> : c.label}
            </div>
          ))}
        </div>
      </div>
      {contacts.length > 4 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 14px", marginTop: 8, paddingTop: 6, borderTop: `1px dashed ${tokens.dividerColor}`, fontFamily: MONO, fontSize: tokens.baseFontPx - 1.5, color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
          {contacts.slice(4).map((c) => (
            <span key={c.key} style={{ overflowWrap: "anywhere" }}>
              {c.href ? <a href={c.href} style={{ color: tokens.accentColor, textDecoration: "none", overflowWrap: "anywhere" }}>{c.label}</a> : c.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function renderDevHeading(title, tokens) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, borderBottom: `1px dashed ${tokens.dividerColor}`, paddingBottom: 3 }}>
      <SlashMark color={tokens.accentColor} />
      <h2 style={{ fontFamily: MONO, fontSize: tokens.headingPx - 0.5, fontWeight: 600, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {title}
      </h2>
    </div>
  );
}

export function renderDevEntry(sectionType, item, tokens, isSidebar = false) {
  const monoMeta = { fontFamily: MONO, fontSize: tokens.baseFontPx - 1.3, color: tokens.secondaryColor };
  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" style={{ color: tokens.primaryColor }} />;
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div>
            {item._label && (
              <div style={{ ...monoMeta, fontWeight: 600, color: tokens.accentColor, marginTop: 2, marginBottom: 1 }}>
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
            <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <span style={{ fontWeight: 700, color: tokens.primaryColor }}>{item.jobTitle}</span>
              <span style={{ color: tokens.accentColor, fontWeight: 600 }}> @ {item.company}</span>
            </div>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </span>
          </div>
          {(item.location || item.employmentType) && (
            <div style={{ ...monoMeta, marginBottom: item._isHeaderOnly ? 2 : 4 }}>
              {[item.location, item.employmentType].filter(Boolean).join(" / ")}
            </div>
          )}
          {!item._isHeaderOnly && (
            <>
              <BulletList text={item.responsibilities} />
              {item.achievements && <BulletList text={item.achievements} className="mt-1" />}
            </>
          )}
        </div>
      );
    case "projects":
      return (
        <div style={{ border: `1px solid ${tokens.dividerColor}`, borderRadius: 4, padding: "8px 11px", backgroundColor: "#ffffff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, color: tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          {item.description && <SafeText text={item.description} className="mt-1" />}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 5 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {(item.technologies || "")
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
                .map((tech) => (
                  <span key={tech} style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1.8, padding: "1px 5px", backgroundColor: "#f1f5f9", border: `1px solid ${tokens.dividerColor}`, borderRadius: 2, color: tokens.primaryColor }}>
                    {tech}
                  </span>
                ))}
            </div>
            <div style={{ display: "flex", gap: 10, fontFamily: MONO, fontSize: tokens.baseFontPx - 1.5 }}>
              {item.githubUrl && <SafeLink url={item.githubUrl} label="GitHub" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.projectUrl && <SafeLink url={item.projectUrl} label="Live Demo" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          </div>
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {groups.map((g) => (
            <div key={g.category} style={isSidebar ? { display: "flex", flexDirection: "column", gap: 3 } : { display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1.2, fontWeight: 600, color: tokens.accentColor, width: isSidebar ? "auto" : 116, flexShrink: 0, overflowWrap: "anywhere" }}>
                {g.category}:
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {g.items.map((s) => (
                  <span key={s.id} style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1.5, padding: "1px 6px", backgroundColor: "#f8fafc", border: `1px solid ${tokens.dividerColor}`, borderRadius: 3, overflowWrap: "anywhere", maxWidth: "100%" }}>
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "education":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <span style={{ fontWeight: 700 }}>{item.degree}{item.fieldOfStudy ? ` — ${item.fieldOfStudy}` : ""}</span>
            <div style={{ color: tokens.secondaryColor }}>{item.institution}{item.grade ? ` · ${item.grade}` : ""}</div>
            {item.description && <SafeText text={item.description} className="mt-0.5" />}
          </div>
          <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
        </div>
      );
    case "certifications":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <span style={{ minWidth: 0, overflowWrap: "anywhere" }}><strong>{item.name}</strong>{item.issuer ? ` — ${item.issuer}` : ""}</span>
          <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
        </div>
      );
    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</strong>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px" }}>
          {(item.items || []).map((l) => (
            <span key={l.id} style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1 }}>
              {l.name}{l.proficiency ? ` (${l.proficiency})` : ""}
            </span>
          ))}
        </div>
      );
    case "interests":
      return <div style={{ fontFamily: MONO, fontSize: tokens.baseFontPx - 1, color: tokens.secondaryColor }}>{(item.items || []).map((x) => x.name).join(", ")}</div>;
    case "publications":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</strong>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.publisher && <div style={monoMeta}>{item.publisher}</div>}
          {item.description && <div style={{ overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "volunteer":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div style={{ minWidth: 0, overflowWrap: "anywhere" }}><strong>{item.role}</strong> @ {item.organization}{item.description ? ` — ${item.description}` : ""}</div>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</span>
          </div>
        </div>
      );
    default:
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}{item.subtitle ? ` — ${item.subtitle}` : ""}</strong>
            <span style={{ ...monoMeta, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <SafeText text={item.description} />}
        </div>
      );
  }
}

export const DeveloperPortfolioConfig = {
  id: "developer-portfolio",
  isTwoColumn: false,
  sidebarSections: ["skills", "certifications", "languages"],
  renderHeader: renderDevHeader,
  renderHeading: renderDevHeading,
  renderEntry: renderDevEntry,
};

export default function DeveloperPortfolio() {
  return null;
}
