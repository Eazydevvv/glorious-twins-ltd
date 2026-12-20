// WhatsApp click-to-chat accepts URL-encoded text. Keep private tracking codes
// and identifiers out of links. Full reviewed text is still available to copy.
// Use a conservative URL length to accommodate clients that limit link lengths.
export const MAX_WHATSAPP_URL = 3500;
const privateField = /(?:^|\s)(?:nin|bvn|otp|password|passcode|signature|tracking code|bank account|card number|religion|genotype|blood group|disability)(?:\s|$)/i;
const privateCode = /GT-[0-9A-F]{32}/gi;
// The full reviewed form may include applicant details intentionally provided
// for this service. Do not prefill sensitive identity, birth, residential or
// third-party contact fields into a URL; customers can securely save online.
const personalField = /(?:date of birth|place of birth|matriculation|residential address|permanent address|present contact address|delivery address|destination address|(?:^|\s)(?:phone|email)(?:\s|$)|(?:supervisor|hod|referee|next of kin|in case of death).*?(?:name|phone|email|title)|recipient name|old name|new name|deponent name|reason for change of name|date of event)/i;
export function prefilledReview(entries:[string,string][],ask:boolean) {
  return ["Hello Glorious Twins! "+(ask?"I have an enquiry.":"I'd like to request assistance."),
    ...entries.filter(([key])=>!privateField.test(key)&&!personalField.test(key))
      .map(([key,value])=>key+" — "+value)
  ].join("\n").replace(privateCode,"[private code omitted]");
}
export function whatsappRequest(message:string,phone:string,saved:boolean,preview?:string) {
  const base="https://wa.me/"+phone;
  const clean=message.replace(privateCode,"[private code omitted]");
  const lines=clean.split("\n");
  const reference=lines.find(l=>/^Public request reference: GT-[0-9A-F]{10}$/i.test(l));
  const category=lines.find(l=>l.startsWith("Category — "));
  const service=lines.find(l=>l.startsWith("Service — "));
  const summary=["Hello Glorious Twins Ltd! I'd like assistance.",category,service,reference].filter(Boolean).join("\n");
  const selected=saved?summary:(preview??summary);
  const url=base+"?text="+encodeURIComponent(selected);
  const shortened=url.length>MAX_WHATSAPP_URL;
  const text=shortened?summary+"\nI have further details to share.":selected;
  return {text,url:base+"?text="+encodeURIComponent(text),shortened,omitted:!saved&&selected!==clean,
    copy:clean};
}
