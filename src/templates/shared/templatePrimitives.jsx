import React from "react";
import { SafeText, BulletList, SafeLink } from "../templateUtils";
import { formatDateRange, formatMonthYear } from "../../utils/dateUtils";
import { groupSkillsByCategory } from "../../utils/resumeHelpers";

export function getInitials(fullName = "") {
  const parts = String(fullName || "YN")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "YN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ContactLinksInline({ contacts = [], tokens, separator = "·", color, fontSize, justify = "flex-start", style }) {
  if (!contacts.length) return null;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: justify,
        gap: "2px 8px",
        fontSize: fontSize ?? tokens.baseFontPx - 0.8,
        color: color ?? tokens.secondaryColor,
        overflowWrap: "anywhere",
        ...style,
      }}
    >
      {contacts.map((c, idx) => (
        <React.Fragment key={c.key}>
          {idx > 0 && separator && (
            <span aria-hidden="true" style={{ color: tokens.dividerColor, userSelect: "none" }}>
              {separator}
            </span>
          )}
          {c.href ? (
            <a href={c.href} style={{ color: "inherit", textDecoration: "none", overflowWrap: "anywhere" }}>
              {c.label}
            </a>
          ) : (
            <span style={{ overflowWrap: "anywhere" }}>{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function ContactLinksStacked({ contacts = [], tokens, align = "left", color, fontSize, style }) {
  if (!contacts.length) return null;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "right" ? "flex-end" : "flex-start",
        textAlign: align,
        gap: 2,
        fontSize: fontSize ?? tokens.baseFontPx - 0.9,
        color: color ?? tokens.secondaryColor,
        overflowWrap: "anywhere",
        ...style,
      }}
    >
      {contacts.map((c) => (
        <div key={c.key} style={{ overflowWrap: "anywhere", maxWidth: "100%" }}>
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
  );
}

export function TimelineNode({ color, size = 7 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" aria-hidden="true" style={{ flexShrink: 0, marginTop: 4 }}>
      <circle cx="4" cy="4" r="3.2" fill={color} />
    </svg>
  );
}

/**
 * Shared configurable entry renderer covering every section type + `_isBulletBlock` splitting
 * while allowing each template to customize visual style via options.
 */
export function renderStandardEntry(sectionType, item, tokens, isSidebar = false, opts = {}) {
  const {
    companyFirst = false,
    monoFont = null,
    skillStyle = "inline", // 'inline' | 'chips' | 'grid' | 'stacked'
    projectStyle = "plain", // 'plain' | 'card' | 'leftRule' | 'caseStudy'
    experienceStyle = "plain", // 'plain' | 'leftRule' | 'timeline' | 'card' | 'tabular'
    hangingPublications = false,
    accentTitle = false,
    italicRole = false,
    dateColor = null,
  } = opts;

  const muted = {
    color: dateColor || tokens.secondaryColor,
    fontSize: tokens.baseFontPx - 0.7,
    ...(monoFont ? { fontFamily: monoFont } : {}),
  };

  const wrapExperience = (content, isBullet = false) => {
    if (experienceStyle === "leftRule") {
      return <div style={{ paddingLeft: 10, borderLeft: `2px solid ${tokens.accentColor}` }}>{content}</div>;
    }
    if (experienceStyle === "timeline") {
      return (
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 10, flexShrink: 0 }}>
            {isBullet ? (
              <div aria-hidden="true" style={{ width: 1.5, flex: 1, backgroundColor: tokens.dividerColor }} />
            ) : (
              <>
                <TimelineNode color={tokens.accentColor} size={8} />
                <div aria-hidden="true" style={{ width: 1.5, flex: 1, backgroundColor: tokens.dividerColor, marginTop: 2 }} />
              </>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>{content}</div>
        </div>
      );
    }
    if (experienceStyle === "card" && !isBullet) {
      return (
        <div style={{ border: `1px solid ${tokens.dividerColor}`, borderLeft: `3px solid ${tokens.accentColor}`, borderRadius: 3, padding: "7px 10px", backgroundColor: "#ffffff" }}>
          {content}
        </div>
      );
    }
    if (experienceStyle === "card" && isBullet) {
      return <div style={{ paddingLeft: 12, paddingRight: 10 }}>{content}</div>;
    }
    return content;
  };

  switch (sectionType) {
    case "summary":
      return <SafeText text={item.text} className="leading-relaxed" style={{ color: tokens.primaryColor }} />;

    case "experience":
      if (item._isBulletBlock) {
        return wrapExperience(
          <div>
            {item._label && (
              <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.6, color: accentTitle ? tokens.accentColor : tokens.primaryColor, marginTop: 2, marginBottom: 1 }}>
                {item._label}
              </div>
            )}
            <ul className="list-disc pl-4" style={{ overflowWrap: "anywhere", margin: 0 }}>
              <li>{item._text}</li>
            </ul>
          </div>,
          true
        );
      }

      if (experienceStyle === "tabular") {
        return (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, borderBottom: `1px solid ${tokens.dividerColor}`, paddingBottom: 2, marginBottom: 3 }}>
              <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <span style={{ fontWeight: 700, color: tokens.primaryColor }}>{companyFirst ? item.company : item.jobTitle}</span>
                <span style={{ color: tokens.secondaryColor }}> — {companyFirst ? item.jobTitle : item.company}</span>
              </div>
              <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0, fontWeight: 600 }}>
                {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
              </span>
            </div>
            {(item.location || item.employmentType) && (
              <div style={{ ...muted, marginBottom: item._isHeaderOnly ? 1 : 3 }}>
                {[item.location, item.employmentType].filter(Boolean).join(" · ")}
              </div>
            )}
            {!item._isHeaderOnly && (
              <>
                <BulletList text={item.responsibilities} />
                {item.achievements && (
                  <div style={{ marginTop: 3 }}>
                    <span style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.6 }}>Key Outcomes:</span>
                    <BulletList text={item.achievements} />
                  </div>
                )}
              </>
            )}
          </div>
        );
      }

      return wrapExperience(
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ fontWeight: 700, color: accentTitle ? tokens.accentColor : tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>
              {companyFirst ? item.company : item.jobTitle}
              {!companyFirst && item.company ? <span style={{ fontWeight: 500, color: tokens.secondaryColor }}> · {item.company}</span> : null}
            </div>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </span>
          </div>
          <div style={{ ...muted, fontStyle: italicRole ? "italic" : "normal", color: companyFirst ? tokens.accentColor : tokens.secondaryColor, fontWeight: companyFirst ? 600 : 400, marginBottom: item._isHeaderOnly ? 1 : 3, overflowWrap: "anywhere" }}>
            {companyFirst
              ? [item.jobTitle, item.location, item.employmentType].filter(Boolean).join(" · ")
              : [item.location, item.employmentType].filter(Boolean).join(" · ")}
          </div>
          {!item._isHeaderOnly && (
            <>
              <BulletList text={item.responsibilities} />
              {item.achievements && (
                <div style={{ marginTop: 3 }}>
                  <div style={{ fontWeight: 600, fontSize: tokens.baseFontPx - 0.6, color: tokens.primaryColor }}>Highlights</div>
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
            <div style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere", fontSize: isSidebar ? tokens.baseFontPx - 0.4 : tokens.baseFontPx }}>
              {item.degree}
              {item.fieldOfStudy ? ` in ${item.fieldOfStudy}` : ""}
            </div>
            {!isSidebar && (
              <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>
                {formatDateRange(item.startDate, item.endDate)}
              </span>
            )}
          </div>
          <div style={{ color: tokens.secondaryColor, fontSize: isSidebar ? tokens.baseFontPx - 0.6 : tokens.baseFontPx - 0.3, overflowWrap: "anywhere" }}>
            {item.institution}
          </div>
          {(isSidebar || item.grade) && (
            <div style={muted}>
              {[isSidebar ? formatDateRange(item.startDate, item.endDate) : "", item.grade].filter(Boolean).join(" · ")}
            </div>
          )}
          {!isSidebar && item.description && <SafeText text={item.description} className="mt-0.5" />}
        </div>
      );

    case "skills": {
      const groups = groupSkillsByCategory(item.skills || []);
      if (skillStyle === "chips") {
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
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
                        backgroundColor: "#f8fafc",
                        color: tokens.primaryColor,
                        overflowWrap: "anywhere",
                        maxWidth: "100%",
                        ...(monoFont ? { fontFamily: monoFont } : {}),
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
      if (skillStyle === "grid") {
        return (
          <div style={{ display: "grid", gridTemplateColumns: isSidebar ? "1fr" : "1fr 1fr", gap: "5px 16px" }}>
            {groups.map((g) => (
              <div key={g.category} style={{ overflowWrap: "anywhere" }}>
                <div style={{ fontSize: tokens.baseFontPx - 0.6, fontWeight: 700, color: tokens.accentColor }}>{g.category}</div>
                <div style={{ color: tokens.secondaryColor, fontSize: tokens.baseFontPx - 0.4, lineHeight: 1.4 }}>
                  {g.items.map((s) => s.name).join(", ")}
                </div>
              </div>
            ))}
          </div>
        );
      }
      if (skillStyle === "stacked") {
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {groups.map((g) => (
              <div key={g.category} style={{ overflowWrap: "anywhere" }}>
                <div style={{ fontSize: tokens.baseFontPx - 0.7, fontWeight: 700, color: tokens.primaryColor }}>{g.category}</div>
                <div style={{ fontSize: tokens.baseFontPx - 0.7, color: tokens.secondaryColor, lineHeight: 1.4 }}>
                  {g.items.map((s) => s.name).join(" · ")}
                </div>
              </div>
            ))}
          </div>
        );
      }
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {groups.map((g) => (
            <div key={g.category} style={{ overflowWrap: "anywhere", lineHeight: 1.45 }}>
              <span style={{ fontWeight: 700, color: tokens.primaryColor }}>{g.category}: </span>
              <span style={{ color: tokens.secondaryColor }}>{g.items.map((s) => s.name).join(", ")}</span>
            </div>
          ))}
        </div>
      );
    }

    case "projects": {
      const inner = (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontWeight: 700, color: tokens.primaryColor, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}</span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatDateRange(item.startDate, item.endDate)}</span>
          </div>
          {item.technologies && (
            <div style={{ fontSize: tokens.baseFontPx - 0.8, color: tokens.accentColor, fontWeight: 500, marginTop: 1, overflowWrap: "anywhere", ...(monoFont ? { fontFamily: monoFont } : {}) }}>
              {item.technologies}
            </div>
          )}
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
          {(item.projectUrl || item.githubUrl) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", marginTop: 2, fontSize: tokens.baseFontPx - 0.9 }}>
              {item.projectUrl && <SafeLink url={item.projectUrl} label="Live Demo" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
              {item.githubUrl && <SafeLink url={item.githubUrl} label="GitHub" style={{ color: tokens.accentColor, textDecoration: "underline" }} />}
            </div>
          )}
        </div>
      );

      if (projectStyle === "card") {
        return <div style={{ border: `1px solid ${tokens.dividerColor}`, borderRadius: 4, padding: "7px 10px", backgroundColor: "#ffffff" }}>{inner}</div>;
      }
      if (projectStyle === "leftRule") {
        return <div style={{ paddingLeft: 10, borderLeft: `2px solid ${tokens.accentColor}` }}>{inner}</div>;
      }
      if (projectStyle === "caseStudy") {
        return <div style={{ backgroundColor: "#f8fafc", borderLeft: `3px solid ${tokens.accentColor}`, padding: "7px 10px" }}>{inner}</div>;
      }
      return inner;
    }

    case "certifications":
      return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, overflowWrap: "anywhere" }}>
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: isSidebar ? tokens.baseFontPx - 0.5 : tokens.baseFontPx }}>{item.name}</strong>
            {item.issuer && <span style={{ color: tokens.secondaryColor, fontSize: isSidebar ? tokens.baseFontPx - 0.7 : undefined }}>{isSidebar ? "" : " — "}{isSidebar ? <div style={muted}>{[item.issuer, formatMonthYear(item.date)].filter(Boolean).join(" · ")}</div> : item.issuer}</span>}
          </div>
          {!isSidebar && <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>}
        </div>
      );

    case "achievements":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <strong style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item.title}</strong>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <div style={{ color: tokens.secondaryColor, marginTop: 1, overflowWrap: "anywhere" }}>{item.description}</div>}
        </div>
      );

    case "languages":
      return (
        <div style={{ display: "flex", flexDirection: isSidebar ? "column" : "row", flexWrap: "wrap", gap: isSidebar ? 3 : "4px 16px" }}>
          {(item.items || []).map((lang) => (
            <div key={lang.id} style={{ display: isSidebar ? "flex" : "inline", justifyContent: "space-between", gap: 8, fontSize: isSidebar ? tokens.baseFontPx - 0.6 : undefined }}>
              <strong>{lang.name}</strong>
              {lang.proficiency && <span style={{ color: tokens.secondaryColor }}>{isSidebar ? lang.proficiency : ` (${lang.proficiency})`}</span>}
            </div>
          ))}
        </div>
      );

    case "interests":
      return (
        <div style={{ color: tokens.secondaryColor, fontSize: isSidebar ? tokens.baseFontPx - 0.7 : undefined, overflowWrap: "anywhere" }}>
          {(item.items || []).map((x) => x.name).filter(Boolean).join(", ")}
        </div>
      );

    case "publications":
      return (
        <div style={hangingPublications ? { paddingLeft: 18, textIndent: -18, overflowWrap: "anywhere" } : { overflowWrap: "anywhere" }}>
          <span style={{ fontWeight: 700 }}>{item.title}</span>
          {item.publisher ? <span style={{ color: tokens.secondaryColor }}>. <em>{item.publisher}</em></span> : null}
          {item.date ? <span style={muted}> ({formatMonthYear(item.date)})</span> : null}
          {item.description && <div style={{ textIndent: 0, marginTop: 1, color: tokens.secondaryColor }}>{item.description}</div>}
          {item.url && (
            <div style={{ textIndent: 0 }}>
              <SafeLink url={item.url} style={{ fontSize: tokens.baseFontPx - 0.9, color: tokens.accentColor, textDecoration: "underline" }} />
            </div>
          )}
        </div>
      );

    case "volunteer":
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <strong>{item.role}</strong> — {item.organization}
            </span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>
              {formatDateRange(item.startDate, item.endDate, item.currentlyWorking)}
            </span>
          </div>
          {item.description && <BulletList text={item.description} />}
        </div>
      );

    default:
      return (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
              <strong>{item.title}</strong>
              {item.subtitle ? <span style={{ color: tokens.secondaryColor }}> — {item.subtitle}</span> : null}
            </span>
            <span style={{ ...muted, whiteSpace: "nowrap", flexShrink: 0 }}>{formatMonthYear(item.date)}</span>
          </div>
          {item.description && <SafeText text={item.description} className="mt-0.5" />}
        </div>
      );
  }
}
