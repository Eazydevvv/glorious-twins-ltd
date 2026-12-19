import { createPrivateKey } from "node:crypto";
import { cert, initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { v2 as cloudinary } from "cloudinary";

let ok = true;
function check(condition, name) {
  console.log((condition ? "OK      " : "MISSING ") + name);
  if (!condition) ok = false;
}
const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
check(project === "glorious-twins-9d115", "Glorious Twins Firebase project ID");
for (const key of [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "GT_STAFF_UIDS",
  "GT_APP_ORIGIN",
]) check(Boolean(process.env[key]?.trim()), key);
check((process.env.GT_RATE_LIMIT_SECRET || "").length >= 32, "GT_RATE_LIMIT_SECRET");
let account;
try {
  account = JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || "", "base64").toString("utf8"));
  if (account.project_id !== project || !account.client_email || !account.private_key) throw Error();
  createPrivateKey(account.private_key);
} catch { account = undefined; }
check(Boolean(account), "Firebase Admin credential matching the browser project");
if (ok && process.argv.includes("--probe")) {
  let app;
  try {
    app = initializeApp({ projectId: project, credential: cert({ projectId: project, clientEmail: account.client_email, privateKey: account.private_key }) }, "gt-setup-check");
    await getFirestore(app).doc("gtConfiguration/catalog").get();
    console.log("OK      Firestore read (no data written)");
  } catch (error) {
    ok = false;
    const code = String(error?.code ?? "");
    const safeCode = /^[A-Za-z0-9_/.-]{1,80}$/.test(code) ? " (" + code + ")" : "";
    console.error("FAILED  Firestore connection" + safeCode + ". Check that the database exists, the key is valid, and the project/service account has access.");
  } finally { if (app) await deleteApp(app); }
}
if (process.argv.includes("--uploads")) {
  const keys = ["CLOUDINARY_CLOUD_NAME","CLOUDINARY_API_KEY","CLOUDINARY_API_SECRET"];
  const ready = keys.every(key=>Boolean(process.env[key]?.trim()));
  for (const key of keys) check(Boolean(process.env[key]?.trim()),key);
  console.log("Uploads switch: " + (process.env.GT_UPLOADS_ENABLED === "true" ? "enabled" : "disabled"));
  if (ready && process.argv.includes("--probe")) {
    try {
      cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET,secure:true,timeout:10000});
      const response = await cloudinary.api.ping();
      if (response?.status !== "ok") throw Error();
      console.log("OK      Cloudinary API authentication (no file uploaded)");
    } catch {
      ok = false;
      console.error("FAILED  Cloudinary API check. Confirm the new key and secret, and check your connection.");
    }
  }
}
if (ok) console.log("Configuration check passed. No credential values were displayed.");
else { console.log("Fix the items above, then restart Next.js."); process.exitCode = 1; }
