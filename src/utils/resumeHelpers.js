import { FONT_FAMILIES, PAGE_SIZES, RESUME_TEMPLATES } from "../constants";

export function splitLines(text = "") {
  if (!text) return [];
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

export function groupSkillsByCategory(skills = []) {
  const groups = {};
  skills.forEach((skill) => {
    if (!skill?.name?.trim()) return;
    const cat = skill.category?.trim() || "General";
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(skill);
  });
  return Object.entries(groups).map(([category, items]) => ({ category, items }));
}

export function getFontFamilyCss(fontId) {
  const found = FONT_FAMILIES.find((f) => f.id === fontId);
  return found ? found.value : FONT_FAMILIES[0].value;
}

export function getTemplateMeta(templateId) {
  return RESUME_TEMPLATES.find((t) => t.id === templateId) || RESUME_TEMPLATES[0];
}

export function getPageSizeMeta(pageSizeId) {
  return PAGE_SIZES[pageSizeId] || PAGE_SIZES.A4;
}

export function getSectionItems(resume, section) {
  if (!resume || !section) return [];
  if (section.type === "custom") {
    return resume.customSections?.[section.id] || [];
  }
  const value = resume[section.type];
  return Array.isArray(value) ? value : [];
}

export function isSectionFilled(resume, section) {
  if (!resume || !section) return false;
  if (section.type === "personal") {
    return Boolean(resume.personal?.fullName?.trim() && resume.personal?.email?.trim());
  }
  if (section.type === "summary") {
    return Boolean(resume.summary?.trim());
  }
  return getSectionItems(resume, section).length > 0;
}

export function getSectionCount(resume, section) {
  if (!resume || !section) return 0;
  if (section.type === "personal") {
    const p = resume.personal || {};
    return [p.fullName, p.title, p.email, p.phone, p.location].filter(Boolean).length;
  }
  if (section.type === "summary") {
    return resume.summary?.trim() ? resume.summary.trim().split(/\s+/).length : 0;
  }
  return getSectionItems(resume, section).length;
}

export function calculateCompletionScore(resume) {
  if (!resume) return 0;
  let score = 0;
  if (resume.personal?.fullName) score += 15;
  if (resume.personal?.email) score += 10;
  if (resume.personal?.title) score += 5;
  if (resume.personal?.phone || resume.personal?.location) score += 5;
  if (resume.summary?.trim()?.length > 40) score += 15;
  if (resume.experience?.length > 0) score += 20;
  if (resume.education?.length > 0) score += 10;
  if (resume.skills?.length >= 3) score += 10;
  if (resume.projects?.length > 0) score += 10;
  return Math.min(100, score);
}

export function hasRichHtml(text = "") {
  return /<\/?(b|strong|i|em|u|ul|ol|li|p|br|a)\b/i.test(String(text || ""));
}
