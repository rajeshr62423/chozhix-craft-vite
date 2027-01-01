/**
 * Pure, non-mutating resume version comparison engine.
 * Compares two resume documents across Personal Info, Summary, Skills,
 * Experience, Education, Projects, Certifications, Achievements, and Structure.
 */

function normText(val = "") {
  return String(val || "").replace(/\s+/g, " ").trim();
}

function getItemKey(item, idx, keys) {
  if (item?.id) return item.id;
  const label = keys.map((k) => normText(item?.[k])).filter(Boolean).join("|").toLowerCase();
  return label || `idx-${idx}`;
}

function summarizeItem(item, type) {
  if (!item) return "";
  if (typeof item === "string") return item;
  switch (type) {
    case "experience":
      return [item.role || item.jobTitle, item.company, [item.startDate, item.current ? "Present" : item.endDate].filter(Boolean).join("–")]
        .filter(Boolean)
        .join(" · ");
    case "education":
      return [item.degree, item.field, item.institution, item.endDate].filter(Boolean).join(" · ");
    case "projects":
      return [item.name, item.technologies].filter(Boolean).join(" · ");
    case "certifications":
      return [item.name, item.issuer, item.date].filter(Boolean).join(" · ");
    case "achievements":
      return [item.title, item.date].filter(Boolean).join(" · ");
    default:
      return item.name || item.title || JSON.stringify(item).slice(0, 80);
  }
}

function serializeComparableItem(item, type) {
  if (!item || typeof item === "string") return normText(item);
  const { id, ...rest } = item;
  void id;
  void type;
  return JSON.stringify(
    Object.keys(rest)
      .sort()
      .reduce((acc, k) => {
        acc[k] = typeof rest[k] === "string" ? normText(rest[k]) : rest[k];
        return acc;
      }, {})
  );
}

function diffListSection(leftItems = [], rightItems = [], type, identityKeys) {
  const leftMap = new Map();
  const rightMap = new Map();

  leftItems.forEach((item, idx) => {
    const key = getItemKey(item, idx, identityKeys);
    leftMap.set(key, item);
  });
  rightItems.forEach((item, idx) => {
    const key = getItemKey(item, idx, identityKeys);
    rightMap.set(key, item);
  });

  const added = [];
  const removed = [];
  const modified = [];
  const unchanged = [];

  for (const [key, rItem] of rightMap.entries()) {
    if (!leftMap.has(key)) {
      added.push({ label: summarizeItem(rItem, type), item: rItem });
    } else {
      const lItem = leftMap.get(key);
      if (serializeComparableItem(lItem, type) !== serializeComparableItem(rItem, type)) {
        modified.push({
          label: summarizeItem(rItem, type) || summarizeItem(lItem, type),
          before: lItem,
          after: rItem,
        });
      } else {
        unchanged.push({ label: summarizeItem(rItem, type), item: rItem });
      }
    }
  }

  for (const [key, lItem] of leftMap.entries()) {
    if (!rightMap.has(key)) {
      removed.push({ label: summarizeItem(lItem, type), item: lItem });
    }
  }

  const status =
    added.length === 0 && removed.length === 0 && modified.length === 0
      ? "unchanged"
      : leftItems.length === 0 && rightItems.length > 0
        ? "added"
        : rightItems.length === 0 && leftItems.length > 0
          ? "removed"
          : "modified";

  return { status, added, removed, modified, unchanged };
}

export function compareResumeVersions(leftResume, rightResume) {
  if (!leftResume || !rightResume) return null;

  // 1. Structure & Template
  const leftOrder = (leftResume.sectionOrder || []).filter((s) => s.visible).map((s) => s.title || s.type);
  const rightOrder = (rightResume.sectionOrder || []).filter((s) => s.visible).map((s) => s.title || s.type);
  const structureChanges = [];
  if (leftResume.templateId !== rightResume.templateId) {
    structureChanges.push({
      field: "Template",
      before: leftResume.templateId,
      after: rightResume.templateId,
    });
  }
  if ((leftResume.targetRole || "") !== (rightResume.targetRole || "")) {
    structureChanges.push({
      field: "Target Role",
      before: leftResume.targetRole || "(none)",
      after: rightResume.targetRole || "(none)",
    });
  }
  if (leftOrder.join(" → ") !== rightOrder.join(" → ")) {
    structureChanges.push({
      field: "Visible Section Order",
      before: leftOrder.join(" → "),
      after: rightOrder.join(" → "),
    });
  }
  if ((leftResume.customization?.pageSize || "A4") !== (rightResume.customization?.pageSize || "A4")) {
    structureChanges.push({
      field: "Page Size",
      before: leftResume.customization?.pageSize || "A4",
      after: rightResume.customization?.pageSize || "A4",
    });
  }

  // 2. Personal info fields
  const personalFields = ["fullName", "title", "email", "phone", "location", "linkedin", "github", "portfolio", "website"];
  const personalDiffs = personalFields
    .filter((f) => normText(leftResume.personal?.[f]) !== normText(rightResume.personal?.[f]))
    .map((f) => ({
      field: f,
      before: normText(leftResume.personal?.[f]) || "(empty)",
      after: normText(rightResume.personal?.[f]) || "(empty)",
    }));

  // 3. Summary
  const leftSummary = normText(leftResume.summary);
  const rightSummary = normText(rightResume.summary);
  const summaryStatus =
    leftSummary === rightSummary
      ? "unchanged"
      : !leftSummary
        ? "added"
        : !rightSummary
          ? "removed"
          : "modified";

  // 4. Skills (compare by normalized name so order/category tweaks don't hide additions)
  const leftSkills = new Map();
  (leftResume.skills || []).forEach((s) => {
    const n = normText(typeof s === "string" ? s : s?.name);
    if (n) leftSkills.set(n.toLowerCase(), n);
  });
  const rightSkills = new Map();
  (rightResume.skills || []).forEach((s) => {
    const n = normText(typeof s === "string" ? s : s?.name);
    if (n) rightSkills.set(n.toLowerCase(), n);
  });
  const skillsAdded = [...rightSkills.entries()].filter(([k]) => !leftSkills.has(k)).map(([, v]) => v);
  const skillsRemoved = [...leftSkills.entries()].filter(([k]) => !rightSkills.has(k)).map(([, v]) => v);
  const skillsUnchanged = [...rightSkills.entries()].filter(([k]) => leftSkills.has(k)).map(([, v]) => v);
  const skillsStatus =
    skillsAdded.length === 0 && skillsRemoved.length === 0
      ? "unchanged"
      : leftSkills.size === 0 && rightSkills.size > 0
        ? "added"
        : rightSkills.size === 0 && leftSkills.size > 0
          ? "removed"
          : "modified";

  const sections = [
    {
      key: "structure",
      label: "Resume Structure & Metadata",
      status: structureChanges.length > 0 ? "modified" : "unchanged",
      fieldDiffs: structureChanges,
    },
    {
      key: "personal",
      label: "Personal & Contact Info",
      status: personalDiffs.length > 0 ? "modified" : "unchanged",
      fieldDiffs: personalDiffs,
    },
    {
      key: "summary",
      label: "Professional Summary",
      status: summaryStatus,
      beforeText: leftSummary,
      afterText: rightSummary,
    },
    {
      key: "skills",
      label: "Skills",
      status: skillsStatus,
      addedTags: skillsAdded,
      removedTags: skillsRemoved,
      unchangedCount: skillsUnchanged.length,
    },
    {
      key: "experience",
      label: "Work Experience",
      ...diffListSection(leftResume.experience || [], rightResume.experience || [], "experience", ["role", "jobTitle", "company", "startDate"]),
    },
    {
      key: "education",
      label: "Education",
      ...diffListSection(leftResume.education || [], rightResume.education || [], "education", ["degree", "institution"]),
    },
    {
      key: "projects",
      label: "Projects",
      ...diffListSection(leftResume.projects || [], rightResume.projects || [], "projects", ["name"]),
    },
    {
      key: "certifications",
      label: "Certifications",
      ...diffListSection(leftResume.certifications || [], rightResume.certifications || [], "certifications", ["name", "issuer"]),
    },
    {
      key: "achievements",
      label: "Achievements",
      ...diffListSection(leftResume.achievements || [], rightResume.achievements || [], "achievements", ["title"]),
    },
  ];

  const summary = {
    added: sections.filter((s) => s.status === "added").length,
    removed: sections.filter((s) => s.status === "removed").length,
    modified: sections.filter((s) => s.status === "modified").length,
    unchanged: sections.filter((s) => s.status === "unchanged").length,
  };

  return {
    leftTitle: leftResume.title || leftResume.versionName || "Version A",
    rightTitle: rightResume.title || rightResume.versionName || "Version B",
    summary,
    sections,
  };
}
