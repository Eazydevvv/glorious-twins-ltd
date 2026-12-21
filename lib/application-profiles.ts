// Service-specific assistance forms. Required official-only sensitive information
// is listed separately and never requested in these forms.
import { validBirthdate, type AcademicField } from "./catalog";
import { validContactEmail, validContactPhone } from "./request-validation";
export type ProfileId = "nysc" | "nerd" | "dlc";
export type DocumentSpec = { label: string; types: ("pdf" | "jpg" | "png" | "docx")[] };
type Section = { title: string; fields: AcademicField[] };
type Profile = {
  id: ProfileId; title: string; intro: string; sections: Section[];
  officialOnly: string[]; documents: DocumentSpec[]; thirdParty: boolean;
};
const text = (name: string, required = true, max = 160, hint?: string): AcademicField => ({ name, required, max, hint });
const select = (name: string, choices: string[], required = true): AcademicField => ({ name, choices, type: "select", required });
const date = (name: string, required = true): AcademicField => ({ name, type: "date", required, max: 10 });
const address = (name: string, required = true): AcademicField => ({ name, type: "textarea", required, max: 300 });
const names: AcademicField[] = [text("Surname", true, 35), text("First Name", true, 34), text("Middle Name", false, 29)];
const gender = select("Gender", ["Male", "Female", "Other / confirm on official portal"]);
const marital = select("Marital Status", ["Single", "Married", "Divorced", "Widowed", "Other / confirm on official portal"]);
const title = (prefix = "", required = true) => text(prefix + "Title", required, 40, "For example, Mr, Mrs, Dr or Prof.");
const officialContactFields = (role: string, required: boolean): AcademicField[] => [
  title(role + " ", false),
  text(role + " First Name", required, 80),
  text(role + " Middle Name", false, 80),
  text(role + " Surname", required, 80),
  text(role + " Phone", false, 30, "Use an authorized work contact if available."),
  text(role + " Email", required, 160, "Use an authorized work email."),
];
const school = (label: string, required: boolean): Section => ({
  title: label + " details",
  fields: [
    text(label + " Name of school", required),
    text(label + " From (year)", required, 4, "YYYY"),
    text(label + " To (year)", required, 4, "YYYY"),
    date(label + " Date of graduation", required),
  ],
});
const images: DocumentSpec["types"] = ["jpg", "png"];
const documents: DocumentSpec["types"] = ["pdf", "jpg", "png"];
export const NERD_MODES = [
  { id: "full-time", label: "Full-time" },
  { id: "part-time", label: "Part-time" },
  { id: "distance-learning", label: "Distance learning / online" },
  { id: "sandwich", label: "Sandwich" },
  { id: "hybrid", label: "Hybrid / blended" },
  { id: "other", label: "Other / not sure — confirm with staff" },
] as const;
export const NERD_STAGES = [
  "New registration / onboarding",
  "Project upload / clearance",
  "Registration and project clearance",
  "Not sure — ask staff",
] as const;
export function nerdModeLabel(value: unknown): string {
  if(typeof value !== "string") return "";
  const key=value.trim().toLowerCase().replace(/\s+/g,"-");
  return NERD_MODES.find(mode => mode.id===key || mode.label.toLowerCase()===value.trim().toLowerCase())?.label ?? "";
}
export function isNerdService(service: string) {
  return ["nerd registration","nerd"].includes(service.toLowerCase().trim());
}
export function nerdStageNeedsProject(value: unknown) {
  return value===NERD_STAGES[1] || value===NERD_STAGES[2];
}
const nerdStatusDoc:DocumentSpec={label:"Student-status attestation or programme evidence (review copy)",types:documents};
const profiles: Record<ProfileId, Profile> = {
  nysc: {
    id: "nysc", title: "NYSC exemption / part-time exclusion assistance",
    intro: "Help prepare your details. Part-time graduates generally use the Letter of Exclusion process; exemption is a separate NYSC determination. Confirm the correct route with NYSC.",
    sections: [
      { title: "Personal and contact information", fields: [
        select("NYSC registration route", ["Part-time / Letter of Exclusion", "Exemption guidance", "Not sure — confirm with staff"]),
        text("Matriculation Number", true, 60), ...names, date("Date of Birth"),
        text("Place of Birth"), gender, marital, text("Nationality"), text("State of Origin"), text("Local Government Area"),
        address("Present Contact Address"), address("Permanent Address"), text("Town / Village"),
      ] },
      school("Primary school", false), school("Secondary school", false), school("Higher institution", true),
    ],
    officialOnly: [
      "Validated NIN, signature and any identity/biometric verification",
      "Blood group, genotype and physical disability information",
      "Next of kin: name, relationship, phone, address, town and state",
      "In case of death contact: name, relationship, phone, address, town and state",
    ],
    documents: [{ label: "Passport photo (white background)", types: images }],
    thirdParty: false,
  },
  nerd: {
    id: "nerd", title: "NERD registration assistance",
    intro: "Choose your actual study mode and the stage of NERD assistance. Student onboarding and project clearance have different preparation steps. Final enrolment and verification are completed by the applicant on the official NERD portal.",
    sections: [
      { title: "Study mode & assistance needed", fields: [
        {...select("Programme Type",NERD_MODES.map(mode=>mode.label)),hint:"Choose the mode shown on your institution's academic record. DLC is not automatically the same as part-time."},
        {...select("NERD assistance stage",[...NERD_STAGES]),hint:"New onboarding uses personal and academic details; project clearance also needs supervisor and HOD information."},
      ] },
      { title: "Personal information", fields: [title(), ...names, gender, date("Date of Birth"), marital] },
      { title: "Contact information", fields: [text("Nationality"), text("State of Origin / Residence"), text("LGA"), text("Town / City", false), address("Residential Address")] },
      { title: "Academic data", fields: [text("Institution"), text("Faculty"), text("Department"), text("Programme Category"), text("Matriculation Number", true, 60), text("Course of Study")] },
      { title: "Supervisor", fields: officialContactFields("Supervisor", true) },
      { title: "Co-supervisor (optional)", fields: officialContactFields("Co-Supervisor", false) },
      { title: "Head of Department (HOD)", fields: officialContactFields("HOD", true) },
    ],
    officialOnly: ["Government-approved identity document, NIN/identity verification and any NIN slip requested by NERD", "Next of kin full name, phone and email, only if requested by the official portal", "Original signed certification page", "Final project upload in the format required by the official portal"],
    documents: [
      { label: "Passport photo", types: images },
      { label: "Certificate or statement of result", types: documents },
      nerdStatusDoc,
      { label: "Project document (PDF or DOCX)", types: ["pdf", "docx"] },
      { label: "Certification page (redacted review copy)", types: documents },
    ],
    thirdParty: true,
  },
  dlc: {
    id: "dlc", title: "UI DLC admission application assistance",
    intro: "Prepare the information needed for your Distance Learning Centre application. Official acceptance and admission are handled by UI DLC.",
    sections: [
      { title: "Applicant information", fields: [...names, date("Date of Birth"), gender, marital] },
      { title: "Programme and address", fields: [text("Course of Study"), text("State of Origin"), text("LGA of Origin"), address("Residential Address")] },
      { title: "Referee information", fields: [text("Referee Full Name"), text("Referee Email"), text("Referee Phone", true, 30, "Use a contact the referee has authorized you to share.")] },
    ],
    officialOnly: ["Disability or other health information, if requested by UI DLC", "Any official identity verification or portal account credentials"],
    documents: [
      { label: "Passport photo", types: images },
      { label: "O'level result", types: documents },
    ],
    thirdParty: true,
  },
};
export function profileFor(group: string, service: string, details: Record<string, unknown> = {}): Profile | null {
  const s = service.toLowerCase().trim();
  if (isNerdService(s)) {
    const base=profiles.nerd;
    const stage=typeof details["NERD assistance stage"]==="string"?details["NERD assistance stage"].trim():"";
    const mode=typeof details["Programme Type"]==="string"?details["Programme Type"].trim():"";
    const newOnly=stage===NERD_STAGES[0] || stage===NERD_STAGES[3];
    const centre=mode==="Part-time" || mode==="Distance learning / online" || mode==="Sandwich" || mode==="Hybrid / blended";
    const sections=base.sections
      .filter(section=>!newOnly || !["Supervisor","Co-supervisor (optional)","Head of Department (HOD)"].includes(section.title))
      .map(section=>centre&&section.title==="Academic data"?{...section,fields:[...section.fields,text("Study centre / campus",false,160,"If shown on your programme record, tell us which study centre or campus you attend.")]}:section);
    return {...base,sections,thirdParty:!newOnly,
      documents:newOnly?base.documents.filter(doc=>!["Project document (PDF or DOCX)","Certification page (redacted review copy)"].includes(doc.label)):base.documents,
      officialOnly:newOnly?base.officialOnly.slice(0,2):base.officialOnly,
    };
  }
  if (["nysc exemption certificate", "nysc exemption", "nysc exclusion", "nysc letter of exclusion", "part-time exclusion"].includes(s)) return profiles.nysc;
  if (s === "dlc application form" || (group === "consultancy" && s === "dlc admission")) return profiles.dlc;
  return null;
}
export function profileFields(profile: Profile) {
  return profile.sections.flatMap(s => s.fields);
}
export function profileName(details: Record<string, string>) {
  return ["Surname", "First Name", "Middle Name"].map(k => (details[k] ?? "").trim()).filter(Boolean).join(" ");
}
export const THIRD_PARTY_PERMISSION = "Third-party contact permission";
export function validateProfile(profile: Profile, details: Record<string, string>) {
  const fields = profileFields(profile);
  const allow = new Set([...fields.map(f=>f.name),"Message",...(profile.thirdParty ? [THIRD_PARTY_PERMISSION] : [])]);
  if (Object.keys(details).some(k=>!allow.has(k))) return "Use only the fields for your selected application.";
  for (const f of fields) {
    const v = (details[f.name] ?? "").trim();
    if (f.required && !v) return "Please enter " + f.name + ".";
    if (!v) continue;
    if (v.length > (f.max ?? 160)) return "Please check " + f.name + ".";
    if (f.choices && !f.choices.includes(v)) return "Choose a valid " + f.name + ".";
    if (f.type === "date" && !validBirthdate(v)) return "Enter a valid " + f.name + ".";
    if (f.name.endsWith(" Email") && !validContactEmail(v)) return "Enter a valid " + f.name + ".";
    if (f.name.endsWith(" Phone") && !validContactPhone(v)) return "Enter a valid " + f.name + ".";
    if (f.name.endsWith("(year)") && (!/^\d{4}$/.test(v) || Number(v) < 1900 || Number(v) > new Date().getFullYear())) return "Enter a valid year for " + f.name + ".";
  }
  if (profile.thirdParty && details[THIRD_PARTY_PERMISSION] !== "yes") return "Confirm permission to share the listed professional or referee contacts.";
  if (profile.id === "nysc") {
    for (const s of ["Primary school","Secondary school","Higher institution"]) {
      const from = details[s+" From (year)"], to = details[s+" To (year)"], graduation = details[s+" Date of graduation"];
      if (from && to && Number(to)<Number(from)) return s+" end year must not precede the start year.";
      if (from && graduation && Number(graduation.slice(0,4))<Number(from)) return s+" graduation date must not precede the start year.";
    }
  }
  return null;
}
export function uploadDocuments(group: string, service: string, details: Record<string, unknown> = {}): DocumentSpec[] {
  const profile = profileFor(group, service, details);
  if(profile)return profile.documents;
  const generic:DocumentSpec={label:"Supporting document",types:documents};
  // Preserve the previous generic label for existing requests and old tabs.
  if(service==="Transcript application")return [
    {label:"Statement of result or certificate",types:documents},
    ...(group==="ui-affiliate"?[{label:"School transcript (review copy)",types:documents}]:[]),
    generic,
  ];
  if(service==="Certificate collection")return [
    {label:"Statement of result",types:documents},
    {label:"Admission or departmental clearance",types:documents},
    {label:"Library or alumni clearance (redacted review copy)",types:documents},
    generic,
  ];
  if(["Certificate verification","Result verification","Attestation letter verification","Attestation letter","English proficiency letter"].includes(service))return [
    {label:"Statement of result or certificate",types:documents},
    {label:"Formal request letter",types:documents},
    generic,
  ];
  if(["Printing","Photocopying","Scanning","Binding","Typing and formatting","CV preparation"].includes(service))return [generic];
  return [generic];
}
export function profileChecklist(profile: Profile) {
  return [...profile.documents.map(d=>d.label + " (for staff review, if needed)"), ...profile.officialOnly.map(d=>"Official portal only: "+d)];
}
