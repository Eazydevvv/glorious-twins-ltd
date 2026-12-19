// Official destinations verified from university/government published information.
// Static HTTPS links only; no customer data, credentials, or payment parameters.
export const portals = {
  undergraduate: {
    title: "UI Undergraduate Transcript Portal",
    url: "https://academic.ui.edu.ng/",
    note: "Open the undergraduate transcript form. Confirm the current destination on UI's transcript page.",
    source: "https://ui.edu.ng/content/students-transcript",
  },
  postgraduate: {
    title: "UI Postgraduate Transcript Portal",
    url: "https://pgcollege.ui.edu.ng/newuipgtranscript/public/index.php",
    note: "The applicant must use their own account. Pay official transcript fees only through the official postgraduate portal; official copies require an institutional destination.",
    source: "https://pgcollege.ui.edu.ng/newuipgtranscript/index.php",
  },
  "ui-records": {
    title: "UI Undergraduate Records Unit",
    url: "https://ui.edu.ng/content/records-unit",
    note: "Official guidance for academic records; affiliate records must reach UI before applying.",
    source: "https://ui.edu.ng/content/records-unit",
  },
  examinations: {
    title: "UI Examinations Unit",
    url: "https://ui.edu.ng/content/examinations-unit-0",
    note: "Confirm the applicable document request and office; this is guidance, not an online certificate application.",
    source: "https://ui.edu.ng/content/examinations-unit-0",
  },
  "pg-college": {
    title: "UI Postgraduate College",
    url: "https://pgcollege.ui.edu.ng/contact/",
    note: "Confirm the correct postgraduate office and official current-student process.",
    source: "https://pgcollege.ui.edu.ng/contact/",
  },
  "pg-admission": {
    title: "Postgraduate Application Portal",
    url: "https://app.pgcollege.ui.edu.ng/applicationfrontend/",
    note: "The applicant reviews and completes their own official application.",
    source: "https://app.pgcollege.ui.edu.ng/admissions/guide/",
  },
  "ui-student": {
    title: "UI Student Academic Hub",
    url: "https://student-portal.ui.edu.ng/login",
    note: "The student signs in privately for course registration or fee instructions.",
    source: "https://ui.edu.ng/",
  },
  "ui-admission": {
    title: "UI Undergraduate Admissions",
    url: "https://admissions.ui.edu.ng/",
    note: "Review current official admission guidance.",
    source: "https://ui.edu.ng/",
  },
  "dlc-contact": {
    title: "UI DLC — Contact & records guidance",
    url: "https://dlc.ui.edu.ng/contact",
    note: "UI directs DLC graduates to the Centre for records, not the undergraduate transcript portal. Confirm the applicable procedure with DLC.",
    source: "https://ui.edu.ng/content/records-unit",
  },
  "dlc-apply": {
    title: "UI DLC Application Portal",
    url: "https://modeofstudy.ui.edu.ng/",
    note: "Applicants complete official admissions and university payments through designated portals, without unauthorized agents.",
    source:
      "https://dlc.ui.edu.ng/news/public-notice-to-applicant-and-learners",
  },
  "dlc-student": {
    title: "UI DLC Student Portal",
    url: "https://dlcportal.ui.edu.ng/",
    note: "The learner uses their own account for official student services.",
    source:
      "https://dlc.ui.edu.ng/news/public-notice-to-applicant-and-learners",
  },
  nerd: {
    title: "NERD official website",
    url: "https://ned.gov.ng/",
    note: "Follow the published enrolment or project submission process. The applicant controls their login and verification.",
    source:
      "https://von.gov.ng/nerd-unveils-digital-guidelines-for-workers-students-enrolment/",
  },
  nysc: {
    title: "NYSC Registration Portal",
    url: "https://portal.nysc.org.ng/",
    note: "The applicant completes registration and any required identity or biometric steps personally.",
    source: "https://www.nysc.gov.ng/mobreg.html",
  },
  "nysc-senate": {
    title: "NYSC Senate List",
    url: "https://portal.nysc.org.ng/nysc2/VerifySenateLists.aspx",
    note: "Verify the applicant's details and eligibility on the official list.",
    source: "https://nysc.gov.ng/faq.html",
  },
  "nysc-exemption": {
    title: "NYSC Exemption & Certification Guidance",
    url: "https://www.nysc.gov.ng/cert.html",
    note: "Confirm the specific exemption or exclusion eligibility and process with NYSC/DLC. No issuance is guaranteed.",
    source: "https://www.nysc.gov.ng/cert.html",
  },
  "oyo-affidavit": {
    title: "Oyo State Judiciary — Affidavit services",
    url: "https://oyostatejudiciary.oy.gov.ng/",
    note: "Open the official Judiciary site and select the appropriate affidavit service. Confirm the process with the court; Glorious Twins provides assistance only, not sworn or issued affidavits.",
    source: "https://oyostatejudiciary.oy.gov.ng/",
  },
  "fhc-affidavit": {
    title: "Federal High Court — Official Affidavit Portal",
    url: "https://portal.fhc.gov.ng/",
    note: "Confirm the appropriate court and application procedure. The applicant completes their own identity, oath and official payment steps with the authorized court. Do not collect signatures or identity credentials in this service desk.",
    source: "https://portal.fhc.gov.ng/",
  },
  "ptad-alive": {
    title: "PTAD — I Am Alive pensioner confirmation",
    url: "https://iamalive.ptad.gov.ng/",
    note: "The pensioner personally completes the official confirmation. Assistance is not proof of confirmation. Do not collect pension numbers, bank account numbers, credentials, fingerprints or other biometric data in this service desk.",
    source: "https://iamalive.ptad.gov.ng/",
  },
  remita: {
    title: "Remita official website",
    url: "https://www.remita.net/",
    note: "Verify the biller, purpose, RRR and amount on the official channel. Do not collect card details or OTPs.",
    source: "https://ui.edu.ng/content/university-fees-and-mode-online-payment",
  },
} as const;
export type PortalId = keyof typeof portals;
export function portalFor(group: string, service: string): PortalId | null {
  if (service === "NERD registration" || service === "Project submission")
    return "nerd";
  if (service === "NYSC exemption certificate") return "nysc-exemption";
  if (service === "Senate list") return "nysc-senate";
  if (service === "NYSC appointment" || service === "Mobilization guidance")
    return "nysc";
  if (group === "payments") return "remita";
  if (group === "consultancy") {
    if (service === "Undergraduate admission") return "ui-admission";
    if (service === "DLC admission") return "dlc-apply";
    if (service === "Postgraduate admission") return "pg-admission";
    return null;
  }
  if (group === "ui-dlc") {
    if (service === "DLC application form") return "dlc-apply";
    if (
      ["Course registration", "School fees", "Portal troubleshooting"].includes(
        service,
      )
    )
      return "dlc-student";
    if (service === "Course materials") return null; // Glorious Twins fulfilment
    return "dlc-contact";
  }
  if (group === "ui-pg") {
    if (service === "Transcript application") return "postgraduate";
    if (service === "Postgraduate application") return "pg-admission";
    return "pg-college";
  }
  if (group === "ui-main" || group === "ui-affiliate") {
    if (service === "Transcript application") return "undergraduate";
    if (
      service === "Certificate collection" ||
      service === "Certificate verification" ||
      service === "Result verification" ||
      service === "Statement of result" ||
      service.includes("letter")
    )
      return "examinations";
    if (service === "Departmental payment") return "remita";
    if (group === "ui-main") return "ui-student";
    return "ui-records";
  }
  return null;
}
// Only verified destinations relevant to a custom service's selected category.
export function allowedPortals(group: string): PortalId[] {
  const national: PortalId[] = [
    "nerd",
    "nysc",
    "nysc-senate",
    "nysc-exemption",
    "remita",
  ];
  if (group === "ui-main")
    return [
      "undergraduate",
      "ui-records",
      "examinations",
      "ui-student",
      "ui-admission",
      ...national,
    ];
  if (group === "ui-affiliate")
    return ["undergraduate", "ui-records", "examinations", ...national];
  if (group === "ui-pg")
    return ["postgraduate", "pg-college", "pg-admission", "nerd", "remita"];
  if (group === "ui-dlc")
    return [
      "dlc-contact",
      "dlc-apply",
      "dlc-student",
      "nerd",
      "nysc-exemption",
      "remita",
    ];
  if (group === "consultancy")
    return ["ui-admission", "pg-admission", "dlc-apply"];
  if (group === "payments") return ["remita"];
  if (group === "other-institutions") return national;
  if (group === "digital-services")
    return ["oyo-affidavit", "fhc-affidavit", "ptad-alive"];
  return [];
}
