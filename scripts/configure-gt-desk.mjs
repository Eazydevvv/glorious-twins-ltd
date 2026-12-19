import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";

function main() {
  const [, , accountPath, staffUids] = process.argv;
  if (!accountPath || !staffUids) {
    throw new Error('Usage: node scripts/configure-gt-desk.mjs "C:\\path\\to\\service-account.json" "FIREBASE_STAFF_UID"');
  }
  const uids = staffUids.split(",").map((uid) => uid.trim()).filter(Boolean);
  if (!uids.length || uids.some((uid) => !/^[a-zA-Z0-9_-]{6,128}$/.test(uid))) {
    throw new Error("Enter the staff UID from Firebase Authentication, not the staff email address.");
  }
  const envFile = path.resolve(".env.local");
  if (!fs.existsSync(envFile)) {
    throw new Error("Run this from the existing Glorious Twins project with its .env.local file.");
  }
  const source = fs.realpathSync(accountPath);
  const relative = path.relative(fs.realpathSync("."), source);
  if (!path.isAbsolute(relative) && !relative.startsWith(".."+path.sep) && relative !== "..") {
    throw new Error("Move the downloaded service-account JSON outside the project folder before running this command.");
  }
  const env = fs.readFileSync(envFile, "utf8");
  const get = (name) => {
    const line = env.match(new RegExp("^\\s*" + name + "\\s*=([^\\r\\n]*)", "m"))?.[1]?.trim();
    return line?.replace(/^["']|["']$/g,"");
  };
  const projectId = get("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  let account;
  try { account = JSON.parse(fs.readFileSync(source, "utf8")); }
  catch { throw new Error("The service-account file is not valid JSON."); }
  if (!projectId || account.project_id !== projectId || account.type !== "service_account" || typeof account.private_key !== "string" || !account.client_email) {
    throw new Error("Choose a service-account key from the same Firebase project as your web app.");
  }
  let isTracked = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", ".env.local"], { stdio: "ignore" });
    isTracked = true;
  } catch {}
  if (isTracked) throw new Error(".env.local is already tracked by Git. Remove it from tracking and rotate any previously committed secrets first.");
  const ignorePath = path.resolve(".gitignore");
  const ignore = fs.existsSync(ignorePath) ? fs.readFileSync(ignorePath, "utf8") : "";
  if (!ignore.split(/\r?\n/).includes(".env.local") && !ignore.split(/\r?\n/).includes(".env*")) {
    fs.appendFileSync(ignorePath, "\n# Local private credentials\n.env.local\n");
  }
  const values = {
    FIREBASE_SERVICE_ACCOUNT_BASE64: Buffer.from(JSON.stringify(account), "utf8").toString("base64"),
    GT_STAFF_UIDS: uids.join(","),
    GT_RATE_LIMIT_SECRET: (get("GT_RATE_LIMIT_SECRET") || "").length >= 32 ? get("GT_RATE_LIMIT_SECRET") : randomBytes(32).toString("hex"),
    GT_APP_ORIGIN: get("GT_APP_ORIGIN") || "http://localhost:3000",
    GT_UPLOADS_ENABLED: get("GT_UPLOADS_ENABLED") || "false",
  };
  const names = new Set(Object.keys(values));
  const kept = env.split(/\r?\n/).filter(line => {
    const key = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1];
    return !key || !names.has(key);
  });
  fs.writeFileSync(envFile, kept.join("\n").trimEnd() + "\n\n# Glorious Twins server configuration\n" + Object.entries(values).map(([key,value]) => key+"="+value).join("\n")+"\n",{mode:0o600});
  console.log("Server variables saved locally for project " + projectId + ". No secrets were printed.");
  console.log("Restart Next.js. Check the actual localhost port matches GT_APP_ORIGIN.");
}
try {main()} catch (e) {console.error(e instanceof Error?e.message:"Setup failed.");process.exitCode=1;}
