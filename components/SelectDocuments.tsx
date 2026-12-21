"use client";
import {useState,useRef} from "react";
import {uploadDocuments, type DocumentSpec} from "@/lib/application-profiles";
import {MAX_FILE_BYTES,MAX_FILES} from "@/lib/desk-types";
export type QueuedDocument = {file:File; label:string};
export default function SelectDocuments({group,service,specs,queue,onChange,disabled}:{group:string;service:string;specs?:DocumentSpec[];queue:QueuedDocument[];onChange:(queue:QueuedDocument[])=>void;disabled:boolean}){
 const options=specs??uploadDocuments(group,service);
 const [label,setLabel]=useState("");
 const [error,setError]=useState("");
 const input=useRef<HTMLInputElement>(null);
 const chosen=options.find(o=>o.label===label)??(options.length===1?options[0]:undefined);
 return <section className="my-4 rounded-xl border bg-white p-4 space-y-3">
  <h3 className="font-bold">Select supporting documents (optional)</h3>
  <p className="text-sm text-slate-600">Choose up to {MAX_FILES} files (3 MB each). They stay on this device until your online request is saved and you attach them. For WhatsApp-only requests, attach files manually.</p>
  {options.length>1&&<label>Document type<select value={label} disabled={disabled} onChange={e=>{setLabel(e.target.value);if(input.current)input.current.value="";}}><option value="">Select document type</option>{options.map(o=><option key={o.label}>{o.label}</option>)}</select></label>}
  <label>Choose a file<input ref={input} type="file" disabled={disabled||!chosen||queue.length>=MAX_FILES} accept={chosen?.types.map(t=>t==="jpg"?".jpg,.jpeg":"."+t).join(",")} onChange={e=>{
   setError("");const file=e.target.files?.[0];e.target.value="";
   if(!file||!chosen)return;
   if(!file.size||file.size>MAX_FILE_BYTES){setError("Each file must be between 1 byte and 3 MB.");return;}
   const ext=file.name.split(".").at(-1)?.toLowerCase();if(!chosen.types.some(t=>t===ext||t==="jpg"&&ext==="jpeg")){setError("Select the correct file format.");return;}
   if(queue.length>=MAX_FILES)return;
   onChange([...queue,{file,label:chosen.label}]);
  }}/></label>
  {queue.map((d,i)=><div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><span className="min-w-0 break-all"><strong className="block">{d.label}</strong>{d.file.name}</span><button disabled={disabled} type="button" className="text-red-800 underline" onClick={()=>onChange(queue.filter((_,idx)=>idx!==i))}>Remove</button></div>)}
  {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
 </section>;
}
