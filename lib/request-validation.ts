// Shared client + server checks so WhatsApp review cannot bypass input validation.
export function validContactPhone(value:string) {
  if (!/^\+?[0-9 ()-]{7,30}$/.test(value)) return false;
  const digits=value.replace(/\D/g,"");
  return digits.length>=7 && digits.length<=15 && !/^([0-9])\1+$/.test(digits);
}
export function validContactEmail(value:string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
export function validateContact(contact:{name:string;phone:string;email:string}, both:boolean) {
  if(contact.name.trim().length<2 || contact.name.length>100) return "Enter your full name (2–100 characters).";
  if(both && (!contact.phone || !contact.email)) return "Enter both your phone number and email address for this request.";
  if(!contact.phone && !contact.email) return "Enter a phone number or email address so we can reply.";
  if(contact.phone && !validContactPhone(contact.phone)) return "Enter a valid phone number, including the country code if outside Nigeria.";
  if(contact.email && !validContactEmail(contact.email)) return "Enter a valid email address.";
  return null;
}
export const printingOptions = {
  Paper:["A4","A3","Other / discuss"],
  Ink:["Black and white","Colour","Mixed"],
  Sides:["Single-sided","Double-sided"],
  Finishing:["None","Staple","Bind"],
  Output:["PDF","JPEG"],
  Binding:["Spiral","Other / discuss"],
} as const;
export function checkPrinting(service:string, details:Record<string,string>) {
  if(!["Printing","Photocopying","Binding","Scanning"].includes(service))return null;
  for(const key of ["Pages",...(service==="Scanning"?[]:["Copies"])]) {
    if(!/^[1-9]\d{0,4}$/.test(details[key]??"")) return "Enter a valid page and copy count (1–99,999).";
  }
  const fields: (keyof typeof printingOptions)[]= service==="Scanning"?["Output"]:service==="Binding"?["Binding"]:["Paper","Ink","Sides","Finishing"];
  for(const key of fields) {
    if(!(printingOptions[key] as readonly string[]).includes(details[key]??""))return "Choose a valid option for "+key+".";
  }
  return null;
}

// These are assistance categories, not eligibility or official portal decisions.
export const digitalHelpOptions: Record<string,readonly string[]> = {
  "Typing and formatting":["Typing a handwritten document","Formatting an existing document","Project / academic formatting","Letter or report","Other / discuss"],
  "CV preparation":["Create a new CV","Update an existing CV","Cover letter","Other / discuss"],
  "Online applications":["School / admission application","Job application","Other online application","Not sure — ask staff"],
  "Other digital services":["Email / online form assistance","File conversion","Document editing","Other / discuss"],
  "I Am Alive confirmation":["Help understanding requirements","Help with the official confirmation process","Arrange a shop visit","Not sure — ask staff"],
};
export function checkGeneral(group:string,service:string,details:Record<string,string>) {
  if(group==="digital-services" && digitalHelpOptions[service] && !digitalHelpOptions[service].includes(details["Assistance type"]??"")) return "Choose the type of assistance you need.";
  if(group==="digital-services") return null;
  const institution=details.Institution;
  const allowed=group==="other-institutions"?["Other institution"]:["UI Main Campus","UI Postgraduate College","UI Affiliated Institution","UI DLC","Other institution","General public"];
  if(!allowed.includes(institution??""))return "Choose your institution or customer type.";
  if(["Other institution","UI Affiliated Institution"].includes(institution) && !details.School) return "Enter your institution name.";
  if(institution!=="General public"){
    const levels=institution==="UI Postgraduate College"?["PGD","Master's","PhD","Applicant","Graduate","Other"]:["100","200","300","400","500","600","Applicant","Graduate","Other"];
    if(!levels.includes(details["Level or status"]??""))return "Choose your level or status.";
  }
  if(service==="Transcript application"&&!["Nigeria","Abroad","Personal copy","Other"].includes(details.Destination??""))return "Choose your transcript destination.";
  if(group==="other-institutions"&&service==="Transcript application"){
    for(const key of ["Session of admission","Session of graduation"]){
      const v=details[key];
      if(v&&(!/^\d{4}\/\d{4}$/.test(v)||Number(v.slice(0,4))<1900||Number(v.slice(0,4))>new Date().getFullYear()||Number(v.slice(0,4))+1!==Number(v.slice(5))))return "Choose a valid "+key+".";
    }
    if(details["Session of admission"]&&details["Session of graduation"]&&details["Session of graduation"]<details["Session of admission"])return "Graduation session cannot precede admission session.";
    const destination=(details["Destination country"]??"").trim().toLowerCase();
    if(destination&&details.Destination==="Nigeria"&&destination!=="nigeria")return "For a Nigerian destination, enter Nigeria as the country.";
    if(destination&&details.Destination==="Abroad"&&destination==="nigeria")return "Enter the actual overseas destination country.";
  }
  if(group==="consultancy"&&!["Phone","Online","In person"].includes(details.Meeting??""))return "Choose how you would like to meet.";
  if((group==="payments"||service.includes("fees")||service==="Departmental payment")&&!details["Fee or biller"])return "Enter the fee type or official biller.";
  return null;
}
