"use client";
import {useState,useEffect} from "react";
import type { User } from "firebase/auth";
import { type StaffJob,type StaffEvent,money,timeLabel } from "@/lib/desk-types";
import { PAYMENT_METHODS, printReceipt, saveTextFile } from "@/lib/desk-payments";
import { readResponse } from "@/lib/desk-client";
import { FileDown, MessageCircle, Wallet, History } from "lucide-react";
import StaffReceiptShare from "./StaffReceiptShare";

export default function StaffBusinessTools({job,user,onUpdate}:{job:StaffJob;user:User;onUpdate:(job:StaffJob)=>void}){
 const [method,setMethod]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [reason,setReason]=useState("");
 const [events,setEvents]=useState<StaffEvent[]|null>(null);
 const [historyError,setHistoryError]=useState("");
 const [showHistory,setShowHistory]=useState(false);
 const [historyRevision,setHistoryRevision]=useState(0);
 useEffect(()=>{
  if(!showHistory)return;
  let active=true; setEvents(null);setHistoryError("");
  (async()=>{try{
    const r=await readResponse<{events:StaffEvent[]}>(await fetch("/api/staff/job?id="+encodeURIComponent(job.id),{headers:{Authorization:"Bearer "+await user.getIdToken()},cache:"no-store"}));
    if(active)setEvents(r.events);
  }catch(e){if(active)setHistoryError(e instanceof Error?e.message:"Unable to load activity.");}})();
  return()=>{active=false;};
 },[job.id,job.updatedAt,showHistory,user,historyRevision]);
 async function paymentAction(action:"recordPayment"|"voidPayment"){
  if(busy)return;
  if(!window.confirm(action==="recordPayment"?"Record the full saved service payment only if actually received?":"Void this receipt record? This does not refund money."))return;
  setBusy(true);setError("");
  try{
   const {job:updated}=await readResponse<{job:StaffJob}>(await fetch("/api/staff",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await user.getIdToken()},body:JSON.stringify({id:job.id,action,expectedUpdatedAt:job.updatedAt,method,amountKobo:job.quoteKobo,confirmed:true,reason})}));
   setMethod("");setReason("");onUpdate(updated);
  }catch(e){setError(e instanceof Error?e.message:"Could not save payment.");}finally{setBusy(false);}
 }
 const clean=job.contact.phone.replace(/[^0-9+]/g,"");
 const phone= /^0\d{10}$/.test(clean)?"234"+clean.slice(1):/^\+\d{8,15}$/.test(clean)?clean.slice(1):/^234\d{10}$/.test(clean)?clean:null;
 return <div className="space-y-4">
  <section className="rounded-xl border border-teal-200 bg-teal-50 p-4">
   <h3 className="flex items-center gap-2 font-bold"><Wallet size={18}/> Service payment</h3>
   {job.payment?<div className="mt-3 space-y-3">
    <p className="font-bold text-teal-800">Paid · {money(job.payment.amountKobo)}</p>
    <p className="break-all text-xs">{job.payment.receipt} · {job.payment.method}</p>
    <button type="button" className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white" onClick={()=>printReceipt(job,job.payment!)}>Print / save receipt</button>
    <StaffReceiptShare job={job} user={user} phone={phone} onPrepared={()=>setHistoryRevision(n=>n+1)} disabled={!!busy}/>
    <label className="block text-sm">Correction reason (only if incorrect)<input maxLength={200} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why was the record incorrect?"/></label>
    <button type="button" disabled={busy||reason.trim().length<5} onClick={()=>void paymentAction("voidPayment")} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Void payment record</button>
    <p className="text-xs text-slate-600">Voiding only corrects the record; it does not move or refund funds.</p>
   </div>:<div className="mt-3 space-y-3">
    <p className="font-bold text-slate-700">No payment recorded</p>
    <p className="text-sm">Saved service quotation: {job.quoteKobo===null?"Not quoted":money(job.quoteKobo)}. Confirm actual funds before marking paid.</p>
    <label className="block text-sm">Payment method<select value={method} onChange={e=>setMethod(e.target.value)} disabled={busy||!job.quoteKobo||job.status==="Cancelled"}><option value="">Choose method</option>{PAYMENT_METHODS.map(m=><option key={m}>{m}</option>)}</select></label>
    <button type="button" disabled={busy||!method||!job.quoteKobo||job.status==="Cancelled"} onClick={()=>void paymentAction("recordPayment")} className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Confirm full service payment</button>
    <p className="text-xs text-slate-600">Full service charges only. Not a payment gateway, official fee, partial payment or bank verification.</p>
   </div>}
   {error&&<p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
  </section>
  <div className="flex flex-wrap gap-2">
   <button type="button" disabled={busy} className="inline-flex items-center gap-1 rounded-lg border p-2 text-sm font-semibold disabled:opacity-50" onClick={async()=>{
     if(!window.confirm("Download a private application copy? Store it securely and remove it when no longer needed."))return;
     setBusy(true);setError("");
     try{
       const result=await readResponse<{content:string}>(await fetch("/api/staff",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await user.getIdToken()},body:JSON.stringify({id:job.id,action:"exportApplication"})}));
       saveTextFile(job.reference+"-application.txt",result.content);setHistoryRevision(n=>n+1);
     }catch(e){setError(e instanceof Error?e.message:"Could not export application.");}finally{setBusy(false);}
   }}><FileDown size={16}/>Download application</button>
   {phone&&<a className="inline-flex items-center gap-1 rounded-lg bg-green-700 p-2 text-sm font-semibold text-white" target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+phone+"?text="+encodeURIComponent("Hello from Glorious Twins Ltd. Update for request "+job.reference+": "+job.status+". Please check your private tracking page or contact us for details.")}><MessageCircle size={16}/> WhatsApp status update</a>}
  </div>
  <p className="text-xs text-slate-600">WhatsApp opens a draft for staff to review and send. Nothing is automatically sent.</p>
  <section className="rounded-xl border p-4">
   <button type="button" aria-expanded={showHistory} onClick={()=>setShowHistory(v=>!v)} className="flex items-center gap-2 font-bold"><History size={18}/> {showHistory?"Hide":"View"} staff activity</button>
   {showHistory&&(historyError?<p className="mt-3 text-sm text-red-800">{historyError}</p>:events===null?<p className="mt-3 text-sm">Loading activity…</p>:events.length===0?<p className="mt-3 text-sm">No recorded staff actions.</p>:<ul className="mt-3 max-h-80 space-y-2 overflow-auto">{events.map(e=><li key={e.id} className="rounded-lg border bg-slate-50 p-3 text-xs break-words"><strong className="capitalize">{e.action}{e.status?" · "+e.status:""}</strong><p>{e.staffEmail||e.staffUid} · {timeLabel(e.at)}</p>{e.receipt&&<p>{e.receipt} {typeof e.amountKobo==="number"?money(e.amountKobo):""}</p>}{e.reason&&<p>{e.reason}</p>}</li>)}</ul>)}
  </section>
 </div>
}
