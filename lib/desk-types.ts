import type { PortalId } from "./portals";
export const STATUSES = [
  "New",
  "Reviewing",
  "Quoted",
  "Processing",
  "Ready",
  "Completed",
  "Cancelled",
] as const;
export type Status = (typeof STATUSES)[number];
export type Attachment = {
  id: string;
  name: string;
  label?: string;
  bytes: number;
  state: "uploading" | "ready" | "failed" | "deleted";
  publicId: string;
};
export type PublicAttachment = Omit<Attachment, "publicId">;
export type ManualPayment = {
  receipt: string;
  amountKobo: number;
  method: string;
  recordedAt: number;
};
export type StaffEvent = {
  id: string;
  at: number;
  staffUid: string;
  staffEmail?: string;
  action: string;
  status?: Status;
  receipt?: string;
  amountKobo?: number;
  reason?: string;
};
export type GuestJob = {
  reference: string;
  kind: "enquiry" | "request";
  category: string;
  service: string;
  serviceOption?: string;
  serviceStage?: string;
  requirements?: string[];
  status: Status;
  createdAt: number;
  updatedAt: number;
  quoteKobo: number | null;
  quoteAcceptedAt: number | null;
  publicNote: string;
  payment?: ManualPayment | null;
  attachments: PublicAttachment[];
};
export type StaffJob = GuestJob & {
  id: string;
  contact: { name: string; phone: string; email: string };
  details: Record<string, string>;
  servicePortal?: PortalId | null;
};
export const money = (kobo: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(
    kobo / 100,
  );
export const timeLabel = (timestamp: number) =>
  new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(timestamp);
export const MAX_FILE_BYTES = 3 * 1024 * 1024;
export const MAX_FILES = 6;
export const MAX_UPLOAD_ATTEMPTS = MAX_FILES + 3;
export const TRACK_CODE_RE = /^GT-[0-9A-F]{32}$/;
