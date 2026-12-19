"use client";
import {useState} from "react";
import { FileDown, Copy, MessageCircle, ReceiptText } from "lucide-react";
import type { StaffJob } from "@/lib/desk-types";
import type { User } from "firebase/auth";
import {readResponse} from "@/lib/desk-client";
import { saveTextFile } from "@/lib/desk-payments";

export default function StaffReceiptShare({job,user,phone,onPrepared,disabled}:{job:StaffJob;user:User;phone:string|null;onPrepared:()=>void;disabled:boolean}){
 const [prepared,setPrepared]=useState<{receipt:string;content:string}|null>(null);
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(""),[error,setError]=useState("");
 if(!job.payment)return null;
 const payment=job.payment;
 const sharing=prepared?.receipt===payment.receipt?prepared:null;
 async function prepare(){
  if(busy||disabled)return;
  setPrepared(null);setFeedback("");setError("");setBusy(true);
  try{
   const result=await readResponse<{receipt:string;content:string}>(await fetch("/api/staff",{
    method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await user.getIdToken()},
    body:JSON.stringify({id:job.id,action:"prepareReceipt",expectedReceipt:payment.receipt}),cache:"no-store"
   }));
   setPrepared(result);onPrepared();
  }catch(e){setError(e instanceof Error?e.message:"Could not prepare receipt.");}finally{setBusy(false);}
 }
 return <section className="rounded-xl border border-green-200 bg-white p-3 space-y-3">
  <button type="button" disabled={busy||disabled} onClick={prepare}
    className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
    <ReceiptText size={18}/> {busy?"Checking payment…":"Prepare receipt to send"}
  </button>
  {!sharing&&<p className="text-xs leading-5 text-slate-600">Check the current payment record before sharing a receipt with the customer.</p>}
  {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
  {sharing&&<>
   <div className="rounded-lg bg-green-50 p-3 text-sm text-slate-800">
    <p className="font-bold">Review receipt before sending</p>
    <p className="mt-1 text-xs">{phone?"Confirm the recipient: +"+phone:"No usable WhatsApp number on this request. Confirm the customer's contact before sending."}</p>
    <textarea aria-label="Receipt message" value={sharing.content} readOnly rows={9} className="mt-2 w-full rounded-lg border bg-white p-2 text-xs leading-5" onFocus={e=>e.currentTarget.select()}/>
   </div>
   <div className="flex flex-wrap gap-2">
    <button type="button" disabled={disabled} className="inline-flex items-center gap-1 rounded-lg border px-3 py-3 text-sm font-semibold disabled:opacity-50" onClick={async()=>{
      try{await navigator.clipboard.writeText(sharing.content);setFeedback("Receipt copied. Open the customer's chat, paste and send it.");}catch{setFeedback("Select and copy the receipt text above manually.");}
    }}><Copy size={16}/>Copy receipt</button>
    {phone&&!disabled&&<a href={"https://wa.me/"+phone} rel="noopener noreferrer" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-3 py-3 text-sm font-bold text-white"><MessageCircle size={16}/>Open customer WhatsApp</a>}
    <button type="button" disabled={disabled} onClick={()=>saveTextFile(sharing.receipt+".txt",sharing.content)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-3 text-sm font-semibold disabled:opacity-50"><FileDown size={16}/>Save receipt text</button>
   </div>
   {feedback&&<p role="status" className="text-xs font-semibold text-green-900">{feedback}</p>}
   <p className="text-xs leading-5 text-slate-600">Send the reviewed receipt manually. For a PDF, use Print / save receipt and attach it in WhatsApp. No customer login or private tracking code is needed to send the receipt. Nothing is automatically delivered.</p>
   <button type="button" onClick={()=>{setPrepared(null);setFeedback("");}} className="text-xs font-semibold text-slate-700 underline">Close receipt preview</button>
  </>}
 </section>;
}
