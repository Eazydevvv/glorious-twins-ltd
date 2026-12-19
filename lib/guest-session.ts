// Refresh recovery only. No persistent file bytes, passwords, consent flags or
// cached server responses. Storage is per browser tab, not an account or cloud sync.
import { TRACK_CODE_RE } from "./desk-types";
const PREFIX="gt-guest-v1:";
const FORM=PREFIX+"draft", TICKET=PREFIX+"ticket", PRIVATE=PREFIX+"private";
const FORM_TTL=2*60*60*1000, TICKET_TTL=24*60*60*1000;
export type SavedDraft={route:string;groupId:string;service:string;ask:boolean;fields:Record<string,string>;savedAt:number};
export type SavedTicket={route:string;code:string;savedAt:number;confirmed:boolean;resumeOnRequest?:boolean};
function get(key:string):unknown {
  try {const value=sessionStorage.getItem(key);return value?JSON.parse(value):null;}catch{return null;}
}
function put(key:string,value:unknown) {
  try {sessionStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
function remove(key:string){try{sessionStorage.removeItem(key);}catch{}}
function validRoute(route:unknown):route is string {return typeof route==="string" && (route==="/request"||route.startsWith("/request?"))&&route.length<1500;}
function fresh(time:unknown,ttl:number){return typeof time==="number"&&time<=Date.now()+1000&&Date.now()-time<ttl;}
export function remembers(){try{return sessionStorage.getItem(PRIVATE)!=="1"}catch{return false;}}
export function setRemember(value:boolean){
  try {if(value)sessionStorage.removeItem(PRIVATE);else sessionStorage.setItem(PRIVATE,"1");}catch{}
  if(!value)clearGuestSession();
}
export function clearGuestSession(){remove(FORM);remove(TICKET);}
export function clearDraft(){remove(FORM);}
export function clearTicket(){remove(TICKET);}
export function loadDraft():SavedDraft|null {
  if(!remembers())return null;
  const v=get(FORM) as SavedDraft|null;
  if(!v||!validRoute(v.route)||!fresh(v.savedAt,FORM_TTL)||typeof v.groupId!=="string"||typeof v.service!=="string"||typeof v.ask!=="boolean"||!v.fields||typeof v.fields!=="object"||Array.isArray(v.fields)){remove(FORM);return null;}
  return v;
}
export function saveDraft(draft:Omit<SavedDraft,"savedAt">) {
  return remembers()&&put(FORM,{...draft,savedAt:Date.now()});
}
export function loadTicket():SavedTicket|null {
  if(!remembers())return null;
  const v=get(TICKET) as SavedTicket|null;
  if(!v||!validRoute(v.route)||!fresh(v.savedAt,TICKET_TTL)||typeof v.code!=="string"||!TRACK_CODE_RE.test(v.code)||typeof v.confirmed!=="boolean"){remove(TICKET);return null;}
  return v;
}
export function saveTicket(ticket:Omit<SavedTicket,"savedAt">) {
  return remembers()&&put(TICKET,{...ticket,savedAt:Date.now()});
}
export function formSnapshot(form:HTMLFormElement):Record<string,string> {
  // Consent must be reviewed again. Never serialize files or hidden security
  // fields; only the active, enabled text controls in the assistance form.
  return Object.fromEntries(Array.from(new FormData(form).entries())
    .filter(([name,value])=>typeof value==="string"&&value.length<=1000&&name.length<=120&&
     !/consent|permission|password|nin|otp|signature|tracking|bank|payment reference|^category$|^service$/i.test(name))
    .map(([name,value])=>[name,String(value)]));
}
export function restoreFields(form:HTMLFormElement,fields:Record<string,string>,controlled:Set<string>){
  for(const item of Array.from(form.elements)){
    if(!(item instanceof HTMLInputElement||item instanceof HTMLSelectElement||item instanceof HTMLTextAreaElement))continue;
    const key=item.name;
    if(!key||controlled.has(key)||!Object.hasOwn(fields,key)||typeof fields[key]!=="string"||item.disabled)continue;
    if(item instanceof HTMLInputElement&&["checkbox","radio","file","hidden","password"].includes(item.type))continue;
    const value=fields[key];
    if(item instanceof HTMLSelectElement&&!Array.from(item.options).some(o=>o.value===value))continue;
    if(value.length<=1000)item.value=value;
  }
}
