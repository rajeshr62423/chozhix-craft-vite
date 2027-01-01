import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { execute, field } from "firebase/firestore/pipelines";
import { db, isFirebaseConfigured } from "../config/firebase";

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    const err = new Error("Firestore is not configured yet.");
    err.code = "firestore/not-configured";
    throw err;
  }
  return db;
}

export const firestoreService = {
  isConfigured() {
    return isFirebaseConfigured;
  },

  // User profile & preferences
  async saveUserProfile(uid, profile) {
    if (!uid || !isFirebaseConfigured || !db) return;
    const ref = doc(db, "users", uid);
    await setDoc(
      ref,
      {
        ...profile,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  },

  async getUserProfile(uid) {
    if (!uid || !isFirebaseConfigured || !db) return null;
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },

  // Resumes CRUD (Firestore Enterprise Pipeline for list/sort queries)
  async fetchResumes(uid) {
    const firestore = requireDb();
    const colRef = collection(firestore, "users", uid, "resumes");
    const pipeline = firestore
      .pipeline()
      .collection(colRef)
      .sort(field("updatedAt").descending());
    const snapshot = await execute(pipeline);
    return snapshot.results.map((result) => ({ ...result.data(), id: result.id }));
  },

  async saveResume(uid, resume) {
    if (!uid || !resume?.id) return;
    const firestore = requireDb();
    const ref = doc(firestore, "users", uid, "resumes", resume.id);
    const payload = {
      ...resume,
      updatedAt: resume.updatedAt || new Date().toISOString(),
      createdAt: resume.createdAt || new Date().toISOString(),
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },

  async deleteResume(uid, resumeId) {
    if (!uid || !resumeId) return;
    const firestore = requireDb();
    await deleteDoc(doc(firestore, "users", uid, "resumes", resumeId));
  },

  async syncLocalResumesToCloud(uid, resumes = []) {
    if (!uid || !resumes.length) return;
    const firestore = requireDb();
    const batch = writeBatch(firestore);
    resumes.forEach((resume) => {
      if (!resume?.id) return;
      const ref = doc(firestore, "users", uid, "resumes", resume.id);
      batch.set(ref, { ...resume, updatedAt: resume.updatedAt || new Date().toISOString() }, { merge: true });
    });
    await batch.commit();
  },

  // Cover Letters CRUD (Firestore Enterprise Pipeline for list/sort queries)
  async fetchCoverLetters(uid) {
    const firestore = requireDb();
    const colRef = collection(firestore, "users", uid, "coverLetters");
    const pipeline = firestore
      .pipeline()
      .collection(colRef)
      .sort(field("updatedAt").descending());
    const snapshot = await execute(pipeline);
    return snapshot.results.map((result) => ({ ...result.data(), id: result.id }));
  },

  async saveCoverLetter(uid, letter) {
    if (!uid || !letter?.id) return;
    const firestore = requireDb();
    const ref = doc(firestore, "users", uid, "coverLetters", letter.id);
    const payload = {
      ...letter,
      updatedAt: letter.updatedAt || new Date().toISOString(),
      createdAt: letter.createdAt || new Date().toISOString(),
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },

  async deleteCoverLetter(uid, letterId) {
    if (!uid || !letterId) return;
    const firestore = requireDb();
    await deleteDoc(doc(firestore, "users", uid, "coverLetters", letterId));
  },

  // ATS Evaluations CRUD (Firestore Enterprise Pipeline for list/sort queries)
  async fetchAtsEvaluations(uid) {
    const firestore = requireDb();
    const colRef = collection(firestore, "users", uid, "atsEvaluations");
    const pipeline = firestore
      .pipeline()
      .collection(colRef)
      .sort(field("updatedAt").descending());
    const snapshot = await execute(pipeline);
    return snapshot.results
      .map((result) => {
        const data = result.data();
        try {
          return JSON.parse(data.reportJson);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  },

  async saveAtsEvaluation(uid, report) {
    if (!uid || !report?.id) return;
    const firestore = requireDb();
    const ref = doc(firestore, "users", uid, "atsEvaluations", report.id);
    const serialized = JSON.stringify(report);
    if (serialized.length > 249000) {
      throw new Error("Evaluation report exceeds storage size limit.");
    }
    const normalizedSource =
      report.sourceType === "saved" ? "saved" : report.sourceType === "paste" ? "paste" : "file";
    const nowIso = report.evaluatedAt || new Date().toISOString();
    const payload = {
      id: report.id,
      resumeTitle: String(report.resumeTitle || "Resume").slice(0, 200),
      sourceType: normalizedSource,
      targetRole: String(report.targetRole || "").slice(0, 160),
      hasJobDescription: Boolean(report.hasJobDescription),
      overallScore: Number(report.overallScore || 0),
      presentationScore: Number(report.presentationScore || 0),
      jobMatchScore: report.jobMatchScore === null || report.jobMatchScore === undefined
        ? null
        : Number(report.jobMatchScore),
      shortlistStatus: String(report.shortlistStatus || "Requires improvement").slice(0, 100),
      mode: report.mode === "ai-backend" ? "ai-backend" : "local-expert",
      reportJson: serialized,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },

  async deleteAtsEvaluation(uid, evaluationId) {
    if (!uid || !evaluationId) return;
    const firestore = requireDb();
    await deleteDoc(doc(firestore, "users", uid, "atsEvaluations", evaluationId));
  },

  // Resume Versions (Snapshots) CRUD — Firestore Enterprise Pipelines
  async fetchResumeVersions(uid) {
    const firestore = requireDb();
    const colRef = collection(firestore, "users", uid, "resumeVersions");
    const pipeline = firestore
      .pipeline()
      .collection(colRef)
      .sort(field("updatedAt").descending());
    const snapshot = await execute(pipeline);
    return snapshot.results
      .map((result) => {
        const data = result.data();
        try {
          return {
            id: result.id,
            resumeId: data.resumeId,
            versionName: data.versionName,
            versionDescription: data.versionDescription || "",
            snapshotType: data.snapshotType || "manual",
            templateId: data.templateId,
            atsScore: data.atsScore ?? null,
            resumeData: JSON.parse(data.resumeJson),
            createdAt: data.createdAt || data.updatedAt,
            updatedAt: data.updatedAt,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  },

  async saveResumeVersion(uid, snapshot) {
    if (!uid || !snapshot?.id || !snapshot?.resumeData) return;
    const firestore = requireDb();
    const ref = doc(firestore, "users", uid, "resumeVersions", snapshot.id);
    const resumeJson = JSON.stringify(snapshot.resumeData);
    if (resumeJson.length > 399000) {
      throw new Error("Resume snapshot exceeds cloud size limit.");
    }
    const nowIso = snapshot.updatedAt || new Date().toISOString();
    const allowedTypes = ["manual", "auto-backup", "restore-backup"];
    const payload = {
      id: snapshot.id,
      resumeId: String(snapshot.resumeId).slice(0, 128),
      versionName: String(snapshot.versionName || "Snapshot").slice(0, 160),
      versionDescription: String(snapshot.versionDescription || "").slice(0, 500),
      snapshotType: allowedTypes.includes(snapshot.snapshotType) ? snapshot.snapshotType : "manual",
      templateId: String(snapshot.templateId || "ats-professional").slice(0, 80),
      atsScore: snapshot.atsScore === null || snapshot.atsScore === undefined ? null : Number(snapshot.atsScore),
      resumeJson,
      createdAt: snapshot.createdAt || nowIso,
      updatedAt: nowIso,
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },

  async deleteResumeVersion(uid, versionId) {
    if (!uid || !versionId) return;
    const firestore = requireDb();
    await deleteDoc(doc(firestore, "users", uid, "resumeVersions", versionId));
  },

  // Export History CRUD — Firestore Enterprise Pipelines
  async fetchExportHistory(uid) {
    const firestore = requireDb();
    const colRef = collection(firestore, "users", uid, "exportHistory");
    const pipeline = firestore
      .pipeline()
      .collection(colRef)
      .sort(field("exportedAt").descending());
    const snapshot = await execute(pipeline);
    return snapshot.results.map((result) => ({ ...result.data(), id: result.id }));
  },

  async saveExportRecord(uid, record) {
    if (!uid || !record?.id) return;
    const firestore = requireDb();
    const ref = doc(firestore, "users", uid, "exportHistory", record.id);
    const validSizes = ["A4", "LETTER", "LEGAL"];
    const payload = {
      id: record.id,
      resumeId: String(record.resumeId).slice(0, 128),
      versionId: String(record.versionId || "").slice(0, 128),
      resumeTitle: String(record.resumeTitle || "Resume").slice(0, 200),
      format: record.format === "DOCX" ? "DOCX" : "PDF",
      filename: String(record.filename || "Resume.pdf").slice(0, 240),
      pageSize: validSizes.includes(record.pageSize) ? record.pageSize : "A4",
      orientation: record.orientation === "landscape" ? "landscape" : "portrait",
      exportedAt: record.exportedAt || new Date().toISOString(),
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },

  // User Preferences Document (/users/{uid}/preferences/settings)
  async getUserPreferences(uid) {
    if (!uid || !isFirebaseConfigured || !db) return null;
    const ref = doc(db, "users", uid, "preferences", "settings");
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },

  async saveUserPreferences(uid, settings = {}) {
    if (!uid || !isFirebaseConfigured || !db) return;
    const ref = doc(db, "users", uid, "preferences", "settings");
    const validSizes = ["A4", "LETTER", "LEGAL"];
    const payload = {
      theme: ["light", "dark", "system"].includes(settings.theme) ? settings.theme : "light",
      defaultPageSize: validSizes.includes(settings.defaultPageSize) ? settings.defaultPageSize : "A4",
      defaultTemplateId: String(settings.defaultTemplateId || "modern-two-column").slice(0, 80),
      autoSaveEnabled: Boolean(settings.autoSaveEnabled),
      autoSaveIntervalSec: Math.min(60, Math.max(2, Number(settings.autoSaveIntervalSec || 3))),
      showTips: settings.showTips !== false,
      aiEndpoint: String(settings.aiEndpoint || "/ai/assist").slice(0, 200),
      apiBaseUrl: String(settings.apiBaseUrl || "").slice(0, 300),
      userName: String(settings.userName || "").slice(0, 120),
      userEmail: String(settings.userEmail || "").slice(0, 254),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, payload, { merge: true });
    return payload;
  },
};
