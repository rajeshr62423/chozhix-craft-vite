import React, { useState } from "react";
import { useFormik } from "formik";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Download,
  Upload,
  RotateCcw,
  Cloud,
  RefreshCw,
  LogOut,
  LogIn,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Camera,
  Database,
} from "lucide-react";
import { Input } from "../components/forms/Input";
import { Select } from "../components/forms/Select";
import { Checkbox } from "../components/forms/Checkbox";
import { FormActions } from "../components/forms/FormActions";
import { Badge, UserAvatar } from "../components/common/UIPrimitives";
import { settingsSchema } from "../validations/resumeSchemas";
import { resetSettings, updateSettings } from "../features/settings/settingsSlice";
import { importResumes } from "../features/resume/resumeSlice";
import { setAuthUser } from "../features/auth/authSlice";
import { RESUME_TEMPLATES } from "../constants";
import { ConfirmDialog } from "../components/dialogs/Modal";
import { useToast } from "../components/common/ToastProvider";
import { useAuth } from "../hooks/useAuth";
import { useCloudSync } from "../hooks/useCloudSync";
import { useStorage } from "../hooks/useStorage";
import { formatStorageBytes } from "../firebase/storage";
import { authService } from "../services/authService";
import { firestoreService } from "../services/firestoreService";

export function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const settings = useSelector((state) => state.settings);
  const resumes = useSelector((state) => state.resume.resumes);
  const { user, isAuthenticated, logout } = useAuth();
  const { status: syncStatus, lastSyncedAt, lastSummary, error: syncError, localCounts, syncNow } = useCloudSync();
  const {
    uploading,
    progress,
    error: storageError,
    usage,
    loadingUsage,
    refreshUsage,
    uploadProfilePhoto,
  } = useStorage();

  const [resetOpen, setResetOpen] = useState(false);

  const form = useFormik({
    enableReinitialize: true,
    initialValues: {
      userName: settings.userName || "",
      userEmail: settings.userEmail || "",
      defaultPageSize: settings.defaultPageSize || "A4",
      defaultTemplateId: settings.defaultTemplateId || "ats-professional",
      autoSaveEnabled: Boolean(settings.autoSaveEnabled),
      autoSaveIntervalSec: settings.autoSaveIntervalSec || 3,
      apiBaseUrl: settings.apiBaseUrl || "",
      aiEndpoint: settings.aiEndpoint || "/ai/assist",
    },
    validationSchema: settingsSchema,
    onSubmit: async (values) => {
      const updated = { ...values, updatedAt: new Date().toISOString() };
      dispatch(updateSettings(updated));
      if (user?.uid && firestoreService.isConfigured()) {
        try {
          await firestoreService.saveUserPreferences(user.uid, updated);
          showToast({ message: "Preferences saved & synced to Cloud Firestore", type: "success" });
        } catch {
          showToast({ message: "Saved locally (cloud sync pending retry)", type: "info" });
        }
      } else {
        showToast({ message: "Preferences saved locally", type: "success" });
      }
    },
  });

  const handleManualSync = async () => {
    const res = await syncNow();
    if (!res) {
      showToast({ message: syncError || "Cloud sync could not complete", type: "error" });
      return;
    }
    const uploadedTotal =
      res.uploaded.resumes + res.uploaded.coverLetters + res.uploaded.versions + res.uploaded.evaluations;
    showToast({
      message: `Cloud sync complete (${uploadedTotal} uploaded, ${res.pulled.resumes.length} pulled)`,
      type: "success",
    });
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const uploaded = await uploadProfilePhoto(file);
      const updatedUser = await authService.updateAuthProfilePhoto(uploaded.url);
      dispatch(setAuthUser(updatedUser));
      if (user?.uid && firestoreService.isConfigured()) {
        await firestoreService.saveUserProfile(user.uid, { photoURL: uploaded.url }).catch(() => {});
      }
      showToast({ message: "Profile photo uploaded to Cloud Storage", type: "success" });
    } catch (err) {
      showToast({ message: err?.message || "Failed to upload profile photo", type: "error" });
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), version: 1, resumes }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chozhix-craft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: "Exported backup JSON", type: "success" });
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const list = Array.isArray(parsed) ? parsed : parsed.resumes;
        if (!Array.isArray(list)) {
          showToast({ message: "Invalid backup file format.", type: "error" });
          return;
        }
        dispatch(importResumes(list));
        showToast({ message: `Imported ${list.length} resume(s)`, type: "success" });
      } catch {
        showToast({ message: "Could not parse JSON backup file.", type: "error" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const syncBadgeVariant =
    syncStatus === "synced"
      ? "green"
      : syncStatus === "syncing"
        ? "neutral"
        : syncStatus === "error"
          ? "red"
          : "neutral";

  const syncLabel = !isAuthenticated
    ? "Local Only (Signed Out)"
    : syncStatus === "syncing"
      ? "Synchronizing..."
      : syncStatus === "synced"
        ? "Synced to Cloud"
        : syncStatus === "error"
          ? "Sync Error"
          : syncStatus === "offline"
            ? "Offline"
            : "Ready to Sync";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#090909]">Settings</h1>
        <p className="mt-1 text-sm text-[#888888]">
          Manage your connected Firebase account, Google Cloud synchronization, storage usage, and workspace preferences.
        </p>
      </div>

      {/* Account, Cloud Sync & Storage Status */}
      <div className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0F2] pb-3">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[#090909]" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-[#090909]">Cloud Account &amp; Synchronization</h2>
          </div>
          <Badge variant={syncBadgeVariant}>
            {syncStatus === "synced" && <CheckCircle2 className="h-3 w-3" />}
            {syncStatus === "syncing" && <Loader2 className="h-3 w-3 animate-spin" />}
            {syncStatus === "error" && <AlertCircle className="h-3 w-3" />}
            {syncLabel}
          </Badge>
        </div>

        {isAuthenticated ? (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  src={user?.photoURL}
                  name={user?.displayName || settings.userName}
                  email={user?.email}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-[#090909]">
                    {user?.displayName || "Account User"}
                  </p>
                  <p className="truncate text-[12px] text-[#888888]">{user?.email}</p>
                  <p className="mt-0.5 text-[11px] text-[#BCBCBC]">
                    Provider: {user?.providerId === "google.com" ? "Google Sign-In" : "Email / Password"} · DB: chozhix-craft-db
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-secondary relative cursor-pointer overflow-hidden text-xs">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                  <span>{uploading ? `Uploading ${progress}%` : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploading}
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate("/login");
                  }}
                  className="btn-secondary text-xs text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {uploading && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0F0F2]">
                <div className="h-full bg-[#090909] transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            )}

            {storageError && (
              <p className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12px] text-[#991b1b]">
                {storageError}
              </p>
            )}

            {/* Cloud Stats Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#888888]">
                  <Database className="h-3.5 w-3.5" />
                  Local Workspace Data
                </div>
                <p className="mt-1 text-[13px] font-bold text-[#090909]">
                  {localCounts.resumes} resume(s) · {localCounts.versions} snapshot(s)
                </p>
                <p className="text-[11px] text-[#888888]">
                  {localCounts.coverLetters} cover letter(s) · {localCounts.evaluations} ATS report(s)
                </p>
              </div>

              <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#888888]">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5" />
                    Cloud Storage Usage
                  </span>
                  <button
                    type="button"
                    onClick={refreshUsage}
                    disabled={loadingUsage}
                    className="text-[#090909] hover:underline"
                    aria-label="Refresh storage usage"
                  >
                    {loadingUsage ? "..." : "Refresh"}
                  </button>
                </div>
                <p className="mt-1 text-[13px] font-bold text-[#090909]">
                  {formatStorageBytes(usage.totalBytes)}
                </p>
                <p className="text-[11px] text-[#888888]">{usage.fileCount} file(s) stored</p>
              </div>

              <div className="rounded-[8px] border border-[#E5E5E5] bg-[#FBFBFB] p-3">
                <p className="text-[11px] font-medium text-[#888888]">Last Sync</p>
                <p className="mt-1 text-[13px] font-bold text-[#090909]">
                  {lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString() : "Not synced yet"}
                </p>
                <p className="text-[11px] text-[#888888]">
                  {lastSyncedAt ? new Date(lastSyncedAt).toLocaleDateString() : "Click Sync Now"}
                </p>
              </div>
            </div>

            {syncError && (
              <div className="rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12px] text-[#991b1b]">
                {syncError}
              </div>
            )}

            {lastSummary && (
              <div className="rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-[11px] text-[#166534]">
                Last migration/sync completed — Uploaded: {lastSummary.uploaded.resumes} resume(s), {lastSummary.uploaded.versions} version(s), {lastSummary.uploaded.coverLetters} cover letter(s), {lastSummary.uploaded.evaluations} ATS report(s). Original local browser data is preserved.
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={syncStatus === "syncing"}
                onClick={handleManualSync}
                className="btn-primary text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === "syncing" ? "animate-spin" : ""}`} />
                {syncStatus === "syncing" ? "Syncing..." : "Sync & Migrate Local Data to Cloud"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-dashed border-[#C5C5C5] bg-[#FBFBFB] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[13px] font-semibold text-[#090909]">Sign in to enable Cloud Sync &amp; Storage</p>
              <p className="mt-0.5 text-[12px] text-[#888888]">
                Your {localCounts.resumes} local resume(s) and preferences stay safe on this device and can be migrated securely once you sign in.
              </p>
            </div>
            <button type="button" onClick={() => navigate("/login")} className="btn-primary shrink-0 text-xs">
              <LogIn className="h-3.5 w-3.5" />
              Sign In / Register
            </button>
          </div>
        )}
      </div>

      <form onSubmit={form.handleSubmit} className="space-y-5" noValidate>
        <div className="panel space-y-4 p-5">
          <h2 className="text-sm font-semibold text-[#090909]">Profile</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Display Name"
              name="userName"
              value={form.values.userName}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              error={form.touched.userName && form.errors.userName}
              required
            />
            <Input
              label="Email"
              name="userEmail"
              type="email"
              value={form.values.userEmail}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              error={form.touched.userEmail && form.errors.userEmail}
              required
            />
          </div>
        </div>

        <div className="panel space-y-4 p-5">
          <h2 className="text-sm font-semibold text-[#090909]">Document &amp; Editor Defaults</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Default Page Size"
              name="defaultPageSize"
              value={form.values.defaultPageSize}
              onChange={form.handleChange}
              options={[
                { value: "A4", label: "A4 (210 × 297 mm)" },
                { value: "LETTER", label: "US Letter (8.5 × 11 in)" },
                { value: "LEGAL", label: "US Legal (8.5 × 14 in)" },
              ]}
            />
            <Select
              label="Default Template"
              name="defaultTemplateId"
              value={form.values.defaultTemplateId}
              onChange={form.handleChange}
              options={RESUME_TEMPLATES.map((t) => ({ value: t.id, label: t.name }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-center">
            <Checkbox
              label="Enable automatic saving"
              name="autoSaveEnabled"
              checked={form.values.autoSaveEnabled}
              onChange={form.handleChange}
              description="Persist edits locally and sync to Firestore when signed in."
            />
            <Input
              label="Autosave Delay (seconds)"
              name="autoSaveIntervalSec"
              type="number"
              min={2}
              max={60}
              value={form.values.autoSaveIntervalSec}
              onChange={form.handleChange}
              disabled={!form.values.autoSaveEnabled}
              error={form.touched.autoSaveIntervalSec && form.errors.autoSaveIntervalSec}
            />
          </div>
        </div>

        <div className="panel px-5 py-3">
          <FormActions submitLabel="Save Preferences" />
        </div>
      </form>

      {/* Data Backup */}
      <div className="panel space-y-4 p-5">
        <div>
          <h2 className="text-sm font-semibold text-[#090909]">Data Management &amp; Backup</h2>
          <p className="mt-0.5 text-xs text-[#888888]">Export your standardized resume JSON data for backup or migration.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportJson} className="btn-secondary">
            <Download className="h-4 w-4" />
            Export Resumes JSON ({resumes.length})
          </button>
          <label className="btn-secondary relative cursor-pointer overflow-hidden">
            <Upload className="h-4 w-4" />
            <span>Import JSON Backup</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
          </label>
          <button type="button" onClick={() => setResetOpen(true)} className="btn-secondary text-[#991b1b] hover:bg-[#fef2f2]">
            <RotateCcw className="h-4 w-4" />
            Reset Preferences
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset preferences?"
        message="This restores default page size, template, and API settings. Your saved resumes will not be deleted."
        confirmLabel="Reset"
        onConfirm={() => {
          dispatch(resetSettings());
          showToast({ message: "Preferences reset to defaults", type: "info" });
        }}
      />
    </div>
  );
}

export default SettingsPage;
