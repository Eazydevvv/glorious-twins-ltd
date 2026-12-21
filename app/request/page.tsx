"use client";
import { Suspense, useState, useEffect, useRef, useId, type ChangeEvent } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  resolveItem,
  isUiGroup,
  academicFields,
  otherTranscriptFields,
  checkAcademicDetails,
  type AcademicField,
} from "@/lib/catalog";
import { suggestionsFor,sessionChoices,yearChoices,feeSuggestions } from "@/lib/form-choices";
import { validateContact,checkPrinting,printingOptions,checkGeneral,digitalHelpOptions } from "@/lib/request-validation";
import ServiceGuide from "@/components/ServiceGuide";
import { useCatalog } from "@/lib/use-catalog";
import {
  liveGroups,
  liveGuide,
  resolveLiveGroup,
  type CatalogState,
} from "@/lib/catalog-model";
import Link from "next/link";
import { WHATSAPP_URL } from "@/lib/business";
import { BUSINESS_PHONE } from "@/lib/business";
import { postGuest, newTrackingCode } from "@/lib/desk-client";
import type { GuestJob } from "@/lib/desk-types";
import GuestJobPanel from "@/components/GuestJobPanel";
import { prefilledReview } from "@/lib/whatsapp-request";
import WhatsAppHandoff from "@/components/WhatsAppHandoff";
import SelectDocuments, {type QueuedDocument} from "@/components/SelectDocuments";
import CustomerHelp from "@/components/CustomerHelp";
import { loadDraft,saveDraft,loadTicket,saveTicket,clearDraft,clearTicket,remembers,setRemember,formSnapshot,restoreFields } from "@/lib/guest-session";
import { affidavitFields, checkAffidavitDetails, isAffidavitService } from "@/lib/affidavit";
import { profileFor, profileFields, profileName, validateProfile, THIRD_PARTY_PERMISSION, nerdModeLabel, nerdStageNeedsProject, NERD_STAGES } from "@/lib/application-profiles";

function options(label: string, values: readonly string[]) {
  return (
    <label>
      {label}
      <select name={label} required defaultValue="">
        <option value="" disabled>
          Choose an option
        </option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function AcademicInput({
  field, choice, setChoice, suggestions=[],
}: {
  field: AcademicField;
  choice?: string;
  setChoice?: (value: string) => void;
  suggestions?: readonly string[];
}) {
  const id=useId();
  const inputRef=useRef<HTMLInputElement>(null);
  const label = field.name + (field.required ? "" : " (optional)");
  const hint = field.hint || (/Matric/i.test(field.name)?"Your student identification number.":/Faculty/i.test(field.name)?"The faculty your department belongs to.":/LGA|Local Government Area/i.test(field.name)?"Your local government area.":/Surname/i.test(field.name)?"Your family name.":undefined);
  const fixedChoices=field.type==="session"?sessionChoices():field.name.endsWith("(year)")?yearChoices():field.type==="select"?field.choices:undefined;
  const inputType=field.type==="date"?"date":field.name.endsWith(" Email")?"email":/ Phone$/i.test(field.name)?"tel":"text";
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      {fixedChoices ? (
        <select id={id} name={field.name} required={field.required}
          aria-describedby={hint?id+"-hint":undefined}
          {...(setChoice?{value:choice??"",onChange:(e:ChangeEvent<HTMLSelectElement>)=>setChoice(e.target.value)}:{defaultValue:""})}>
          <option value="" disabled={field.required}>{field.type==="session"?"Choose academic session":field.name.endsWith("(year)")?"Choose year":"Choose an option"}</option>
          {fixedChoices.map(v=><option key={v}>{v}</option>)}
        </select>
      ) : field.type==="textarea" ? (
        <textarea id={id} name={field.name} maxLength={field.max??160} required={field.required} aria-describedby={hint?id+"-hint":undefined}/>
      ) : (
        <>
          {suggestions.length>0&&<select aria-label={"Choose a "+field.name+" suggestion"} value="" className="!bg-slate-50"
            onChange={e=>{
              if(inputRef.current && e.target.value) {
                inputRef.current.value=e.target.value;
              }
            }}>
            <option value="">Choose from common options (optional)</option>
            {suggestions.map(v=><option key={v}>{v}</option>)}
          </select>}
          <input id={id} ref={inputRef} name={field.name} type={inputType}
            required={field.required} maxLength={field.max??160}
            placeholder={suggestions.length?"Or enter the exact value":undefined}
            aria-describedby={hint?id+"-hint":undefined}
            min={field.type==="date"?"1900-01-01":undefined}
            max={field.type==="date"?new Date().toISOString().slice(0,10):undefined}
          />
        </>
      )}
      {hint&&<span id={id+"-hint"} className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </div>
  );
}
function Desk({
  catalog,
  initialGroup,
  uploadsEnabled,
}: {
  catalog: CatalogState;
  initialGroup: string[];
  uploadsEnabled:boolean;
}) {
  const p = useSearchParams();
  const route="/request"+(p.toString()?"?"+p.toString():"");
  const groups = liveGroups(catalog);
  const [restored] = useState(()=>{const d=loadDraft();return d?.route===route&&groups.some(g=>g[0]===d.groupId&&g.includes(d.service))?d:null;});
  const [resume] = useState(()=>{const t=loadTicket();return t?.route===route&&t.resumeOnRequest!==false?t:null;});
  const [remember,setRememberState]=useState(()=>remembers());
  const [ticketRemembered,setTicketRemembered]=useState(false);
  const [saveFeedback,setSaveFeedback]=useState(restored?"Your unfinished form was restored. Review the details and tick the consent box again.":"");
  const [revision,setRevision]=useState(0);
  const [recovery,setRecovery]=useState<"idle"|"loading"|"error">(resume?"loading":"idle");
  const [retryRecovery,setRetryRecovery]=useState(0);
  const [pendingCode,setPendingCode]=useState(resume&&!resume.confirmed?resume.code:"");
  const [group, setGroup] = useState(()=>groups.find(g=>g[0]===restored?.groupId)??initialGroup);
  const [item, setItem] = useState(()=>restored?.service??resolveItem(group, p.get("item")));
  const [ask, setAsk] = useState(()=>restored?.ask??(p.get("ask") === "1"));
  const [faculty,setFaculty]=useState(restored?.fields.Faculty??"");
  const [school, setSchool] = useState(restored?.fields.Institution??"");
  const [queue,setQueue]=useState<QueuedDocument[]>([]);
  const [msg, setMsg] = useState("");
  const [whatsappPreview,setWhatsappPreview]=useState("");
  const [academicChoice, setAcademicChoice] = useState<Record<string, string>>(()=>({
    ...(restored?.fields["Transcript type"]?{"Transcript type":restored.fields["Transcript type"]}:{}),
    ...(restored?.fields.Fulfilment?{Fulfilment:restored.fields.Fulfilment}:{}),
    "Programme Type": nerdModeLabel(restored?.fields["Programme Type"]) || nerdModeLabel(p.get("mode")),
    "NERD assistance stage": NERD_STAGES.find(stage=>stage===restored?.fields["NERD assistance stage"]) ?? "",
  }));
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  const submitLock=useRef(false);
  const [invalidNotice,setInvalidNotice]=useState("");
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{
    code: string;
    job: GuestJob;
    uploadsEnabled: boolean;
  } | null>(null);
  const [pages, setPages] = useState(restored?.fields.Pages??"");
  const [copies, setCopies] = useState(restored?.fields.Copies??"1");
  const [sides, setSides] = useState(restored?.fields.Sides??"");
  const formRef=useRef<HTMLFormElement>(null);
  const formErrorRef=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{if(error)formErrorRef.current?.focus();},[error]);
  const restoredOnce=useRef(false);
  const recoverRef=useRef(resume);
  useEffect(()=>{
    if(restoredOnce.current||!formRef.current||recovery!=="idle")return;
    if(restored)restoreFields(formRef.current,restored.fields,new Set(["Category","Service","Transcript type","Fulfilment","Programme Type","NERD assistance stage","Pages","Copies","Sides",...(!isUiGroup(group[0])&&!profileFor(group[0],item)?["Institution"]:[])]));
    restoredOnce.current=true;
  },[restored,group,item,recovery]);
  useEffect(()=>{
    if(!remember||!revision||busy||created||recovery!=="idle"||!formRef.current)return;
    const ok=saveDraft({route,groupId:group[0],service:item,ask,fields:formSnapshot(formRef.current)});
    setSaveFeedback(ok?"Form saved in this tab. You can refresh and continue.":"This browser could not save the form. Avoid refreshing.");
  },[revision,remember,busy,created,recovery,route,group,item,ask,school,academicChoice,pages,copies,sides]);
  useEffect(()=>{
    function flush(){if(remember&&revision&&!busy&&!created&&recovery==="idle"&&formRef.current)saveDraft({route,groupId:group[0],service:item,ask,fields:formSnapshot(formRef.current)});}
    window.addEventListener("pagehide",flush);
    return()=>window.removeEventListener("pagehide",flush);
  },[remember,revision,busy,created,recovery,route,group,item,ask]);
  useEffect(()=>{
    const ticket=recoverRef.current;if(!ticket||recovery!=="loading")return;
    let active=true;
    postGuest({action:"track",code:ticket.code}).then(result=>{
      if(!active)return;
      clearDraft();setTicketRemembered(saveTicket({route,code:ticket.code,confirmed:true}));
      setPendingCode("");setCreated({code:ticket.code,...result});setRecovery("idle");
    }).catch(()=>{if(active)setRecovery("error");});
    return()=>{active=false;};
  },[route,recovery,retryRecovery]);
  function clearForm(){
    if(!window.confirm(pendingCode?"Clear this unfinished form? The prior submission might already exist; its tracking code remains available on Track request.":"Clear this unfinished form and start again?"))return;
    clearDraft();if(pendingCode){const ticket=loadTicket();if(ticket?.route===route)saveTicket({...ticket,resumeOnRequest:false});}recoverRef.current=null;setPendingCode("");setRecovery("idle");
    formRef.current?.reset();restoredOnce.current=true;
    setGroup(initialGroup);setItem(resolveItem(initialGroup,p.get("item")));setAsk(p.get("ask")==="1");setSchool("");setFaculty("");setAcademicChoice({"Programme Type":nerdModeLabel(p.get("mode"))});setPages("");setCopies("1");setSides("");setQueue([]);setMsg("");setDraft(null);setError("");setRevision(0);setSaveFeedback("Saved form cleared.");
  }
  function startAnother(){
    // Do not delete the submitted server request. Keep its code in the track page
    // unless the user explicitly chooses to forget it.
    formRef.current?.reset();recoverRef.current=null;setPendingCode("");setCreated(null);setRecovery("idle");setQueue([]);setMsg("");setDraft(null);setRevision(0);
    clearDraft();setGroup(initialGroup);setItem(resolveItem(initialGroup,p.get("item")));setAsk(p.get("ask")==="1");setSchool("");setFaculty("");setAcademicChoice({"Programme Type":nerdModeLabel(p.get("mode"))});setPages("");setCopies("1");setSides("");setError("");setSaveFeedback("");
    const t=loadTicket();if(t?.route===route)saveTicket({...t,resumeOnRequest:false});
    restoredOnce.current=true;
  }
  const pageCount = Math.max(
    0,
    Math.min(99999, Math.floor(Number(pages) || 0)),
  );
  const copyCount = Math.max(
    0,
    Math.min(99999, Math.floor(Number(copies) || 0)),
  );
  const phone = process.env.NEXT_PUBLIC_GT_WHATSAPP?.trim() || BUSINESS_PHONE;
  async function submitRequest() {
    if (!draft || submitLock.current) return;
    submitLock.current=true;
    setBusy(true);
    setError("");
    const code=String(draft.code);
    setPendingCode(code);
    if(remember){
      if(formRef.current)saveDraft({route,groupId:group[0],service:item,ask,fields:formSnapshot(formRef.current)});
      saveTicket({route,code,confirmed:false});
    }
    try {
      const result = await postGuest(draft);
      clearDraft();
      setTicketRemembered(remember&&saveTicket({route,code,confirmed:true}));
      setPendingCode("");
      setCreated({ code, ...result });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save. Retry with the same request.",
      );
    } finally {
      submitLock.current=false;
      setBusy(false);
    }
  }
  if(recovery!=="idle"&&!created)return <main className="gt mx-auto max-w-2xl px-5 py-12">
    <h1 className="text-2xl font-bold">Find your last request</h1>
    <p role="status" className="mt-3 text-slate-700">{recovery==="loading"?"Checking your saved request…":"We couldn't open the saved request right now. Try again before sending a new one."}</p>
    {recovery==="error"&&<div className="mt-4 space-y-3">
      <button type="button" onClick={()=>{setRecovery("loading");setRetryRecovery(n=>n+1);}} className="rounded-xl bg-[#102E3B] px-4 py-3 font-bold text-white">Try again</button>
      {!resume?.confirmed&&<button type="button" onClick={()=>{recoverRef.current=null;setRecovery("idle");setSaveFeedback("Your previous submission could not be confirmed. Review the same details and retry using the same request code.");}} className="block rounded-lg border px-4 py-3 font-semibold">Return to unfinished form</button>}
      <Link href="/track" className="block text-teal-800 underline">Track request</Link>
      <button type="button" onClick={()=>{if(window.confirm("Start another request? Your earlier request may already exist."))startAnother();}} className="block text-sm text-slate-700 underline">Start a different request</button>
      <button type="button" onClick={()=>{if(window.confirm("Forget your saved code on this device? Your request stays with staff.")){clearTicket();startAnother();}}} className="block text-sm text-red-800 underline">Forget saved request</button>
    </div>}
  </main>;
  if (created)
    return (
      <main className="gt mx-auto max-w-3xl px-5 py-12">
        <h1 className="mb-5 text-3xl font-bold">Request received</h1>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button type="button" className="rounded-lg border px-4 py-2 font-semibold" onClick={startAnother}>Start another request</button>
          <button type="button" className="text-sm font-semibold text-red-800 underline" onClick={()=>{if(window.confirm("Forget saved information on this device? Save your tracking code first.")){clearTicket();clearDraft();setRemember(false);setRememberState(false);startAnother();}}}>Forget on this device</button>
        </div>
        {<p className="mb-3 text-xs text-slate-600">{ticketRemembered?"Your private tracking code is remembered in this tab; save the confirmation for later.":"Save your tracking confirmation now. This device has not remembered your private code."}</p>}
        <GuestJobPanel
          code={created.code}
          initialJob={created.job}
          initialUploads={created.uploadsEnabled}
          initialQueue={queue}
        />
        <div className="mt-5">
          <WhatsAppHandoff saved phone={phone} message={"Hello Glorious Twins. I would like help with my saved request.\nCategory — "+created.job.category+"\nService — "+created.job.service+"\nPublic request reference: "+created.job.reference} />
        </div>
      </main>
    );
  const print = ["Printing", "Photocopying", "Binding", "Scanning"].includes(
    item,
  );
  const academic = isUiGroup(group[0]);
  const transcript = academic && item === "Transcript application" && !ask;
  const affidavit = !ask && isAffidavitService(group[0], item);
  const profile = !ask ? profileFor(group[0], item, academicChoice) : null;
  const pay =
    group[0] === "payments" ||
    item.includes("fees") ||
    item === "Departmental payment";
  const fields =
    profile ? profileFields(profile) : !ask && academic ? academicFields(group[0], item, academicChoice) : affidavit ? affidavitFields : [];
  return (
    <main className="gt mx-auto max-w-2xl px-5 py-12">
      <h1 className="mb-2 text-3xl font-bold">
        {ask ? "Ask about a service" : "Request a service"}
      </h1>
      <p className="mb-6 text-slate-600">
        No account required. Fill in your details, review them, then choose online tracking or WhatsApp. Fields marked optional can be left blank.
      </p>
      <div className="mb-5"><CustomerHelp askHref={!ask?"/request?service="+encodeURIComponent(group[0])+"&item="+encodeURIComponent(item)+"&ask=1":undefined}/></div>
      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 text-sm">
        <label className="flex items-start gap-2 !font-normal"><input type="checkbox" className="!mt-1 !w-4 shrink-0" checked={remember} disabled={busy} onChange={e=>{const value=e.target.checked;setRemember(value);setRememberState(value);setSaveFeedback(value?"Automatic saving enabled for this tab.":"Automatic saving off. Previously saved form and code cleared.");if(value)setRevision(n=>n+1);}}/> Remember my form in this tab</label>
        <p className="mt-2 text-xs leading-5 text-slate-600">Refresh without losing typed details. Files must be selected again. Turn this off on shared computers; saved drafts expire after 2 hours. Consent is not saved.</p>
        {saveFeedback&&<p role="status" className="mt-2 font-semibold text-teal-800">{saveFeedback}</p>}
        <button type="button" disabled={busy} onClick={clearForm} className="mt-2 text-xs font-semibold text-red-800 underline">Clear saved form</button>
      </div>
      {pendingCode&&!busy&&<div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm"><p>A previous submission may already be saved. Retry the same request to avoid creating a duplicate. If it already exists, changes to this form will not change that earlier request.</p><Link href="/track" className="mt-2 block font-semibold text-teal-800 underline">Check the earlier request</Link><button type="button" onClick={()=>{if(window.confirm("Start another request? The previous request may already exist."))startAnother();}} className="mt-2 block font-semibold text-teal-800 underline">Start a different request</button></div>}
      <form
        ref={formRef}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
        onInvalidCapture={e=>{
          const field=formRef.current?.querySelector("input:invalid,select:invalid,textarea:invalid")??e.target;
          if(field instanceof HTMLInputElement||field instanceof HTMLSelectElement||field instanceof HTMLTextAreaElement){
            setInvalidNotice("Please check "+(field.name==="Consent"?"the consent checkbox":field.name||"the highlighted field")+". "+field.validationMessage);
          }
        }}
        onChange={() => {
          setInvalidNotice("");
          const value=formRef.current?.elements.namedItem("Faculty");
          if(value instanceof HTMLInputElement)setFaculty(value.value);
          setRevision(n=>n+1);
          setMsg("");
          setDraft(null);
          setError("");
        }}
        onSubmit={(e) => {
          e.preventDefault();
          setInvalidNotice("");
          setError("");
          const formData = new FormData(e.currentTarget);
          const contact = {
            name: profile ? profileName(Object.fromEntries(Array.from(formData.entries()).map(([key,value])=>[key,String(value)]))) : transcript
              ? [formData.get("Surname"), formData.get("Other names")]
                  .map((v) => String(v || "").trim())
                  .join(" ")
              : String(formData.get(affidavit ? "Deponent Name" : "Full name") || "").trim(),
            phone: String(formData.get("Phone") || "").trim(),
            email: String(formData.get("Email") || "").trim(),
          };
          const contactProblem=validateContact(contact,Boolean(transcript||affidavit||profile));
          if(contactProblem){setError(contactProblem);return;}
          const nonDetails = new Set([
            "Category",
            "Service",
            "Full name",
            "Phone",
            "Email",
            "Consent",
          ]);
          const details = Object.fromEntries(
            Array.from(formData.entries())
              .filter(([k]) => !nonDetails.has(k))
              .map(([k, v]) => [k, String(v).trim()])
              .filter(([,v])=>v),
          );
          if(!ask&&academic&&!profile){
            const problem=checkAcademicDetails(group[0],item,details);
            if(problem){setError(problem);return;}
          }
          if(!ask&&print){
            const problem=checkPrinting(item,details);
            if(problem){setError(problem);return;}
          }
          if(!ask&&!academic&&!profile&&!affidavit){
            const problem=checkGeneral(group[0],item,details);
            if(problem){setError(problem);return;}
          }
          if (profile) {
            const problem = validateProfile(profile,details);
            if (problem) { setError(problem); return; }
          }
          if (affidavit) {
            const problem = checkAffidavitDetails(details);
            if (problem) {
              setError(problem);
              return;
            }
          }
          let trackingCode:string;
          try {trackingCode=String(pendingCode||draft?.code||newTrackingCode());}
          catch {setError("This browser cannot create a secure tracking code. Please use the HTTPS website or contact us on WhatsApp.");return;}
          setDraft({
            action: "create",
            code: trackingCode,
            kind: ask ? "enquiry" : "request",
            category: group[1],
            service: item,
            contact,
            details,
            consent: formData.get("Consent") === "yes",
          });
          const entries:[string,string][] = Array.from(formData.entries())
            .filter(([k, v]) => k !== "Consent" && k !== THIRD_PARTY_PERMISSION && String(v).trim())
            .map(([k, v]) => [affidavit && k === "Phone" ? "Applicant Phone Number" : affidavit && k === "Email" ? "Applicant Email" : k, String(v).trim()]);
          const lines=entries.map(([key,value])=>key+" — "+value);
          setWhatsappPreview(prefilledReview(entries,ask));
          setMsg(
            [
              "Hello Glorious Twins! " +
                (ask
                  ? "I have an enquiry."
                  : "I'd like to request assistance."),
              ...lines,
            ].join("\n"),
          );
          requestAnimationFrame(() => {
            const panel=document.getElementById("review");
            panel?.focus({preventScroll:true});
            panel?.scrollIntoView({behavior:"smooth",block:"start"});
          });
        }}
      >
        <fieldset disabled={busy} className="space-y-5 min-w-0">
          <div className="flex gap-2">
            {["Enquiry", "Service request"].map((v, i) => (
              <button
                key={v}
                type="button"
                aria-pressed={ask === (i === 0)}
                className="flex-1 rounded-xl border py-3 aria-pressed:bg-[#102E3B] aria-pressed:text-white"
                onClick={() => {
                  setAsk(i === 0);
                  setRevision(n=>n+1);
                  setQueue([]);
                  setAcademicChoice({});
                  setFaculty("");
                  setMsg("");
                  setDraft(null);
                  setError("");
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <label>
            Category
            <select
              name="Category"
              value={group[1]}
              onChange={(e) => {
                const g = groups[e.target.selectedIndex];
                setGroup(g);
                setQueue([]);
                setItem(g[2]);
                setSchool("");
                setFaculty("");
                setAcademicChoice({});
              }}
            >
              {groups.map((g) => (
                <option key={g[0]}>{g[1]}</option>
              ))}
            </select>
          </label>
          <label>
            Service
            <select
              name="Service"
              value={item}
              onChange={(e) => {
                setItem(e.target.value);
                setFaculty("");
                setQueue([]);
                setAcademicChoice({});
              }}
            >
              {group.slice(2).map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
          <ServiceGuide
            guide={profile?.id==="nerd" ? {...liveGuide(catalog,group[0],item),requirements:[],notes:[]} : liveGuide(catalog, group[0], item)}
            service={item}
            selectedType={academicChoice["Transcript type"]}
          />
          <div key={group[0] + item + ask} className="gt-enter space-y-4">
            {!ask && academic && !profile && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-[#102E3B]">
                  {transcript
                    ? "Transcript application details"
                    : "Programme & service details"}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((field) => (
                    <div
                      key={field.name}
                      className={
                        field.type === "textarea" ||
                        [
                          "Transcript type",
                          "Affiliated institution",
                          "Fulfilment",
                        ].includes(field.name)
                          ? "min-w-0 sm:col-span-2"
                          : "min-w-0"
                      }
                    >
                      <AcademicInput
                        field={field}
                        suggestions={suggestionsFor(field.name,group[0],faculty)}
                        choice={academicChoice[field.name]}
                        setChoice={
                          field.name === "Transcript type" ||
                          field.name === "Fulfilment"
                            ? (value) =>
                                setAcademicChoice((prev) => ({
                                  ...prev,
                                  [field.name]: value,
                                }))
                            : undefined
                        }
                      />
                    </div>
                  ))}
                </div>
                {transcript && (
                  <div className="rounded-xl bg-[#FAF8F4] p-3 text-xs leading-6 text-slate-700 space-y-2">
                    {group[0] === "ui-pg" && <p>For an official postgraduate transcript, supply the receiving institution’s official email address. A request to a personal email is treated as a student copy. Pay official university fees directly through the postgraduate portal.</p>}
                    {group[0] === "ui-main" && <p>Official transcripts are sent to receiving institutions or organisations. If you need a copy for yourself, select Student copy. First-time applicants should confirm their departmental transcript is ready.</p>}
                    {group[0] === "ui-affiliate" && <p>Ask your affiliated institution to forward your records to UI and confirm receipt before applying. Staff will help you confirm the required supporting documents.</p>}
                    {group[0] === "ui-dlc" && <p>UI directs Distance Learning graduates to the DLC Centre for transcript processing, rather than the undergraduate transcript portal. Staff can help confirm the DLC procedure.</p>}
                    <p>You can attach the required documents after submitting and saving your private tracking code, if secure uploads are enabled. This request will be reviewed by Glorious Twins staff; it is not an official university application.</p>
                  </div>
                )}
                {pay && (
                  <AcademicInput field={{name:"Fee or biller",required:true,max:160,hint:"Choose a common fee type or enter the official biller."}} suggestions={feeSuggestions} />
                )}
                {item === "NYSC appointment" && (
                  <label>
                    Preferred appointment (Nigeria time)
                    <input
                      name="Preferred visit (Nigeria time)"
                      type="datetime-local"
                    />
                    <span className="text-xs font-normal text-slate-600">
                      Subject to confirmation.
                    </span>
                  </label>
                )}
              </section>
            )}
            {profile && (
              <section className="space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[#102E3B]">{profile.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{profile.intro}</p>
                </div>
                {profile.sections.map(section => (
                  <div key={section.title} className="border-t border-slate-200 pt-4">
                    <h3 className="mb-3 font-bold text-[#102E3B]">{section.title}</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {section.fields.map(field => (
                        <div key={field.name} className={field.type === "textarea" ? "min-w-0 sm:col-span-2" : "min-w-0"}>
                          <AcademicInput field={field} suggestions={suggestionsFor(field.name,group[0],faculty)}
                            choice={profile.id === "nerd" ? academicChoice[field.name] : undefined}
                            setChoice={profile.id === "nerd" && ["Programme Type","NERD assistance stage"].includes(field.name) ? (value)=>{setAcademicChoice(prev=>({...prev,[field.name]:value}));setQueue([]);} : undefined}/>

                        </div>
                      ))}
                    </div>
                    {profile.id==="nerd" && section.title==="Study mode & assistance needed" && <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6">
                      <p className="font-bold">Requirements for your selection</p>
                      <p className="mt-1">{academicChoice["Programme Type"]==="Full-time" ? "Use the full-time programme and enrolment information recorded by your institution." : academicChoice["Programme Type"]==="Part-time" ? "Use your actual part-time programme record. If your institution issued proof of the programme mode, have it available for staff review." : academicChoice["Programme Type"] ? "Use the actual programme mode on your academic record; include a study centre or campus where applicable." : "First choose your study mode. NERD's published student onboarding checklist is shared across modes."}</p>
                      <p className="mt-2">{nerdStageNeedsProject(academicChoice["NERD assistance stage"]) ? "Prepare the final project, thesis or dissertation, its certification page, and the authorized supervisor and HOD contacts." : academicChoice["NERD assistance stage"]===NERD_STAGES[0] ? "Prepare an accessible email address, passport photo, official identification, and institution-issued proof of student status. Complete identity verification personally on NERD." : "Choose your assistance stage. Staff can clarify your institution's requirements if you are unsure."}</p>
                      <div className="mt-3 flex flex-wrap gap-3"><a className="font-semibold text-teal-800 underline" href="https://ned.gov.ng/onboarding" target="_blank" rel="noopener noreferrer">Official NERD registration</a><a className="font-semibold text-teal-800 underline" href="https://ned.gov.ng/login" target="_blank" rel="noopener noreferrer">Official project / clearance portal</a></div>
                      <p className="mt-2 text-xs text-slate-600">NERD and your institution determine the final documents and approval. No separate compulsory part-time document list is confirmed in the published guidance.</p>
                    </div>}
                  </div>
                ))}
                {profile.thirdParty && (
                  <label className="flex items-start gap-3 !font-normal text-sm">
                    <input type="checkbox" name={THIRD_PARTY_PERMISSION} value="yes" required className="!mt-1 !w-4 shrink-0" />
                    I confirm I have permission to share the professional/referee contacts entered above.
                  </label>
                )}
                <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 text-sm leading-6">
                  <p className="font-bold">Supporting documents</p>
                  <ul className="ml-5 list-disc">{profile.documents.map(doc=><li key={doc.label}>{doc.label}</li>)}</ul>
                  <p className="mt-2">Attach permitted documents after receiving your tracking code, if secure uploads are enabled. Up to 3 MB per file.</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6">
                  <p className="font-bold">Complete personally on the official portal</p>
                  <ul className="ml-5 list-disc">{profile.officialOnly.map(field=><li key={field}>{field}</li>)}</ul>
                  <p className="mt-2">Do not enter or upload these sensitive details in our service desk or WhatsApp.</p>
                </div>
              </section>
            )}
            {affidavit && (
              <section className="space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[#102E3B]">Affidavit — change of name</h2>
                  <p className="mt-1 text-sm text-slate-600">Prepare the information for staff to review. The authorized court completes the affidavit.</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6">
                  <p className="font-bold">Required by the official application</p>
                  <p>Deponent NIN and Religion may be requested by the court. Provide them personally on the official portal, not in this form or on WhatsApp. We do not collect them here.</p>
                </div>
                <h3 className="font-bold text-[#102E3B]">Deponent information</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {affidavitFields.slice(0, 8).map(field => (
                    <div key={field.name} className={field.name === "Residential Address" || field.name === "Deponent Name" ? "min-w-0 sm:col-span-2" : "min-w-0"}><AcademicInput field={field} suggestions={suggestionsFor(field.name,group[0],faculty)} /></div>
                  ))}
                </div>
                <h3 className="border-t pt-4 font-bold text-[#102E3B]">Affidavit information</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {affidavitFields.slice(8).map(field => (
                    <div key={field.name} className={field.type === "textarea" || field.name === "Preferred Court" ? "min-w-0 sm:col-span-2" : "min-w-0"}><AcademicInput field={field} suggestions={suggestionsFor(field.name,group[0],faculty)} /></div>
                  ))}
                </div>
              </section>
            )}
            {pay && (
              <aside className="rounded-xl bg-amber-50 p-4 text-sm leading-6">
                {item === "Debited but unconfirmed"
                  ? "Check the existing transaction before trying again. Keep the reference private and contact the official biller if unresolved."
                  : item === "Find a receipt"
                    ? "Check your payment email and the biller’s transaction history."
                    : item === "Pay an existing RRR"
                      ? "Confirm the biller, purpose and amount on the official payment page before paying."
                      : "Start with the official biller’s instructions. RRR means Remita Retrieval Reference."}
                {group[0] === "ui-main" && item === "School fees" && (
                  <p>
                    For UI regular school fees, use the{" "}
                    <a
                      className="underline"
                      href="https://student-portal.ui.edu.ng/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      student portal
                    </a>
                    , confirm the invoice, follow the Remita redirect and check
                    Fees → Transactions afterwards.
                  </p>
                )}
                <p>
                  We provide guidance only. This form cannot take or verify
                  payments.
                </p>
              </aside>
            )}
            {item === "NYSC appointment" && (
              <p>
                Attend in person for biometrics. Appointment times require
                confirmation.
              </p>
            )}
            {!ask&&group[0]==="digital-services"&&digitalHelpOptions[item]&&options("Assistance type",digitalHelpOptions[item])}
            {!ask && print && (
              <>
                <label>
                  Pages per document
                  <input
                    name="Pages"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    type="number"
                    min="1"
                    max="99999"
                    required
                  />
                </label>
                {item !== "Scanning" && (
                  <label>
                    Copies
                    <input
                      name="Copies"
                      type="number"
                      min="1"
                      max="99999"
                      value={copies}
                      onChange={(e) => setCopies(e.target.value)}
                      required
                    />
                  </label>
                )}
                {item === "Scanning" ? (
                  options("Output", printingOptions.Output)
                ) : item === "Binding" ? (
                  options("Binding", printingOptions.Binding)
                ) : (
                  <>
                    {options("Paper", printingOptions.Paper)}
                    {options("Ink", printingOptions.Ink)}
                    <label>
                      Printing sides
                      <select
                        name="Sides"
                        value={sides}
                        onChange={(e) => setSides(e.target.value)}
                        required
                      >
                        <option value="">Choose sides</option>
                        {printingOptions.Sides.map(v=><option key={v}>{v}</option>)}
                      </select>
                    </label>
                    {pageCount > 0 && copyCount > 0 && sides && (
                      <div className="rounded-xl bg-[#FAF8F4] p-4 text-sm">
                        <p className="font-bold">Print estimate</p>
                        <p>
                          {(pageCount * copyCount).toLocaleString()} printed
                          pages ·{" "}
                          {(
                            (sides === "Double-sided"
                              ? Math.ceil(pageCount / 2)
                              : pageCount) * copyCount
                          ).toLocaleString()}{" "}
                          paper sheets
                        </p>
                        <p className="mt-1 text-slate-600">
                          Our team will confirm your price.
                        </p>
                      </div>
                    )}
                    {options("Finishing", printingOptions.Finishing)}
                  </>
                )}
                <label>
                  Preferred pickup or visit
                  <input
                    type="datetime-local"
                    name="Preferred visit (Nigeria time)"
                  />
                </label>
                <p>
                  Ask for a quote first. You can attach a PDF or picture after
                  submitting your request, when uploads are enabled.
                </p>
              </>
            )}
            {!ask && !academic && !profile && group[0] !== "digital-services" && (
              <>
                <label>
                  Institution or customer type
                  <select
                    name="Institution"
                    required
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                  >
                    <option value="">Choose one</option>
                    {group[0] !== "other-institutions" && (
                      <>
                        <option>UI Main Campus</option>
                        <option>UI Postgraduate College</option>
                        <option>UI Affiliated Institution</option>
                        <option>UI DLC</option>
                      </>
                    )}
                    <option>Other institution</option>
                    {group[0] !== "other-institutions" && (
                      <option>General public</option>
                    )}
                  </select>
                </label>
                {["Other institution", "UI Affiliated Institution"].includes(
                  school,
                ) && (
                  <label>
                    Institution name
                    <input name="School" maxLength={160} required />
                  </label>
                )}
                {school &&
                  school !== "General public" &&
                  options(
                    "Level or status",
                    school === "UI Postgraduate College"
                      ? [
                          "PGD",
                          "Master's",
                          "PhD",
                          "Applicant",
                          "Graduate",
                          "Other",
                        ]
                      : [
                          "100",
                          "200",
                          "300",
                          "400",
                          "500",
                          "600",
                          "Applicant",
                          "Graduate",
                          "Other",
                        ],
                  )}
                {item === "Transcript application" && (
                  <>
                    {options("Destination", [
                      "Nigeria",
                      "Abroad",
                      "Personal copy",
                      "Other",
                    ])}
                    {group[0]==="other-institutions"&&<section className="space-y-4">
                      <h3 className="font-bold text-[#102E3B]">Academic and recipient details (if available)</h3>
                      <p className="text-sm text-slate-600">Provide the details you already have. Staff will check the requirements for your particular school.</p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {otherTranscriptFields().map(field=><div key={field.name} className={field.type==="textarea"?"sm:col-span-2":""}><AcademicInput field={field} suggestions={suggestionsFor(field.name,group[0],faculty)}/></div>)}
                      </div>
                    </section>}
                  </>
                )}
                {group[0] === "consultancy" &&
                  options("Meeting", ["Phone", "Online", "In person"])}
                {(group[0] === "consultancy" ||
                  item === "NYSC appointment") && (
                  <label>
                    Preferred appointment (Nigeria time)
                    <input
                      name="Preferred visit (Nigeria time)"
                      type="datetime-local"
                    />
                    <span className="text-xs font-normal text-slate-600">
                      Subject to confirmation by our team.
                    </span>
                  </label>
                )}
                {pay && (
                  <AcademicInput field={{name:"Fee or biller",required:true,max:160,hint:"Choose a common fee type or enter the official biller."}} suggestions={feeSuggestions} />
                )}
              </>
            )}
            {ask&&<div className="rounded-xl bg-[#FAF8F4] p-3">
              <p className="font-bold text-sm">Tap what you need</p>
              <p className="mt-1 text-xs text-slate-600">You can choose a question instead of typing.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {["Please call me to help","I need help filling the form","How much does it cost?","What documents do I need?","I want to visit the shop"].map(question=><button key={question} type="button" className="rounded-lg border bg-white px-3 py-3 text-left text-sm font-semibold" onClick={()=>{const input=formRef.current?.elements.namedItem("Message");if(input instanceof HTMLTextAreaElement){input.value=question;setRevision(n=>n+1);setDraft(null);setMsg("");setError("");}}}>{question}</button>)}
              </div>
            </div>}
            <label>
              {ask
                ? "What would you like to know?"
                : "Additional details (optional)"}
              <textarea
                name="Message"
                maxLength={500}
                required={ask}
                placeholder={
                  ask
                    ? "Ask about cost, requirements or turnaround time…"
                    : "Any special instructions?"
                }
              />
            </label>
          </div>
          <div className="space-y-4 border-t border-slate-200 pt-5">
            <h2 className="text-lg font-bold">How can we reach you?</h2>
            {!transcript && !affidavit && !profile && (
              <label>
                Full name
                <input
                  name="Full name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                {affidavit ? "Applicant Phone Number" : "Phone / WhatsApp"}
                <input
                  name="Phone"
                  required={transcript || affidavit || !!profile}
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  placeholder="+234… or 080…"
                />
                <span className="mt-1 block text-xs font-normal text-slate-600">Outside Nigeria? Include your country code.</span>
              </label>
              <label>
                {affidavit ? "Applicant Email" : transcript || profile ? "Email address" : "Email (optional if phone provided)"}
                <input
                  name="Email"
                  required={transcript || affidavit || !!profile}
                  type="email"
                  autoComplete="email"
                  maxLength={160}
                />
              </label>
            </div>
            <label className="flex items-start gap-3 !font-normal text-sm">
              <input
                type="checkbox"
                name="Consent"
                value="yes"
                className="!mt-1 !w-4 shrink-0"
                required
              />
              I agree that Glorious Twins can use my contact details and
              documents to review and fulfil this request. I will only provide
              necessary information.
            </label>
          </div>
          <p className="text-sm text-slate-600">
            Enter only the details requested. Never include passwords, OTPs,
            card details, NIN, bank credentials or payment references in this form.
          </p>
          {invalidNotice&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800">{invalidNotice}</p>}
          <button type="submit" className="w-full rounded-xl bg-[#102E3B] py-4 font-bold text-white">
            Review request
          </button>
        </fieldset>
      </form>
      {error && (
        <p
          ref={formErrorRef}
          tabIndex={-1}
          role="alert"
          className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {msg && (
        <section
          id="review"
          tabIndex={-1}
          className="gt-enter mt-5 rounded-xl bg-white p-6"
        >
          <h2 className="font-bold">Review before submitting</h2>
          <p className="my-5 whitespace-pre-wrap break-words">{msg}</p>
          <section className="mb-4 rounded-2xl border border-slate-200 bg-[#FAF8F4] p-4 sm:p-5">
            <h3 className="font-bold">Option 1 — Online request</h3>
            <p className="my-2 text-sm leading-6 text-slate-700">Save your application to the staff dashboard and receive a private tracking code.</p>
            {!ask && (uploadsEnabled?<SelectDocuments group={group[0]} service={item} specs={profile?.documents} queue={queue} onChange={setQueue} disabled={busy}/>:<p className="my-3 rounded-lg bg-amber-50 p-3 text-sm">Online document uploads are awaiting setup. You can still save a request and arrange documents with staff.</p>)}
            <button type="button" disabled={busy || !draft} onClick={submitRequest}
              className="mt-2 w-full rounded-xl bg-[#102E3B] p-4 font-bold text-white disabled:opacity-50">
              {busy ? "Saving request… Please wait" : pendingCode ? "Retry same request & get tracking code" : "Submit request & get tracking code"}
            </button>
          </section>
          <WhatsAppHandoff key={String(draft?.code ?? "")+msg} phone={phone} message={msg} saved={false} preview={whatsappPreview} disabled={busy} />
          <p className="mt-3 text-xs text-slate-600">Reviewing alone does not send or book anything.</p>
        </section>
      )}
    </main>
  );
}
function DeskRoute() {
  const params = useSearchParams();
  const { catalog, error, retry, uploadsEnabled } = useCatalog();
  if (!catalog)
    return (
      <main className="mx-auto max-w-xl px-5 py-12">
        <p role="status">{error || "Loading current services…"}</p>
        {error && (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" onClick={retry} className="rounded-lg bg-[#102E3B] px-4 py-3 font-semibold text-white">Retry loading services</button>
            <a className="text-teal-800 underline" href={WHATSAPP_URL}>Contact us on WhatsApp</a>
            <Link href="/services" className="text-teal-800 underline">Back to services</Link>
          </div>
        )}
      </main>
    );
  const group = resolveLiveGroup(catalog, params.get("service"));
  const requested = params.get("item");
  const aliases: Record<string, string> = {
    "student-services": "ui-main",
    transcripts: "ui-main",
    "nerd-nysc": "ui-main",
  };
  const requestedGroup = params.get("service");
  if (
    !group ||
    (requestedGroup &&
      (aliases[requestedGroup] ?? requestedGroup) !== group[0]) ||
    (requested &&
      !group.slice(2).includes(requested) &&
      !(
        requested === "WES guidance" && group.includes("Transcript application")
      ))
  )
    return (
      <main className="mx-auto max-w-xl px-5 py-12">
        <h1 className="text-2xl font-bold">Service unavailable</h1>
        <p className="mt-2">
          This service is not currently available. Choose another service or
          contact our team.
        </p>
        <Link
          className="mt-4 inline-block font-bold text-teal-800 underline"
          href="/services"
        >
          Browse available services
        </Link>
      </main>
    );
  return (
    <Desk
      key={params.toString() + "-" + catalog.revision}
      catalog={catalog}
      initialGroup={group}
      uploadsEnabled={uploadsEnabled}
    />
  );
}
export default function Page() {
  return (
    <>
      <Navbar />
      <Suspense fallback={<p>Loading services…</p>}>
        <DeskRoute />
      </Suspense>
    </>
  );
}
