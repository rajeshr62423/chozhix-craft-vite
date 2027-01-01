import { createSlice } from "@reduxjs/toolkit";
import { v4 as uuidv4 } from "uuid";

const MAX_SNAPSHOTS = 60;
const MAX_EXPORTS = 50;

const versionsSlice = createSlice({
  name: "versions",
  initialState: {
    snapshots: [],
    exportHistory: [],
  },
  reducers: {
    addVersionSnapshot(state, action) {
      const {
        id,
        resume,
        versionName,
        versionDescription = "",
        snapshotType = "manual",
        atsScore = null,
      } = action.payload || {};
      if (!resume?.id) return;
      const now = new Date().toISOString();
      const snapshot = {
        id: id || uuidv4(),
        resumeId: resume.id,
        versionName: (versionName || `${resume.title} Snapshot`).trim().slice(0, 160),
        versionDescription: String(versionDescription || "").trim().slice(0, 500),
        snapshotType,
        templateId: resume.templateId || "ats-professional",
        atsScore: atsScore === null || atsScore === undefined ? null : Number(atsScore),
        resumeData: JSON.parse(JSON.stringify(resume)),
        createdAt: now,
        updatedAt: now,
      };
      state.snapshots.unshift(snapshot);
      if (state.snapshots.length > MAX_SNAPSHOTS) {
        state.snapshots = state.snapshots.slice(0, MAX_SNAPSHOTS);
      }
    },
    renameVersionSnapshot(state, action) {
      const { id, versionName, versionDescription } = action.payload || {};
      const item = state.snapshots.find((s) => s.id === id);
      if (!item) return;
      if (typeof versionName === "string" && versionName.trim()) {
        item.versionName = versionName.trim().slice(0, 160);
      }
      if (typeof versionDescription === "string") {
        item.versionDescription = versionDescription.trim().slice(0, 500);
      }
      item.updatedAt = new Date().toISOString();
    },
    deleteVersionSnapshot(state, action) {
      state.snapshots = state.snapshots.filter((s) => s.id !== action.payload);
    },
    importVersionSnapshots(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      if (!incoming.length) return;
      const byId = new Map();
      [...incoming, ...state.snapshots].forEach((snap) => {
        if (snap?.id && !byId.has(snap.id)) {
          byId.set(snap.id, snap);
        }
      });
      state.snapshots = [...byId.values()]
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
        .slice(0, MAX_SNAPSHOTS);
    },
    addExportRecord(state, action) {
      const {
        id,
        resumeId,
        versionId = "",
        resumeTitle,
        format,
        filename,
        pageSize = "A4",
        orientation = "portrait",
      } = action.payload || {};
      if (!resumeId || !format || !filename) return;
      const record = {
        id: id || uuidv4(),
        resumeId,
        versionId: versionId || "",
        resumeTitle: String(resumeTitle || "Resume").slice(0, 200),
        format: format === "DOCX" ? "DOCX" : "PDF",
        filename: String(filename).slice(0, 240),
        pageSize,
        orientation,
        exportedAt: new Date().toISOString(),
      };
      state.exportHistory.unshift(record);
      if (state.exportHistory.length > MAX_EXPORTS) {
        state.exportHistory = state.exportHistory.slice(0, MAX_EXPORTS);
      }
    },
    importExportHistory(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      if (!incoming.length) return;
      const byId = new Map();
      [...incoming, ...state.exportHistory].forEach((rec) => {
        if (rec?.id && !byId.has(rec.id)) {
          byId.set(rec.id, rec);
        }
      });
      state.exportHistory = [...byId.values()]
        .sort((a, b) => new Date(b.exportedAt || 0) - new Date(a.exportedAt || 0))
        .slice(0, MAX_EXPORTS);
    },
    clearExportHistory(state) {
      state.exportHistory = [];
    },
  },
});

export const {
  addVersionSnapshot,
  renameVersionSnapshot,
  deleteVersionSnapshot,
  importVersionSnapshots,
  addExportRecord,
  importExportHistory,
  clearExportHistory,
} = versionsSlice.actions;

export default versionsSlice.reducer;
