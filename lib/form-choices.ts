// Suggestions, not an official or exhaustive programme/eligibility list.
// Sources: https://ui.edu.ng/content/list-faculties-and-departments
//          https://dlc.ui.edu.ng/ (programme examples).
// Editable fields preserve older faculty names and institutions outside UI.
export const nigeriaStates = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno",
  "Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT (Abuja)","Gombe",
  "Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos",
  "Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto",
  "Taraba","Yobe","Zamfara",
];
const facultyDepartments: Record<string,string[]> = {
  Agriculture: ["Agricultural Economics","Agricultural Extension and Rural Development","Animal Science","Crop and Horticultural Sciences","Crop Protection and Environmental Biology","Soil Resources Management"],
  Arts: ["Anthropology","Arabic and Islamic Studies","Archaeology","Classics","Communication and Language Arts","English","European Studies","History","Linguistics and African Languages","Music","Philosophy","Religious Studies","Theatre Arts"],
  "Basic Clinical Sciences": [],
  "Basic Medical Sciences": ["Anatomy","Biochemistry","Biomedical Laboratory Science","Physiology"],
  "Clinical Sciences": ["Medicine and Surgery","Nursing","Physiotherapy"],
  Computing: ["Computer Science","Computer Science and Artificial Intelligence","Data Science","Information and Communication Technology","Software Engineering"],
  Dentistry: ["Dental Surgery"],
  "Economics and Management Sciences": ["Economics","Accounting","Banking and Finance","Marketing and Consumer Studies"],
  Education: ["Adult Education","Arts and Social Sciences Education","Counselling and Development Studies","Early Childhood and Educational Foundations","Educational Management","Health Education","Human Kinetics","Library, Archival and Information Studies","Science and Technology Education","Special Education"],
  "Environmental Design and Management": ["Architecture","Estate Management","Urban and Regional Planning","Quantity Surveying"],
  Law: ["Law","Jurisprudence","Commercial and Industrial Law","Public Law","Private and Property Law"],
  "Multidisciplinary Studies": [],
  Nursing: ["Nursing Science"],
  Pharmacy: ["Pharmacy"],
  "Public Health": ["Environmental Health Science","Human Nutrition and Dietetics"],
  "Renewable Natural Resources": ["Aquaculture and Fisheries Management","Forest Production and Products","Social and Environmental Forestry","Wildlife and Ecotourism Management"],
  Science: ["Anthropology","Archaeology","Botany","Chemistry","Computer Science","Geography","Geology","Mathematics","Microbiology","Physics","Statistics","Zoology"],
  Technology: ["Agricultural and Environmental Engineering","Automotive Engineering","Biomedical Engineering","Civil Engineering","Electrical and Electronics Engineering","Food Technology","Industrial and Production Engineering","Mechanical Engineering","Petroleum Engineering","Wood Products Engineering"],
  "The Social Sciences": ["Geography","Political Science","Psychology","Sociology"],
  "Veterinary Medicine": ["Veterinary Medicine"],
};
const dlcCourses = ["English","Philosophy and Public Affairs","History and Diplomatic Studies","Communication and Language Arts","Psychology","Economics","Political Science","Sociology","Social Work","Library, Archival and Information Studies","Counselling and Human Development","Educational Management","Computer Science","Statistics","Nursing Science","Adult Education"];
const allDepartments = [...new Set(Object.values(facultyDepartments).flat())].sort();
const countries = ["Nigeria","United Kingdom","Canada","United States","Ghana","South Africa","Germany","France","Ireland","Australia","New Zealand","United Arab Emirates","India","China","Kenya","Benin","Togo","Cameroon","Saudi Arabia","Netherlands","Spain","Italy","Sweden","Norway","Finland","Denmark","Belgium","Switzerland","Japan","Brazil"];
const titles = ["Mr","Mrs","Miss","Ms","Dr","Prof","Chief","Rev","Engr"];
export const feeSuggestions = ["School fees","Acceptance fee","Departmental dues","Transcript fee","Certificate fee","Library fee","Alumni fee","Application fee","Other official biller / ask staff"];
export function suggestionsFor(name:string,group:string,faculty=""):string[] {
  const key=name.toLowerCase();
  if(key==="nationality") return ["Nigerian","British","Canadian","American","Ghanaian","South African","Kenyan","Beninese","Cameroonian","Indian","Chinese"];
  if(key==="destination country"||key==="country of origin") return countries;
  if(key.startsWith("state of origin")) return nigeriaStates;
  if(key==="faculty" && group.startsWith("ui-")) return Object.keys(facultyDepartments).sort();
  if((key==="department"||key==="change of department") && group.startsWith("ui-")) {
    const normalized=faculty.trim().replace(/^Faculty of /i,"").toLowerCase();
    const matched=Object.keys(facultyDepartments).find(f=>f.toLowerCase()===normalized);
    const relevant=matched ? facultyDepartments[matched] : [];
    return [...new Set([...relevant,...allDepartments])];
  }
  if(["course of study","preferred programme","programme"].includes(key)) {
    return group==="ui-dlc" || group==="consultancy" ? dlcCourses : group.startsWith("ui-") ? allDepartments : [];
  }
  if(key==="institution"||key==="higher institution name of school") return ["University of Ibadan","University of Ibadan Distance Learning Centre"];
  if(key==="title"||key.endsWith(" title")) return titles;
  if(key==="programme category") return ["Undergraduate","Postgraduate","Diploma","Other"];
  if(key==="programme type") return ["Full-time","Part-time","Distance learning","Other"];
  if(key==="occupation") return ["Student","Teacher","Civil servant","Business owner","Trader","Engineer","Healthcare worker","Self-employed","Retired","Unemployed"];
  if(key==="preferred court") return ["Not sure — ask staff"];
  if(key==="clearance type") return ["Admission clearance","Departmental clearance","Library clearance","Final clearance","Other / ask staff"];
  if(key==="fee or biller") return feeSuggestions;
  return [];
}
export function sessionChoices() {
  const year=new Date().getFullYear();
  return Array.from({length:year-1899},(_,i)=>year-i).map(y=>y+"/"+(y+1));
}
export function yearChoices() {
  const year=new Date().getFullYear();
  return Array.from({length:year-1899},(_,i)=>String(year-i));
}
