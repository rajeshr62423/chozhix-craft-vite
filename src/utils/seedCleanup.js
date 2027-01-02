/**
 * One-time safe cleanup migration for returning browsers that cached the legacy
 * hardcoded seed profile ("Aarav Mehta" / "aarav.mehta@example.com") inside
 * redux-persist localStorage before it was removed from initialState.
 *
 * Strictly preserves all real user resumes, cover letters, settings, and evaluations.
 */

const CLEANUP_FLAG = "chozhix_seed_cleanup_v2";
const LEGACY_NAME = "aarav mehta";
const LEGACY_EMAIL = "aarav.mehta@example.com";

function isLegacyName(val) {
  return typeof val === "string" && val.trim().toLowerCase() === LEGACY_NAME;
}

function isLegacyEmail(val) {
  return typeof val === "string" && val.trim().toLowerCase() === LEGACY_EMAIL;
}

function safeParse(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function purgeLegacySeedData(storageObj) {
  const ls = storageObj || (typeof window !== "undefined" ? window.localStorage : null);
  if (!ls) return { ran: false };

  try {
    if (ls.getItem(CLEANUP_FLAG) === "1") {
      return { ran: false };
    }

    let removedResumes = 0;
    let removedCoverLetters = 0;
    let clearedSettings = false;

    // 1. Clean nested persist:resucraft_resume
    const resumeRootRaw = ls.getItem("persist:resucraft_resume");
    const resumeRoot = safeParse(resumeRootRaw);
    if (resumeRoot && typeof resumeRoot === "object") {
      const removedIds = new Set();
      let resumesArr = safeParse(resumeRoot.resumes);
      if (Array.isArray(resumesArr)) {
        const kept = resumesArr.filter((r) => {
          const isSeed = isLegacyEmail(r?.personal?.email) && isLegacyName(r?.personal?.fullName);
          if (isSeed) {
            if (r?.id) removedIds.add(r.id);
            removedResumes += 1;
            return false;
          }
          return true;
        });
        resumeRoot.resumes = JSON.stringify(kept);

        const activeId = safeParse(resumeRoot.activeResumeId);
        if (activeId && removedIds.has(activeId)) {
          resumeRoot.activeResumeId = JSON.stringify(kept[0]?.id || null);
        }
      }

      const activitiesArr = safeParse(resumeRoot.activities);
      if (Array.isArray(activitiesArr) && removedIds.size > 0) {
        const keptActs = activitiesArr.filter((a) => !removedIds.has(a?.resumeId));
        resumeRoot.activities = JSON.stringify(keptActs);
      }

      ls.setItem("persist:resucraft_resume", JSON.stringify(resumeRoot));
    }

    // 2. Clean persist:resucraft_root (settings, coverLetter, ats)
    const rootRaw = ls.getItem("persist:resucraft_root");
    const root = safeParse(rootRaw);
    if (root && typeof root === "object") {
      // Settings
      const settingsObj = safeParse(root.settings);
      if (settingsObj && typeof settingsObj === "object") {
        if (isLegacyEmail(settingsObj.userEmail) || isLegacyName(settingsObj.userName)) {
          settingsObj.userName = "";
          settingsObj.userEmail = "";
          clearedSettings = true;
          root.settings = JSON.stringify(settingsObj);
        }
      }

      // Cover Letters
      const coverObj = safeParse(root.coverLetter);
      if (coverObj && Array.isArray(coverObj.items)) {
        const removedClIds = new Set();
        const keptLetters = coverObj.items.filter((item) => {
          const isSeed = isLegacyEmail(item?.senderEmail) && isLegacyName(item?.senderName);
          if (isSeed) {
            if (item?.id) removedClIds.add(item.id);
            removedCoverLetters += 1;
            return false;
          }
          return true;
        });
        coverObj.items = keptLetters;
        if (coverObj.activeId && removedClIds.has(coverObj.activeId)) {
          coverObj.activeId = keptLetters[0]?.id || null;
        }
        root.coverLetter = JSON.stringify(coverObj);
      }

      // ATS Evaluations referencing legacy candidate name
      const atsObj = safeParse(root.ats);
      if (atsObj && Array.isArray(atsObj.evaluations)) {
        const keptEvals = atsObj.evaluations.filter((ev) => !isLegacyName(ev?.candidateName));
        if (keptEvals.length !== atsObj.evaluations.length) {
          atsObj.evaluations = keptEvals;
          atsObj.activeEvaluationId = keptEvals[0]?.id || null;
          root.ats = JSON.stringify(atsObj);
        }
      }

      ls.setItem("persist:resucraft_root", JSON.stringify(root));
    }

    ls.setItem(CLEANUP_FLAG, "1");
    return { ran: true, removedResumes, removedCoverLetters, clearedSettings };
  } catch {
    return { ran: false };
  }
}
