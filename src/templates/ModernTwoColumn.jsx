import React from "react";
import { SafeText, BulletList, SafeLink, getContactEntries } from "./templateUtils";
import { formatDateRange, formatMonthYear } from "../utils/dateUtils";
import { groupSkillsByCategory } from "../utils/resumeHelpers";

/**
 * 3. Modern Two Column
 * Crisp asymmetric header with accent bar, structured sidebar for skills/languages/certs/interests,
 * clean main column for summary, experience, projects, education.
 */
export function renderModernHeader(resume, tokens) {
  const p = resume.personal || {};
  const contacts = getContactEntries(p);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, paddingBottom: 14, marginBottom: tokens.sectionSpacing * 0.9, borderBottom: `2px solid ${tokens.accentColor}` }}>
      {p.photoUrl && (
        <img
          src={p.photoUrl}
          alt={p.fullName || "Profile"}
          style={{ width: 68, height: 68, borderRadius: 6, objectFit: "cover", border: `1px solid ${tokens.dividerColor}`, flexShrink: 0 }}
        />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{ fontSize: tokens.namePx, fontWeight: 700, color: tokens.primaryColor, letterSpacing: "-0.02em", lineHeight: 1.12, overflowWrap: "anywhere" }}>
          {p.fullName || "Your Name"}
        </h1>
        {p.title && (
          <div style={{ fontSize: tokens.baseFontPx + 2, fontWeight: 500, color: tokens.accentColor, marginTop: 3, overflowWrap: "anywhere" }}>
            {p.title}
          </div>
        )}
        {contacts.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "3px 14px", marginTop: 7, fontSize: tokens.baseFontPx - 0.8, color: tokens.secondaryColor, overflowWrap: "anywhere" }}>
            {contacts.map((c) => (
              <span key={c.key} style={{ display: "inline-flex", alignItems: "center", gap: 4, minWidth: 0 }}>
                <span aria-hidden="true" style={{ width: 4, height: 4, borderRadius: "50%", backgroundColor: tokens.accentColor, display: "inline-block", flexShrink: 0 }} />
                {c.href ? (
                  <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>
                    {c.label}
                  </a>
                ) : (
                  <span style={{ overflowWrap: "anywhere" }}>{c.label}</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function renderModernHeading(title, tokens, isSidebar = false) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 7 }}>
      <span aria-hidden="true" style={{ width: 3, height: isSidebar ? 12 : 14, backgroundColor: tokens.accentColor, borderRadius: 1, flexShrink: 0 }} />
      <h2 style={{ fontSize: isSidebar ? tokens.headingPx - 1 : tokens.headingPx, fontWeight: 700, color: tokens.headingColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {title}
      </h2>
    </div>
  );
}

export function renderModernEntry(sectionType, item, tokens, isSidebar = false) {
  const muted = { color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.8 };
  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" style={{ color: tokens.primaryColor }} />;
    case "experience":
      if (item._isBulletBlock) {
        return (
          <div style={{ paddingLeft: 10, borderLeft: `2px solid ${tokens.dividerColor}` }}>
            {item._label && (
              <div style={{ fontSize: tokens.baseFontPx - 0.8, fontWeight: 600, color: tokens.primaryColor, marginTop: 2, marginBottom: 1 }}>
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
        <div style={{ paddingLeft: 10, borderLeft: `2px solid ${tokens.dividerColor}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <div style={{ fontWeight: 700, color: tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>{item.jobTitle}</div>
            <span style={{ ...muted, fontWeight: 500, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </span>
          </div>
          <div style={{ fontWeight: 500, color: tokens.accentColor, fontSize: tokens.baseFontPx - 0.3, marginBottom: item._isHeaderOnly ? 2 : 3, overflowWrap: "anywhere" }}>
            {[item.company, item.location, item.employmentType].filter(Boolean).join(" · ")}
          </div>
          {!item._isHeaderOnly && (
            <>
              <BulletList text={item.responsibilities} />
              {item.achievements && (
                <div style={{ marginTop: 4 }}>
                  <div style={{ fontSize: tokens.baseFontPx - 0.8, fontWeight: 600, color: tokens.primaryColor }}>Highlights</div>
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
            <div style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
              {item.degree}
              {item.fieldOfStudy ? ` in ${item.fieldOfStudy}` : ""}
            </div>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          <div style={{ color: tokens.secondaryColor, fontWeight: 500, overflowWrap: "anywhere" }}>{item.institution}</div>
          {item.grade && <div style={muted}>{item.grade}</div>}
          {item.description && <SafeText text={item.description} className="mt-1" />}
        </div>
      );
    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {groups.map((g) => (
            <div key={g.category}>
              <div style={{ fontSize: tokens.baseFontPx - 0.8, fontWeight: 700, color: tokens.primaryColor, marginBottom: 2 }}>{g.category}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                {g.items.map((s) => (
                  <span
                    key={s.id}
                    style={{
                      fontSize: tokens.baseFontPx - 1.3,
                      padding: "1px 5px",
                      borderRadius: 3,
                      border: `1px solid ${tokens.dividerColor}`,
                      backgroundColor: "#ffffff",
                      color: tokens.primaryColor,
                      overflowWrap: "anywhere",
                      maxWidth: "100%",
                    }}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "projects":
      return (
        <div style={{ paddingLeft: 10, borderLeft: `2px solid ${tokens.dividerColor}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          {item.technologies && (
            <div style={{ fontSize: tokens.baseFontPx - 0.9, color: tokens.accentColor, fontWeight: 500, marginBottom: 2, overflowWrap: "anywhere" }}>
              {item.technologies}
            </div>
          )}
          {item.description && <SafeText text={item.description} />}
          {(item.projectUrl || item.githubUrl) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 10px", marginTop: 2, fontSize: tokens.baseFontPx - 1 }}>
              {item.projectUrl && <SafeLink url={item.projectUrl} label="Live Demo" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.githubUrl && <SafeLink url={item.githubUrl} label="GitHub" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          )}
        </div>
      );
    case "certifications":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600, fontSize: isSidebar ? tokens.baseFontPx - 0.4 : tokens.baseFontPx }}>{item.name}</div>
          <div style={muted}>{[item.issuer, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div>
        </div>
      );
    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
            <span style={{ fontWeight: 600, minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, marginTop: 1, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );
    case "languages":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {(item.items || []).map((lang) => (
            <div key={lang.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: tokens.baseFontPx - 0.5 }}>
              <span style={{ fontWeight: 600 }}>{lang.name}</span>
              <span style={{ color: tokens.secondaryColor, textAlign: "right" }}>{lang.proficiency}</span>
            </div>
          ))}
        </div>
      );
    case "interests":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {(item.items || []).map((x) => (
            <span key={x.id} style={{ fontSize: tokens.baseFontPx - 1, color: tokens.secondaryColor, padding: "1px 5px", background: "#f1f5f9", borderRadius: 3 }}>
              {x.name}
            </span>
          ))}
        </div>
      );
    case "publications":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600 }}>{item.title}</div>
          <div style={muted}>{[item.publisher, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div>
          {item.description && <div style={{ marginTop: 1 }}>{item.description}</div>}
        </div>
      );
    case "volunteer":
      return (
        <div style={{ overflowWrap: "anywhere" }}>
          <div style={{ fontWeight: 600 }}>{item.role}</div>
          <div style={muted}>{[item.organization, formatDateRange(item.startDate, item.endDate, item.currentlyWorking)].filter(Boolean).join(" · ")}</div>
          {item.description && <div style={{ marginTop: 1 }}>{item.description}</div>}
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

export const ModernTwoColumnConfig = {
  id: "modern-two-column",
  isTwoColumn: true,
  sidebarPosition: "left",
  sidebarBackground: "#f8fafc",
  sidebarSections: ["skills", "languages", "certifications", "interests"],
  renderHeader: renderModernHeader,
  renderHeading: renderModernHeading,
  renderEntry: renderModernEntry,
};

export default function ModernTwoColumn() {
  return null;
}
