import {
  asStaff,
  adminApp,
  randomId,
  database,
  DeskError,
  failure,
  jobRef,
  jsonBody,
  record,
  reply,
  requireStaff,
  string,
  validId,
  verifyOrigin,
} from "@/lib/desk-server";
import { getAuth } from "firebase-admin/auth";
import { PAYMENT_METHODS, receiptText } from "@/lib/desk-payments";
import { STATUSES, type Status, type ManualPayment } from "@/lib/desk-types";
import { destroyPrivate, downloadPrivate } from "@/lib/desk-media";
import { loadCatalog } from "@/lib/catalog-server";
export const runtime = "nodejs";
export async function GET(req: Request) {
  try {
    await requireStaff(req);
    const snap = await database()
      .collection("gtRequests")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();
    return reply({
      jobs: snap.docs.map((d) => asStaff(d.id, record(d.data()))),
      catalog: await loadCatalog(),
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    verifyOrigin(req);
    const staffUid = await requireStaff(req);
    const actor = {staffUid, staffEmail: (await getAuth(adminApp()).getUser(staffUid)).email ?? ""};
    const data = await jsonBody(req),
      id = validId(data.id),
      ref = jobRef(id),
      db = database();
    if (data.action === "download" || data.action === "deleteFile") {
      const fileId = string(data.fileId, 32, 32);
      const snap = await ref.get();
      if (!snap.exists) throw new DeskError(404, "Request not found.");
      const file = record(snap.data()).attachments.find(
        (a) => a.id === fileId && a.state === "ready",
      );
      if (!file) throw new DeskError(404, "File unavailable.");
      if (data.action === "download") {
        const response = await downloadPrivate(file);
        await ref.collection("events").doc().set({...actor,action:"download document",at:Date.now()});
        return response;
      }
      await destroyPrivate(file.publicId);
      const updated = await db.runTransaction(async (tx) => {
        const latest = await tx.get(ref),
          job = record(latest.data());
        const attachments = job.attachments.map((a) =>
          a.id === fileId ? { ...a, state: "deleted" as const } : a,
        );
        const at = Math.max(Date.now(),job.updatedAt+1);
        tx.update(ref, { attachments, updatedAt: at });
        tx.set(ref.collection("events").doc(), {...actor,action:"remove document",at});
        return { ...job, attachments, updatedAt: at };
      });
      return reply({ job: asStaff(id, updated) });
    }
    if (data.action === "prepareReceipt") {
      const expectedReceipt=string(data.expectedReceipt,80,1);
      const result=await db.runTransaction(async tx=>{
        const snap=await tx.get(ref);
        if(!snap.exists)throw new DeskError(404,"Request not found.");
        const job=record(snap.data());
        if(!job.payment||job.payment.receipt!==expectedReceipt)
          throw new DeskError(409,"The payment receipt has changed or was voided. Refresh the request before sharing.");
        const payment=job.payment;
        tx.set(ref.collection("events").doc(),{...actor,action:"prepare receipt for sharing",at:Date.now(),receipt:payment.receipt,amountKobo:payment.amountKobo});
        return {receipt:payment.receipt,content:receiptText(asStaff(id,job),payment)};
      });
      return reply(result);
    }
    if (data.action === "exportApplication") {
      const snap = await ref.get();
      if(!snap.exists)throw new DeskError(404,"Request not found.");
      const job=record(snap.data());
      const content = ["Glorious Twins — private staff worksheet", job.reference, job.service, job.category,
        "Name: "+job.contact.name,"Email: "+job.contact.email,"Phone: "+job.contact.phone,
        ...Object.entries(job.details).map(([k,v])=>k+": "+v)].join("\n");
      await ref.collection("events").doc().set({...actor,action:"export application",at:Date.now()});
      return reply({content});
    }
    if (data.action === "recordPayment" || data.action === "voidPayment") {
      const job = await db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new DeskError(404,"Request not found.");
        const job = record(snap.data());
        if (data.expectedUpdatedAt !== job.updatedAt) throw new DeskError(409,"Request changed. Refresh before saving.");
        const at = Math.max(Date.now(), job.updatedAt + 1);
        let payment: ManualPayment | null = null;
        if (data.action === "recordPayment") {
          if (job.payment) throw new DeskError(409,"A payment is already recorded.");
          if (job.status === "Cancelled" || !job.quoteKobo || job.quoteKobo < 1) throw new DeskError(400,"Save a positive service quotation on a non-cancelled request first.");
          const method = string(data.method,40,1);
          if (!(PAYMENT_METHODS as readonly string[]).includes(method) || data.confirmed !== true || data.amountKobo !== job.quoteKobo)
            throw new DeskError(400,"Confirm receipt of the exact saved service amount and choose its payment method.");
          payment = {receipt:"GT-R-"+randomId().toUpperCase(),amountKobo:job.quoteKobo,method,recordedAt:at};
          tx.set(ref.collection("events").doc(),{...actor,action:"record payment",at,...payment});
        } else {
          if (!job.payment) throw new DeskError(409,"No active payment to void.");
          const reason = string(data.reason,200,5);
          tx.set(ref.collection("events").doc(),{...actor,action:"void payment",at,receipt:job.payment.receipt,amountKobo:job.payment.amountKobo,reason});
        }
        const update = {payment,updatedAt:at};
        tx.update(ref,update);
        return {...job,...update};
      });
      return reply({job:asStaff(id,job)});
    }
    if (data.action !== "update")
      throw new DeskError(400, "Unknown staff action.");
    const status = string(data.status, 30) as Status;
    if (!STATUSES.includes(status))
      throw new DeskError(400, "Choose a valid status.");
    const rawQuote = string(data.quote, 16);
    if (rawQuote !== "" && !/^\d{1,7}(\.\d{1,2})?$/.test(rawQuote))
      throw new DeskError(
        400,
        "Enter a valid Naira amount, with up to two decimal places.",
      );
    const parts = rawQuote.split(".");
    const quoteKobo =
      rawQuote === ""
        ? null
        : Number(parts[0]) * 100 + Number((parts[1] || "").padEnd(2, "0"));
    if (status === "Quoted" && quoteKobo === null)
      throw new DeskError(400, "Enter the quotation amount.");
    const publicNote = string(data.publicNote, 800);
    const job = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new DeskError(404, "Request not found.");
      const job = record(snap.data());
      if (data.expectedUpdatedAt !== job.updatedAt)
        throw new DeskError(
          409,
          "This request changed. Refresh the dashboard before saving.",
        );
      if (job.payment && (quoteKobo !== job.quoteKobo || status === "Cancelled"))
        throw new DeskError(409,"A payment is recorded. Void incorrect records with a reason before changing the quote or cancelling; voiding is not a refund.");
      const update = {
        status,
        quoteKobo,
        quoteAcceptedAt:
          quoteKobo !== job.quoteKobo ? null : (job.quoteAcceptedAt ?? null),
        publicNote,
        updatedAt: Math.max(Date.now(), job.updatedAt + 1),
      };
      tx.update(ref, update);
      tx.set(ref.collection("events").doc(), {
        ...actor,
        action: "update",
        status,
        at: update.updatedAt,
      });
      return { ...job, ...update };
    });
    return reply({ job: asStaff(id, job) });
  } catch (e) {
    return failure(e);
  }
}
