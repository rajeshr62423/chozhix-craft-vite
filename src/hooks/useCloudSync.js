import { useCallback, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { syncService } from "../services/syncService";
import { importResumes } from "../features/resume/resumeSlice";
import { importEvaluations } from "../features/ats/atsSlice";
import { importVersionSnapshots } from "../features/versions/versionsSlice";
import { importCoverLetters } from "../features/coverLetter/coverLetterSlice";
import { updateSettings } from "../features/settings/settingsSlice";

export function useCloudSync() {
  const dispatch = useDispatch();
  const uid = useSelector((state) => state.auth.user?.uid || null);
  const resumes = useSelector((state) => state.resume.resumes);
  const snapshots = useSelector((state) => state.versions.snapshots);
  const coverLetters = useSelector((state) => state.coverLetter.items);
  const evaluations = useSelector((state) => state.ats.evaluations);
  const settings = useSelector((state) => state.settings);

  const [status, setStatus] = useState("idle"); // 'idle' | 'syncing' | 'synced' | 'error' | 'offline'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [lastSummary, setLastSummary] = useState(null);
  const [error, setError] = useState("");

  const localCounts = syncService.detectLocalData({ resumes, snapshots, coverLetters, evaluations });

  const syncNow = useCallback(async () => {
    if (!uid) {
      setStatus("offline");
      setError("Sign in to synchronize your data with Cloud Firestore.");
      return null;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      setError("You appear to be offline. Changes remain safely stored locally until connection returns.");
      return null;
    }
    setStatus("syncing");
    setError("");
    try {
      const summary = await syncService.syncAll(uid, {
        resumes,
        snapshots,
        coverLetters,
        evaluations,
        settings,
      });

      if (summary.pulled.resumes.length > 0) {
        dispatch(importResumes(summary.pulled.resumes));
      }
      if (summary.pulled.versions.length > 0) {
        dispatch(importVersionSnapshots(summary.pulled.versions));
      }
      if (summary.pulled.evaluations.length > 0) {
        dispatch(importEvaluations(summary.pulled.evaluations));
      }
      if (summary.pulled.coverLetters?.length > 0 && typeof importCoverLetters === "function") {
        dispatch(importCoverLetters(summary.pulled.coverLetters));
      }
      if (summary.pulled.preferences) {
        dispatch(updateSettings(summary.pulled.preferences));
      }

      setLastSyncedAt(summary.completedAt);
      setLastSummary(summary);
      setStatus(summary.failedCount > 0 ? "error" : "synced");
      if (summary.failedCount > 0) {
        setError(`${summary.failedCount} item(s) could not sync. Retry when online.`);
      }
      return summary;
    } catch (err) {
      setStatus("error");
      setError(err?.message || "Cloud synchronization failed. Local drafts remain safe.");
      return null;
    }
  }, [uid, resumes, snapshots, coverLetters, evaluations, settings, dispatch]);

  return {
    status,
    lastSyncedAt,
    lastSummary,
    error,
    localCounts,
    syncNow,
    isSignedIn: Boolean(uid),
  };
}

export default useCloudSync;
