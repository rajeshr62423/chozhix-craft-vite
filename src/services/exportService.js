import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  PageOrientation,
  Header,
  Footer,
  PageNumber,
  ExternalHyperlink,
  convertInchesToTwip,
} from "docx";
import { RESUME_TEMPLATES } from "../constants";
import { getSectionItems, splitLines, groupSkillsByCategory } from "../utils/resumeHelpers";
import { sanitizeUrl } from "../utils/sanitize";

export const MARGIN_PRESETS = {
  narrow: { id: "narrow", label: "Narrow (0.4 in)", px: 28, inches: 0.4 },
  normal: { id: "normal", label: "Normal (0.55 in)", px: 42, inches: 0.55 },
  wide: { id: "wide", label: "Wide (0.85 in)", px: 64, inches: 0.85 },
  custom: { id: "custom", label: "Custom", px: 42, inches: 0.55 },
};

const PAGE_DIMS_TWIPS = {
  A4: { width: 11906, height: 16838 }, // 210 x 297 mm
  LETTER: { width: 12240, height: 15840 }, // 8.5 x 11 in
  LEGAL: { width: 12240, height: 20160 }, // 8.5 x 14 in
};

function sanitizeHex(color, fallback = "090909") {
  const clean = String(color || "").replace(/^#/, "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return clean.split("").map((c) => c + c).join("").toUpperCase();
  }
  return fallback;
}

function stripHtml(text = "") {
  return String(text || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function buildExportFilename(resume, format = "PDF", customBase = "") {
  const ext = String(format).toUpperCase() === "DOCX" ? "docx" : "pdf";
  const cleanPart = (s) =>
    String(s || "")
      .replace(/[^a-zA-Z0-9\s_-]/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 60);

  let base = cleanPart(customBase);
  if (!base) {
    const namePart = cleanPart(resume?.personal?.fullName || "").split("_")[0];
    const rolePart = cleanPart(resume?.targetRole || resume?.title || "Resume");
    base = [namePart, rolePart, rolePart.toLowerCase().includes("resume") ? "" : "Resume"]
      .filter(Boolean)
      .join("_");
  }
  base = base.replace(/\.(pdf|docx)$/i, "") || "Chozhix_Craft_Resume";
  return `${base}.${ext}`;
}

export function validateResumeForExport(resume, exportOptions = {}) {
  const errors = [];
  const warnings = [];

  if (!resume) {
    errors.push("No resume selected for export.");
    return { canExport: false, errors, warnings };
  }

  const templateExists = RESUME_TEMPLATES.some((t) => t.id === resume.templateId);
  if (!templateExists) {
    warnings.push(`Template "${resume.templateId || "unknown"}" not found — falling back to ATS Professional layout.`);
  }

  const p = resume.personal || {};
  if (!p.fullName?.trim()) {
    errors.push("Candidate full name is required before exporting.");
  }
  if (!p.email?.trim() && !p.phone?.trim()) {
    warnings.push("Neither email nor phone number is set — recruiters won't be able to contact you.");
  }

  const visibleSections = (resume.sectionOrder || []).filter((s) => s.visible);
  const hasAnyContent =
    Boolean(resume.summary?.trim()) ||
    visibleSections.some((s) => s.type !== "summary" && s.type !== "personal" && getSectionItems(resume, s).length > 0);
  if (!hasAnyContent) {
    errors.push("Resume body is empty. Add at least a summary, experience, education, or skill section before exporting.");
  }

  const hasExp = (resume.experience || []).length > 0;
  const hasEdu = (resume.education || []).length > 0;
  const hasSkills = (resume.skills || []).length > 0;
  if (!hasExp) warnings.push("Work Experience section is empty.");
  if (!hasEdu) warnings.push("Education section is empty.");
  if (!hasSkills) warnings.push("Skills section is empty.");

  const marginPx = Number(exportOptions.pageMarginPx ?? resume.customization?.pageMargin ?? 42);
  if (Number.isNaN(marginPx) || marginPx < 12 || marginPx > 100) {
    errors.push("Page margin must be between 12px and 100px.");
  }

  if (exportOptions.format === "DOCX") {
    warnings.push("DOCX export preserves headings, bullets, typography, links, and section order as an editable Word layout (minor visual differences from browser two-column templates are expected).");
  }

  return {
    canExport: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Generates a real, Word-compatible .docx Blob using the maintained `docx` package.
 */
export async function generateDocxBlob(resume, options = {}) {
  const {
    pageSize = resume?.customization?.pageSize || "A4",
    orientation = "portrait",
    marginInches = 0.55,
    fontFamily = resume?.customization?.fontFamily || "Arial",
    fontSizePt = Number(resume?.customization?.fontSize || 10),
    headingSizePt = Number(resume?.customization?.headingSize || 12),
    lineHeight = Number(resume?.customization?.lineHeight || 1.35),
    accentColor = resume?.customization?.accentColor || "#090909",
    headingColor = resume?.customization?.headingColor || "#090909",
    primaryTextColor = resume?.customization?.primaryTextColor || "#0F172A",
    secondaryTextColor = resume?.customization?.secondaryTextColor || "#475569",
    dividerColor = resume?.customization?.dividerColor || "#CBD5E1",
    showPageNumbers = false,
    showHeaderFooter = false,
    headerText = "",
    footerText = "",
  } = options;

  const p = resume.personal || {};
  const primaryHex = sanitizeHex(primaryTextColor, "0F172A");
  const secondaryHex = sanitizeHex(secondaryTextColor, "475569");
  const headingHex = sanitizeHex(headingColor, "090909");
  const accentHex = sanitizeHex(accentColor, "090909");
  const dividerHex = sanitizeHex(dividerColor, "CBD5E1");
  const bodyHalfPt = Math.max(16, Math.round(fontSizePt * 2));
  const headingHalfPt = Math.max(20, Math.round(headingSizePt * 2));
  const nameHalfPt = Math.max(36, Math.round((resume.customization?.nameSize || 24) * 1.9));
  const lineSpacing = Math.round(lineHeight * 240);
  const safeFont = fontFamily.replace(/['"]/g, "").split(",")[0].trim() || "Arial";

  const children = [];

  // Candidate Name & Title
  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: p.fullName || "Candidate Name",
          bold: true,
          size: nameHalfPt,
          font: safeFont,
          color: primaryHex,
        }),
      ],
    })
  );

  if (p.title) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: p.title,
            bold: true,
            size: Math.max(bodyHalfPt + 2, 22),
            font: safeFont,
            color: accentHex,
          }),
        ],
      })
    );
  }

  // Contact row with clickable links where appropriate
  const contactRuns = [];
  const pushSep = () => {
    if (contactRuns.length > 0) {
      contactRuns.push(new TextRun({ text: "  |  ", size: bodyHalfPt - 2, font: safeFont, color: secondaryHex }));
    }
  };
  [p.email, p.phone, p.location].filter(Boolean).forEach((val) => {
    pushSep();
    contactRuns.push(new TextRun({ text: val, size: bodyHalfPt - 2, font: safeFont, color: secondaryHex }));
  });
  [p.linkedin, p.github, p.portfolio, p.website].filter(Boolean).forEach((url) => {
    pushSep();
    const safeLink = sanitizeUrl(url);
    if (safeLink) {
      contactRuns.push(
        new ExternalHyperlink({
          link: safeLink,
          children: [
            new TextRun({
              text: url.replace(/^https?:\/\//i, "").replace(/\/$/, ""),
              size: bodyHalfPt - 2,
              font: safeFont,
              color: accentHex,
              underline: {},
            }),
          ],
        })
      );
    } else {
      contactRuns.push(new TextRun({ text: url, size: bodyHalfPt - 2, font: safeFont, color: secondaryHex }));
    }
  });
  if (contactRuns.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        border: {
          bottom: { color: dividerHex, space: 6, style: BorderStyle.SINGLE, size: 6 },
        },
        children: contactRuns,
      })
    );
  }

  const addSectionHeading = (title) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        keepNext: true,
        spacing: { before: 200, after: 80 },
        border: {
          bottom: { color: dividerHex, space: 3, style: BorderStyle.SINGLE, size: 4 },
        },
        children: [
          new TextRun({
            text: String(title || "").toUpperCase(),
            bold: true,
            size: headingHalfPt,
            font: safeFont,
            color: headingHex,
          }),
        ],
      })
    );
  };

  const addBullet = (text) => {
    const clean = stripHtml(text);
    if (!clean) return;
    children.push(
      new Paragraph({
        bullet: { level: 0 },
        spacing: { after: 40, line: lineSpacing },
        children: [
          new TextRun({
            text: clean,
            size: bodyHalfPt,
            font: safeFont,
            color: primaryHex,
          }),
        ],
      })
    );
  };

  const visibleSections = (resume.sectionOrder || []).filter((s) => s.visible);

  visibleSections.forEach((sec) => {
    if (sec.type === "summary") {
      const text = stripHtml(resume.summary);
      if (!text) return;
      addSectionHeading(sec.title || "Professional Summary");
      children.push(
        new Paragraph({
          spacing: { after: 100, line: lineSpacing },
          children: [new TextRun({ text, size: bodyHalfPt, font: safeFont, color: primaryHex })],
        })
      );
      return;
    }

    const items = getSectionItems(resume, sec);
    if (!items.length) return;
    addSectionHeading(sec.title || sec.type);

    if (sec.type === "experience") {
      items.forEach((item) => {
        const dates = [item.startDate, item.current ? "Present" : item.endDate].filter(Boolean).join(" – ");
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 80, after: 20 },
            children: [
              new TextRun({ text: item.role || item.jobTitle || "Role", bold: true, size: bodyHalfPt + 1, font: safeFont, color: primaryHex }),
              item.company ? new TextRun({ text: `  ·  ${item.company}`, size: bodyHalfPt, font: safeFont, color: accentHex }) : null,
              dates ? new TextRun({ text: `   (${dates})`, italics: true, size: bodyHalfPt - 1, font: safeFont, color: secondaryHex }) : null,
            ].filter(Boolean),
          })
        );
        if (item.location || item.employmentType) {
          children.push(
            new Paragraph({
              keepNext: true,
              spacing: { after: 40 },
              children: [
                new TextRun({
                  text: [item.location, item.employmentType].filter(Boolean).join(" · "),
                  size: bodyHalfPt - 2,
                  font: safeFont,
                  color: secondaryHex,
                }),
              ],
            })
          );
        }
        splitLines(stripHtml(item.responsibilities)).forEach(addBullet);
        const achLines = splitLines(stripHtml(item.achievements));
        if (achLines.length > 0) {
          children.push(
            new Paragraph({
              keepNext: true,
              spacing: { before: 40, after: 20 },
              children: [new TextRun({ text: "Key Achievements:", bold: true, size: bodyHalfPt - 1, font: safeFont, color: headingHex })],
            })
          );
          achLines.forEach(addBullet);
        }
      });
      return;
    }

    if (sec.type === "education") {
      items.forEach((item) => {
        const dates = [item.startDate, item.endDate].filter(Boolean).join(" – ");
        children.push(
          new Paragraph({
            keepNext: Boolean(item.description),
            spacing: { before: 60, after: 20 },
            children: [
              new TextRun({ text: [item.degree, item.field].filter(Boolean).join(" in "), bold: true, size: bodyHalfPt, font: safeFont, color: primaryHex }),
              item.institution ? new TextRun({ text: `  ·  ${item.institution}`, size: bodyHalfPt, font: safeFont, color: secondaryHex }) : null,
              dates ? new TextRun({ text: `   (${dates})`, italics: true, size: bodyHalfPt - 1, font: safeFont, color: secondaryHex }) : null,
            ].filter(Boolean),
          })
        );
        if (item.grade) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [new TextRun({ text: `Grade / Score: ${item.grade}`, size: bodyHalfPt - 1, font: safeFont, color: secondaryHex })],
            })
          );
        }
        if (item.description) {
          children.push(
            new Paragraph({
              spacing: { after: 40, line: lineSpacing },
              children: [new TextRun({ text: stripHtml(item.description), size: bodyHalfPt, font: safeFont, color: primaryHex })],
            })
          );
        }
      });
      return;
    }

    if (sec.type === "skills") {
      const grouped = groupSkillsByCategory(items);
      grouped.forEach(({ category, items: groupItems }) => {
        children.push(
          new Paragraph({
            spacing: { after: 40, line: lineSpacing },
            children: [
              new TextRun({ text: `${category}: `, bold: true, size: bodyHalfPt, font: safeFont, color: headingHex }),
              new TextRun({
                text: groupItems.map((s) => s.name + (s.level ? ` (${s.level})` : "")).join(", "),
                size: bodyHalfPt,
                font: safeFont,
                color: primaryHex,
              }),
            ],
          })
        );
      });
      return;
    }

    if (sec.type === "projects") {
      items.forEach((item) => {
        children.push(
          new Paragraph({
            keepNext: true,
            spacing: { before: 70, after: 20 },
            children: [
              new TextRun({ text: item.name || "Project", bold: true, size: bodyHalfPt + 1, font: safeFont, color: primaryHex }),
              item.technologies ? new TextRun({ text: `  [${item.technologies}]`, size: bodyHalfPt - 1, font: safeFont, color: accentHex }) : null,
            ].filter(Boolean),
          })
        );
        if (item.description) {
          splitLines(stripHtml(item.description)).forEach(addBullet);
        }
      });
      return;
    }

    if (sec.type === "languages" || sec.type === "interests") {
      children.push(
        new Paragraph({
          spacing: { after: 60, line: lineSpacing },
          children: [
            new TextRun({
              text: items
                .map((i) => (typeof i === "string" ? i : [i.name || i.language, i.proficiency].filter(Boolean).join(" — ")))
                .filter(Boolean)
                .join(", "),
              size: bodyHalfPt,
              font: safeFont,
              color: primaryHex,
            }),
          ],
        })
      );
      return;
    }

    // Certifications, Achievements, Publications, Volunteer, Custom sections
    items.forEach((item) => {
      const headline = [item.name || item.title || item.role, item.issuer || item.publisher || item.organization || item.subtitle, item.date]
        .filter(Boolean)
        .join(" · ");
      if (headline) {
        children.push(
          new Paragraph({
            spacing: { before: 40, after: item.description ? 20 : 40 },
            children: [new TextRun({ text: headline, bold: true, size: bodyHalfPt, font: safeFont, color: primaryHex })],
          })
        );
      }
      if (item.description) {
        children.push(
          new Paragraph({
            spacing: { after: 40, line: lineSpacing },
            children: [new TextRun({ text: stripHtml(item.description), size: bodyHalfPt, font: safeFont, color: primaryHex })],
          })
        );
      }
    });
  });

  const dims = PAGE_DIMS_TWIPS[pageSize] || PAGE_DIMS_TWIPS.A4;
  const isLandscape = orientation === "landscape";
  const marginTwip = convertInchesToTwip(Math.max(0.25, Math.min(1.5, marginInches)));

  const doc = new Document({
    creator: "Chozhix-Craft Resume Builder",
    title: resume.title || `${p.fullName || "Candidate"} Resume`,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: dims.width,
              height: dims.height,
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: marginTwip,
              bottom: marginTwip,
              left: marginTwip,
              right: marginTwip,
            },
          },
        },
        headers: showHeaderFooter && headerText
          ? {
              default: new Header({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [new TextRun({ text: headerText, size: 16, font: safeFont, color: secondaryHex })],
                  }),
                ],
              }),
            }
          : undefined,
        footers: showPageNumbers || (showHeaderFooter && footerText)
          ? {
              default: new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      showHeaderFooter && footerText
                        ? new TextRun({ text: `${footerText}   `, size: 16, font: safeFont, color: secondaryHex })
                        : null,
                      ...(showPageNumbers
                        ? [
                            new TextRun({ text: "Page ", size: 16, font: safeFont, color: secondaryHex }),
                            new TextRun({ children: [PageNumber.CURRENT], size: 16, font: safeFont, color: secondaryHex }),
                            new TextRun({ text: " of ", size: 16, font: safeFont, color: secondaryHex }),
                            new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, font: safeFont, color: secondaryHex }),
                          ]
                        : []),
                    ].filter(Boolean),
                  }),
                ],
              }),
            }
          : undefined,
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
