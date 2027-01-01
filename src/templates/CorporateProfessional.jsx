import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 6. Corporate Professional
 * Structured corporate header banner + right-side sidebar for education, skills, certs, and languages.
 */
export function renderCorporateHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, paddingBottom: 11, marginBottom: tokens.sectionSpacing * 0.85, borderBottom: `3px solid ${tokens.accentColor}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.015em", lineHeight: 1.1, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 1.5, color: tokens.secondaryColor, fontWeight: 500, marginTop: 3, overflowWrap: "anywhere" }}>
            {p.title}
          </div>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "auto", gap: 2, textAlign: "right", fontSize: tokens.baseFontPx - 0.9, color: tokens.secondaryColor, maxWidth: "45%", flexShrink: 0, overflowWrap: "anywhere" }}>
        {contacts.map((c) => (
          <div key={c.key} style={{ overflowWrap: "anywhere" }}>
            {c.href ? <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>{c.label}</a> : c.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function renderCorporateHeading(title, tokens, isSidebar = false) {
  return (
    <div style={{ backgroundColor: isSidebar ? "transparent" : "#f1f5f9", borderBottom: `1.5px solid ${tokens.accentColor}`, padding: isSidebar ? "0 0 3px 0" : "3px 8px", marginBottom: 7 }}>
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1 : tokens.headingPx - 0.5, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {title}
      </h2>
    </div>
  );
}

export function renderCorporateEntry(sectionType, item, tokens, isSidebar = false) {
  const muted = { color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.8 };
  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" />;
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div>
            {item._label && (
              <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.6, marginTop: 2, marginBottom: 1 }}>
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <div style={{ fontWeight: 700, color: tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>{item.jobTitle}</div>
            <div style={{ ...muted, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: item._isHeaderOnly ? 2 : 3, fontSize: tokens.baseFontPx - 0.5, color: tokens.secondaryColor }}>
            <span style={{ fontWeight: 600, minWidth: 0, overflowWrap: "anywhere" }}>{item.company}</span>
            <span style={{ whiteSpace: "nowrap", flexShrink: 0 }}>{[item.location, item.employmentType].filter(Boolean).join(" · ")}</span>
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
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 700, fontSize: isSidebar ? tokens.baseFontPx - 0.3 : tokens.baseFontPx }}>
            {item.degree}
            {item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}
          </div>
          <div style={{ color: tokens.primaryColor, fontWeight: 500, fontSize: tokens.baseFontPx - 0.5 }}>{item.institution}</div>
          <div style={muted}>{[formatDateRange(item.startDate, item.endDate), item.grade].filter(Boolean).join(" · ")}</div>
          {!isSidebar && item.description && <SafeText text={item.description} className="mt-1" />}
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {groups.map((g) => (
            <div key={g.category} style={{ overflowWrap: "anywhere" }}>
              <div style={{ fontSize: tokens.baseFontPx - 0.8, fontWeight: 700, color: tokens.primaryColor }}>{g.category}</div>
              <div style={{ fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, lineHeight: 1.4 }}>
                {g.items.map((s) => s.name).join(", ")}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "projects":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          {item.technologies && <div style={{ ...muted, fontStyle: "italic", overflowWrap: "anywhere" }}>{item.technologies}</div>}
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
          {(item.projectUrl || item.githubUrl) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 10px", marginTop: 2, fontSize: tokens.baseFontPx - 1 }}>
              {item.projectUrl && <SafeLink url={item.projectUrl} label="Project Link" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.githubUrl && <SafeLink url={item.githubUrl} label="GitHub" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          )}
        </div>
      );
    case "certifications":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600, fontSize: isSidebar ? tokens.baseFontPx - 0.5 : tokens.baseFontPx }}>{item.name}</div>
          <div style={muted}>{[item.issuer, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div>
        </div>
      );
    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</strong>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {(item.items || []).map((l) => (
            <div key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: tokens.baseFontPx - 0.6 }}>
              <span style={{ fontWeight: 600 }}>{l.name}</span>
              <span style={{ color: tokens.secondaryColor, textAlign: "right" }}>{l.proficiency}</span>
            </div>
          ))}
        </div>
      );
    case "interests":
      return <div style={{ color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.7 }}>{(item.items || []).map((x) => x.name).join(", ")}</div>;
    case "publications":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600 }}>{item.title}</div>
          <div style={muted}>{[item.publisher, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div>
        </div>
      );
    case "volunteer":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600 }}>{item.role} — {item.organization}</div>
          <div style={muted}>{formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}</div>
          {item.description && <div>{item.description}</div>}
        </div>
      );
    default:
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600 }}>{item.title}</div>
          {(item.subtitle || item.date) && <div style={muted}>{[item.subtitle, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div>}
          {item.description && <SafeText text={item.description} />}
        </div>
      );
  }
}

export const CorporateProfessionalConfig = {
  id: "corporate-professional",
  isTwoColumn: true,
  sidebarPosition: "right",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["education", "skills", "certifications", "languages", "interests"],
  renderHeader: renderCorporateHeader,
  renderHeading: renderCorporateHeading,
  renderEntry: renderCorporateEntry,
};

export default function CorporateProfessional() {
  return null;
}
