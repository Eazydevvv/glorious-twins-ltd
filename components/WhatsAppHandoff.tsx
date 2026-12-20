"use client";
import { useState } from "react";
import { Copy, MessageCircle, CheckCircle2 } from "lucide-react";
import { whatsappRequest } from "@/lib/whatsapp-request";

export default function WhatsAppHandoff({
  message, phone, saved, disabled=false, preview,
}: { message: string; phone: string; saved: boolean; disabled?:boolean; preview?:string }) {
  const [feedback, setFeedback] = useState("");
  const [confirmed,setConfirmed]=useState(false);
  const validPhone = /^[1-9]\d{7,14}$/.test(phone);
  const outgoing=whatsappRequest(message,phone,saved,preview);
  return (
    <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-teal-900">
        <MessageCircle size={20} /> {saved ? "Share your request on WhatsApp (optional)" : "Option 2 — WhatsApp instead"}
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        {saved ? "Open our chat with your public reference already filled in. Staff can find the saved details using that reference." :
          "Open our chat with the request details shown below already filled in. Review the message and press Send yourself. This does not create an online request or tracking code."}
      </p>
      {!saved&&(outgoing.omitted||outgoing.shortened)&&<p className="mt-2 rounded-lg bg-white p-3 text-xs leading-5 text-slate-700">
        {outgoing.shortened?"This form is too long for a reliable prefilled link. A short summary will open automatically. ":"Private fields such as birth date, addresses, identification and third-party contacts are not placed in the link. "}
        For all reviewed details, use Copy request details and paste them into the chat yourself, or submit the online request securely.
      </p>}
      <label className="mt-3 block text-sm font-semibold">Message that will open in WhatsApp
        <textarea aria-label="WhatsApp prefilled message" className="mt-2 block w-full rounded-xl border bg-white p-3 text-sm" readOnly value={outgoing.text} rows={Math.min(8,Math.max(3,outgoing.text.split("\n").length))}/>
      </label>
      <p className="mt-2 text-xs leading-5 text-slate-600">
        Opening WhatsApp shares this preview with WhatsApp through a link. Check that it contains no passwords, OTPs, identity numbers, bank details or private tracking codes. Attach documents manually in the chat if appropriate.
      </p>
      <label className="mt-3 flex items-start gap-2 !font-normal text-sm">
        <input className="!mt-1 !w-4 shrink-0" type="checkbox" checked={confirmed} disabled={disabled} onChange={e=>setConfirmed(e.target.checked)}/>
        I have reviewed the message and want to open it in WhatsApp.
      </label>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button" disabled={disabled}
          className="flex items-center justify-center gap-2 rounded-xl border border-teal-300 bg-white px-3 py-3 font-semibold text-teal-900 disabled:opacity-50"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(outgoing.copy);
              setFeedback("Details copied. Open WhatsApp, paste the full message and review before sending.");
            } catch {
              setFeedback("Clipboard unavailable. Expand the message below and copy it manually.");
            }
          }}
        >
          <Copy size={18} /> Copy request details
        </button>
        {validPhone ? (
          <a href={confirmed&&!disabled?outgoing.url:undefined} aria-disabled={!confirmed||disabled}
            onClick={e=>{if(!confirmed||disabled){e.preventDefault();setFeedback("Tick the review checkbox first.");}}}
            target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
            className={"flex items-center justify-center gap-2 rounded-xl bg-[#087B55] px-3 py-3 font-bold text-white "+(!confirmed||disabled?"opacity-50 cursor-not-allowed":"")}>
            <MessageCircle size={18} /> Open WhatsApp
          </a>
        ) : <p className="self-center text-sm text-slate-600">WhatsApp is awaiting setup.</p>}
      </div>
      {feedback && <p role="status" className="mt-3 flex items-start gap-2 text-sm text-teal-900"><CheckCircle2 className="mt-0.5 shrink-0" size={16}/>{feedback}</p>}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-teal-900">View full reviewed message / copy manually</summary>
        <textarea aria-label="Reviewed WhatsApp message" readOnly value={outgoing.copy} rows={8} className="mt-2 block w-full rounded-xl border bg-white p-3 text-sm" onFocus={e => e.currentTarget.select()} />
      </details>
    </section>
  );
}
