"use client";
import { useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileUp,
  RefreshCw,
  Download,
  MessageCircle,
} from "lucide-react";
import type { GuestJob } from "@/lib/desk-types";
import { money, timeLabel, MAX_FILE_BYTES, MAX_FILES } from "@/lib/desk-types";
import { readResponse, postGuest } from "@/lib/desk-client";
import { WHATSAPP_URL } from "@/lib/business";
import { groups, serviceGuide } from "@/lib/catalog";

import { type QueuedDocument } from "./SelectDocuments";
import { printReceipt } from "@/lib/desk-payments";
import { uploadDocuments, profileFor } from "@/lib/application-profiles";

export default function GuestJobPanel({
  code,
  initialJob,
  initialUploads,
  initialQueue = [],
}: {
  code: string;
  initialJob: GuestJob;
  initialUploads: boolean;
  initialQueue?: QueuedDocument[];
}) {
  const [queue,setQueue]=useState<QueuedDocument[]>(initialQueue);
  const [job, setJob] = useState(initialJob);
  const [uploads, setUploads] = useState(initialUploads);
  const [file, setFile] = useState<File | null>(null);
  const [documentLabel, setDocumentLabel] = useState("");
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const closed = ["Completed", "Cancelled"].includes(job.status);
  const paymentHref =
    !job.payment && !!job.quoteAcceptedAt &&
    job.quoteKobo !== null &&
    job.quoteKobo > 0 &&
    ["Quoted", "Processing", "Ready"].includes(job.status)
      ? WHATSAPP_URL +
        "?text=" +
        encodeURIComponent(
          "Hello Glorious Twins Ltd, I have accepted my quotation.\n" +
            "Reference: " +
            job.reference +
            "\nService: " +
            job.service +
            (job.serviceOption ? "\nType: " + job.serviceOption : "") +
            "\nQuoted amount: " +
            money(job.quoteKobo) +
            "\nPlease confirm the current amount and send me payment instructions.",
        )
      : null;
  const group = groups.find((g) => g[1] === job.category);
  const selection={"Programme Type":job.serviceOption,"NERD assistance stage":job.serviceStage};
  const profile = profileFor(group?.[0] ?? "", job.service, selection);
  const documentOptions = uploadDocuments(group?.[0] ?? "", job.service, selection);
  const selectedDocument = documentOptions.find(d => d.label === documentLabel) ?? (documentOptions.length === 1 ? documentOptions[0] : undefined);
  const accept = selectedDocument?.types.map(t => t === "jpg" ? ".jpg,.jpeg" : "." + t).join(",");
  const requirements =
    job.requirements ??
    (group ? serviceGuide(group[0], job.service).requirements : []);
  const slots = job.attachments.filter((a) =>
    ["uploading", "ready"].includes(a.state),
  ).length;
  async function refresh() {
    setBusy("refresh");
    setFeedback("");
    try {
      const data = await postGuest({ action: "track", code });
      setJob(data.job);
      setUploads(data.uploadsEnabled);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Could not refresh.");
    } finally {
      setBusy("");
    }
  }
  async function uploadSelected() {
    if(busy||!uploads||closed||!queue.length)return;
    setBusy("queue");setFeedback("");
    let latest=job, completed=0;
    try {
      for (const d of queue) {
        if(latest.attachments.filter(a=>a.state==="ready"||a.state==="uploading").length>=MAX_FILES)throw new Error("File limit reached.");
        const envelope=new FormData();envelope.append("code",code);envelope.append("file",d.file);envelope.append("label",d.label);
        const data=await readResponse<{job:GuestJob;uploadsEnabled:boolean}>(await fetch("/api/requests/upload",{method:"POST",body:envelope}));
        latest=data.job; setJob(latest);setUploads(data.uploadsEnabled);completed++;
        setQueue(q=>q.slice(1));
      }
      setFeedback(completed+" selected document(s) attached successfully.");
    }catch(e){setFeedback(completed+" attached. "+(e instanceof Error?e.message:"Upload failed.")+" Refresh status before retrying any uncertain upload.");}finally{setBusy("");}
  }
  async function upload() {
    if (!file || busy || !selectedDocument) return;
    if (file.size < 1 || file.size > MAX_FILE_BYTES) {
      setFeedback("Choose a file no larger than 3 MB.");
      return;
    }
    setBusy("upload");
    setFeedback("");
    try {
      const envelope = new FormData();
      envelope.append("file", file);
      envelope.append("label", selectedDocument.label);
      envelope.append("code", code);
      const data = await readResponse<{
        job: GuestJob;
        uploadsEnabled: boolean;
      }>(
        await fetch("/api/requests/upload", { method: "POST", body: envelope }),
      );
      setJob(data.job);
      setUploads(data.uploadsEnabled);
      setFile(null);
      if (input.current) input.current.value = "";
      setFeedback("Document attached successfully.");
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy("");
    }
  }
  async function acceptQuote() {
    if (busy || job.quoteKobo === null) return;
    if (
      !window.confirm(
        "Accept the service quotation of " +
          money(job.quoteKobo) +
          "? This does not make a payment.",
      )
    )
      return;
    setBusy("quote");
    setFeedback("");
    try {
      const data = await postGuest({
        action: "acceptQuote",
        code,
        quoteKobo: job.quoteKobo,
      });
      setJob(data.job);
      setFeedback("Quotation accepted. Our team can see your confirmation.");
    } catch (e) {
      setFeedback(
        e instanceof Error ? e.message : "Could not confirm quotation.",
      );
    } finally {
      setBusy("");
    }
  }
  function downloadSlip() {
    const blob = new Blob(
      [
        "GLORIOUS TWINS LTD\nRequest confirmation (not a payment receipt)\nReference: " +
          job.reference +
          "\nService: " +
          job.service +
          "\nTracking code: " +
          code +
          "\nKeep this code private. Open " +
          window.location.origin +
          "/track to check the status.\n",
      ],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = job.reference + "-tracking.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="gt-enter space-y-5">
      <section className="rounded-2xl border border-teal-200 bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-bold text-teal-800">
            <CheckCircle2 size={22} />
            {job.reference}
          </span>
          <span className="rounded-full bg-teal-50 px-4 py-2 text-sm font-bold text-teal-800">
            {job.status}
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-bold">{job.service}</h2>
        <p className="mt-1 text-sm font-semibold text-slate-700">
          {job.category}
        </p>
        {job.serviceOption && (
          <p className="mt-1 text-sm text-teal-800">{job.serviceOption}{job.serviceStage ? " · "+job.serviceStage : ""}</p>
        )}
        <p className="mt-2 text-sm text-slate-600">
          Last update · {timeLabel(job.updatedAt)} (Nigeria time)
        </p>
        <div className="mt-5 rounded-xl bg-[#FAF8F4] p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
            Service quotation
          </p>
          <p className="mt-1 text-2xl font-bold">
            {job.quoteKobo === null ? "Awaiting review" : money(job.quoteKobo)}
          </p>
          {job.quoteKobo !== null && (
            <p className="mt-2 text-sm text-slate-600">
              {job.payment
                ? "Our staff has manually recorded this service payment."
                : closed
                ? "This is the recorded service quotation."
                : job.quoteKobo === 0
                  ? "No service payment is due for this quotation. Confirm any official fees separately."
                  : "Accept your quotation and arrange payment with our team on WhatsApp. Confirm any official fees separately."}
            </p>
          )}
        </div>
        {job.payment && <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
          <h3 className="font-bold text-green-900">Service payment confirmed</h3>
          <p className="mt-2 text-sm">{money(job.payment.amountKobo)} · {job.payment.method}</p>
          <p className="mt-1 break-all text-xs">{job.payment.receipt}</p>
          <button type="button" className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white" onClick={()=>printReceipt(job,job.payment!)}>Print / save receipt</button>
          <p className="mt-2 text-xs">Recorded manually by Glorious Twins; not an official fee receipt.</p>
        </div>}
        {job.quoteAcceptedAt ? (
          <p className="mt-3 text-sm font-bold text-teal-800">
            Quotation accepted · separate from payment status
          </p>
        ) : (
          !job.payment && job.status === "Quoted" &&
          job.quoteKobo !== null && (
            <button
              type="button"
              disabled={!!busy}
              onClick={acceptQuote}
              className="mt-3 rounded-xl bg-[#102E3B] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === "quote" ? "Confirming…" : "Accept quotation"}
            </button>
          )
        )}
        {paymentHref && (
          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
            <h3 className="font-bold text-green-900">Arrange your payment</h3>
            <p className="mt-2 text-sm leading-6 text-green-900">
              Use WhatsApp to confirm Glorious Twins assistance charges and
              payment instructions. Pay any university or government fee through
              its official channel. This button opens a chat; it does not charge
              you or confirm payment. If you already paid, ask the team to
              verify before paying again.
            </p>
            <a
              href={paymentHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-green-800 sm:w-auto"
            >
              <MessageCircle size={20} aria-hidden="true" />
              Arrange payment on WhatsApp
            </a>
          </div>
        )}
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">
          {job.publicNote ||
            "Your request is in our queue. Our team will review it and contact you."}
        </p>
        <button
          type="button"
          disabled={!!busy}
          onClick={refresh}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-semibold disabled:opacity-50"
        >
          <RefreshCw size={16} />
          {busy === "refresh" ? "Refreshing…" : "Refresh status"}
        </button>
      </section>
      <section className="rounded-2xl bg-[#102E3B] p-6 text-white">
        <h2 className="text-lg font-bold">Save your private tracking code</h2>
        <p className="mt-2 text-sm text-slate-300">
          Anyone who has this code can check your request. Keep it private and
          save it somewhere safe. No account is needed.
        </p>
        <p className="mt-4 select-all break-all rounded-lg bg-white/10 p-3 font-mono text-sm">
          {code}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setFeedback("Tracking code copied.");
              } catch {
                setFeedback("Select the tracking code to copy it manually.");
              }
            }}
            className="flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 font-semibold text-[#102E3B]"
          >
            <Copy size={16} />
            Copy code
          </button>
          <button
            type="button"
            onClick={downloadSlip}
            className="flex items-center gap-2 rounded-xl border border-white/30 px-4 py-3"
          >
            <Download size={16} />
            Save confirmation
          </button>
        </div>
      </section>
      {job.kind === "request" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <FileUp size={23} />
            Supporting documents
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            PDF, JPG and PNG up to 3 MB per file ({MAX_FILES} files maximum).
            {profile?.id === "nerd" && documentOptions.some(d=>d.types.includes("docx")) && " NERD project documents can also be DOCX."}
            Only attach the requested review copies. Do not upload NIN slips,
            signature images, medical details, passwords or payment card details.
          </p>
          {requirements.length > 0 && (
            <div className="mt-3 rounded-xl bg-[#F5FAF8] p-3 text-sm">
              <p className="font-bold text-teal-900">Checklist</p>
              <ul className="ml-5 mt-2 list-disc space-y-1 text-slate-700">
                {requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}
          {job.attachments.map((a) => (
            <div
              key={a.id}
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
            >
              <span className="min-w-0 break-all">{a.label && <strong className="block">{a.label}</strong>}{a.name}</span>
              <span className="font-semibold capitalize text-teal-800">
                {a.state}
              </span>
            </div>
          ))}
          {queue.length>0 && <div className="mt-4 rounded-xl border border-teal-200 p-4 space-y-3">
            <h3 className="font-bold">Files selected before submission</h3>
            <p className="text-sm text-slate-600">Your request is saved. Attach the files now; they are not uploaded yet.</p>
            {queue.map((d,i)=><div key={i} className="flex flex-wrap justify-between gap-2 text-sm"><span className="min-w-0 break-all">{d.label}: {d.file.name}</span><button type="button" disabled={!!busy} className="text-red-800 underline" onClick={()=>setQueue(q=>q.filter((_,idx)=>idx!==i))}>Remove</button></div>)}
            <button type="button" onClick={()=>void uploadSelected()} disabled={!uploads||closed||!!busy||slots>=MAX_FILES} className="rounded-lg bg-[#102E3B] p-3 font-bold text-white disabled:opacity-50">{busy==="queue"?"Attaching selected files…":"Attach selected files"}</button>
          </div>}
          {!closed && uploads && slots < MAX_FILES ? (
            <div className="mt-4 space-y-3">
              {documentOptions.length > 1 && (
                <label>Document type
                  <select value={documentLabel} disabled={!!busy} onChange={e => {setDocumentLabel(e.target.value);setFile(null);if(input.current)input.current.value="";}}>
                    <option value="">Choose document type</option>
                    {documentOptions.map(d => <option key={d.label}>{d.label}</option>)}
                  </select>
                </label>
              )}
              {selectedDocument && <p className="text-xs text-slate-600">Allowed: {selectedDocument.types.join(", ").toUpperCase()}</p>}
              <label>
                Select a document
                <input
                  type="file"
                  ref={input}
                  accept={accept}
                  disabled={!!busy || !selectedDocument}
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null);
                    setFeedback("");
                  }}
                />
              </label>
              <button
                type="button"
                disabled={!file || !!busy || !selectedDocument}
                onClick={upload}
                className="rounded-xl bg-[#102E3B] px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {busy === "upload" ? "Uploading…" : "Attach document"}
              </button>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              {closed
                ? "This request is closed."
                : !uploads
                  ? "Online document uploads are awaiting setup. Contact our team."
                  : "The attached file limit has been reached."}
            </p>
          )}
        </section>
      )}
      {feedback && (
        <p
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
        >
          {feedback}
        </p>
      )}
      <a
        href={
          WHATSAPP_URL +
          "?text=" +
          encodeURIComponent(
            "Hello Glorious Twins, I would like assistance with " +
              job.reference +
              ".",
          )
        }
        target="_blank"
        rel="noreferrer"
        className="inline-flex rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white"
      >
        Contact Glorious Twins about this job
      </a>
    </div>
  );
}
