import { validContactPhone } from "./request-validation";
import { nigeriaStates } from "./form-choices";
// Single service catalog shared by the public forms and the staff desk.
// Prices are the business-supplied guide, not independently verified UI tariffs.
export const uiIds = ["ui-main", "ui-pg", "ui-affiliate", "ui-dlc"] as const;
export type UiId = (typeof uiIds)[number];
export const isUiGroup = (id: string): id is UiId =>
  (uiIds as readonly string[]).includes(id);

const records = [
  "Transcript application",
  "Certificate collection",
  "Certificate verification",
  "Result verification",
  "Attestation letter verification",
  "Attestation letter",
  "English proficiency letter",
  "Statement of result",
];
const fees = ["School fees", "Departmental payment", "Clearance"];
export const groups: string[][] = [
  [
    "ui-main",
    "UI Main Campus (Full-time)",
    ...records,
    "NERD registration",
    "Project submission",
    "NYSC appointment",
    "Senate list",
    "Mobilization guidance",
    ...fees,
    "Course registration",
    "Acceptance fees",
    "Portal troubleshooting",
  ],
  [
    "ui-pg",
    "UI Postgraduate College",
    ...records,
    "NERD registration",
    "Project submission",
    "Postgraduate application",
    ...fees,
    "Course registration",
    "Portal troubleshooting",
  ],
  [
    "ui-affiliate",
    "UI Affiliated Institutions",
    ...records,
    "NERD registration",
    "Project submission",
    "NYSC appointment",
    "Senate list",
    "Mobilization guidance",
    ...fees,
    "Course registration",
    "Portal troubleshooting",
  ],
  [
    "ui-dlc",
    "UI Distance Learning Centre (DLC)",
    "Course materials",
    "Course registration",
    "DLC application form",
    ...records,
    "NYSC exemption certificate",
    "NERD registration",
    "Project submission",
    ...fees,
    "Portal troubleshooting",
  ],
  [
    "other-institutions",
    "Other schools & institutions",
    "Transcript application",
    "Certificate collection",
    "Certificate verification",
    "School fees",
    "Course registration",
    "NYSC appointment",
    "NERD registration",
    "Online applications",
    "Other school service",
  ],
  [
    "payments",
    "Remita & payments",
    "Generate an RRR",
    "Pay an existing RRR",
    "Find a receipt",
    "Debited but unconfirmed",
    "Other payment issue",
  ],
  [
    "consultancy",
    "Educational consultancy",
    "Undergraduate admission",
    "DLC admission",
    "Postgraduate admission",
    "Study abroad",
    "General consultation",
  ],
  [
    "digital-services",
    "Cybercafé & printing",
    "Printing",
    "Photocopying",
    "Scanning",
    "Binding",
    "Typing and formatting",
    "CV preparation",
    "Online applications",
    "Other digital services",
  ],
];
export const groupDescriptions: Record<string, string> = {
  "ui-main":
    "Full-time undergraduates and graduates: records, student administration, NERD and NYSC.",
  "ui-pg":
    "Master's, PGD and doctoral students and graduates: postgraduate transcripts and academic records.",
  "ui-affiliate":
    "Students and graduates of colleges and other institutions affiliated with the University of Ibadan.",
  "ui-dlc":
    "Distance learners: course materials delivered nationwide, registration, admission, records and NYSC exemption.",
  "other-institutions":
    "Students and graduates of schools beyond the University of Ibadan.",
  payments:
    "Official payment guidance, Remita retrieval references and receipt support.",
  consultancy:
    "Academic applications and advice for local and international customers.",
  "digital-services":
    "Printing, scanning, photocopying, binding and everyday digital assistance.",
};

export function resolveGroup(id: string | null) {
  const legacy: Record<string, string> = {
    "student-services": "ui-main",
    transcripts: "ui-main",
    "nerd-nysc": "ui-main",
  };
  return groups.find((g) => g[0] === (id ? legacy[id] || id : "")) ?? groups[0];
}
export function resolveItem(group: string[], item: string | null) {
  if (item === "WES guidance" && group.includes("Transcript application"))
    return "Transcript application";
  return group.slice(2).find((i) => i === item) ?? group[2];
}

export type Price = { label: string; naira: number | null };
const undergraduate: Price[] = [
  { label: "Student copy", naira: 12000 },
  { label: "WES transcript outside Nigeria", naira: 32000 },
  { label: "Transcript outside Nigeria", naira: 22000 },
  { label: "Electronic transcript outside Nigeria", naira: 22000 },
  { label: "Transcript within Nigeria", naira: 12000 },
  { label: "Transcript verification", naira: 12000 },
];
const postgraduate: Price[] = [
  { label: "Transcript within Nigeria (hardcopy)", naira: 17000 },
  { label: "Transcript outside Nigeria (hardcopy)", naira: 22000 },
  { label: "Student copy", naira: 12000 },
  { label: "Transcript outside Nigeria (e-copy)", naira: 27000 },
  { label: "Transcript for uncompleted program", naira: 27000 },
  { label: "Transcript within Nigeria (e-copy)", naira: 27000 },
];
export type Guide = {
  description: string;
  requirements: string[];
  notes?: string[];
  price?: number;
  prices?: Price[];
};

const certificateRequirements = [
  "Admissions clearance",
  "Statement of result",
  "School ID card",
  "Evidence of alumni payment",
  "Evidence of library payment",
  "Departmental clearance",
];
const verificationRequirements = [
  "Copy of the statement of result or certificate",
  "Formal request letter addressed to the Examinations Officer, University of Ibadan",
  "Evidence of payment after the amount and payment instructions have been confirmed",
];
const recordServices = [
  "Certificate verification",
  "Result verification",
  "Attestation letter verification",
  "Attestation letter",
  "English proficiency letter",
];

export function serviceGuide(id: string, item: string): Guide {
  if (item === "Transcript application" && isUiGroup(id)) {
    const pg = id === "ui-pg";
    const affiliate = id === "ui-affiliate";
    const dlc = id === "ui-dlc";
    return {
      description: pg
        ? "Choose the postgraduate transcript type and provide the academic and destination details."
        : affiliate
          ? "Request an affiliated-institution transcript. Tell us your college and where the record should be sent."
          : dlc
            ? "Request your Distance Learning Centre transcript and confirm the delivery or electronic destination."
            : "Choose an undergraduate transcript for yourself, a Nigerian recipient, an international recipient or WES.",
      prices: pg ? postgraduate : undergraduate,
      requirements: affiliate
        ? [
            "Birth certificate",
            "Passport photograph",
            "Statement of result",
            "Transcript from your school",
          ]
        : [
            "A soft copy of your statement of result or certificate",
            ...(pg
              ? ["Evidence of payment after the quotation is confirmed"]
              : []),
          ],
      notes: [
        ...(pg
          ? [
              "Submit a copy of the evidence of payment and a copy of your Notification of Result or certificate to the Postgraduate College. Uncompleted-program applicants should confirm the applicable supporting evidence with our team.",
            ]
          : id === "ui-main"
            ? [
                "First-time undergraduate applicants must obtain their departmental transcript first.",
              ]
            : [
                "Our team will confirm the programme-specific requirements and fees before processing.",
              ]),
        "Prepare your matriculation number, academic sessions, faculty, department and destination details before filling out the form.",
      ],
    };
  }
  if (item === "Certificate collection" && isUiGroup(id))
    return {
      description:
        "Get assistance preparing the clearances and documents needed for certificate collection.",
      price: 8500,
      requirements: certificateRequirements,
      notes: [
        "The listed estimate may include official certificate and assistance charges. Confirm the breakdown and pay any university fee through its official channel.",
        ...(id === "ui-main"
          ? []
          : ["Confirm the process for your particular programme."]),
      ],
    };
  if (recordServices.includes(item) && isUiGroup(id))
    return {
      description:
        item === "English proficiency letter"
          ? "Request assistance with a formal letter of English proficiency."
          : "Get help with your academic document or verification request.",
      requirements: verificationRequirements,
      ...([
        "Certificate verification",
        "Result verification",
        "Attestation letter verification",
      ].includes(item)
        ? { price: 5700 }
        : {}),
      notes: [
        "The request letter, supporting result/certificate and evidence of payment are submitted to the Examinations Office. Confirm the correct office for your programme before submitting.",
      ],
    };
  if (item === "Departmental payment" && isUiGroup(id))
    return {
      description: "Get assistance with a department-authorised payment.",
      requirements: ["Authority to pay from your department"],
      notes: [
        "Confirm the official biller, payment purpose and amount. Do not pay without the departmental authority.",
      ],
    };
  if (id === "ui-dlc" && item === "Course materials")
    return {
      description:
        "Order DLC course materials for shop pickup or delivery anywhere in Nigeria.",
      requirements: [
        "Your current level",
        "Course codes or course material titles",
        "Delivery state, town and full address if you need nationwide delivery",
      ],
      notes: [
        "Our team will confirm availability, the materials price, delivery charge and timing before payment.",
      ],
    };
  if (id === "ui-dlc" && item === "NYSC exemption certificate")
    return {
      description:
        "Get assistance with your NYSC exemption certificate request and applicable documentation.",
      requirements: [
        "Matriculation number and programme details",
        "Graduation information",
      ],
      notes: [
        "Confirm your exemption eligibility and the applicable official process with the team. This is assistance, not a guarantee of issuance.",
      ],
    };
  if (item === "NERD registration" || item === "Project submission")
    return {
      description:
        "Get support with academic project documentation and NERD registration or submission.",
      requirements: [
        "Matriculation number and institution",
        "Programme and project details",
      ],
      notes: [
        "Our team will confirm the applicable requirements before you submit any documents. Do not share account passwords or OTPs.",
      ],
    };
  if (
    item === "NYSC appointment" ||
    item === "Senate list" ||
    item === "Mobilization guidance"
  )
    return {
      description:
        "Get assistance checking requirements or arranging an NYSC registration visit.",
      requirements: [
        "Institution and academic status",
        "Relevant registration information",
      ],
      notes: [
        "Appointments and eligibility are subject to confirmation; biometrics require in-person attendance where applicable.",
      ],
    };
  if (item === "Course registration")
    return {
      description:
        "Get help with course registration for your programme and session.",
      requirements: [
        "Matriculation number",
        "Academic level and session",
        "Course details",
      ],
    };
  if (item === "DLC application form" || item === "Postgraduate application")
    return {
      description:
        "Get assistance with the application process for your chosen programme.",
      requirements: ["Preferred programme and intake", "Contact details"],
      notes: [
        "The team will confirm current eligibility, application documents and official fees.",
      ],
    };
  if (item === "School fees" || item === "Acceptance fees")
    return {
      description:
        "Get guidance with the correct academic fee and official payment process.",
      requirements: [
        "Institution and fee type",
        "Applicable invoice or biller information",
      ],
      notes: [
        "Official fees and any Glorious Twins assistance charges will be confirmed separately.",
      ],
    };
  if (item === "Transcript application")
    return {
      description:
        "Tell us which institution issued your academic records and the destination.",
      requirements: [
        "Institution name",
        "Academic and destination information",
      ],
      notes: ["Requirements and prices depend on the institution."],
    };
  if (item === "Clearance")
    return {
      description: "Get help with the applicable academic clearance process.",
      requirements: ["Your programme and clearance type"],
      notes: [
        "The team will confirm the applicable requirements and official fees.",
      ],
    };
  return {
    description:
      "Tell us what you need. Our team will review your request and confirm the requirements and price.",
    requirements: [],
  };
}

export function listedAmount(
  category: string,
  service: string,
  details: Record<string, string>,
) {
  const group = groups.find(
    (g) => g[1] === category && g.slice(2).includes(service),
  );
  if (!group) return null;
  const guide = serviceGuide(group[0], service);
  return guide.prices
    ? (guide.prices.find((p) => p.label === details["Transcript type"])
        ?.naira ?? null)
    : (guide.price ?? null);
}
export const formatNaira = (amount: number) =>
  "₦" + amount.toLocaleString("en-NG");

// These field definitions drive both interactive forms and server validation.
export type AcademicField = {
  name: string;
  type?: "text" | "date" | "session" | "select" | "textarea";
  choices?: string[];
  required?: boolean;
  max?: number;
  hint?: string;
};
function text(
  name: string,
  required = true,
  max = 160,
  hint?: string,
): AcademicField {
  return { name, required, max, hint };
}
function select(
  name: string,
  choices: string[],
  required = true,
): AcademicField {
  return { name, type: "select", choices, required };
}
const levels = [
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "Applicant",
  "Graduate",
  "Other",
];
const pgLevels = ["PGD", "Master's", "PhD", "Other postgraduate programme"];
export function otherTranscriptFields():AcademicField[] {
  return [
    text("Matriculation number",false,60),
    text("Faculty",false),text("Department",false),text("Programme",false),
    {name:"Session of admission",type:"session",required:false},
    {name:"Session of graduation",type:"session",required:false},
    text("Destination country",false,100),
    {name:"Destination address or email",type:"textarea",required:false,max:500,hint:"If known, enter the recipient or full destination. Staff will confirm the institution's requirements."},
  ];
}
export function academicFields(
  id: string,
  item: string,
  values: Record<string, string> = {},
): AcademicField[] {
  if (!isUiGroup(id)) return [];
  const fields: AcademicField[] = [];
  if (id === "ui-affiliate") fields.push(text("Affiliated institution"));
  if (item === "Transcript application") {
    const pg = id === "ui-pg";
    const type = values["Transcript type"] || "";
    const personal = type === "Student copy";
    const incomplete = pg && type === "Transcript for uncompleted program";
    fields.push(
      select(
        "Transcript type",
        serviceGuide(id, item).prices!.map((p) => p.label),
      ),
      ...(pg ? [select("Programme type", pgLevels)] : []),
      text("Surname", true, 50),
      text("Other names", true, 49),
      text("Maiden name", false),
      text("Matriculation number", true, 60),
      { name: "Date of birth", type: "date", required: true, max: 10 },
      select("Gender", ["Male", "Female", "Other / prefer not to say"]),
      text("Nationality"),
      text("Faculty"),
      text("Department"),
      text(
        "Change of department",
        false,
        160,
        "Leave blank if not applicable.",
      ),
      {
        name: "Session of admission",
        type: "session",
        required: true,
        hint: "YYYY/YYYY, e.g. 2020/2021",
      },
      {
        name: "Session of graduation",
        type: "session",
        required: !incomplete,
        hint: incomplete
          ? "Leave blank if you have not graduated."
          : "YYYY/YYYY, e.g. 2024/2025",
      },
      ...(id === "ui-main"
        ? [select("First-time transcript applicant", ["Yes", "No"])]
        : []),
      text(
        "Destination country",
        true,
        100,
        "e.g. Nigeria, Canada, United Kingdom",
      ),
      {
        name: "Destination address or email",
        type: "textarea",
        required: !personal,
        max: 500,
        hint: personal
          ? "Optional for a student copy."
          : "Full recipient address or email. Include the recipient or organisation and reference if applicable.",
      },
    );
    return fields;
  }
  const applicant = [
    "DLC application form",
    "Postgraduate application",
  ].includes(item);
  if (applicant)
    return [
      ...fields,
      text("Preferred programme"),
      { name: "Academic session", type: "session", required: false },
    ];
  if (id === "ui-dlc" && item === "Course materials") {
    fields.push(
      select("Level or status", levels),
      text("Matriculation number", false, 60),
      {
        name: "Course codes or titles",
        type: "textarea",
        required: true,
        max: 500,
      },
      select("Fulfilment", ["Shop pickup", "Nationwide delivery"]),
    );
    if (values.Fulfilment === "Nationwide delivery")
      fields.push(
        select("Delivery state", nigeriaStates),
        text("Delivery town"),
        {
          name: "Delivery address",
          type: "textarea",
          required: true,
          max: 500,
        },
        text("Recipient name"),
        text("Delivery phone", true, 30),
      );
    return fields;
  }
  fields.push(
    select(
      "Level or status",
      id === "ui-pg" ? [...pgLevels, "Applicant", "Graduate"] : levels,
    ),
    text("Matriculation number", false, 60),
  );
  if (
    [
      "Course registration",
      "School fees",
      "Departmental payment",
      "Acceptance fees",
    ].includes(item)
  )
    fields.push({
      name: "Academic session",
      type: "session",
      required: item === "Course registration",
    });
  if (item === "Course registration")
    fields.push({
      name: "Course codes or titles",
      type: "textarea",
      required: true,
      max: 500,
    });
  if (item === "NYSC exemption certificate")
    fields.push(text("Programme"), {
      name: "Session of graduation",
      type: "session",
      required: true,
    });
  if (["NERD registration", "Project submission"].includes(item))
    fields.push(text("Programme"), text("Project title", false));
  if (item === "Clearance") fields.push(text("Clearance type"));
  if (item === "Certificate collection") fields.push(select("Document preparation",["All listed documents ready","Some documents missing","Not sure — ask staff"],false));
  if (item === "NYSC appointment") fields.push(select("NYSC assistance type",["Full-time / corps member registration","Mobilization or Senate list guidance","Appointment for biometrics","Not sure — ask staff"],false));

  return fields;
}
export function validSession(value: string): boolean {
  return (
    /^\d{4}\/\d{4}$/.test(value) &&
    Number(value.slice(0, 4)) >= 1900 &&
    Number(value.slice(0, 4)) <= new Date().getFullYear() &&
    Number(value.slice(0, 4)) + 1 === Number(value.slice(5))
  );
}
export function validBirthdate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(d.valueOf()) &&
    d.toISOString().slice(0, 10) === value &&
    value >= "1900-01-01" &&
    value <= new Date().toISOString().slice(0, 10)
  );
}

// Return a public, non-personal validation message. Server uses the same catalogue
// and conditional required fields as the browser; prices are never accepted from it.
export function checkAcademicDetails(
  id: string,
  item: string,
  details: Record<string, string>,
): string | null {
  const fields = academicFields(id, item, details);
  const allowed = new Set(fields.map((f) => f.name));
  allowed.add("Message");
  if (item.includes("fees") || item === "Departmental payment")
    allowed.add("Fee or biller");
  if (item === "NYSC appointment")
    allowed.add("Preferred visit (Nigeria time)");
  if (Object.keys(details).some((k) => !allowed.has(k)))
    return "Please use the fields for your selected service.";
  for (const f of fields) {
    const value = details[f.name] ?? "";
    if (f.required && !value) return "Please enter " + f.name + ".";
    if (!value) continue;
    if (value.length > (f.max ?? (f.type === "session" ? 9 : 160)))
      return "Please check the length of " + f.name + ".";
    if (f.choices && !f.choices.includes(value))
      return "Choose a valid option for " + f.name + ".";
    if (f.type === "session" && !validSession(value))
      return "Enter " + f.name + " using consecutive years, e.g. 2020/2021.";
    if (f.type === "date" && !validBirthdate(value))
      return "Enter a valid date of birth.";
  }
  const admission = details["Session of admission"];
  const graduation = details["Session of graduation"];
  if (admission && graduation && graduation < admission)
    return "Graduation session cannot precede the admission session.";
  if (item === "Transcript application") {
    const type = details["Transcript type"] ?? "";
    const country = (details["Destination country"] ?? "").trim().toLowerCase();
    if (type.includes("outside Nigeria") && country === "nigeria")
      return "For an outside-Nigeria transcript, choose the actual overseas destination country.";
    if (type.includes("within Nigeria") && country !== "nigeria")
      return "For a within-Nigeria transcript, enter Nigeria as the destination country.";
  }
  if (
    details["Delivery phone"] &&
    !validContactPhone(details["Delivery phone"])
  )
    return "Enter a valid delivery phone number.";
  if (
    (item.includes("fees") || item === "Departmental payment") &&
    !details["Fee or biller"]
  )
    return "Enter the fee type or official biller.";
  return null;
}
