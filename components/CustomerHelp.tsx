"use client";
import {useEffect,useState} from "react";
import { Phone,MessageCircle,Volume2, MapPin, HandHelping, Square } from "lucide-react";
import { BUSINESS_PHONE,WHATSAPP_URL,MAP_URL } from "@/lib/business";
import Link from "next/link";
export default function CustomerHelp({askHref,tracking=false,home=false}:{askHref?:string;tracking?:boolean;home?:boolean}){
 const [speaking,setSpeaking]=useState(false),[supported,setSupported]=useState(false),[feedback,setFeedback]=useState("");
 useEffect(()=>{setSupported("speechSynthesis" in window&&"SpeechSynthesisUtterance" in window);return()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();}},[]);
 function speak(){
  if(!supported)return;
  if(speaking){window.speechSynthesis.cancel();setSpeaking(false);return;}
  const guide=home?"Welcome to Glorious Twins. Choose a service or call our team for help. You can also open WhatsApp and send a voice note.":tracking?"Enter your private tracking code to check your request. If you do not know your code, call Glorious Twins for help.":"Choose the service you need. Fill in the information you know. Review your request. Save it to get a private tracking code, or talk to our staff on WhatsApp. If the form is difficult, choose ask for help or call us. Do not share passwords or your national identity number.";
  try {
   const message=new SpeechSynthesisUtterance(guide);message.lang="en-NG";message.rate=.9;
   message.onend=()=>setSpeaking(false);message.onerror=()=>{setSpeaking(false);setFeedback("Audio is not available on this device. Please call or use WhatsApp.");};
   window.speechSynthesis.cancel();setSpeaking(true);setFeedback("");window.speechSynthesis.speak(message);
  }catch{setSpeaking(false);setFeedback("Audio is not available on this device.");}
 }
 return <section className="rounded-2xl border border-teal-200 bg-[#F1F7F4] p-4 sm:p-5">
  <h2 className="flex items-center gap-2 text-lg font-bold text-[#102E3B]"><HandHelping size={22}/> Need help?</h2>
  <p className="mt-1 text-sm leading-6 text-slate-700">You don't have to fill the long form yourself. Call us, send a WhatsApp voice note, or visit our shop.</p>
  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
   <a href={"tel:+"+BUSINESS_PHONE} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#102E3B] p-3 text-sm font-bold text-white"><Phone size={20}/> Call us</a>
   <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green-700 p-3 text-sm font-bold text-white"><MessageCircle size={20}/> WhatsApp / voice note</a>
   {askHref&&<Link href={askHref} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-300 bg-white p-3 text-sm font-bold text-teal-900"><HandHelping size={20}/> Ask staff for help</Link>}
   {supported&&<button type="button" onClick={speak} className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-300 bg-white p-3 text-sm font-bold text-teal-900">{speaking?<Square size={18}/>:<Volume2 size={20}/>} {speaking?"Stop audio":"Read instructions aloud"}</button>}
  </div>
  <a href={MAP_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-900 underline"><MapPin size={16}/> Get directions to our UI shop</a>
  {feedback&&<p role="status" className="mt-2 text-sm">{feedback}</p>}
 </section>
}
