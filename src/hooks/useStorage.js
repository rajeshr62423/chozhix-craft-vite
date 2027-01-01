import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { firebaseStorageService } from "../firebase/storage";

export function useStorage() {
  const uid = useSelector((state) => state.auth.user?.uid || null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState({ totalBytes: 0, fileCount: 0, folders: { profile: 0, resumes: 0, attachments: 0 }, files: [] });
  const [loadingUsage, setLoadingUsage] = useState(false);

  const refreshUsage = useCallback(async () => {
    if (!uid || !firebaseStorageService.isConfigured()) {
      setUsage({ totalBytes: 0, fileCount: 0, folders: { profile: 0, resumes: 0, attachments: 0 }, files: [] });
      return;
    }
    setLoadingUsage(true);
    try {
      const next = await firebaseStorageService.getUserStorageUsage(uid);
      setUsage(next);
    } catch {
      // Storage API/rules may not be enabled yet — keep zeroed state gracefully
    } finally {
      setLoadingUsage(false);
    }
  }, [uid]);

  useEffect(() => {
    refreshUsage();
  }, [refreshUsage]);

  const runUpload = async (fn, file) => {
    setError("");
    setProgress(0);
    setUploading(true);
    try {
      const res = await fn(uid, file, (pct) => setProgress(pct));
      await refreshUsage();
      return res;
    } catch (err) {
      setError(err?.message || "File upload failed.");
      throw err;
    } finally {
      setUploading(false);
    }
  };

  return {
    uploading,
    progress,
    error,
    usage,
    loadingUsage,
    isConfigured: firebaseStorageService.isConfigured(),
    refreshUsage,
    uploadProfilePhoto: (file) => runUpload(firebaseStorageService.uploadProfilePhoto.bind(firebaseStorageService), file),
    uploadResumeFile: (file) => runUpload(firebaseStorageService.uploadResumeFile.bind(firebaseStorageService), file),
    uploadAttachment: (file) => runUpload(firebaseStorageService.uploadAttachment.bind(firebaseStorageService), file),
    deleteFile: async (path) => {
      await firebaseStorageService.deleteFile(path);
      await refreshUsage();
    },
  };
}

export default useStorage;
