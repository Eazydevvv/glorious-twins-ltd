import type { GuestJob, ManualPayment } from "./desk-types";
import { money, timeLabel } from "./desk-types";
import { BUSINESS_ADDRESS } from "./business";

export const PAYMENT_METHODS = ["Bank transfer", "Cash", "POS", "Other confirmed payment"] as const;
export function receiptText(job: GuestJob, payment: ManualPayment) {
  return [
    "GLORIOUS TWINS LTD", BUSINESS_ADDRESS,
    "SERVICE PAYMENT RECEIPT — manually confirmed by staff",
    "Receipt: " + payment.receipt,
    "Request: " + job.reference,
    "Service: " + job.service,
    "Amount received: " + money(payment.amountKobo),
    "Method: " + payment.method,
    "Recorded: " + timeLabel(payment.recordedAt) + " (Nigeria time)",
    "This confirms the Glorious Twins service charge only. Not a university/government fee receipt.",
    "Correction: confirm the current receipt status with Glorious Twins.",
  ].join("\n");
}
export function saveTextFile(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], {type:"text/plain;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function printReceipt(job: GuestJob, payment: ManualPayment) {
  const tab = window.open("", "_blank", "width=650,height=800");
  if (!tab) {saveTextFile(payment.receipt + ".txt", receiptText(job,payment)); return;}
  tab.opener = null;
  tab.document.title = payment.receipt;
  const pre = tab.document.createElement("pre");
  pre.textContent = receiptText(job,payment);
  pre.style.cssText = "white-space:pre-wrap;font:16px/1.6 system-ui;max-width:600px;margin:2rem auto;";
  tab.document.body.append(pre);
  tab.focus(); tab.print();
}
export function nigeriaDay(timestamp: number) {
  return new Intl.DateTimeFormat("en-CA", {timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).format(timestamp);
}
