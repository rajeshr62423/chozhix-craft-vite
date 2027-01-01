import { firestoreService } from "./firestoreService";

/**
 * High-level resume version snapshot service backed by Cloud Firestore (chozhix-craft-db).
 */
export const versionService = {
  async fetchAll(uid) {
    if (!uid || !firestoreService.isConfigured()) return [];
    return firestoreService.fetchResumeVersions(uid);
  },

  async save(uid, snapshot) {
    if (!uid || !snapshot?.id || !firestoreService.isConfigured()) return null;
    return firestoreService.saveResumeVersion(uid, snapshot);
  },

  async remove(uid, versionId) {
    if (!uid || !versionId || !firestoreService.isConfigured()) return;
    await firestoreService.deleteResumeVersion(uid, versionId);
  },
};
