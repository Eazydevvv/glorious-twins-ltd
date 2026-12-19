import { validBirthdate, type AcademicField } from "./catalog";

// The change-of-name intake is shared by the guest form, validation and staff worksheet.
// It prepares assistance only; the authorized court performs the identity and oath steps.
export function isAffidavitService(groupId: string, name: string) {
  if (groupId !== "digital-services") return false;
  const normalized = name.toLowerCase().trim().replace(/\s+/g, " ");
  return [
    "affidavit assistance", "affidavit", "afidavit", "avidavit",
    "change of name affidavit", "change-of-name affidavit",
    "affidavit for change of name", "affidavit change of name",
    "affidavit (change of name)", "name change affidavit",
  ].includes(normalized);
}

export const affidavitFields: AcademicField[] = [
  { name: "Deponent Name", required: true, max: 100, hint: "Full name of the person making the affidavit." },
  { name: "Gender", type: "select", choices: ["Male", "Female", "Other / confirm with court"], required: true },
  { name: "Native Town", required: true, max: 160 },
  { name: "Country of Origin", required: true, max: 120 },
  { name: "State of Origin", required: true, max: 120 },
  { name: "Local Government Area", required: true, max: 120, hint: "Or the equivalent local administrative area." },
  { name: "Residential Address", type: "textarea", required: true, max: 300, hint: "Provide the address required for the change-of-name request." },
  { name: "Occupation", required: true, max: 160 },
  { name: "Old Name", required: true, max: 160 },
  { name: "New Name", required: true, max: 160 },
  { name: "Purpose / Reason for Change of Name", type: "textarea", required: true, max: 500, hint: "For example, change following marriage. Do not include NIN, account numbers or identity documents." },
  { name: "Date of Event", type: "date", required: true },
  { name: "Preferred Court", required: true, max: 160, hint: "Enter the intended court, or Not sure if you need guidance." },
];

export function checkAffidavitDetails(details: Record<string, string>) {
  const allowed = new Set([...affidavitFields.map(f => f.name), "Message"]);
  if (Object.keys(details).some(k => !allowed.has(k))) return "Unsupported affidavit field.";
  for (const field of affidavitFields) {
    const value = (details[field.name] ?? "").trim();
    if (field.required && !value) return "Please enter " + field.name + ".";
    if (field.name === "Deponent Name" && value.length < 2) return "Enter the deponent’s full name.";
    if (value.length > (field.max ?? 160)) return "Please check " + field.name + ".";
    if (value && field.type === "select" && !field.choices?.includes(value)) return "Choose a valid " + field.name + ".";
    if (value && field.type === "date" && !validBirthdate(value)) return "Enter a valid " + field.name + " that is not in the future.";
  }
  if (details["Old Name"]?.trim() === details["New Name"]?.trim()) return "Enter the old and new names separately.";
  return null;
}
