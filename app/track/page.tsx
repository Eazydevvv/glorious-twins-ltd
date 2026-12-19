"use client";
import { useEffect,useState } from "react";
import Navbar from "@/components/Navbar";
import GuestJobPanel from "@/components/GuestJobPanel";
import CustomerHelp from "@/components/CustomerHelp";
import { postGuest } from "@/lib/desk-client";
import type { GuestJob } from "@/lib/desk-types";
import { TRACK_CODE_RE } from "@/lib/desk-types";
import { loadTicket,saveTicket,clearTicket,remembers,setRemember } from "@/lib/guest-session";
import Link from "next/link";
type Active={code:string;job:GuestJob;uploadsEnabled:boolean};
export default function TrackingPage() {
  const [code, setCode] = useState("");
  const [active, setActive] = useState<Active|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remember,setRememberState]=useState(false);
  const [savedFeedback,setSavedFeedback]=useState("");
  useEffect(()=>{
    const enabled=remembers();setRememberState(enabled);
    const ticket=loadTicket();
    if(!ticket)return;
    let live=true;
    setCode(ticket.code);setBusy(true);
    setSavedFeedback("Your previous tracking code was found in this tab.");
    postGuest({action:"track",code:ticket.code}).then(data=>{
      if(!live)return;
      setActive({code:ticket.code,...data});
      saveTicket({...ticket,confirmed:true});
    }).catch(e=>{if(live)setError(e instanceof Error?e.message:"Could not open the saved request.");})
      .finally(()=>{if(live)setBusy(false);});
    return()=>{live=false;};
  },[]);
  async function find(){
    if(busy)return;
    const key=code.trim().toUpperCase();
    if(!TRACK_CODE_RE.test(key)){setError("Enter your full private tracking code (GT- followed by 32 characters).");return;}
    setBusy(true);setError("");setActive(null);
    try{
      const data=await postGuest({action:"track",code:key});
      setActive({code:key,...data});
      if(remember){
        const prior=loadTicket();
        const saved=saveTicket({route:prior?.code===key?prior.route:"/request",code:key,confirmed:true,resumeOnRequest:prior?.code===key?prior.resumeOnRequest!==false:false});
        setSavedFeedback(saved?"Tracking code saved in this tab.":"This browser could not remember the code.");
      }
    }catch(e){setError(e instanceof Error?e.message:"Could not find request.");}finally{setBusy(false);}
  }
  return (
    <>
      <Navbar />
      <main className="gt mx-auto max-w-3xl px-5 py-12 md:py-16">
        <h1 className="text-3xl font-bold md:text-4xl">Track your request</h1>
        <p className="mt-3 max-w-xl text-slate-600">
          Enter your private tracking code to check progress, quotations and attached documents.
        </p>
        <div className="mt-5"><CustomerHelp tracking/></div>
        <form
          className="my-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
          onSubmit={e=>{e.preventDefault();void find();}}
        >
          <label>
            Private tracking code
            <input value={code} onChange={e=>{setCode(e.target.value);setActive(null);setError("");}}
              placeholder="GT-…" autoCapitalize="characters" maxLength={40} required disabled={busy}/>
          </label>
          <label className="flex items-start gap-2 !font-normal text-sm">
            <input type="checkbox" className="!mt-1 !w-4 shrink-0" checked={remember} disabled={busy} onChange={e=>{
              const value=e.target.checked;setRemember(value);setRememberState(value);
              if(value&&active){saveTicket({route:"/request",code:active.code,confirmed:true,resumeOnRequest:false});setSavedFeedback("Tracking code remembered in this tab.");}
              else if(!value)setSavedFeedback("Saved information cleared. Save your tracking confirmation if needed.");
            }}/>
            Remember tracking code in this tab
          </label>
          <p className="text-xs text-slate-600">If you share a computer, turn this off. The code grants access to your request. It can be restored in this tab for up to 24 hours.</p>
          <button disabled={busy} className="w-full rounded-xl bg-[#102E3B] p-4 font-bold text-white disabled:opacity-50">
            {busy ? "Looking up request…" : "Find my request"}
          </button>
          {savedFeedback&&<p role="status" className="text-sm font-medium text-teal-800">{savedFeedback}</p>}
          {(code||active)&&<button type="button" disabled={busy} className="text-sm font-semibold text-red-800 underline" onClick={()=>{
            if(window.confirm("Forget your tracking code on this device? Your request remains saved at Glorious Twins.")){clearTicket();setCode("");setActive(null);setError("");setSavedFeedback("Saved tracking code cleared.");}
          }}>Forget saved tracking code</button>}
          {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
        </form>
        {active&&<GuestJobPanel key={active.code} code={active.code} initialJob={active.job} initialUploads={active.uploadsEnabled}/>}
        <Link href="/#services" className="mt-5 inline-block text-sm font-semibold text-teal-800 underline">Start a new service request</Link>
      </main>
    </>
  );
}
