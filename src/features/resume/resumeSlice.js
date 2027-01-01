import { createSlice } from "@reduxjs/toolkit";
import { v4 as uuidv4 } from "uuid";
import { createEmptyResume, createSampleResume, createCompactSampleResume } from "../../constants/defaultData";
import { getTemplateMeta } from "../../utils/resumeHelpers";
import { fetchResumes, createResumeAsync, saveResumeAsync, deleteResumeAsync } from "./resumeThunks";

const initialPrimary = createSampleResume();
const initialCompact = createCompactSampleResume();

const MAX_HISTORY = 25;

function logActivity(state, action, resumeTitle, resumeId) {
  state.activities.unshift({
    id: uuidv4(),
    action,
    resumeTitle,
    resumeId,
    timestamp: new Date().toISOString(),
  });
  if (state.activities.length > 20) {
    state.activities = state.activities.slice(0, 20);
  }
}

function pushUndoSnapshot(state, resume) {
  if (!resume) return;
  const snapshot = JSON.parse(JSON.stringify(resume));
  state.history.past.push(snapshot);
  if (state.history.past.length > MAX_HISTORY) {
    state.history.past.shift();
  }
  state.history.future = [];
}

function findResumeIndex(state, id) {
  return state.resumes.findIndex((r) => r.id === id);
}

const initialState = {
  resumes: [initialPrimary, initialCompact],
  activeResumeId: initialPrimary.id,
  activities: [
    {
      id: uuidv4(),
      action: "Edited resume",
      resumeTitle: initialPrimary.title,
      resumeId: initialPrimary.id,
      timestamp: new Date().toISOString(),
    },
    {
      id: uuidv4(),
      action: "Created resume",
      resumeTitle: initialCompact.title,
      resumeId: initialCompact.id,
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
  history: {
    past: [],
    future: [],
  },
  dirty: false,
  saveStatus: "saved", // 'idle' | 'saving' | 'saved' | 'error'
  lastSavedAt: new Date().toISOString(),
  loading: false,
  error: null,
  searchQuery: "",
  sortBy: "updatedAt",
  filterTemplate: "all",
};

const resumeSlice = createSlice({
  name: "resume",
  initialState,
  reducers: {
    setActiveResume(state, action) {
      if (state.activeResumeId !== action.payload) {
        state.activeResumeId = action.payload;
        state.history = { past: [], future: [] };
        state.dirty = false;
        state.saveStatus = "saved";
      }
    },
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },
    setSortBy(state, action) {
      state.sortBy = action.payload;
    },
    setFilterTemplate(state, action) {
      state.filterTemplate = action.payload;
    },
    createResume(state, action) {
      const { id, title, targetRole, templateId, startWithSample, pageSize } = action.payload || {};
      const template = getTemplateMeta(templateId);
      const base = startWithSample ? createSampleResume() : createEmptyResume();
      const newResume = {
        ...base,
        id: id || uuidv4(),
        title: title?.trim() || "Untitled Resume",
        targetRole: targetRole?.trim() || base.targetRole || "",
        templateId: template.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        customization: {
          ...base.customization,
          fontFamily: template.recommendedFont,
          accentColor: template.defaultAccent,
          headingColor: template.defaultHeading,
          dividerColor: template.defaultDivider,
          layoutMode: "auto",
          pageSize: pageSize || base.customization.pageSize || "A4",
        },
      };
      state.resumes.unshift(newResume);
      state.activeResumeId = newResume.id;
      state.history = { past: [], future: [] };
      state.dirty = false;
      state.saveStatus = "saved";
      state.lastSavedAt = newResume.updatedAt;
      logActivity(state, "Created resume", newResume.title, newResume.id);
    },
    duplicateResume(state, action) {
      const source = state.resumes.find((r) => r.id === action.payload);
      if (!source) return;
      const copy = JSON.parse(JSON.stringify(source));
      copy.id = uuidv4();
      copy.title = `${source.title} (Copy)`;
      copy.createdAt = new Date().toISOString();
      copy.updatedAt = new Date().toISOString();
      state.resumes.unshift(copy);
      logActivity(state, "Duplicated resume", copy.title, copy.id);
    },
    createVersionFromResume(state, action) {
      const { sourceId, id, title, targetRole, templateId, versionDescription, status = "active" } = action.payload || {};
      const source = state.resumes.find((r) => r.id === sourceId);
      if (!source) return;
      const copy = JSON.parse(JSON.stringify(source));
      const now = new Date().toISOString();
      copy.id = id || uuidv4();
      copy.title = title?.trim() || `${source.title} (Version)`;
      copy.targetRole = targetRole !== undefined ? targetRole.trim() : source.targetRole || "";
      copy.status = status;
      copy.parentResumeId = source.parentResumeId || source.id;
      copy.versionDescription = (versionDescription || "").trim();
      if (templateId) {
        const tpl = getTemplateMeta(templateId);
        copy.templateId = tpl.id;
        copy.customization = {
          ...copy.customization,
          fontFamily: tpl.recommendedFont,
          accentColor: tpl.defaultAccent,
          headingColor: tpl.defaultHeading,
          dividerColor: tpl.defaultDivider,
        };
      }
      copy.createdAt = now;
      copy.updatedAt = now;
      state.resumes.unshift(copy);
      state.activeResumeId = copy.id;
      logActivity(state, "Created version", copy.title, copy.id);
    },
    restoreResumeFromSnapshot(state, action) {
      const { targetResumeId, snapshotData, versionName } = action.payload || {};
      const idx = findResumeIndex(state, targetResumeId);
      if (idx === -1 || !snapshotData) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      const restored = JSON.parse(JSON.stringify(snapshotData));
      restored.id = targetResumeId;
      restored.createdAt = state.resumes[idx].createdAt || restored.createdAt;
      restored.updatedAt = new Date().toISOString();
      state.resumes[idx] = restored;
      state.dirty = true;
      state.saveStatus = "idle";
      state.lastSavedAt = restored.updatedAt;
      logActivity(state, `Restored snapshot "${versionName || "Previous Version"}"`, restored.title, targetResumeId);
    },
    renameResume(state, action) {
      const { id, title } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1 || !title?.trim()) return;
      state.resumes[idx].title = title.trim();
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.lastSavedAt = state.resumes[idx].updatedAt;
      logActivity(state, "Renamed resume", state.resumes[idx].title, id);
    },
    deleteResume(state, action) {
      const idx = findResumeIndex(state, action.payload);
      if (idx === -1) return;
      const removed = state.resumes[idx];
      state.resumes.splice(idx, 1);
      if (state.activeResumeId === action.payload) {
        state.activeResumeId = state.resumes[0]?.id || null;
        state.history = { past: [], future: [] };
      }
      logActivity(state, "Deleted resume", removed.title, removed.id);
    },
    updateResumeTemplate(state, action) {
      const { id, templateId, applyTemplateDefaults = true } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      const template = getTemplateMeta(templateId);
      state.resumes[idx].templateId = template.id;
      if (applyTemplateDefaults) {
        state.resumes[idx].customization = {
          ...state.resumes[idx].customization,
          fontFamily: template.recommendedFont,
          accentColor: template.defaultAccent,
          headingColor: template.defaultHeading,
          dividerColor: template.defaultDivider,
          layoutMode: "auto",
        };
      }
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
      logActivity(state, `Switched template to ${template.name}`, state.resumes[idx].title, id);
    },
    updatePersonalInfo(state, action) {
      const { id, personal } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      state.resumes[idx].personal = { ...state.resumes[idx].personal, ...personal };
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    updateSummary(state, action) {
      const { id, summary } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      state.resumes[idx].summary = summary;
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    updateSectionItems(state, action) {
      const { id, sectionType, sectionId, items, title } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      if (sectionType === "custom" && sectionId) {
        if (!state.resumes[idx].customSections) {
          state.resumes[idx].customSections = {};
        }
        state.resumes[idx].customSections[sectionId] = items;
        if (title) {
          const sec = state.resumes[idx].sectionOrder.find((s) => s.id === sectionId);
          if (sec) sec.title = title;
        }
      } else {
        state.resumes[idx][sectionType] = items;
      }
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    reorderSections(state, action) {
      const { id, sectionOrder } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      state.resumes[idx].sectionOrder = sectionOrder;
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    toggleSectionVisibility(state, action) {
      const { id, sectionId } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      const sec = state.resumes[idx].sectionOrder.find((s) => s.id === sectionId);
      if (sec) {
        sec.visible = !sec.visible;
        state.resumes[idx].updatedAt = new Date().toISOString();
        state.dirty = true;
        state.saveStatus = "idle";
      }
    },
    addSection(state, action) {
      const { id, type, title } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      const newSectionId = uuidv4();
      if (type !== "custom") {
        const existing = state.resumes[idx].sectionOrder.find((s) => s.type === type);
        if (existing) {
          existing.visible = true;
          state.resumes[idx].updatedAt = new Date().toISOString();
          state.dirty = true;
          state.saveStatus = "idle";
          return;
        }
      }
      state.resumes[idx].sectionOrder.push({
        id: newSectionId,
        type,
        title: title?.trim() || "Custom Section",
        visible: true,
      });
      if (type === "custom") {
        if (!state.resumes[idx].customSections) {
          state.resumes[idx].customSections = {};
        }
        state.resumes[idx].customSections[newSectionId] = [];
      }
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    removeSection(state, action) {
      const { id, sectionId } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      const target = state.resumes[idx].sectionOrder.find((s) => s.id === sectionId);
      state.resumes[idx].sectionOrder = state.resumes[idx].sectionOrder.filter((s) => s.id !== sectionId);
      if (target?.type === "custom" && state.resumes[idx].customSections?.[sectionId]) {
        delete state.resumes[idx].customSections[sectionId];
      }
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    updateCustomization(state, action) {
      const { id, changes } = action.payload;
      const idx = findResumeIndex(state, id);
      if (idx === -1) return;
      pushUndoSnapshot(state, state.resumes[idx]);
      state.resumes[idx].customization = {
        ...state.resumes[idx].customization,
        ...changes,
      };
      state.resumes[idx].updatedAt = new Date().toISOString();
      state.dirty = true;
      state.saveStatus = "idle";
    },
    undo(state, action) {
      const id = action.payload || state.activeResumeId;
      const idx = findResumeIndex(state, id);
      if (idx === -1 || state.history.past.length === 0) return;
      const currentSnapshot = JSON.parse(JSON.stringify(state.resumes[idx]));
      const previous = state.history.past.pop();
      state.history.future.push(currentSnapshot);
      state.resumes[idx] = { ...previous, updatedAt: new Date().toISOString() };
      state.dirty = true;
      state.saveStatus = "idle";
    },
    redo(state, action) {
      const id = action.payload || state.activeResumeId;
      const idx = findResumeIndex(state, id);
      if (idx === -1 || state.history.future.length === 0) return;
      const currentSnapshot = JSON.parse(JSON.stringify(state.resumes[idx]));
      const next = state.history.future.pop();
      state.history.past.push(currentSnapshot);
      state.resumes[idx] = { ...next, updatedAt: new Date().toISOString() };
      state.dirty = true;
      state.saveStatus = "idle";
    },
    markSaved(state, action) {
      const now = new Date().toISOString();
      state.dirty = false;
      state.saveStatus = "saved";
      state.lastSavedAt = now;
      if (action.payload?.log && action.payload?.resume) {
        logActivity(state, "Saved resume", action.payload.resume.title, action.payload.resume.id);
      }
    },
    importResumes(state, action) {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      incoming.forEach((item) => {
        if (!item?.id) return;
        const existingIdx = findResumeIndex(state, item.id);
        if (existingIdx >= 0) {
          state.resumes[existingIdx] = item;
        } else {
          state.resumes.unshift(item);
        }
      });
      if (!state.activeResumeId && state.resumes[0]) {
        state.activeResumeId = state.resumes[0].id;
      }
    },
    resetError(state) {
      state.error = null;
    },
    recordExportActivity(state, action) {
      const { id, title, format = "PDF" } = action.payload || {};
      if (title) {
        logActivity(state, `Exported ${format}`, title, id);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchResumes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResumes.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload?.source === "api" && Array.isArray(action.payload.data)) {
          state.resumes = action.payload.data;
        }
      })
      .addCase(fetchResumes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createResumeAsync.fulfilled, (state, action) => {
        const exists = state.resumes.some((r) => r.id === action.payload?.id);
        if (!exists && action.payload) {
          state.resumes.unshift(action.payload);
        }
      })
      .addCase(saveResumeAsync.pending, (state) => {
        state.saveStatus = "saving";
        state.error = null;
      })
      .addCase(saveResumeAsync.fulfilled, (state, action) => {
        const idx = findResumeIndex(state, action.payload.id);
        if (idx !== -1) {
          state.resumes[idx].updatedAt = action.payload.updatedAt;
        }
        state.dirty = false;
        state.saveStatus = "saved";
        state.lastSavedAt = action.payload.updatedAt;
      })
      .addCase(saveResumeAsync.rejected, (state, action) => {
        state.saveStatus = "error";
        state.error = action.payload;
      })
      .addCase(deleteResumeAsync.fulfilled, (state, action) => {
        state.resumes = state.resumes.filter((r) => r.id !== action.payload);
      });
  },
});

export const {
  setActiveResume,
  setSearchQuery,
  setSortBy,
  setFilterTemplate,
  createResume,
  duplicateResume,
  createVersionFromResume,
  restoreResumeFromSnapshot,
  renameResume,
  deleteResume,
  updateResumeTemplate,
  updatePersonalInfo,
  updateSummary,
  updateSectionItems,
  reorderSections,
  toggleSectionVisibility,
  addSection,
  removeSection,
  updateCustomization,
  undo,
  redo,
  markSaved,
  importResumes,
  resetError,
  recordExportActivity,
} = resumeSlice.actions;

export default resumeSlice.reducer;
