"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {loadDraft,loadTicket,clearGuestSession,type SavedDraft,type SavedTicket} from "@/lib/guest-session";
import { RotateCcw, Trash2 } from "lucide-react";
export default function GuestResume(){
 const [draft,setDraft]=useState<SavedDraft|null>(null),[ticket,setTicket]=useState<SavedTicket|null>(null);
 useEffect(()=>{setDraft(loadDraft());setTicket(loadTicket());},[]);
 if(!draft&&!ticket)return null;
 return <section className="mx-auto max-w-7xl px-5 pt-5">
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4">
   <div><p className="font-bold text-teal-900">Continue where you stopped</p><p className="mt-1 text-xs text-slate-600">Saved in this browser tab. No account needed.</p></div>
   <div className="flex flex-wrap gap-2">
    {draft&&<Link className="flex items-center gap-2 rounded-lg bg-[#102E3B] px-4 py-3 text-sm font-bold text-white" href={draft.route}><RotateCcw size={16}/> Continue form</Link>}
    {ticket&&<Link href="/track" className="rounded-lg border border-teal-300 bg-white px-4 py-3 text-sm font-bold text-teal-900">Track last request</Link>}
    <button type="button" onClick={()=>{clearGuestSession();setDraft(null);setTicket(null);}} className="flex items-center gap-1 rounded-lg border px-3 py-3 text-sm text-slate-700"><Trash2 size={16}/> Forget saved info</button>
   </div>
  </div>
 </section>;
}
