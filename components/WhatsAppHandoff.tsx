"use client";
import { useState } from "react";
import { Copy, MessageCircle, CheckCircle2 } from "lucide-react";

// No customer details in the WhatsApp destination URL, even on a direct-only request.
// The user explicitly copies and pastes the reviewed message in their own chat.
export default function WhatsAppHandoff({
  message, phone, saved,
}: { message: string; phone: string; saved: boolean }) {
  const [feedback, setFeedback] = useState("");
  const validPhone = /^[1-9]\d{7,14}$/.test(phone);
  return (
    <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-teal-900">
        <MessageCircle size={20} /> {saved ? "Share your request on WhatsApp (optional)" : "Option 2 — WhatsApp instead"}
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        Copy the reviewed contact and request information, open our WhatsApp chat, then paste and send the message yourself.
        {saved ? " Your public request reference is included, not the private tracking code." : " This option does not submit an online request or issue a tracking code."}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-600">
        Only share the details you intend to send. Never include NIN, passwords, OTPs, bank information or identity documents in the message.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded-xl border border-teal-300 bg-white px-3 py-3 font-semibold text-teal-900"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message);
              setFeedback("Details copied. Open WhatsApp, paste the message and review before sending.");
            } catch {
              setFeedback("Clipboard unavailable. Expand the message below and copy it manually.");
            }
          }}
        >
          <Copy size={18} /> Copy request details
        </button>
        {validPhone ? (
          <a href={"https://wa.me/" + phone} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-[#087B55] px-3 py-3 font-bold text-white">
            <MessageCircle size={18} /> Open WhatsApp
          </a>
        ) : <p className="self-center text-sm text-slate-600">WhatsApp is awaiting setup.</p>}
      </div>
      {feedback && <p role="status" className="mt-3 flex items-start gap-2 text-sm text-teal-900"><CheckCircle2 className="mt-0.5 shrink-0" size={16}/>{feedback}</p>}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-teal-900">View message / copy manually</summary>
        <textarea aria-label="Reviewed WhatsApp message" readOnly value={message} rows={8} className="mt-2 block w-full rounded-xl border bg-white p-3 text-sm" onFocus={e => e.currentTarget.select()} />
      </details>
    </section>
  );
}
