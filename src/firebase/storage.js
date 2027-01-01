import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
  getMetadata,
} from "firebase/storage";
import { storage, isFirebaseConfigured } from "./config";

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "application/json",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];

function requireStorage() {
  if (!isFirebaseConfigured || !storage) {
    const err = new Error("Firebase Storage is not configured yet.");
    err.code = "storage/not-configured";
    throw err;
  }
  return storage;
}

function sanitizeFileName(name = "file") {
  return String(name)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
}

function validateFile(file, { allowedTypes, maxBytes, label }) {
  if (!file) throw new Error(`Please select a ${label} to upload.`);
  if (file.size === 0) throw new Error("Selected file is empty.");
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`${label} exceeds the ${mb} MB size limit.`);
  }
  if (file.type && !allowedTypes.includes(file.type)) {
    throw new Error(`Unsupported ${label} format (${file.type}).`);
  }
}

function uploadWithProgress(storagePath, file, onProgress) {
  const fbStorage = requireStorage();
  const storageRef = ref(fbStorage, storagePath);
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || "application/octet-stream",
    });

    task.on(
      "state_changed",
      (snapshot) => {
        const pct = snapshot.totalBytes > 0
          ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          : 0;
        onProgress?.(pct);
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            url,
            path: storagePath,
            name: file.name,
            size: file.size,
            contentType: file.type || "application/octet-stream",
          });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export const firebaseStorageService = {
  isConfigured() {
    return Boolean(isFirebaseConfigured && storage);
  },

  async uploadProfilePhoto(uid, file, onProgress) {
    if (!uid) throw new Error("Sign in to upload a profile photo.");
    validateFile(file, {
      allowedTypes: ALLOWED_IMAGE_TYPES,
      maxBytes: MAX_PROFILE_PHOTO_BYTES,
      label: "Profile photo",
    });
    const safeName = `${Date.now()}_${sanitizeFileName(file.name)}`;
    return uploadWithProgress(`users/${uid}/profile/${safeName}`, file, onProgress);
  },

  async uploadResumeFile(uid, file, onProgress) {
    if (!uid) throw new Error("Sign in to upload resume documents to the cloud.");
    validateFile(file, {
      allowedTypes: ALLOWED_DOCUMENT_TYPES,
      maxBytes: MAX_DOCUMENT_BYTES,
      label: "Resume document",
    });
    const safeName = `${Date.now()}_${sanitizeFileName(file.name)}`;
    return uploadWithProgress(`users/${uid}/resumes/${safeName}`, file, onProgress);
  },

  async uploadAttachment(uid, file, onProgress) {
    if (!uid) throw new Error("Sign in to upload attachments to the cloud.");
    validateFile(file, {
      allowedTypes: ALLOWED_DOCUMENT_TYPES,
      maxBytes: MAX_DOCUMENT_BYTES,
      label: "Attachment",
    });
    const safeName = `${Date.now()}_${sanitizeFileName(file.name)}`;
    return uploadWithProgress(`users/${uid}/attachments/${safeName}`, file, onProgress);
  },

  async deleteFile(storagePath) {
    if (!storagePath) return;
    const fbStorage = requireStorage();
    await deleteObject(ref(fbStorage, storagePath));
  },

  async listFolderFiles(uid, folder = "resumes") {
    if (!uid || !isFirebaseConfigured || !storage) return [];
    const folderRef = ref(storage, `users/${uid}/${folder}`);
    const list = await listAll(folderRef);
    const items = await Promise.all(
      list.items.map(async (itemRef) => {
        try {
          const [meta, url] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
          return {
            name: itemRef.name,
            path: itemRef.fullPath,
            size: meta.size || 0,
            contentType: meta.contentType || "",
            updated: meta.updated || "",
            url,
          };
        } catch {
          return null;
        }
      })
    );
    return items.filter(Boolean);
  },

  async getUserStorageUsage(uid) {
    if (!uid || !isFirebaseConfigured || !storage) {
      return { totalBytes: 0, fileCount: 0, folders: { profile: 0, resumes: 0, attachments: 0 }, files: [] };
    }
    const folders = ["profile", "resumes", "attachments"];
    const results = await Promise.all(
      folders.map(async (f) => {
        try {
          const files = await this.listFolderFiles(uid, f);
          return { folder: f, files };
        } catch {
          return { folder: f, files: [] };
        }
      })
    );
    const folderBytes = { profile: 0, resumes: 0, attachments: 0 };
    const allFiles = [];
    let totalBytes = 0;
    results.forEach(({ folder, files }) => {
      files.forEach((file) => {
        folderBytes[folder] += file.size || 0;
        totalBytes += file.size || 0;
        allFiles.push({ ...file, folder });
      });
    });
    return {
      totalBytes,
      fileCount: allFiles.length,
      folders: folderBytes,
      files: allFiles,
    };
  },
};

export function formatStorageBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
