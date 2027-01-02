/**
 * Safe Read-Only Audit & Cleanup Script for Chozhix-Craft (Firebase Project: chozhix-craft)
 * Database: chozhix-craft-db (Firestore Enterprise Native Edition)
 *
 * USAGE (Audit ONLY — default, zero writes or deletes):
 *   npm install --no-save firebase-admin
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\your-service-account.json"
 *   node scripts/audit-firestore.mjs
 *
 * OPTIONAL SAFE DELETE (strict allowlist + explicit flags):
 *   node scripts/audit-firestore.mjs --delete-uid=<TEST_UID> --confirm
 *
 * NEVER commit your service-account JSON key file! It is gitignored automatically.
 */

import fs from "node:fs";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const DATABASE_ID = "chozhix-craft-db";
const SUBCOLLECTIONS = [
  "resumes",
  "coverLetters",
  "resumeVersions",
  "atsEvaluations",
  "exportHistory",
  "preferences",
];

// Protected accounts that this script will NEVER delete
const PROTECTED_EMAILS = new Set([
  "rajeshraj62423@gmail.com",
  "aarav.mehta@example.com",
]);

// Suspicious test/dummy markers (informational review only — never auto-deleted)
const TEST_PATTERN = /(^|[._+-])(test|dummy|mock|fake|sample|temp|seed|demo)([._+-]|$)|@example\.com$/i;

const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!credPath || !fs.existsSync(credPath)) {
  console.error(
    "Missing GOOGLE_APPLICATION_CREDENTIALS pointing to a valid Firebase Admin service account JSON file."
  );
  console.error(
    'PowerShell example: $env:GOOGLE_APPLICATION_CREDENTIALS="C:\\secure\\chozhix-craft-firebase-adminsdk.json"'
  );
  process.exit(1);
}

const app = initializeApp({
  credential: applicationDefault(),
  projectId: "chozhix-craft",
});
const auth = getAuth(app);
const db = getFirestore(app, DATABASE_ID);

async function listAllAuthUsers() {
  const users = [];
  let nextPageToken;
  do {
    const res = await auth.listUsers(1000, nextPageToken);
    users.push(...res.users);
    nextPageToken = res.pageToken;
  } while (nextPageToken);
  return users;
}

async function auditUserSubcollections(uid) {
  const counts = {};
  for (const sub of SUBCOLLECTIONS) {
    const snap = await db.collection("users").doc(uid).collection(sub).get();
    counts[sub] = snap.size;
  }
  return counts;
}

async function deleteUserCompletely(uid, authUser) {
  const email = (authUser?.email || "").toLowerCase();
  if (PROTECTED_EMAILS.has(email)) {
    throw new Error(`Refusing to delete protected account: ${email} (${uid})`);
  }

  console.log(`\nDeleting Firestore documents under users/${uid}...`);
  for (const sub of SUBCOLLECTIONS) {
    const ref = db.collection("users").doc(uid).collection(sub);
    const snap = await ref.get();
    if (!snap.empty) {
      const batch = db.batch();
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      console.log(`  - Deleted ${snap.size} doc(s) from users/${uid}/${sub}`);
    }
  }
  const rootDoc = db.collection("users").doc(uid);
  const rootSnap = await rootDoc.get();
  if (rootSnap.exists) {
    await rootDoc.delete();
    console.log(`  - Deleted users/${uid}`);
  }

  if (authUser) {
    await auth.deleteUser(uid);
    console.log(`  - Deleted Firebase Auth user ${uid} (${authUser.email || "no email"})`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const deleteArg = args.find((a) => a.startsWith("--delete-uid="));
  const confirm = args.includes("--confirm");
  const deleteUid = deleteArg ? deleteArg.split("=")[1]?.trim() : null;

  const authUsers = await listAllAuthUsers();
  const authByUid = new Map(authUsers.map((u) => [u.uid, u]));

  const usersSnap = await db.collection("users").get();
  const firestoreUids = usersSnap.docs.map((d) => d.id);
  const allUids = [...new Set([...authUsers.map((u) => u.uid), ...firestoreUids])];

  console.log(`\n=== Chozhix-Craft Database Audit (${DATABASE_ID}) ===`);
  console.log(`Firebase Auth accounts: ${authUsers.length}`);
  console.log(`Firestore /users docs : ${firestoreUids.length}\n`);

  const rows = [];
  for (const uid of allUids) {
    const au = authByUid.get(uid);
    const email = au?.email || "";
    const counts = await auditUserSubcollections(uid);
    const flags = [];
    if (!au) flags.push("ORPHAN_FIRESTORE_DOC");
    if (PROTECTED_EMAILS.has(email.toLowerCase())) flags.push("PROTECTED");
    else if (email && TEST_PATTERN.test(email)) flags.push("REVIEW_TEST_PATTERN");
    else if (au?.displayName && TEST_PATTERN.test(au.displayName)) flags.push("REVIEW_NAME_PATTERN");

    rows.push({
      uid,
      email: email || "(no auth user)",
      displayName: au?.displayName || "(none)",
      providers: au ? au.providerData.map((p) => p.providerId).join(",") : "-",
      ...counts,
      flags: flags.join(", ") || "OK",
    });
  }

  console.table(rows);

  if (deleteUid) {
    if (!confirm) {
      console.log(`\nDRY-RUN ONLY: Re-run with --delete-uid=${deleteUid} --confirm to actually delete.`);
      return;
    }
    if (!allUids.includes(deleteUid)) {
      console.error(`UID "${deleteUid}" not found in Auth or Firestore.`);
      process.exit(1);
    }
    await deleteUserCompletely(deleteUid, authByUid.get(deleteUid));
    console.log("\nCleanup complete. Re-run without flags to verify.");
  } else {
    console.log("\nAudit complete. No records were modified or deleted.");
  }
}

main().catch((err) => {
  console.error("Audit failed:", err);
  process.exit(1);
});
