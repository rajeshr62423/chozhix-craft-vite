import { firestoreService } from "./firestoreService";
import { versionService } from "./versionService";

function toMs(val) {
  if (!val) return 0;
  if (typeof val === "object" && typeof val.toMillis === "function") return val.toMillis();
  const parsed = Date.parse(val);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Conflict-safe bidirectional merge decision.
 * Never overwrites a newer cloud record with an older local copy.
 */
function partitionForSync(localItems = [], cloudItems = [], timestampKey = "updatedAt") {
  const cloudMap = new Map();
  cloudItems.forEach((item) => {
    if (item?.id) cloudMap.set(item.id, item);
  });

  const toUpload = [];
  const toPull = [];
  let skipped = 0;

  localItems.forEach((local) => {
    if (!local?.id) return;
    const cloud = cloudMap.get(local.id);
    if (!cloud) {
      toUpload.push(local);
      return;
    }
    const localMs = toMs(local[timestampKey] || local.createdAt);
    const cloudMs = toMs(cloud[timestampKey] || cloud.createdAt);
    if (localMs > cloudMs + 1000) {
      toUpload.push(local);
    } else if (cloudMs > localMs + 1000) {
      toPull.push(cloud);
    } else {
      skipped += 1;
    }
  });

  const localIds = new Set(localItems.map((i) => i?.id).filter(Boolean));
  cloudItems.forEach((cloud) => {
    if (cloud?.id && !localIds.has(cloud.id)) {
      toPull.push(cloud);
    }
  });

  return { toUpload, toPull, skipped };
}

export const syncService = {
  detectLocalData({ resumes = [], snapshots = [], coverLetters = [], evaluations = [] }) {
    return {
      resumes: resumes.length,
      versions: snapshots.length,
      coverLetters: coverLetters.length,
      evaluations: evaluations.length,
      totalItems: resumes.length + snapshots.length + coverLetters.length + evaluations.length,
    };
  },

  /**
   * Safe bidirectional cloud sync & localStorage migration.
   * Preserves original local data, preserves IDs, prevents duplicates,
   * and never overwrites newer cloud records with older local copies.
   */
  async syncAll(uid, { resumes = [], snapshots = [], coverLetters = [], evaluations = [], settings = null }) {
    if (!uid || !firestoreService.isConfigured()) {
      throw new Error("Sign in with a configured Firebase account to synchronize.");
    }

    const [cloudResumes, cloudCoverLetters, cloudVersions, cloudEvaluations, cloudPrefs] = await Promise.all([
      firestoreService.fetchResumes(uid).catch(() => []),
      firestoreService.fetchCoverLetters(uid).catch(() => []),
      versionService.fetchAll(uid).catch(() => []),
      firestoreService.fetchAtsEvaluations(uid).catch(() => []),
      firestoreService.getUserPreferences(uid).catch(() => null),
    ]);

    const resDiff = partitionForSync(resumes, cloudResumes, "updatedAt");
    const clDiff = partitionForSync(coverLetters, cloudCoverLetters, "updatedAt");
    const verDiff = partitionForSync(snapshots, cloudVersions, "updatedAt");
    const evalDiff = partitionForSync(evaluations, cloudEvaluations, "evaluatedAt");

    // Upload newer / missing local records (preserving original IDs)
    const uploadTasks = [
      ...resDiff.toUpload.map((r) => firestoreService.saveResume(uid, r)),
      ...clDiff.toUpload.map((c) => firestoreService.saveCoverLetter(uid, c)),
      ...verDiff.toUpload.map((v) => versionService.save(uid, v)),
      ...evalDiff.toUpload.map((e) => firestoreService.saveAtsEvaluation(uid, e)),
    ];

    let preferencesSynced = false;
    if (settings) {
      const localPrefMs = toMs(settings.updatedAt);
      const cloudPrefMs = toMs(cloudPrefs?.updatedAt);
      if (!cloudPrefs || localPrefMs >= cloudPrefMs) {
        uploadTasks.push(firestoreService.saveUserPreferences(uid, settings));
        preferencesSynced = true;
      }
    }

    const results = await Promise.allSettled(uploadTasks);
    const failedCount = results.filter((r) => r.status === "rejected").length;
    if (failedCount > 0 && failedCount === uploadTasks.length && uploadTasks.length > 0) {
      const firstErr = results.find((r) => r.status === "rejected")?.reason;
      throw new Error(firstErr?.message || "Unable to upload local data to Cloud Firestore.");
    }

    return {
      completedAt: new Date().toISOString(),
      uploaded: {
        resumes: resDiff.toUpload.length,
        coverLetters: clDiff.toUpload.length,
        versions: verDiff.toUpload.length,
        evaluations: evalDiff.toUpload.length,
        preferences: preferencesSynced,
      },
      skipped: {
        resumes: resDiff.skipped,
        coverLetters: clDiff.skipped,
        versions: verDiff.skipped,
        evaluations: evalDiff.skipped,
      },
      pulled: {
        resumes: resDiff.toPull,
        coverLetters: clDiff.toPull,
        versions: verDiff.toPull,
        evaluations: evalDiff.toPull,
        preferences: cloudPrefs && !preferencesSynced ? cloudPrefs : null,
      },
      failedCount,
    };
  },
};
