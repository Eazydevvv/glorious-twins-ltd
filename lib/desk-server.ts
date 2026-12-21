import "server-only";
import { validateContact,checkPrinting,checkGeneral } from "./request-validation";
import { affidavitFields, checkAffidavitDetails, isAffidavitService } from "./affidavit";
import { profileFor, profileFields, profileName, validateProfile, THIRD_PARTY_PERMISSION, isNerdService, nerdModeLabel, NERD_STAGES } from "./application-profiles";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import {
  groups,
  isUiGroup,
  academicFields,
  otherTranscriptFields,
  checkAcademicDetails,
  serviceGuide,
} from "./catalog";
import {
  TRACK_CODE_RE,
  type Attachment,
  type GuestJob,
  type StaffJob,
} from "./desk-types";

export class DeskError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function adminApp() {
  const existing = getApps().find((a) => a.name === "gt-desk");
  if (existing) return existing;
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!encoded)
    throw new DeskError(
      503,
      "The request desk is awaiting server setup. Please contact us on WhatsApp.",
    );
  let service;
  try {
    service = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  } catch {
    throw new DeskError(503, "The request desk is awaiting server setup.");
  }
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (
    !project ||
    service.project_id !== project ||
    !service.client_email ||
    !service.private_key
  )
    throw new DeskError(
      503,
      "The server Firebase project is not configured correctly.",
    );
  return initializeApp(
    {
      credential: cert({
        projectId: service.project_id,
        clientEmail: service.client_email,
        privateKey: service.private_key,
      }),
      projectId: project,
    },
    "gt-desk",
  );
}
export const database = () => getFirestore(adminApp());
export function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export function failure(e: unknown) {
  if (e instanceof DeskError) return reply({ error: e.message }, e.status);
  console.error("Request desk operation failed");
  return reply(
    {
      error:
        "The service is temporarily unavailable. Please retry or contact our team.",
    },
    503,
  );
}
export function verifyOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const expected = process.env.GT_APP_ORIGIN;
  if (!expected)
    throw new DeskError(503, "The application origin is awaiting setup.");
  let parsed: URL;
  try {
    parsed = new URL(expected);
  } catch {
    throw new DeskError(503, "The application origin is invalid.");
  }
  if (
    parsed.origin !== expected ||
    !(
      parsed.protocol === "https:" ||
      ((parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") &&
        parsed.protocol === "http:")
    )
  )
    throw new DeskError(503, "The application origin is invalid.");
  if (origin !== expected)
    throw new DeskError(403, "Open the request desk directly in your browser.");
}
export async function bytes(req: Request, max: number) {
  const length = Number(req.headers.get("content-length") || 0);
  if (!Number.isFinite(length) || length > max)
    throw new DeskError(413, "File or request is too large.");
  if (!req.body) throw new DeskError(400, "Missing request body.");
  const reader = req.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        throw new DeskError(413, "File or request is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}
export async function jsonBody(req: Request) {
  if (
    !req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    throw new DeskError(415, "Expected a JSON request.");
  const data = await bytes(req, 16 * 1024);
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(data));
  } catch {
    throw new DeskError(400, "Invalid JSON request.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new DeskError(400, "Invalid request.");
  return parsed as Record<string, unknown>;
}
export function string(value: unknown, max: number, min = 0) {
  if (typeof value !== "string")
    throw new DeskError(400, "Enter valid text in each field.");
  const v = value.trim();
  if (v.length > max || v.length < min || /\x00/.test(v))
    throw new DeskError(400, "Please check the length of your details.");
  return v;
}
export function codeId(code: unknown) {
  const key = string(code, 35).toUpperCase();
  if (!TRACK_CODE_RE.test(key))
    throw new DeskError(400, "Enter your complete tracking code.");
  return createHash("sha256").update(key).digest("hex");
}
export function validId(value: unknown) {
  const id = string(value, 64);
  if (!/^[a-f0-9]{64}$/.test(id))
    throw new DeskError(400, "Invalid request reference.");
  return id;
}
const detailFields = new Set([
  "Assistance type",
  "Pages",
  "Copies",
  "Output",
  "Binding",
  "Paper",
  "Ink",
  "Sides",
  "Finishing",
  "Preferred visit (Nigeria time)",
  "Institution",
  "School",
  "Level or status",
  "Graduation year",
  "Destination",
  "Meeting",
  "Fee or biller",
  "Message",
  "Academic session",
]);
export function validateNew(
  data: Record<string, unknown>,
  availableGroups: string[][] = groups,
) {
  if (data.consent !== true)
    throw new DeskError(
      400,
      "Confirm you want Glorious Twins to process these details.",
    );
  const id = codeId(data.code);
  const kind = data.kind;
  if (kind !== "request" && kind !== "enquiry")
    throw new DeskError(400, "Choose enquiry or request.");
  const category = string(data.category, 80, 1),
    service = string(data.service, 120, 1);
  const group = availableGroups.find(
    (g) => g[1] === category && g.slice(2).includes(service),
  );
  if (!group) throw new DeskError(400, "Choose a supported service.");
  const academic = kind === "request" && isUiGroup(group[0]);
  const academicTranscript = academic && service === "Transcript application";
  const affidavit = kind === "request" && isAffidavitService(group[0], service);
  const rawDetails=data.details && typeof data.details==="object" && !Array.isArray(data.details)?data.details as Record<string,unknown>:{};
  const profile = kind === "request" ? profileFor(group[0], service, rawDetails) : null;
  const contactInput = data.contact;
  if (
    !contactInput ||
    typeof contactInput !== "object" ||
    Array.isArray(contactInput)
  )
    throw new DeskError(400, "Enter contact details.");
  const c = contactInput as Record<string, unknown>;
  const contact = {
    name: string(c.name, 100, 2),
    phone: string(c.phone, 30),
    email: string(c.email, 160),
  };
  const contactError=validateContact(contact, Boolean(academicTranscript || affidavit || profile));
  if(contactError) throw new DeskError(400,contactError);
  if (
    !data.details ||
    typeof data.details !== "object" ||
    Array.isArray(data.details)
  )
    throw new DeskError(400, "Enter request details.");
  const incoming = data.details as Record<string, unknown>;
  const choices: Record<string, string> = {};
  for (const key of ["Transcript type", "Fulfilment"]) {
    if (typeof incoming[key] === "string") choices[key] = incoming[key].trim();
  }
  const fields = profile ? profileFields(profile) : academic ? academicFields(group[0], service, choices) : affidavit ? affidavitFields : kind==="request"&&group[0]==="other-institutions"&&service==="Transcript application"?otherTranscriptFields():[];
  const limits = new Map(
    fields.map((f) => [f.name, f.max ?? (f.type === "session" ? 9 : 160)]),
  );
  if (profile?.thirdParty) limits.set(THIRD_PARTY_PERMISSION, 3);
  const details: Record<string, string> = {};
  for (const [k, v] of Object.entries(incoming)) {
    if (kind === "enquiry" && k !== "Message")
      throw new DeskError(
        400,
        "Enquiries only need a question and contact details.",
      );
    if (!detailFields.has(k) && !limits.has(k))
      throw new DeskError(400, "Unsupported request field.");
    const val = string(v, k === "Message" ? 500 : (limits.get(k) ?? 160));
    if (val) details[k] = val;
  }
  if (profile) {
    const error = validateProfile(profile,details);
    if (error) throw new DeskError(400,error);
    if (contact.name !== profileName(details)) throw new DeskError(400,"The contact name must match the applicant name.");
  }
  if (academic && !profile) {
    const error = checkAcademicDetails(group[0], service, details);
    if (error) throw new DeskError(400, error);
    if (
      academicTranscript &&
      contact.name !== details.Surname + " " + details["Other names"]
    )
      throw new DeskError(
        400,
        "The contact name must match the transcript name.",
      );
  }
  if (affidavit) {
    const error = checkAffidavitDetails(details);
    if (error) throw new DeskError(400, error);
    if (contact.name !== details["Deponent Name"]) throw new DeskError(400, "The contact name must match the deponent name.");
  }
  if (kind === "enquiry" && !details.Message)
    throw new DeskError(400, "Please enter your question.");
  if (kind === "request") {
    const error=checkPrinting(service,details);
    if(error) throw new DeskError(400,error);
    if(!academic&&!profile&&!affidavit){
      const problem=checkGeneral(group[0],service,details);
      if(problem) throw new DeskError(400,problem);
    }
  }
  return {
    id,
    kind: kind as "request" | "enquiry",
    category,
    service,
    contact,
    details,
  };
}
type RecordJob = Omit<StaffJob, "id" | "attachments"> & {
  consentAt?: number;
  attachments: Attachment[];
  uploadAttempts: number;
};
export function asGuest(doc: RecordJob): GuestJob {
  const {
    reference,
    kind,
    category,
    service,
    status,
    createdAt,
    updatedAt,
    quoteKobo,
    quoteAcceptedAt,
    publicNote,
    payment,
    attachments,
  } = doc;
  const group = groups.find((g) => g[1] === category);
  const option = isNerdService(service)
    ? nerdModeLabel(doc.details?.["Programme Type"]) || undefined
    : group
    ? serviceGuide(group[0], service).prices?.find(
        (p) => p.label === doc.details?.["Transcript type"],
      )?.label
    : undefined;
  const stage=isNerdService(service) ? NERD_STAGES.find(s=>s===doc.details?.["NERD assistance stage"]) : undefined;
  return {
    reference,
    kind,
    category,
    service,
    ...(option ? { serviceOption: option } : {}),
    ...(stage ? { serviceStage: stage } : {}),
    ...(Array.isArray(doc.requirements)
      ? { requirements: doc.requirements }
      : {}),
    status,
    createdAt,
    updatedAt,
    quoteKobo,
    quoteAcceptedAt: quoteAcceptedAt ?? null,
    publicNote,
    payment: payment ? {receipt:payment.receipt,amountKobo:payment.amountKobo,method:payment.method,recordedAt:payment.recordedAt} : null,
    attachments: attachments.map(({ id, name, bytes, state, label }) => ({
      id,
      name,
      bytes,
      state,
      ...(label ? {label} : {}),
    })),
  };
}
export function asStaff(id: string, doc: RecordJob): StaffJob {
  return {
    ...asGuest(doc),
    id,
    contact: doc.contact,
    details: doc.details,
    ...(doc.servicePortal !== undefined
      ? { servicePortal: doc.servicePortal }
      : {}),
  };
}
export function record(data: unknown) {
  return data as RecordJob;
}
export const jobRef = (id: string) =>
  database().collection("gtRequests").doc(id);
export function uploadsEnabled() {
  return (
    process.env.GT_UPLOADS_ENABLED === "true" &&
    !!process.env.CLOUDINARY_CLOUD_NAME &&
    !!process.env.CLOUDINARY_API_KEY &&
    !!process.env.CLOUDINARY_API_SECRET
  );
}
export async function limit(
  req: Request,
  action: "create" | "track" | "upload",
) {
  const secret = process.env.GT_RATE_LIMIT_SECRET;
  if (!secret || secret.length < 32)
    throw new DeskError(503, "Request limits are awaiting setup.");
  // On Vercel use a host-supplied header; on other hosts use a shared bucket.
  const source =
    process.env.VERCEL === "1"
      ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
        "shared"
      : "shared";
  const key = createHmac("sha256", secret).update(source).digest("hex");
  const day = new Date().toISOString().slice(0, 10);
  const [perClient, total] = {
    create: [40, 200],
    track: [300, 3000],
    upload: [35, 150],
  }[action];
  const db = database(),
    base = db.collection("gtRateLimits"),
    client = base.doc(action + "-" + day + "-" + key),
    global = base.doc(action + "-" + day + "-all");
  await db.runTransaction(async (tx) => {
    const [a, b] = await Promise.all([tx.get(client), tx.get(global)]);
    const x = Number(a.data()?.count || 0),
      y = Number(b.data()?.count || 0);
    if (x >= perClient || y >= total)
      throw new DeskError(
        429,
        "The online desk is busy. Try later or message us on WhatsApp.",
      );
    const expiresAt = Timestamp.fromMillis(Date.now() + 48 * 3600000);
    tx.set(client, { count: x + 1, expiresAt });
    tx.set(global, { count: y + 1, expiresAt });
  });
}
export async function requireStaff(req: Request) {
  const token = req.headers.get("authorization");
  if (!token?.startsWith("Bearer ") || token.length > 8192)
    throw new DeskError(401, "Please sign in as a staff member.");
  const configured = (process.env.GT_STAFF_UIDS || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (!configured.length)
    throw new DeskError(503, "Staff permissions are awaiting setup.");
  let uid: string;
  try {
    uid = (await getAuth(adminApp()).verifyIdToken(token.slice(7), true)).uid;
  } catch (e) {
    if (e instanceof DeskError) throw e;
    throw new DeskError(401, "Your session expired. Please sign in again.");
  }
  if (!configured.includes(uid))
    throw new DeskError(403, "This account does not have staff access.");
  return uid;
}
export const randomId = () => randomBytes(16).toString("hex");
