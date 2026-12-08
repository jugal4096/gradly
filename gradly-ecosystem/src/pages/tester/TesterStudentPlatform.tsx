import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { API_BASE_URL } from "../../lib/superAdminSession";
import "./TesterStudentPlatform.css";
import "./TesterHomeDashboard.css";
import HomeDashboardBoost from "./TesterHomeDashboardBoost";
import TesterOnlineResultSync from "./TesterOnlineResultSync";
import "./TesterOnlineResultSync.css";

type Section = "home" | "sgpa" | "sgpaWhatIf" | "sgpaPlanner" | "tracker" | "cgpa" | "cgpaWhatIf" | "planner" | "cgpaTracker" | "community" | "events" | "assistant" | "aiStudyPlanner" | "profile" | "academicManagement" | "settings" | "credits";
type Profile = { institutionId: string; institutionName: string; programId: string; programName: string; branchId: string; branchName: string; curriculumId: string; semester: string; enrollment: string; admissionYear: string; admissionMode: string; admissionNumber: string; scheme: string };
type Subject = { id: number; name: string; credits: number; grade: string; courseCode?: string; courseType?: string; curriculumSubjectId?: string; electiveKind?: "OE"|"HS"|"MDM"|"PE4"|"PE4LAB"|"PE5"|"PE6A"|"PE6ALAB"|"PE6B"|"PE6BLAB"|"PE6C"|null; electiveSlotCode?: string; pe4Option?: (typeof PE4_OPTIONS)[number]; isCustom?: boolean; isRegisteredDiscovered?: boolean; courseCategory?: string };
type ElectiveOption = { code: string; name: string; credits: number; curriculumSubjectId?: string; branchName?: string };
const OE_OPTIONS: ElectiveOption[] = [
  {code:"CE3008",name:"Disaster Management",credits:3},{code:"CEOE1010",name:"Disaster Management",credits:3},{code:"CE2014",name:"Rural Technology",credits:3},{code:"CEOE0040",name:"Infrastructure Management",credits:3},
  {code:"ME2022",name:"Total Quality Management",credits:3},{code:"ME4015",name:"Industrial Management",credits:3},{code:"MEOE0031",name:"Renewable Energy Resources",credits:3},{code:"ME3027",name:"Quality Management System",credits:3},{code:"MEOE0050",name:"Additive Manufacturing",credits:3},
  {code:"MEOE1040",name:"Entrepreneurship Development",credits:3},{code:"EE3018",name:"Entrepreneurship Development",credits:3},{code:"EE4046",name:"Energy and Environment",credits:3},
  {code:"ET3033",name:"Consumer Electronics",credits:3},{code:"ET3034",name:"Microcontroller Applications",credits:3},{code:"ET3035",name:"Industrial Automation Applications",credits:3},
  {code:"CS2017",name:"Introduction to C & C++",credits:3},{code:"OEIT4001",name:"Machine Learning",credits:3},
];
const PE4_OPTIONS = [
  {code:"ITPE4001",name:"Advanced DBMS",labCode:"ITPE4002",labName:"Lab Advanced DBMS"},
  {code:"ITPE4003",name:"Image Processing and Computer Vision",labCode:"ITPE4004",labName:"Lab Image Processing and Computer Vision"},
  {code:"ITPE4005",name:"Cloud Computing",labCode:"ITPE4006",labName:"Lab Cloud Computing"},
];
const PE6_PAIR_OPTIONS = [
  {code:"ITPE3001",name:"Mobile Computing",credits:3,labCode:"ITPE3002",labName:"Lab Mobile Computing"},
  {code:"ITPE3003",name:"Cryptography & Network Security",credits:3,labCode:"ITPE3004",labName:"Lab Cryptography & Network Security"},
  {code:"ITPE3005",name:"Advanced DBMS",credits:3,labCode:"ITPE3006",labName:"Lab Advanced DBMS"},
  {code:"ITPE3007",name:"Data Mining",credits:3,labCode:"ITPE3008",labName:"Lab Data Mining"},
];
const PE6_THIRD_OPTIONS: ElectiveOption[] = [
  {code:"ITPE3031",name:"Speech and Natural Language Processing",credits:3},
  {code:"ITPE3032",name:"Deep Learning",credits:3},
];
const PE5_OPTIONS: ElectiveOption[] = [
  {code:"ITPE4010",name:"Reinforcement Learning",credits:3},{code:"ITPE4011",name:"Applied Accelerated Artificial Intelligence",credits:3},
  {code:"ITPE4012",name:"Deep Learning for Computer Vision",credits:3},{code:"ITPE4013",name:"Cyber Security and Privacy",credits:3},
  {code:"ITPE4015",name:"Social Networks",credits:3},
];
const PE_OPTIONS: ElectiveOption[] = [
  ...PE4_OPTIONS.map(option=>({code:option.code,name:option.name,credits:3})),
  ...PE5_OPTIONS,
];
const HS_OPTIONS: ElectiveOption[] = [
  {code:"INHS1001",name:"Communication Skill",credits:2.5},{code:"CEHS0020",name:"Finance and Accounting",credits:3},
  {code:"CEHS1030",name:"Constitution of India and Professional Ethics",credits:3},{code:"CEHS0040",name:"Introduction to Operation Research",credits:3},
  {code:"MEHS0020",name:"Industrial Organization & Management",credits:3},{code:"MEHS1030",name:"Engineering Economics & Costing",credits:3},
  {code:"MEHS1040",name:"NPTEL/MOOCS Courses",credits:3},{code:"EEHS0001",name:"Consumer Psychology",credits:3},
  {code:"EEHS1002",name:"Energy Economics and policy",credits:3},{code:"EEHS1003",name:"Macroeconomics",credits:3},
  {code:"ITHS0020",name:"Professional Ethics and Cyber Laws",credits:3},{code:"ITHS1030",name:"Business Intelligence",credits:3},
  {code:"ETHS0020",name:"Foreign Language - German",credits:3},{code:"ETHS1030",name:"Foreign Language (Japanese)",credits:3},
  {code:"CSHS0011",name:"Psychology",credits:3},
];
function hsOptionsForSemester(semester:number):ElectiveOption[] {
  const evenCodes=["CEHS1030","MEHS1030","MEHS1040","EEHS1002","EEHS1003","ITHS1030","ETHS1030"];
  const oddCodes=["CEHS0020","CEHS0040","MEHS0020","EEHS0001","ITHS0020","ETHS0020","CSHS0011"];
  return HS_OPTIONS.filter(option=>(semester%2===0?evenCodes:oddCodes).includes(option.code));
}

const NEP_OE_CATALOGUE: Record<string, Record<number, ElectiveOption[]>> = {
 CIVIL:{3:[{code:"NEP-OE-CE-III-01",name:"Rural Technology",credits:3}],4:[{code:"NEP-OE-CE-IV-01",name:"Disaster Management",credits:3}],5:[{code:"NEP-OE-CE-V-01",name:"Watershed Management",credits:2}]},
 MECHANICAL:{
  3:["Industrial Psychology","Engineering Economics","Ethical Values","Smart Mobility & Road Safety"].map((name,i)=>({code:`NEP-OE-ME-III-0${i+1}`,name,credits:3})),
  4:["Total Quality Management","Industrial Management","Manufacturing Management","Fundamentals of Financing for Green Hydrogen Projects"].map((name,i)=>({code:`NEP-OE-ME-IV-0${i+1}`,name,credits:3})),
  5:[{code:"NEP-OE-ME-V-01",name:"Entrepreneurship Development / Financial Management",credits:2}]},
 ELECTRICAL:{3:[{code:"EEOEC2001",name:"Music Engineering",credits:3}],4:[{code:"EEOEC2010",name:"Basic Engineering Economics",credits:2}],5:[{code:"EEOEC3001",name:"Smart Building Services",credits:3}]},
 ENTC:{3:[{code:"ETOEC0010",name:"German I",credits:3},{code:"ETOEC0011",name:"Japanese I",credits:3}],4:[{code:"ETOEC1020",name:"German II",credits:3},{code:"ETOEC1021",name:"Japanese II",credits:3}],5:[{code:"ETOEC0030",name:"German III",credits:3},{code:"ETOEC0031",name:"Japanese III",credits:3}]},
 CSE:{3:[],4:[{code:"NEP-OE-CS-IV-01",name:"PECL",credits:3},{code:"NEP-OE-CS-IV-02",name:"Software Development Cycle",credits:3}],5:[{code:"NEP-OE-CS-V-01",name:"Behavioral Science & Organization",credits:2}]}
};
function isNepScheme(profile:Profile):boolean {
 // The selected curriculum scheme is authoritative. Enrollment prefixes are only
 // a fallback for older tester profiles that do not carry a scheme label.
 const scheme=String(profile.scheme||"").trim().toUpperCase();
 if(/\bNEP\b|NATIONAL EDUCATION POLICY|NEW EDUCATION POLICY/.test(scheme)) return true;
 if(/NEW CBCS|CBCS/.test(scheme)) return false;
 const prefix=String(profile.enrollment||"").trim().toUpperCase().slice(0,2);
 if(prefix==="BT"||prefix==="MT") return true;
 if(prefix==="BE"||prefix==="ME") return false;
 return false;
}
function getTesterOEOptions(profile:Profile,semester:number):ElectiveOption[] {
 if(!isNepScheme(profile)) return OE_OPTIONS;
 // NEP OE choices are shared across branches in the Tester. If a semester has
 // no catalogue rows yet, keep the full NEP catalogue selectable rather than
 // showing an empty Add Course list.
 const allOptions=Object.values(NEP_OE_CATALOGUE).flatMap(branch=>Object.values(branch).flat());
 const semesterOptions=Object.values(NEP_OE_CATALOGUE).flatMap(branch=>branch[semester]||[]);
 const selected=semesterOptions.length?semesterOptions:allOptions;
 return Array.from(new Map(selected.filter(option=>!/^\s*(critical thinking|design thinking)\s*$/i.test(option.name)).map(option=>[option.code,option])).values());
}
function electiveKind(code:string, semester:number, name="", courseType="", nep=false):"OE"|"HS"|"MDM"|"PE4"|"PE4LAB"|"PE5"|"PE6A"|"PE6ALAB"|"PE6B"|"PE6BLAB"|"PE6C"|null {
  const slotName=(name+" "+courseType).toLowerCase().replace(/[–—]/g,"-").replace(/\s+/g," ").trim();
  if(nep && /multidisciplinary\s*minor|\bMDM\b/.test(slotName)) return "MDM";
  if(nep && (/open\s*elective|\bOE\b/.test(slotName) || /^(?:EEOEC|ETOEC|NEP-OE-|[A-Z]{2}OEC|ITOE)/i.test(code))) return "OE";
  if(semester===6 && /professional elective/.test(slotName)) {
    if(/iii|3rd|third/.test(slotName)) return "PE6C";
    if(/lab/.test(slotName) && /ii\b|2nd|second/.test(slotName)) return "PE6BLAB";
    if(/lab/.test(slotName) && /i\b|1st|first/.test(slotName)) return "PE6ALAB";
    if(/ii\b|2nd|second/.test(slotName)) return "PE6B";
    if(/i\b|1st|first/.test(slotName)) return "PE6A";
  }
  if(semester===7 && /professional elective/.test(slotName)) {
    if(/lab/.test(slotName) && /iv\b|4th|fourth/.test(slotName)) return "PE4LAB";
    if(/iv\b|4th|fourth/.test(slotName)) return "PE4";
    if(/v\b|5th|fifth/.test(slotName)) return "PE5";
  }
  if (/^ITOE/.test(code)) return "OE";
  if (code === "ITHS1030") return "HS";
  if (/^ITHS/.test(code) && semester>=5) return "HS";
  if (semester===7 && /^ITPE400[135]$/.test(code)) return "PE4";
  if (semester===7 && /^ITPE400[246]$/.test(code)) return "PE4LAB";
  if (semester===7 && /^ITPE401[0-5]$/.test(code)) return "PE5";
  return null;
}

type SemesterResult = { id: string; semester: number; sgpa: number; credits: number; savedAt: string };
type ChatMessage = { id: number; author: string; body: string; time: string; mine: boolean };
type AcademicCourseApi = { curriculum_subject_id?: string | null; course_code_snapshot?: string | null; course_name_snapshot?: string | null; credits?: number | string | null; grade_symbol?: string | null; grade_point?: number | string | null };
type AcademicRecordApi = { id: string | number; semester_number: number | string; attempt_number?: number | string; sgpa?: number | string | null; credits_registered?: number | string | null; created_at?: string | null; courses?: AcademicCourseApi[] };
type CurriculumSubjectApi = { name?: string | null; credits?: number | string | null; code?: string | null; courseType?: string | null; course_type?: string | null; subjectType?: string | null; branchName?: string | null; id?: string | number | null };
function isHssmCatalogueRow(item:CurriculumSubjectApi):boolean {
  const type=String(item.courseType||item.course_type||item.subjectType||"").trim().toUpperCase();
  return type==="HSSM"||type==="HS"||type.includes("HUMANITIES")||type.includes("SOCIAL SCIENCES");
}
function isMdmCatalogueRow(item:CurriculumSubjectApi):boolean {
  const type=String(item.courseType||item.course_type||item.subjectType||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  const code=String(item.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  return type==="MDM"||type.startsWith("MDM")||type.includes("MULTIDISCIPLINARYMINOR")||/MDM[0-9]/.test(code);
}
function officialGecaMdmName(item:CurriculumSubjectApi):string {
  const branch=String(item.branchName||"").toUpperCase();
  const code=String(item.code||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  const number=code.match(/(?:MDM)?([0-9]{4})$/)?.[1]||"";
  const catalogues:Record<string,Record<string,string>>={
    CSE:{
      "5001":"Introduction to Data Science","5002":"Introduction to Data Science","5003":"Introduction to Machine Learning",
      "5004":"Artificial Intelligence","5005":"Artificial Intelligence","5006":"Neural Network",
      "6001":"C Programming","6002":"C Programming","6003":"Object Oriented Programming",
      "6004":"Java Programming","6005":"Java Programming","6006":"Python Programming"
    },
    CIVIL:{
      "5001":"Engineering Geology","5002":"Lab. Engineering Geology","5003":"Basics of Surveying",
      "5004":"Basics of Civil Engineering","5005":"Lab - Basics of Civil Engineering","5006":"Engineering Hydrology"
    },
    MECHANICAL:{
      "5001":"Photovoltaic Energy System","5002":"Photovoltaic Energy System Lab",
      "6001":"Metrology and Quality Control","6002":"Metrology and Quality Control Lab",
      "5004":"Energy Efficiency of Thermal Utility","5005":"Lab Energy Efficiency of Thermal Utility",
      "6004":"Computer Aided Design","6005":"Lab Computer Aided Design",
      "5006":"Power Plant Engineering","6006":"Production Planning and Control"
    },
    ELECTRICAL:{
      "2001":"Electric Machines for EV Applications","2010":"Power Electronics & Electric Drives",
      "2011":"Lab - Electric Machines & Power Electronics Drives","3001":"Control & Instrumentation",
      "2002":"Renewable Energy Technology","2012":"Grid Integration of Wind & Solar Systems",
      "2013":"Lab - Renewable Energy Technology","3002":"Energy Economics & Marketing",
      "3010":"Energy Storage Systems","3011":"Lab - Control & Instrumentation, Energy Storage",
      "3012":"Lab - Energy Storage"
    },
    ENTC:{
      "5001":"Microcontrollers","5002":"Lab Microcontrollers","5003":"Internet of Things",
      "5004":"Embedded Systems & RTOS","5005":"Lab - Embedded Systems & RTOS","5006":"Applications of IoT",
      "6001":"Sensors & Instruments","6002":"Lab - Sensors & Instruments","6003":"Industrial Automation",
      "6004":"Mechatronics","6005":"Lab - Mechatronics","6006":"Robotics"
    },
    IT:{
      "5004":"Java Programming","5005":"Lab Java Programming","5006":"Python Programming",
      "6004":"Introduction to Artificial Intelligence","6005":"Lab Python Programming","6006":"Introduction to Machine Learning"
    }
  };
  const branchKey=/COMPUTER SCIENCE|\bCSE\b/.test(branch)?"CSE":/INFORMATION TECHNOLOGY|\bIT\b/.test(branch)?"IT":/CIVIL/.test(branch)?"CIVIL":/MECHANICAL|\bMECH/.test(branch)?"MECHANICAL":/ELECTRICAL|\bELECTR/.test(branch)?"ELECTRICAL":/ELECTRONICS|\bENTC\b|TELECOMMUNICATION/.test(branch)?"ENTC":"";
  return catalogues[branchKey]?.[number]||String(item.name||"").replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim();
}
function mdmOptionsFromCurriculum(items:CurriculumSubjectApi[]):ElectiveOption[] {
  const unique=new Map<string,ElectiveOption>();
  items.filter(isMdmCatalogueRow).forEach(item=>{
    const code=String(item.code||"").trim();
    const name=officialGecaMdmName(item);
    const credits=Number(item.credits||0);
    const branchName=String(item.branchName||"").trim();
    const uniqueKey=(branchName.toUpperCase()+"::"+code.toUpperCase()).replace(/^::/,"");
    if(code&&name&&credits>0&&!unique.has(uniqueKey)) unique.set(uniqueKey,{code,name,credits,curriculumSubjectId:String(item.id||"")||undefined,branchName});
  });
  return Array.from(unique.values());
}
function hssmOptionsFromCurriculum(items:CurriculumSubjectApi[]):ElectiveOption[] {
  const unique=new Map<string,ElectiveOption>();
  items.filter(isHssmCatalogueRow).forEach(item=>{
    const code=String(item.code||"").trim();
    const name=String(item.name||"").replace(/[\r\n]+/g," ").replace(/\s+/g," ").trim();
    const credits=Number(item.credits||0);
    if(code&&name&&credits>0&&!unique.has(code)) unique.set(code,{code,name,credits,curriculumSubjectId:String(item.id||"")||undefined});
  });
  return Array.from(unique.values());
}
function getTesterHSOptions(profile:Profile,semester:number,catalogue:Record<number,ElectiveOption[]>):ElectiveOption[] {
  return isNepScheme(profile)?(catalogue[semester]||[]):hsOptionsForSemester(semester);
}


const API = API_BASE_URL;
// Tester state is tab-scoped and namespaced; normal student storage remains unchanged.
const studentStorage = {
  getItem(key: string) { const prefix = sessionStorage.getItem("gradly_tester_storage_prefix"); return prefix ? sessionStorage.getItem(prefix + ":" + key) : localStorage.getItem(key); },
  setItem(key: string, value: string) { const prefix = sessionStorage.getItem("gradly_tester_storage_prefix"); if (prefix) sessionStorage.setItem(prefix + ":" + key, value); else localStorage.setItem(key, value); },
  removeItem(key: string) { const prefix = sessionStorage.getItem("gradly_tester_storage_prefix"); if (prefix) sessionStorage.removeItem(prefix + ":" + key); else localStorage.removeItem(key); },
};
// GECA grade-point reference used by the earlier Gradly academic engine: A++=10 through D=0.
const POINTS: Record<string, number> = { "A++":10, "A+":9, "A":8, "B+":7, "B":6, "C+":5, "C":4, "D":0 };
const gradeNames = ["A++","A+","A","B+","B","C+","C","D"];
function playGradlySound(kind:"grade"|"add"|"result"="grade") {
  try {
    const AudioContextCtor = window.AudioContext || (window as typeof window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioContextCtor) return;
    const context = new AudioContextCtor();
    const notes = kind === "add" ? [659.25,783.99,987.77] : kind === "result" ? [523.25,659.25,783.99,1046.5] : [880,1174.66];
    notes.forEach((frequency,index) => {
      const oscillator=context.createOscillator(), gain=context.createGain();
      oscillator.type="sine"; oscillator.frequency.value=frequency;
      const start=context.currentTime+index*.085;
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.055,start+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.16);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(start); oscillator.stop(start+.17);
    });
    window.setTimeout(()=>{void context.close();},650);
  } catch { /* Sound is optional and must never interrupt grade entry. */ }
}
function normalizeTesterGradeSymbol(value: unknown): string {
  const grade=String(value??"").trim().toUpperCase().replace(/\s+/g,"");
  const aliases:Record<string,string>={O:"A++",P:"C",D1:"D",D2:"D",D3:"D",F:"D",AB:"D"};
  return aliases[grade] || (POINTS[grade]!==undefined?grade:"D");
}
function isActiveBacklogGrade(grade: unknown): boolean { return String(grade || "").trim().toUpperCase() === "D"; }
function normalizeResultCourseCode(value:unknown):string { return String(value||"").toUpperCase().replace(/[^A-Z0-9]/g,""); }
const isDseAdmission = (admissionMode: string, enrollment: string) => /\bDSE\b|DIRECT\s+SECOND\s+YEAR|SECOND\s+YEAR\s+DIRECT/i.test(admissionMode||"") || String(enrollment||"").trim().toUpperCase().replace(/\s+/g,"")[4] === "S";
type DegreeCreditCategory = "HS"|"BS"|"ES"|"PC"|"PE"|"OE"|"PROJECT"|"ABL";
const NEW_CBCS_CREDIT_REQUIREMENTS: Record<"regular"|"dse",Record<DegreeCreditCategory,number>> = {
  regular:{HS:12,BS:24,ES:23,PC:51,PE:18,OE:15,PROJECT:15,ABL:2},
  dse:{HS:9,BS:7,ES:4,PC:51,PE:18,OE:15,PROJECT:15,ABL:2},
};
const DEGREE_CREDIT_LABELS: Record<DegreeCreditCategory,string> = {
  HS:"Humanities & Social Sciences",BS:"Basic Sciences",ES:"Engineering Sciences",PC:"Professional Core",
  PE:"Professional Electives",OE:"Open Electives",PROJECT:"Project, Seminar & Internship",ABL:"Activity Based Learning",
};
function isNewCbcsScheme(scheme:string):boolean {
  return /new[\s_-]*cbcs|cbcs[\s_-]*new/i.test(String(scheme||""));
}
function getDegreeCreditCategory(subject:Subject):DegreeCreditCategory|null {
  const code=String(subject.courseCode||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  const type=String(subject.courseType||"").toLowerCase();
  const name=String(subject.name||"").toLowerCase();
  const combined=type+" "+name;
  if(code==="INHS1020" || /universal human values|\buhv\b/.test(combined)) return null;
  if(/mandatory|environmental studies|induction training/.test(combined)) return null;
  if(/activity.?based|\babl\b/.test(combined) || /activity.?based|\babl\b/.test(type)) return "ABL";
  if(/project|seminar|internship|industrial training/.test(combined) || /project|seminar|internship/.test(code)) return "PROJECT";
  if(subject.electiveKind==="OE" || /open elective|\boe\b/.test(type) || /^(IT|CE|ME|EE|ET|CS)OE|^OE/.test(code)) return "OE";
  if(subject.electiveKind==="HS" || /humanit|social science|management course/.test(type) || /^(IT|CE|ME|EE|ET|CS|IN)HS/.test(code)) return "HS";
  if(/^(IT|CE|ME|EE|ET|CS)PE|professional elective|\bpe\b/.test(code+" "+type)) return "PE";
  if(/basic science|\bbs\b/.test(type) || /mathematics|physics|chemistry|biology|environmental science/.test(combined) || /^(IT|CE|ME|EE|ET|CS)BS|^(BS|MA|PH|CH)/.test(code)) return "BS";
  if(/engineering science|\bes\b/.test(type) || /workshop|engineering drawing|engineering mechanics|basic electrical|basic mechanical/.test(combined) || /^(IT|CE|ME|EE|ET|CS)ES|^(ES|WS|ED)/.test(code)) return "ES";
  if(/professional core|\bpc\b|core course/.test(type) || /^(IT|CE|ME|EE|ET|CS)PC/.test(code)) return "PC";
  return "PC";
}
type NepCreditCategory = "BSC"|"ESC"|"PCC"|"PEC"|"MDM"|"OE"|"VSEC"|"AEC"|"EEM"|"IKS"|"VEC"|"RMC"|"CEP"|"PRJ"|"INT"|"CCC";
type NepCreditGroup = "FOUNDATION"|"MAJOR"|"MULTIDISCIPLINARY"|"SKILL"|"HSSM"|"EXPERIENTIAL"|"LIBERAL";
const NEP_CREDIT_LABELS:Record<NepCreditCategory,string> = {
  BSC:"Basic Science Courses",ESC:"Engineering Science Courses",PCC:"Programme Core Courses",PEC:"Programme Elective Courses",
  MDM:"Multidisciplinary Minor",OE:"Open Electives",VSEC:"Vocational & Skill Enhancement",AEC:"Ability Enhancement",
  EEM:"Entrepreneurship / Economics / Management",IKS:"Indian Knowledge System",VEC:"Value Education",
  RMC:"Research Methodology",CEP:"Community / Field Project",PRJ:"Project",INT:"Internship / OJT",CCC:"Co-curricular Courses",
};
const NEP_CREDIT_REQUIREMENTS:Record<"regular"|"dse",Partial<Record<NepCreditCategory,number>>> = {
  regular:{BSC:16,ESC:14,PCC:50,PEC:20,MDM:14,OE:8,VSEC:8,AEC:4,EEM:4,IKS:2,VEC:4,RMC:2,CEP:2,PRJ:6,INT:12,CCC:4},
  dse:{PCC:50,PEC:20,MDM:14,OE:8,VSEC:4,AEC:2,EEM:4,VEC:4,RMC:2,CEP:2,PRJ:6,INT:12},
};
const NEP_CREDIT_GROUPS:{id:NepCreditGroup;label:string;categories:NepCreditCategory[]}[] = [
  {id:"FOUNDATION",label:"Foundation · BSC + ESC",categories:["BSC","ESC"]},
  {id:"MAJOR",label:"Major · PCC + PEC",categories:["PCC","PEC"]},
  {id:"MULTIDISCIPLINARY",label:"Multidisciplinary · MDM + OE",categories:["MDM","OE"]},
  {id:"SKILL",label:"Vocational & Skill · VSEC",categories:["VSEC"]},
  {id:"HSSM",label:"Humanities, Social Science & Management",categories:["AEC","EEM","IKS","VEC"]},
  {id:"EXPERIENTIAL",label:"Experiential Learning",categories:["RMC","CEP","PRJ","INT"]},
  {id:"LIBERAL",label:"Liberal Learning · CCC",categories:["CCC"]},
];
function isNepSchemeLabel(scheme:string):boolean { return /\bNEP\b|NEP[\s_-]*2020/i.test(String(scheme||"")); }
function getNepCreditCategory(subject:Subject):NepCreditCategory|null {
  const type=String(subject.courseType||"").toUpperCase().replace(/[^A-Z0-9]+/g," ");
  const category=String(subject.courseCategory||"").toUpperCase().replace(/[^A-Z0-9]+/g," ");
  const code=String(subject.courseCode||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  const hints=category+" "+type;
  const exact=(key:string)=>new RegExp("(^|\\s)"+key+"($|\\s)").test(hints);
  if(exact("BSC")||/BASIC SCIENCE/.test(hints)) return "BSC";
  if(exact("ESC")||/ENGINEERING SCIENCE/.test(hints)) return "ESC";
  if(exact("PCC")||/PROGRAMME CORE|PROGRAM CORE/.test(hints)||/PCC/.test(code)) return "PCC";
  if(exact("PEC")||/PROGRAMME ELECTIVE|PROGRAM ELECTIVE/.test(hints)||/PEC/.test(code)) return "PEC";
  if(exact("MDM")||/MULTIDISCIPLINARY MINOR/.test(hints)||/MDM/.test(code)) return "MDM";
  if(exact("OE")||/OPEN ELECTIVE/.test(hints)||/OE/.test(code)) return "OE";
  if(exact("VSEC")||exact("VSE")||/VOCATIONAL|SKILL ENHANCEMENT/.test(hints)||/VSEC|VSE/.test(code)) return "VSEC";
  if(exact("AEC")||/ABILITY ENHANCEMENT/.test(hints)||/AEC/.test(code)) return "AEC";
  if(exact("EEM")||/ENTREPRENEURSHIP|ECONOMICS|MANAGEMENT COURSE/.test(hints)||/EEM/.test(code)) return "EEM";
  if(exact("IKS")||/INDIAN KNOWLEDGE/.test(hints)||/IKS/.test(code)) return "IKS";
  if(exact("VEC")||/VALUE EDUCATION/.test(hints)||/VEC/.test(code)) return "VEC";
  if(exact("RMC")||/RESEARCH METHODOLOGY/.test(hints)||/RMC/.test(code)) return "RMC";
  if(exact("CEP")||exact("FP")||/COMMUNITY ENGAGEMENT|FIELD PROJECT/.test(hints)||/CEP|FP/.test(code)) return "CEP";
  if(exact("PRJ")||/PROJECT/.test(hints)||/PRJ/.test(code)) return "PRJ";
  if(exact("INT")||exact("OJT")||/INTERNSHIP|ON JOB TRAINING/.test(hints)||/OJT|INT/.test(code)) return "INT";
  if(exact("CCC")||/CO.?CURRICULAR|LIBERAL LEARNING/.test(hints)||/CCC/.test(code)) return "CCC";
  return null;
}
function getNepCreditProgress(profile:Profile,records:Record<number,Subject[]>) {
  if(!isNepSchemeLabel(profile.scheme)) return null;
  const dse=isDseAdmission(profile.admissionMode,profile.enrollment);
  const requirements=NEP_CREDIT_REQUIREMENTS[dse?"dse":"regular"];
  const earned:Record<NepCreditCategory,number>={BSC:0,ESC:0,PCC:0,PEC:0,MDM:0,OE:0,VSEC:0,AEC:0,EEM:0,IKS:0,VEC:0,RMC:0,CEP:0,PRJ:0,INT:0,CCC:0};
  const contributors:Record<NepCreditCategory,Subject[]>={BSC:[],ESC:[],PCC:[],PEC:[],MDM:[],OE:[],VSEC:[],AEC:[],EEM:[],IKS:[],VEC:[],RMC:[],CEP:[],PRJ:[],INT:[],CCC:[]};
  const seen=new Set<string>();
  let unmappedEarned=0;
  for(const [semester,rows] of Object.entries(records)) for(const subject of rows||[]) {
    const code=String(subject.courseCode||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
    const key=code||"SEM"+semester+":"+subject.id;
    if(seen.has(key)) continue;
    const grade=String(subject.grade||"").trim().toUpperCase();
    const gradePoint=POINTS[grade];
    if(!subject.name?.trim()||!(Number(subject.credits)>0)||gradePoint===undefined||gradePoint<=0) continue;
    seen.add(key);
    const category=getNepCreditCategory(subject);
    if(!category||requirements[category]===undefined) {unmappedEarned+=Number(subject.credits);continue;}
    earned[category]+=Number(subject.credits);
    contributors[category].push(subject);
  }
  const categories=(Object.keys(requirements) as NepCreditCategory[]).map(category=>({
    category,label:NEP_CREDIT_LABELS[category],required:requirements[category]||0,earned:earned[category],
    remaining:Math.max(0,(requirements[category]||0)-earned[category]),
    percent:(requirements[category]||0)>0?Math.min(100,earned[category]/(requirements[category]||1)*100):0,
    status:earned[category]>=(requirements[category]||0)?"Met":earned[category]>0?"In progress":"Not started",
    subjects:contributors[category],
  }));
  const required=Object.values(requirements).reduce((sum,value)=>sum+(value||0),0);
  const earnedTotal=categories.reduce((sum,item)=>sum+item.earned,0);
  const groups=NEP_CREDIT_GROUPS.map(group=>{
    const applicable=group.categories.filter(category=>requirements[category]!==undefined);
    const groupRequired=applicable.reduce((sum,category)=>sum+(requirements[category]||0),0);
    const groupEarned=applicable.reduce((sum,category)=>sum+earned[category],0);
    return {id:group.id,label:group.label,required:groupRequired,earned:groupEarned,percent:groupRequired?Math.min(100,groupEarned/groupRequired*100):0};
  }).filter(group=>group.required>0);
  const degreeMinimum=dse?134:176;
  const structureTotal=dse?128:170;
  const degreeEarned=earnedTotal+unmappedEarned;
  return {
    path:dse?"DSE":"Regular",required,earned:earnedTotal,remaining:Math.max(0,required-earnedTotal),
    percent:required?Math.min(100,earnedTotal/required*100):0,categories,groups,unmappedEarned,
    degreeMinimum,structureTotal,degreeEarned,degreeRemaining:Math.max(0,degreeMinimum-degreeEarned),
    degreePercent:Math.min(100,degreeEarned/degreeMinimum*100),
    structurePercent:Math.min(100,earnedTotal/structureTotal*100),
  };
}
function getDegreeCreditProgress(profile:Profile,records:Record<number,Subject[]>) {
  if(!isNewCbcsScheme(profile.scheme)) return null;
  const dse=isDseAdmission(profile.admissionMode,profile.enrollment);
  const requirements=NEW_CBCS_CREDIT_REQUIREMENTS[dse?"dse":"regular"];
  const earned:Record<DegreeCreditCategory,number>={HS:0,BS:0,ES:0,PC:0,PE:0,OE:0,PROJECT:0,ABL:0};
  const contributors:Record<DegreeCreditCategory,Subject[]>={HS:[],BS:[],ES:[],PC:[],PE:[],OE:[],PROJECT:[],ABL:[]};
  const seen=new Set<string>();
  for(const [semester,rows] of Object.entries(records)) for(const subject of rows||[]) {
    const code=String(subject.courseCode||"").trim().toUpperCase();
    const key=code?code.replace(/[^A-Z0-9]/g,""):"SEM"+semester+":"+subject.id;
    if(seen.has(key)) continue;
    const grade=String(subject.grade||"").trim().toUpperCase();
    const gradePoint=POINTS[grade];
    if(!subject.name?.trim() || !(Number(subject.credits)>0) || gradePoint===undefined || gradePoint<=0) continue;
    const category=getDegreeCreditCategory(subject);
    if(!category) continue;
    seen.add(key);
    earned[category]+=Number(subject.credits);
    contributors[category].push(subject);
  }
  const categories=(Object.keys(requirements) as DegreeCreditCategory[]).map(category=>({
    category,label:DEGREE_CREDIT_LABELS[category],required:requirements[category],earned:earned[category],
    remaining:Math.max(0,requirements[category]-earned[category]),surplus:Math.max(0,earned[category]-requirements[category]),
    percent:Math.min(100,earned[category]/requirements[category]*100),status:earned[category]>=requirements[category]?"Met":earned[category]>0?"In progress":"Not started",
    subjects:contributors[category],
  }));
  const required=Object.values(requirements).reduce((sum,value)=>sum+value,0);
  const earnedTotal=categories.reduce((sum,item)=>sum+item.earned,0);
  return {path:dse?"DSE":"Regular",required,earned:earnedTotal,remaining:Math.max(0,required-earnedTotal),percent:Math.min(100,earnedTotal/required*100),categories,uhvExcluded:true};
}
const emptyProfile: Profile = { institutionId:"", institutionName:"", programId:"", programName:"", branchId:"", branchName:"", curriculumId:"", semester:"", enrollment:"", admissionYear:String(new Date().getFullYear()), admissionMode:"Regular", admissionNumber:"", scheme:"" };
const nav: { id: Section; label: string; icon: string; group: string }[] = [
  { id:"home",label:"Overview",icon:"⌂",group:"WORKSPACE" },
  { id:"sgpa",label:"SGPA calculator",icon:"∑",group:"SGPA ANALYSIS" },
  { id:"sgpaWhatIf",label:"What-if analysis",icon:"⌁",group:"SGPA ANALYSIS" },
  { id:"sgpaPlanner",label:"SGPA planner",icon:"✧",group:"SGPA ANALYSIS" },
  { id:"tracker",label:"SGPA progress tracker",icon:"▤",group:"SGPA ANALYSIS" },
  { id:"cgpa",label:"CGPA calculator",icon:"◌",group:"CGPA ANALYSIS" },
  { id:"cgpaWhatIf",label:"What-if analysis",icon:"◈",group:"CGPA ANALYSIS" },
  { id:"planner",label:"CGPA planner",icon:"◇",group:"CGPA ANALYSIS" },
  { id:"cgpaTracker",label:"CGPA progress tracker",icon:"▥",group:"CGPA ANALYSIS" },
  { id:"community",label:"Group chat",icon:"▤",group:"COMMUNITY" },
  { id:"events",label:"Events & holidays",icon:"◷",group:"COMMUNITY" },
  { id:"assistant",label:"AI chatbot",icon:"✺",group:"AI ASSISTANT" },
  { id:"aiStudyPlanner",label:"AI study planner",icon:"⌘",group:"AI ASSISTANT" },
  { id:"profile",label:"Academic profile",icon:"◎",group:"ACADEMICS" },
  { id:"academicManagement",label:"Academic management",icon:"▧",group:"ACADEMICS" },
  { id:"credits",label:"Credit analyser",icon:"◩",group:"CREDIT MANAGEMENT" },
  { id:"settings",label:"Settings",icon:"⚙",group:"SETTINGS" },
];


function buildSgpaScenarios(targetInput:number, subjects:Subject[]) {
  const rows=subjects.filter(subject=>Number.isFinite(subject.credits)&&subject.credits>0);
  const totalCreditUnits=rows.reduce((sum,subject)=>sum+Math.round(subject.credits*1000),0);
  const target=Math.max(0,Math.min(10,Number.isFinite(targetInput)?targetInput:0));
  const gradeOptions=Object.entries(POINTS).sort((a,b)=>a[1]-b[1]);
  const empty={grades:{} as Record<number,string>,projected:0};
  if(!rows.length||!totalCreditUnits) return Array.from({length:3},(_,index)=>({label:["Balanced exact plan","Credit-priority exact plan","Alternative exact plan"][index],description:"Add subjects with credits to calculate this report card.",...empty}));
  let states=new Map<number,string[][]>([[0,[[]]]]);
  for(const subject of rows) {
    const creditUnits=Math.round(subject.credits*1000);
    const next=new Map<number,string[][]>();
    for(const [weightedUnits,assignments] of states) {
      for(const [grade,points] of gradeOptions) {
        const score=weightedUnits+points*creditUnits;
        let bucket=next.get(score);
        if(!bucket) {bucket=[];next.set(score,bucket);}
        for(const assignment of assignments) {
          if(bucket.length>=3) break;
          bucket.push([...assignment,grade]);
        }
      }
    }
    states=next;
  }
  let bestScore=0;
  let bestDifference=Number.POSITIVE_INFINITY;
  for(const score of states.keys()) {
    const difference=Math.abs(score/totalCreditUnits-target);
    if(difference<bestDifference) {bestDifference=difference;bestScore=score;}
  }
  const exact=bestDifference<0.0005;
  const assignments=states.get(bestScore)||[[]];
  const selected=Array.from({length:3},(_,index)=>assignments[index%assignments.length]);
  const labels=["Balanced report card","Credit-priority report card","Alternative report card"];
  const descriptions=[
    "An independent grade combination for your target SGPA.",
    "A separate grade combination using the same subject list and target.",
    "A third independent grade combination for the same target.",
  ];
  return selected.map((assignment,index)=>{
    const grades:Record<number,string>={};
    rows.forEach((subject,subjectIndex)=>{grades[subject.id]=assignment[subjectIndex]||"D";});
    return {label:labels[index],description:exact?descriptions[index]:"Closest mathematically possible grade combination for this subject and credit mix.",grades,projected:bestScore/totalCreditUnits,exact};
  });
}
function SectionTitle({ kicker, title, copy }: { kicker:string; title:string; copy:string }) {
  return <div className="sp-heading"><span>{kicker}</span><h1>{title}</h1><p>{copy}</p></div>;
}
function Card({ children, className="" }: { children: ReactNode; className?: string }) {
  return <section className={"sp-card "+className}>{children}</section>;
}

function escapeReportHtml(value: unknown): string {
  return String(value ?? "—").replace(/[&<>"']/g, character => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return character;
    }
  });
}

export default function TesterStudentPlatform({ onExit, onChangeIdentity }: { onExit: () => void; onChangeIdentity: () => void }) {
  const testerToken = sessionStorage.getItem("gradly_tester_access_token") || "";
  const testerId = sessionStorage.getItem("gradly_tester_login_id") || "Tester";
  const user = { uid: "tester:" + testerId, displayName: testerId, email: testerId + "@tester.gradly.local", getIdToken: async () => testerToken };
  const isGuest = false;
  const isTester = true;
  const signOut = async () => onExit();
  const loginWithGoogle = async () => {};
  const validSections: Section[] = ["home","sgpa","sgpaWhatIf","sgpaPlanner","tracker","cgpa","cgpaWhatIf","planner","cgpaTracker","community","events","assistant","aiStudyPlanner","profile","academicManagement","settings","credits"];
  const [section,setSection] = useState<Section>(() => { const saved = studentStorage.getItem("gradly_last_section") as Section | null; return saved && validSections.includes(saved) ? saved : "home"; });
  useEffect(() => { studentStorage.setItem("gradly_last_section", section); }, [section]);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [profileMenuOpen,setProfileMenuOpen] = useState(false);
  const [themeMode,setThemeMode] = useState<"light"|"dark"|"system">(()=>{const saved=studentStorage.getItem("gradly_theme");return saved==="dark"||saved==="light"||saved==="system"?saved:"light";});
  const [systemDark] = useState(()=>window.matchMedia?.("(prefers-color-scheme: dark)").matches??false);
  const theme=themeMode==="system"?(systemDark?"dark":"light"):themeMode;
  const [fontFamily,setFontFamily] = useState(()=>studentStorage.getItem("gradly_font_family")||"DM Sans");
  const [textSize,setTextSize] = useState(()=>Number(studentStorage.getItem("gradly_text_size")||"14"));
  const [profile,setProfile] = useState<Profile>(() => {
    try { return { ...emptyProfile, ...JSON.parse(studentStorage.getItem("gradly_student_profile") || "{}") }; }
    catch { return emptyProfile; }
  });
  const [onboarding,setOnboarding] = useState(() => !isGuest && !isTester && !profile.institutionId);
  const [guestSemester] = useState("1");
  
  const [guestCgpaRows,setGuestCgpaRows] = useState([{id:1,semester:"1",sgpa:"",credits:""}]);
  const [guestCgpaResult,setGuestCgpaResult] = useState<number|null>(null);
  const [loginGate,setLoginGate] = useState(false);
  const [gradeReminderOpen,setGradeReminderOpen] = useState(false);
  const [notice,setNotice] = useState("");
  const [reExamTargetCourseCode,setReExamTargetCourseCode] = useState("");
  
  const [reExamOutcome,setReExamOutcome] = useState<{success:boolean;title:string;message:string}|null>(null);
  const [deletingAccount,setDeletingAccount] = useState(false);
  const [semesterPromotion,setSemesterPromotion] = useState(false);
  const [nextSemester,setNextSemester] = useState("");
  const [subjects,setSubjects] = useState<Subject[]>(() => {
    if (isTester) {
      try { const saved=JSON.parse(studentStorage.getItem("gradly_tester_subjects") || "null"); if(Array.isArray(saved)&&saved.length) return saved; } catch { /* use a clean test workspace */ }
    }
    if (isGuest) {
      try { const saved=JSON.parse(studentStorage.getItem("gradly_guest_subjects") || "null"); if(Array.isArray(saved)&&saved.length) return saved.map((subject:Subject)=>({...subject,grade:normalizeTesterGradeSymbol(subject.grade||"A++")})); } catch { /* use defaults */ }
      return Array.from({length:5},(_,i)=>({id:i+1,name:`Subject ${i+1}`,credits:3,grade:"A++"}));
    }
    return [{id:1,name:"",credits:3,grade:"A++"}];
  });
  const isDirectSecondYear = isDseAdmission(profile.admissionMode,profile.enrollment);
  const firstAvailableSemester = isDirectSecondYear ? 3 : 1;
  const currentSemester = Math.max(firstAvailableSemester,Math.min(12,Number(profile.semester)||firstAvailableSemester));
  const [selectedSemester,setSelectedSemester] = useState<number>(()=>Math.max(isDirectSecondYear?3:1,Number(profile.semester)|| (isDirectSecondYear?3:1)));
  const [loadingCurriculum,setLoadingCurriculum] = useState(false);
  const [curriculumReadySemester,setCurriculumReadySemester]=useState<number|null>(null);
  const [savingSemester,setSavingSemester] = useState(false);
  const [savedConfirmationSemester,setSavedConfirmationSemester] = useState<number|null>(null);
  const [addCourseDialogOpen,setAddCourseDialogOpen] = useState(false);
  const [addCourseType,setAddCourseType] = useState<"OE"|"HS"|"UHV"|null>(null);
  const [addCourseCode,setAddCourseCode] = useState("");
  const [manualSubjectName,setManualSubjectName]=useState("");
  const [manualSubjectCode,setManualSubjectCode]=useState("");
  const [manualSubjectCredits,setManualSubjectCredits]=useState("3");
  const [subjectSearch,setSubjectSearch] = useState("");
  const [savedSubjectsBySemester,setSavedSubjectsBySemester] = useState<Record<number,Subject[]>>({});
  const [hsOptionsBySemester,setHsOptionsBySemester] = useState<Record<number,ElectiveOption[]>>({});
  const [mdmOptionsBySemester,setMdmOptionsBySemester] = useState<Record<number,ElectiveOption[]>>({});
  const [droppedElectives,setDroppedElectives] = useState<Subject[]>([]);
  const [sgpa,setSgpa] = useState<number|null>(null);
  const [subjectZoom,setSubjectZoom] = useState(100);
  const [results,setResults] = useState<SemesterResult[]>(() => {
    try { return JSON.parse(studentStorage.getItem(isGuest ? "gradly_guest_semester_results" : "gradly_semester_results") || "[]"); } catch { return []; }
  });
  const [whatIf,setWhatIf] = useState("8.5");
  const [cgpaWhatIfSgpas,setCgpaWhatIfSgpas] = useState<Record<number,string>>(() => { try { const saved=JSON.parse(studentStorage.getItem(isGuest ? "gradly_guest_semester_results" : "gradly_semester_results") || "[]") as SemesterResult[]; return Object.fromEntries(saved.map(row=>[row.semester,String(row.sgpa)])); } catch { return {}; } });
  const [whatIfSemester,setWhatIfSemester] = useState<number>(()=>Math.max(isDseAdmission(profile.admissionMode,profile.enrollment)?3:1,Number(profile.semester)||1));
  const [whatIfSubjects,setWhatIfSubjects] = useState<Subject[]>([]);
  const [whatIfLoading,setWhatIfLoading] = useState(false);
  const [whatIfNotice,setWhatIfNotice] = useState("");
  const [targetSgpa,setTargetSgpa] = useState("9");
  const [trackerChartType,setTrackerChartType] = useState<"line"|"bar"|"histogram">("line");
  const [trackerSelectedSemester,setTrackerSelectedSemester] = useState(0);
  const [cgpaTrackerChartType,setCgpaTrackerChartType] = useState<"line"|"bar"|"histogram">("line");
  const [cgpaPlannerTarget,setCgpaPlannerTarget] = useState("8.5");
  const [cgpaPlannerScenarios,setCgpaPlannerScenarios] = useState<{id:number;label:string;description:string;sgpas:Record<number,string>}[]>([]);
  const [plannerSemester,setPlannerSemester] = useState<number>(()=>Math.max(isDseAdmission(profile.admissionMode,profile.enrollment)?3:1,Number(profile.semester)||(isDseAdmission(profile.admissionMode,profile.enrollment)?3:1)));
  const [plannerReportCards,setPlannerReportCards] = useState<{id:number;label:string;description:string;subjects:Subject[]}[]>([]);
  const [plannerCardAddTypes,setPlannerCardAddTypes] = useState<Record<number,"OE"|"HS">>({1:"OE",2:"OE",3:"OE"});
  const [plannerSoundEnabled,setPlannerSoundEnabled] = useState(true);
  const handlePlannerClick=()=>{if(!plannerSoundEnabled)return;try{const AudioContextClass=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!AudioContextClass)return;const context=new AudioContextClass();const oscillator=context.createOscillator();const gain=context.createGain();oscillator.type="sine";oscillator.frequency.setValueAtTime(620,context.currentTime);oscillator.frequency.exponentialRampToValueAtTime(880,context.currentTime+0.065);gain.gain.setValueAtTime(0.0001,context.currentTime);gain.gain.exponentialRampToValueAtTime(0.055,context.currentTime+0.012);gain.gain.exponentialRampToValueAtTime(0.0001,context.currentTime+0.11);oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+0.12);oscillator.onended=()=>{void context.close();};}catch{/* Audio is optional; planner actions must always work. */}};
  const [plannerLoading,setPlannerLoading] = useState(false);
  const [plannerNotice,setPlannerNotice] = useState("");

  const [messages,setMessages] = useState<ChatMessage[]>([
    {id:1,author:"Gradly Community",body:"Welcome! Share notes, ask questions and help each other prepare.",time:"Today",mine:false},
  ]);
  const [message,setMessage] = useState("");
  const [editingId,setEditingId] = useState<number|null>(null);
  const [notes,setNotes] = useState<{name:string;size:string;file:File}[]>([]);
  const [aiInput,setAiInput] = useState("");
  const [aiMessages,setAiMessages] = useState<{role:"assistant"|"user";text:string}[]>([
    {role:"assistant",text:"Hi! I’m Gradly AI. I can help explain academic concepts and organise your study questions. Institution-specific answers will become available when your college rules are connected."},
  ]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isGuest) studentStorage.setItem("gradly_guest_subjects", JSON.stringify(subjects));
    if (isTester) studentStorage.setItem("gradly_tester_subjects", JSON.stringify(subjects));
  }, [isGuest, isTester, subjects]);

  useEffect(() => {
    setCgpaWhatIfSgpas(Object.fromEntries(results.map(row=>[row.semester,String(row.sgpa)])));
    const ordered=[...results].filter(row=>row.credits>0).sort((a,b)=>a.semester-b.semester);
    setCgpaPlannerScenarios(current=>{
      const labels=["Conservative scenario","Balanced scenario","Ambitious scenario"];
      const descriptions=["Explore a cautious grade outcome across your semesters.","Model a realistic improvement path semester by semester.","Test a stronger performance path and its cumulative impact."];
      return labels.map((label,index)=>{
        const existing=current[index];
        const sgpas:Record<number,string>={};
        ordered.forEach(row=>{sgpas[row.semester]=existing?.sgpas[row.semester]??String(row.sgpa);});
        return {id:index+1,label,description:descriptions[index],sgpas};
      });
    });
  }, [results]);

  useEffect(() => {
    if (isGuest || isTester || !user) return;
    let cancelled=false;
    void (async()=>{
      try {
        const token=await user.getIdToken();
        const headers={Authorization:"Bearer "+token};
        const profileResponse=await fetch(API+"/api/student/profile",{headers});
        const profileData=await profileResponse.json();
        if(profileResponse.ok && profileData.profile && !cancelled) {
          const p=profileData.profile;
          const next:Profile={institutionId:p.institution_id||"",institutionName:p.institution_name||"",programId:p.program_id||"",programName:p.program_name||"",branchId:p.branch_id||"",branchName:p.branch_name||"",curriculumId:p.curriculum_id||"",semester:String(p.current_semester_number||""),enrollment:p.student_identifier||"",admissionYear:String(p.admission_year||new Date().getFullYear()),admissionMode:p.admission_mode_name||"Regular",admissionNumber:"",scheme:p.scheme_name||""};
          setProfile(next); setSelectedSemester(Math.max(isDseAdmission(next.admissionMode,next.enrollment)?3:1,Number(next.semester)||(isDseAdmission(next.admissionMode,next.enrollment)?3:1))); studentStorage.setItem("gradly_student_profile",JSON.stringify(next)); setOnboarding(false);
        }
        const recordsResponse=await fetch(API+"/api/student/academic/records",{headers});
        const recordsData=await recordsResponse.json();
        if(recordsResponse.ok && !cancelled && Array.isArray(recordsData.records)) {
          const academicRecords=recordsData.records as AcademicRecordApi[];
          const saved:SemesterResult[]=academicRecords.map((row)=>({id:String(row.id),semester:Number(row.semester_number),sgpa:Number(row.sgpa||0),credits:Number(row.credits_registered||0),savedAt:row.created_at||new Date().toISOString()}));
          // Keep the original attempt's complete subject list and overlay only
          // the courses updated by later re-examination attempts.
          const savedSubjects:Record<number,Subject[]>={};
          const coursesBySemester=new Map<number,Map<string,AcademicCourseApi>>();
          [...academicRecords].sort((a,b)=>Number(a.attempt_number||1)-Number(b.attempt_number||1)).forEach(row=>{
            const semesterNumber=Number(row.semester_number);
            if(!Array.isArray(row.courses)) return;
            const byCode=coursesBySemester.get(semesterNumber)||new Map<string,AcademicCourseApi>();
            row.courses.forEach((course,index)=>{
              const code=String(course.course_code_snapshot||"").trim();
              const key=normalizeResultCourseCode(code)||("unnamed:"+index);
              byCode.set(key,course);
            });
            coursesBySemester.set(semesterNumber,byCode);
          });
          coursesBySemester.forEach((byCode,semesterNumber)=>{
            savedSubjects[semesterNumber]=[...byCode.values()].map((course,index)=>{
              const code=course.course_code_snapshot||"";
              const courseType=code==="INHS1020"?"Universal Human Values (UHV)":OE_OPTIONS.some(option=>option.code===code)?"Open Elective (OE)":HS_OPTIONS.some(option=>option.code===code)?"Humanities & Social Sciences (HS)":PE_OPTIONS.some(option=>option.code===code)?"Professional Elective (PE)":/^ITPE3/.test(code)?"Professional Elective (PE)":"Additional course";
              return {id:index+1,name:course.course_name_snapshot||"",credits:Number(course.credits||0),grade:normalizeTesterGradeSymbol(course.grade_symbol),courseCode:code,courseType,curriculumSubjectId:course.curriculum_subject_id||undefined};
            });
          });
          setResults(saved); setSavedSubjectsBySemester(savedSubjects); studentStorage.setItem("gradly_semester_results",JSON.stringify(saved));
        }
      } catch(error) { if(!cancelled) setNotice(error instanceof Error?error.message:"Unable to sync academic profile."); }
    })();
    return ()=>{cancelled=true;};
  }, [isGuest, isTester, user]);

  useEffect(() => {
    if (isGuest || !profile.curriculumId || !selectedSemester) return;
    let cancelled=false;
    setLoadingCurriculum(true);
    setCurriculumReadySemester(null);
    setSubjects([]);
    setSgpa(null);
    void (async()=>{
      try {
        const response=await fetch(API+`/api/academic/curricula/${encodeURIComponent(profile.curriculumId)}/semesters/${selectedSemester}/subjects`);
        const data=await response.json();
        if(!response.ok) throw new Error(data.message||"Unable to load curriculum subjects.");
        if(cancelled) return;
        const saved=savedSubjectsBySemester[selectedSemester]||[];
        const officialResultKey="gradly_tester_online_result_subjects_"+profile.curriculumId+"_"+selectedSemester;
        if(studentStorage.getItem("gradly_tester_online_result_source_"+selectedSemester) || studentStorage.getItem(officialResultKey)) {
          let authoritative:Subject[]=[];
          try { const cached=JSON.parse(studentStorage.getItem(officialResultKey)||"null"); if(Array.isArray(cached)) authoritative=cached; } catch { /* ignore invalid Tester result cache */ }
          if(!authoritative.length) authoritative=saved;
          if(authoritative.length) {
            const curriculumCodes=new Set((Array.isArray(data.data)?data.data:[])
              .map((item:CurriculumSubjectApi)=>normalizeResultCourseCode(item.code))
              .filter(Boolean));
            const approvedSharedAndOECodes=new Set([
              "CEHS1030","INHS1020","INMC2001","INMC2010",
              "CE3008","CE2014","CEOE0040","ME2022","ME4015","MEOE0031","ME3027",
              "MEOE0050","MEOE1040","CEOE1010","EE3018","EE4046","ET3033","ET3034","ET3035",
              "CS2017","OEIT4001",
            "ITHS1030",
            ...(selectedSemester===6?["ITPE3005", "ITPE3006", "ITPE3007", "ITPE3008", "ITPE3032", "ITPC3010", "ITPR3002"]:[]),
            ]);
            const verified=authoritative.filter(subject=>{
              const code=normalizeResultCourseCode(subject.courseCode);
              return curriculumCodes.has(code)||approvedSharedAndOECodes.has(code)||subject.isCustom===true||(!subject.curriculumSubjectId&&subject.courseType==="Additional course");
            });
            setSubjects(verified.length?verified:authoritative);
            setCurriculumReadySemester(selectedSemester);
            return;
          }
        }
        let electiveSaved:Subject[]=[];
        let mdmOptions:ElectiveOption[]=[];
        if(isNepScheme(profile)) {
          try {
            const mdmResponse=await fetch(API+"/api/academic/curricula/"+encodeURIComponent(profile.curriculumId)+"/semesters/"+selectedSemester+"/subjects?includeAllBranches=true");
            const mdmData=await mdmResponse.json();
            if(mdmResponse.ok) mdmOptions=mdmOptionsFromCurriculum(Array.isArray(mdmData.data)?mdmData.data:[]);
          } catch { /* MDM remains unavailable if the catalogue endpoint cannot be reached */ }
          if(!cancelled) setMdmOptionsBySemester(current=>({...current,[selectedSemester]:mdmOptions}));
        }
        try { const cached=JSON.parse(studentStorage.getItem("gradly_elective_choices_"+profile.curriculumId+"_"+selectedSemester)||"[]"); if(Array.isArray(cached)) electiveSaved=cached; } catch { /* ignore invalid local cache */ }
        const savedBySubject=new Map<string,Subject>();
        saved.forEach(subject=>{
          if(subject.curriculumSubjectId) savedBySubject.set("id:"+subject.curriculumSubjectId,subject);
          if(subject.courseCode) savedBySubject.set("code:"+normalizeResultCourseCode(subject.courseCode),subject);
        });
        const curriculumSubjects=(Array.isArray(data.data)?data.data:[]) as CurriculumSubjectApi[];
        const hssmOptions=isNepScheme(profile)?hssmOptionsFromCurriculum(curriculumSubjects):[];
        if(isNepScheme(profile)) setHsOptionsBySemester(current=>({...current,[selectedSemester]:hssmOptions}));
        const curriculumRows=isNepScheme(profile)?curriculumSubjects.filter(item=>!isHssmCatalogueRow(item)&&!isMdmCatalogueRow(item)):curriculumSubjects;
        const loadedCurriculumSubjects: Subject[] = curriculumRows.map((item,index)=>{
          const subjectId=String(item.id||"");
          const courseCode=String(item.code||"");
          const itemCourseType=String(item.courseType||item.course_type||item.subjectType||"");
          const previous=savedBySubject.get("id:"+subjectId)||savedBySubject.get("code:"+normalizeResultCourseCode(courseCode))||electiveSaved.find(subject=>subject.curriculumSubjectId===subjectId);
          const kind=electiveKind(courseCode,selectedSemester,String(item.name||""),itemCourseType,isNepScheme(profile));
          const selectedCode=previous?.courseCode||courseCode;
          const option=kind==="OE"?getTesterOEOptions(profile,selectedSemester).find(x=>x.code===selectedCode):kind==="HS"?getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester).find(x=>x.code===selectedCode):kind==="PE5"?PE5_OPTIONS.find(x=>x.code===selectedCode):kind==="PE6C"?PE6_THIRD_OPTIONS.find(x=>x.code===selectedCode):undefined;
          const pe4=kind==="PE4"?PE4_OPTIONS.find(x=>x.code===selectedCode):kind==="PE4LAB"?PE4_OPTIONS.find(x=>x.labCode===selectedCode):undefined;
          return {id:index+1,name:previous?.name||(kind==="OE"?"":item.name||""),credits:previous?.credits??Number(item.credits||0),grade:previous?(previous.grade?normalizeTesterGradeSymbol(previous.grade):""):"A++",courseCode:previous?.courseCode||((kind==="OE"&&isNepScheme(profile))?"":courseCode),courseType:itemCourseType,curriculumSubjectId:subjectId,electiveKind:kind,electiveSlotCode:courseCode,pe4Option:pe4, ...((option||pe4)?{}:{})};
        });
        const droppedKey="gradly_dropped_electives_"+profile.curriculumId+"_"+selectedSemester;
        let dropped:Subject[]=[];
        try { const cached=JSON.parse(studentStorage.getItem(droppedKey)||"[]"); if(Array.isArray(cached)) dropped=cached; } catch { /* ignore invalid dropped-elective cache */ }
        const droppedSlotCodes=new Set(dropped.map(subject=>subject.electiveSlotCode||""));
        const optionalRemovedKey="gradly_removed_optional_courses_"+profile.curriculumId+"_"+selectedSemester;
        let optionalRemovedCodes:string[]=[];
        try { const cached=JSON.parse(studentStorage.getItem(optionalRemovedKey)||"[]"); if(Array.isArray(cached)) optionalRemovedCodes=cached.map(String); } catch { /* ignore invalid optional-course removal cache */ }
        const removedOptionalCourseSet=new Set(optionalRemovedCodes.map(normalizeResultCourseCode));
        // Migrate old hidden elective slots back into the framework as empty
        // selectable rows. Removing an OE/HS must never erase its curriculum slot.
        const availableCurriculumSubjects=loadedCurriculumSubjects.filter(subject=>!removedOptionalCourseSet.has(normalizeResultCourseCode(subject.courseCode))).map(subject=>{
          if(!droppedSlotCodes.has(subject.electiveSlotCode||"")||!(subject.electiveKind==="OE"||subject.electiveKind==="HS")) return subject;
          return {...subject,name:"",grade:"",courseCode:subject.electiveSlotCode||"",isCustom:false};
        });
        setDroppedElectives([]);
        if(dropped.length) studentStorage.removeItem(droppedKey);
        const savedHssm=[...saved,...electiveSaved].find(subject=>hssmOptions.some(option=>option.code===subject.courseCode));
        const hssmWasDropped=droppedSlotCodes.has("HSSM");
        const defaultHsSlot:Subject[]=hssmOptions.length?[{id:loadedCurriculumSubjects.length+1,name:hssmWasDropped?"":savedHssm?.name||"",credits:savedHssm?.credits??hssmOptions[0].credits,grade:hssmWasDropped?"":savedHssm?.grade||"",courseCode:hssmWasDropped?"":savedHssm?.courseCode||"",courseType:"Humanities & Social Sciences (HS)",curriculumSubjectId:hssmWasDropped?undefined:savedHssm?hssmOptions.find(option=>option.code===savedHssm.courseCode)?.curriculumSubjectId:undefined,electiveKind:"HS",electiveSlotCode:"HSSM"}]:[];
        const allSavedMdm=[...saved,...electiveSaved];
        const savedMdm=allSavedMdm.find(subject=>!!subject.curriculumSubjectId&&mdmOptions.some(option=>(option as { curriculumSubjectId?: string }).curriculumSubjectId===subject.curriculumSubjectId))
          ||allSavedMdm.find(subject=>mdmOptions.some(option=>option.code===subject.courseCode))
          ||allSavedMdm.find(subject=>subject.electiveKind==="MDM"||isMdmCatalogueRow({courseType:subject.courseType}));
        const mdmSlot:Subject[]=mdmOptions.length?[{id:loadedCurriculumSubjects.length+defaultHsSlot.length+1,name:savedMdm?.name||"",credits:savedMdm?.credits??mdmOptions[0].credits,grade:savedMdm?.grade||"",courseCode:savedMdm?.courseCode||"",courseType:"Multidisciplinary Minor (MDM)",curriculumSubjectId:savedMdm?.curriculumSubjectId,electiveKind:"MDM",electiveSlotCode:"MDM"}]:[];
        let manualCached:Subject[]=[];
        try { const cached=JSON.parse(studentStorage.getItem("gradly_tester_manual_electives_"+profile.curriculumId+"_"+selectedSemester)||"[]"); if(Array.isArray(cached)) manualCached=cached; } catch { /* ignore invalid manual elective cache */ }
        // Keep every confirmed result-discovered/custom subject visible, regardless
        // of its inferred category label (PCC, HSSM, OE, etc.). Tester data stays local.
        const customSource=[...saved,...manualCached].filter(subject=>!subject.curriculumSubjectId&&(
          subject.isCustom===true||Boolean(subject.courseCategory)||
          subject.courseType==="Open Elective (OE)"||subject.courseType==="Humanities & Social Sciences (HS)"||
          subject.courseType==="Official GECA result"||subject.courseType==="Official GECA result · additional course"
        ));
        const customUnique=new Map<string,Subject>();
        customSource.forEach(subject=>customUnique.set(String(subject.courseCode||subject.name).trim().toLowerCase(),subject));
        const customSavedSubjects:Subject[]=Array.from(customUnique.values()).map((subject,index)=>({...subject,id:loadedCurriculumSubjects.length+defaultHsSlot.length+mdmSlot.length+index+1,isCustom:true,isRegisteredDiscovered:true,courseType:subject.courseType||"Additional course"}));
        setSubjects([...availableCurriculumSubjects,...defaultHsSlot,...mdmSlot,...customSavedSubjects]);
        setCurriculumReadySemester(selectedSemester);
        setSgpa(null);
      } catch(error) {
        if(!cancelled) { setSubjects([]); setNotice(error instanceof Error?error.message:"Unable to load curriculum subjects."); }
      } finally {
        if(!cancelled) setLoadingCurriculum(false);
      }
    })();
    return ()=>{cancelled=true;};
  }, [isGuest, profile.curriculumId, selectedSemester, savedSubjectsBySemester]);

  useEffect(()=>{
    if(!isTester||!profile.curriculumId||curriculumReadySemester!==selectedSemester) return;
    const manualSubjects=subjects.filter(subject=>subject.isCustom&&(subject.courseType==="Open Elective (OE)"||subject.courseType==="Humanities & Social Sciences (HS)"||subject.courseType==="Official GECA result · additional course"));
    studentStorage.setItem("gradly_tester_manual_electives_"+profile.curriculumId+"_"+selectedSemester,JSON.stringify(manualSubjects));
  },[isTester,profile.curriculumId,selectedSemester,curriculumReadySemester,subjects]);

  useEffect(() => {
    if(isGuest || !user || !profile.curriculumId || section!=="sgpaWhatIf") return;
    let cancelled=false;
    setWhatIfLoading(true);
    setWhatIfNotice("");
    void (async()=>{
      try {
        const response=await fetch(API+`/api/academic/curricula/${encodeURIComponent(profile.curriculumId)}/semesters/${whatIfSemester}/subjects`);
        const data=await response.json();
        if(!response.ok) throw new Error(data.message||"Unable to load this semester's curriculum.");
        if(cancelled) return;
        const saved=savedSubjectsBySemester[whatIfSemester]||[];
        const savedByCode=new Map(saved.filter(item=>item.courseCode).map(item=>[item.courseCode!,item]));
        const rows:Subject[]=(Array.isArray(data.data)?data.data:[]).map((item:CurriculumSubjectApi,index:number)=>{
          const code=String(item.code||"");
          const previous=savedByCode.get(code);
          return {id:index+1,name:previous?.name||String(item.name||""),credits:previous?.credits??Number(item.credits||0),grade:previous?.grade||"A++",courseCode:code,courseType:String(item.courseType||"Curriculum"),curriculumSubjectId:String(item.id||"")};
        });
        const custom=saved.filter(item=>!item.curriculumSubjectId).map((item,index)=>({...item,id:rows.length+index+1,grade:item.grade||"A++"}));
        setWhatIfSubjects([...rows,...custom]);
      } catch(error) {
        if(!cancelled) {setWhatIfSubjects([]);setWhatIfNotice(error instanceof Error?error.message:"Unable to load semester subjects.");}
      } finally {if(!cancelled)setWhatIfLoading(false);}
    })();
    return ()=>{cancelled=true;};
  },[isGuest,user,profile.curriculumId,whatIfSemester,savedSubjectsBySemester,section]);

  useEffect(() => {
    setPlannerSemester(currentSemester);
  },[currentSemester]);

  useEffect(() => {
    if(section!=="sgpaPlanner") return;
    if(isGuest) { const guestRows=subjects.map(subject=>({...subject})); setPlannerReportCards(buildSgpaScenarios(Number(targetSgpa),guestRows).map((plan,index)=>({id:index+1,label:plan.label,description:plan.description,subjects:guestRows.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"}))}))); setPlannerLoading(false); return; }
    if(!profile.curriculumId||!plannerSemester) { setPlannerReportCards([]); setPlannerLoading(false); return; }
    let cancelled=false;
    setPlannerLoading(true); setPlannerNotice(""); setPlannerReportCards([]);
    void (async()=>{
      try {
        const response=await fetch(API+`/api/academic/curricula/${encodeURIComponent(profile.curriculumId)}/semesters/${plannerSemester}/subjects`);
        const data=await response.json();
        if(!response.ok) throw new Error(data.message||"Unable to load the selected semester curriculum.");
        if(cancelled) return;
        const saved=savedSubjectsBySemester[plannerSemester]||[];
        const curriculumSubjects=(Array.isArray(data.data)?data.data:[]) as CurriculumSubjectApi[];
        const hssmOptions=isNepScheme(profile)?hssmOptionsFromCurriculum(curriculumSubjects):[];
        if(isNepScheme(profile)) setHsOptionsBySemester(current=>({...current,[plannerSemester]:hssmOptions}));
        const curriculumRows=isNepScheme(profile)?curriculumSubjects.filter(item=>!isHssmCatalogueRow(item)):curriculumSubjects;
        const savedByCode=new Map(saved.filter(item=>item.courseCode).map(item=>[item.courseCode!,item]));
        const rows:Subject[]=curriculumRows.map((item:CurriculumSubjectApi,index:number)=>{
          const code=String(item.code||"");
          const previous=savedByCode.get(code);
          return {id:index+1,name:previous?.name||String(item.name||""),credits:previous?.credits??Number(item.credits||0),grade:"A",courseCode:code,courseType:String(item.courseType||"Curriculum"),curriculumSubjectId:String(item.id||"")};
        });
        const savedHssm=saved.find(subject=>hssmOptions.some(option=>option.code===subject.courseCode));
        const defaultHsSlot:Subject[]=hssmOptions.length?[{id:rows.length+1,name:savedHssm?.name||"",credits:savedHssm?.credits??hssmOptions[0].credits,grade:savedHssm?.grade||"A",courseCode:savedHssm?.courseCode||"",courseType:"Humanities & Social Sciences (HS)",curriculumSubjectId:savedHssm?hssmOptions.find(option=>option.code===savedHssm.courseCode)?.curriculumSubjectId:undefined,electiveKind:"HS",electiveSlotCode:"HSSM"}]:[];
        const custom=saved.filter(item=>!item.curriculumSubjectId).map((item,index)=>({...item,id:rows.length+defaultHsSlot.length+index+1,grade:"A"}));
        const baseSubjects=[...rows,...defaultHsSlot,...custom];
        setPlannerReportCards(buildSgpaScenarios(Number(targetSgpa),baseSubjects).map((plan,index)=>({
          id:index+1,label:plan.label,description:plan.description,
          subjects:baseSubjects.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"})),
        })));
      } catch(error) {
        if(!cancelled) {setPlannerReportCards([]);setPlannerNotice(error instanceof Error?error.message:"Unable to load semester subjects.");}
      } finally {if(!cancelled)setPlannerLoading(false);}
    })();
    return ()=>{cancelled=true;};
  },[section,isGuest,profile.curriculumId,plannerSemester,savedSubjectsBySemester,subjects]);

  const whatIfWeighted=whatIfSubjects.filter(subject=>subject.name.trim()&&subject.credits>0&&POINTS[subject.grade]!==undefined).reduce((sum,subject)=>sum+POINTS[subject.grade]*subject.credits,0);
  const whatIfCountedCredits=whatIfSubjects.filter(subject=>subject.name.trim()&&subject.credits>0).reduce((sum,subject)=>sum+subject.credits,0);
  const whatIfLiveSgpa=whatIfCountedCredits?whatIfWeighted/whatIfCountedCredits:0;
  function updateWhatIfSubject(id:number,patch:Partial<Subject>) {
    setWhatIfSubjects(current=>current.map(subject=>{
      if(subject.id!==id)return subject;
      if(patch.credits!==undefined) {
        const nextCredits=Math.max(0,Number(patch.credits)||0);
        setWhatIfNotice("");
        return {...subject,...patch,credits:nextCredits};
      }
      return {...subject,...patch};
    }));
  }
  function addWhatIfSubject() {
    setWhatIfSubjects(current=>[...current,{id:Math.max(0,...current.map(subject=>subject.id))+1,name:"New subject",credits:3,grade:"A",courseCode:"",courseType:"Hypothetical subject",isCustom:true}]);
    setWhatIfNotice("");
  }
  function removeWhatIfSubject(id:number) {
    setWhatIfSubjects(current=>current.filter(subject=>subject.id!==id));
    setWhatIfNotice("");
  }
  const weighted = subjects.filter(s=>s.name.trim() && s.credits>0 && POINTS[s.grade]!==undefined).reduce((sum,s)=>sum+(POINTS[s.grade]??0)*s.credits,0);
  const countedCredits = subjects.filter(s=>s.name.trim() && s.credits>0).reduce((sum,s)=>sum+s.credits,0);
  const creditsForSemesterLimit = subjects.filter(s=>s.name.trim() && s.credits>0 && s.courseCode?.toUpperCase()!=="INHS1020").reduce((sum,s)=>sum+s.credits,0);
  const uhvAlreadyUsed = subjects.some(subject=>subject.courseCode==="INHS1020") || Object.values(savedSubjectsBySemester).some(semesterSubjects=>semesterSubjects.some(subject=>subject.courseCode==="INHS1020"));
  const testerOEOptions=getTesterOEOptions(profile,selectedSemester);
  const previouslyOptedOECodes = new Set(Object.entries(savedSubjectsBySemester).filter(([semester])=>Number(semester)!==selectedSemester).flatMap(([semester,semesterSubjects])=>semesterSubjects.filter(subject=>getTesterOEOptions(profile,Number(semester)).some(option=>option.code===subject.courseCode)).map(subject=>subject.courseCode||"")));
  const availableOEOptions = testerOEOptions.filter(option=>!previouslyOptedOECodes.has(option.code));
  const availableMdmOptions = mdmOptionsBySemester[selectedSemester]||[];
  const computedSgpa = countedCredits ? Number((weighted/countedCredits).toFixed(3)) : 0;
  const isCurrentSemesterInProgress = !isGuest && !isTester && selectedSemester === currentSemester;
  const hasOfficialFetchedResult = Boolean(studentStorage.getItem("gradly_tester_online_result_source_"+selectedSemester));
  const canCalculateOfficialSgpa = isGuest || isTester || selectedSemester <= currentSemester || hasOfficialFetchedResult;
  const gradedSubjects = subjects.filter(subject => subject.name.trim() && subject.credits > 0);
  const hasCompleteGrades = gradedSubjects.length > 0 && gradedSubjects.every(subject => POINTS[subject.grade] !== undefined);

  useEffect(() => {
    if (loadingCurriculum || !canCalculateOfficialSgpa || !hasCompleteGrades || !countedCredits) {
      setSgpa(null);
      return;
    }
    setSgpa(computedSgpa);
  }, [loadingCurriculum, canCalculateOfficialSgpa, hasCompleteGrades, countedCredits, computedSgpa, subjects]);
  useEffect(()=>{if(sgpa!==null)playGradlySound("result");},[sgpa]);
  const cgpaCredits = results.reduce((sum,r)=>sum+r.credits,0);
  const cgpaValue = cgpaCredits ? results.reduce((sum,r)=>sum+r.sgpa*r.credits,0)/cgpaCredits : 0;
  const cgpaStanding = cgpaValue>=7 ? "First Division with Distinction" : cgpaValue>=6 ? "First Division" : cgpaValue>=5 ? "Second Division" : "Pass Class";
  const cgpaWhatIfRows = [...results].filter(row=>row.credits>0).sort((a,b)=>a.semester-b.semester).map(row=>{
    const raw=cgpaWhatIfSgpas[row.semester]??String(row.sgpa);
    const value=raw.trim()===""?Number.NaN:Number(raw);
    return {...row,sgpaInput:raw,simulatedSgpa:value,valid:Number.isFinite(value)&&value>=0&&value<=10};
  });
  const cgpaWhatIfValid = cgpaWhatIfRows.every(row=>row.valid);
  const cgpaWhatIfCredits = cgpaWhatIfRows.reduce((sum,row)=>sum+row.credits,0);
  const cgpaWhatIfPoints = cgpaWhatIfRows.reduce((sum,row)=>sum+(row.valid?row.simulatedSgpa:0)*row.credits,0);
  const cgpaWhatIfValue = cgpaWhatIfValid&&cgpaWhatIfCredits>0?cgpaWhatIfPoints/cgpaWhatIfCredits:null;
  const cgpaWhatIfDelta = cgpaWhatIfValue===null?0:cgpaWhatIfValue-cgpaValue;
  const trackerRows = [...results].sort((a,b)=>a.semester-b.semester);
  const trackerAverage = trackerRows.length ? trackerRows.reduce((sum,row)=>sum+row.sgpa,0)/trackerRows.length : 0;
  const trackerPeak = trackerRows.reduce<SemesterResult|null>((best,row)=>!best||row.sgpa>best.sgpa?row:best,null);
  const trackerLow = trackerRows.reduce<SemesterResult|null>((worst,row)=>!worst||row.sgpa<worst.sgpa?row:worst,null);
  const trackerDelta = trackerRows.length>1 ? trackerRows[trackerRows.length-1].sgpa-trackerRows[trackerRows.length-2].sgpa : 0;
  const trackerOverallDelta = trackerRows.length>1 ? trackerRows[trackerRows.length-1].sgpa-trackerRows[0].sgpa : 0;
  const trackerVariance = trackerRows.length ? trackerRows.reduce((sum,row)=>sum+Math.pow(row.sgpa-trackerAverage,2),0)/trackerRows.length : 0;
  const trackerConsistency = Math.sqrt(trackerVariance);
  const trackerBestChange = trackerRows.slice(1).reduce<{change:number;from:number;to:number}|null>((best,row,index)=>{const change=row.sgpa-trackerRows[index].sgpa;return !best||change>best.change?{change,from:trackerRows[index].semester,to:row.semester}:best;},null);
  const trackerWorstChange = trackerRows.slice(1).reduce<{change:number;from:number;to:number}|null>((worst,row,index)=>{const change=row.sgpa-trackerRows[index].sgpa;return !worst||change<worst.change?{change,from:trackerRows[index].semester,to:row.semester}:worst;},null);
  const trackerHistogram = [{label:"0–2",min:0,max:2},{label:"2–4",min:2,max:4},{label:"4–6",min:4,max:6},{label:"6–8",min:6,max:8},{label:"8–10",min:8,max:10}].map((bin,index)=>({...bin,count:trackerRows.filter(row=>row.sgpa>=bin.min&&(index===4?row.sgpa<=bin.max:row.sgpa<bin.max)).length}));
  const cgpaCumulativeRows=trackerRows.reduce((acc,row)=>{const previous=acc.length?acc[acc.length-1]:{credits:0,weightedPoints:0};const credits=previous.credits+row.credits;const points=previous.weightedPoints+row.sgpa*row.credits;acc.push({semester:row.semester,sgpa:row.sgpa,credits:row.credits,cumulativeCredits:credits,weightedPoints:points,cgpa:credits?points/credits:0});return acc;},[] as {semester:number;sgpa:number;credits:number;cumulativeCredits:number;weightedPoints:number;cgpa:number}[]);
  const cgpaTrackerPeak=cgpaCumulativeRows.reduce<(typeof cgpaCumulativeRows)[number]|null>((best,row)=>!best||row.cgpa>best.cgpa?row:best,null);
  const cgpaTrackerLow=cgpaCumulativeRows.reduce<(typeof cgpaCumulativeRows)[number]|null>((worst,row)=>!worst||row.cgpa<worst.cgpa?row:worst,null);
  const cgpaTrackerDelta=cgpaCumulativeRows.length>1?cgpaCumulativeRows[cgpaCumulativeRows.length-1].cgpa-cgpaCumulativeRows[cgpaCumulativeRows.length-2].cgpa:0;
  const cgpaTrackerAverage=cgpaCumulativeRows.length?cgpaCumulativeRows.reduce((sum,row)=>sum+row.cgpa,0)/cgpaCumulativeRows.length:0;
  const cgpaTrackerVariance=cgpaCumulativeRows.length?cgpaCumulativeRows.reduce((sum,row)=>sum+Math.pow(row.cgpa-cgpaTrackerAverage,2),0)/cgpaCumulativeRows.length:0;
  const cgpaTrackerConsistency=Math.sqrt(cgpaTrackerVariance);
  const cgpaTrackerHistogram=[{label:"0–2",min:0,max:2},{label:"2–4",min:2,max:4},{label:"4–6",min:4,max:6},{label:"6–8",min:6,max:8},{label:"8–10",min:8,max:10}].map((bin,index)=>({...bin,count:cgpaCumulativeRows.filter(row=>row.cgpa>=bin.min&&(index===4?row.cgpa<=bin.max:row.cgpa<bin.max)).length}));
  const cgpaPlannerRows=trackerRows.filter(row=>row.credits>0);
  const cgpaPlannerScenarioResults=cgpaPlannerScenarios.map(scenario=>{const rows=cgpaPlannerRows.map(row=>{const raw=scenario.sgpas[row.semester]??String(row.sgpa);const value=raw.trim()===""?Number.NaN:Number(raw);return {...row,input:raw,value,valid:Number.isFinite(value)&&value>=0&&value<=10};});const credits=rows.reduce((sum,row)=>sum+row.credits,0);const points=rows.reduce((sum,row)=>sum+(row.valid?row.value:0)*row.credits,0);return {...scenario,rows,credits,cgpa:rows.length&&rows.every(row=>row.valid)&&credits?points/credits:null,delta:rows.length&&rows.every(row=>row.valid)&&credits?points/credits-cgpaValue:null};});
  const trackerPerformanceLabel = trackerAverage>=8.5?"Excellent consistency":trackerAverage>=7?"Strong academic base":trackerAverage>=5?"Room to accelerate":"A reset-and-rebuild opportunity";
  const trackerSubjectSemester = trackerRows.some(row=>row.semester===trackerSelectedSemester)?trackerSelectedSemester:(trackerRows[trackerRows.length-1]?.semester||0);
  const trackerSubjectResult = trackerRows.find(row=>row.semester===trackerSubjectSemester);
  const trackerSubjectRows = (savedSubjectsBySemester[trackerSubjectSemester]||[])
    .filter(subject=>subject.name.trim()&&subject.credits>0&&POINTS[subject.grade]!==undefined)
    .map(subject=>{const gradePoint=POINTS[subject.grade];const impact=trackerSubjectResult&&trackerSubjectResult.credits>0?(subject.credits*(gradePoint-trackerSubjectResult.sgpa))/trackerSubjectResult.credits:0;return {...subject,gradePoint,impact};})
    .sort((a,b)=>b.impact-a.impact);
  const trackerHelpingSubjects = trackerSubjectRows.filter(subject=>subject.impact>0.0005);
  const trackerDamagingSubjects = [...trackerSubjectRows].filter(subject=>subject.impact< -0.0005).sort((a,b)=>a.impact-b.impact);
  const trackerNeutralSubjects = trackerSubjectRows.filter(subject=>Math.abs(subject.impact)<=0.0005);
  const trackerSubjectComputedSgpa = trackerSubjectRows.length&&trackerSubjectRows.reduce((sum,subject)=>sum+subject.credits,0)>0?trackerSubjectRows.reduce((sum,subject)=>sum+subject.credits*subject.gradePoint,0)/trackerSubjectRows.reduce((sum,subject)=>sum+subject.credits,0):null;
  const trackerSubjectInference = !trackerSubjectRows.length?"Subject-level grade details are unavailable for this semester.":trackerDamagingSubjects.length===0?"No subject is below this semester's SGPA benchmark. Your listed subjects are all matching or lifting the semester average.":trackerHelpingSubjects.length===0?"No subject is above the semester SGPA benchmark. Prioritise the subjects with the largest negative weighted impact.":`${trackerHelpingSubjects.length} subject(s) lifted the result above the semester benchmark, while ${trackerDamagingSubjects.length} subject(s) pulled it down. Start with the largest negative impact, especially where the subject carries more credits.`;
  const normalizedSubjectSearch = subjectSearch.trim().toLowerCase();
  const visibleSubjects = normalizedSubjectSearch
    ? subjects.filter(subject => [subject.name, subject.courseCode, subject.courseType, subject.electiveKind]
        .some(value => String(value ?? "").toLowerCase().includes(normalizedSubjectSearch)))
    : subjects;
  const institutionLabel = profile.institutionName || studentStorage.getItem("gradly_guest_institute_name") || "Institution selected";
  const name = user?.displayName?.split(" ")[0] || "Guest";
  const title = nav.find(item=>item.id===section)?.label || "Overview";

  function updatePlannerCardSubject(cardId:number,subjectId:number,patch:Partial<Subject>) {
    setPlannerReportCards(cards=>cards.map(card=>card.id===cardId?{...card,subjects:card.subjects.map(subject=>subject.id===subjectId?{...subject,...patch}:subject)}:card));
  }
  function regeneratePlannerCardGrades(cardId:number) {
    const card=plannerReportCards.find(item=>item.id===cardId);
    if(!card) return;
    const plan=buildSgpaScenarios(Number(targetSgpa),card.subjects)[(cardId-1)%3];
    setPlannerReportCards(cards=>cards.map(item=>item.id===cardId?{...item,subjects:item.subjects.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"}))}:item));
  }
  function addPlannerCardElective(cardId:number,kind:"OE"|"HS",code:string) {
    const options=kind==="OE"?OE_OPTIONS:getTesterHSOptions(profile,plannerSemester,hsOptionsBySemester);
    const option=options.find(item=>item.code===code);
    if(!option) return;
    const card=plannerReportCards.find(item=>item.id===cardId);
    if(!card||card.subjects.some(subject=>subject.courseCode===code)) return;
    const previouslyUsedOE=new Set(Object.entries(savedSubjectsBySemester).filter(([semester])=>Number(semester)!==plannerSemester).flatMap(([,rows])=>rows.filter(subject=>OE_OPTIONS.some(item=>item.code===subject.courseCode)).map(subject=>subject.courseCode||"")));
    if(kind==="OE"&&previouslyUsedOE.has(code)) { setPlannerNotice("This open elective was already selected in another semester."); return; }
    const credits=card.subjects.reduce((sum,subject)=>sum+Math.max(0,subject.credits),0);
    if(credits+option.credits>28) { setPlannerNotice("Adding this elective would exceed the 28-credit semester limit."); return; }
    const nextId=Math.max(0,...card.subjects.map(subject=>subject.id))+1;
    setPlannerReportCards(cards=>cards.map(item=>{if(item.id!==cardId)return item;const nextSubjects=[...item.subjects,{id:nextId,name:option.name,credits:option.credits,grade:"A",courseCode:option.code,courseType:kind==="OE"?"Open Elective (OE)":"Humanities & Social Sciences (HS)",curriculumSubjectId:(option as { curriculumSubjectId?: string }).curriculumSubjectId,isCustom:true,electiveKind:kind}];const plan=buildSgpaScenarios(Number(targetSgpa),nextSubjects)[(cardId-1)%3];return {...item,subjects:nextSubjects.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"}))};}));
    setPlannerNotice("");
  }
  function removePlannerCardSubject(cardId:number,subjectId:number) {
    setPlannerReportCards(cards=>cards.map(card=>{if(card.id!==cardId)return card;const nextSubjects=card.subjects.filter(subject=>subject.id!==subjectId);const plan=buildSgpaScenarios(Number(targetSgpa),nextSubjects)[(cardId-1)%3];return {...card,subjects:nextSubjects.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"}))};}));
  }
  function getCgpaThroughSemester(semesterNumber:number): number | null {
    const included = results.filter(result => result.semester <= semesterNumber && result.credits > 0);
    const credits = included.reduce((sum, result) => sum + result.credits, 0);
    return credits
      ? included.reduce((sum, result) => sum + result.sgpa * result.credits, 0) / credits
      : null;
  }

  function downloadSemesterReport(record:SemesterResult, coursesOverride?:Subject[]) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setNotice("Allow pop-ups for Gradly to open your semester report, then choose Save as PDF.");
      return;
    }

    const courses = coursesOverride || savedSubjectsBySemester[record.semester] || [];
    const cumulativeCgpa = getCgpaThroughSemester(record.semester);
    const courseRows = courses.length
      ? courses.map(course => `<tr>
          <td>${escapeReportHtml(course.courseCode || "—")}</td>
          <td>${escapeReportHtml(course.name)}</td>
          <td class="numeric">${escapeReportHtml(course.credits)}</td>
          <td class="numeric">${escapeReportHtml(course.grade || "—")}</td>
          <td class="numeric">${POINTS[course.grade] === undefined ? "—" : POINTS[course.grade]}</td>
        </tr>`).join("")
      : '<tr><td colspan="5" class="empty">Subject-wise details are not available for this saved record.</td></tr>';
    const reportDate = new Date(record.savedAt).toLocaleDateString();
    const reportHtml = `<!doctype html>
      <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Gradly Semester ${record.semester} Result</title>
        <style>
          @page { size: A4; margin: 18mm; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #171717; font: 13px/1.5 Arial, Helvetica, sans-serif; }
          .top { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start; padding-bottom: 16px; border-bottom: 2px solid #171717; }
          .brand { font-size: 11px; letter-spacing: .16em; font-weight: 800; }
          .document { color: #555; font-size: 10px; letter-spacing: .1em; text-align: right; }
          h1 { margin: 22px 0 5px; font-size: 25px; letter-spacing: -.04em; }
          .subtitle { margin: 0 0 20px; color: #666; font-size: 11px; }
          .identity { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; padding: 15px; border: 1px solid #d6d6d6; border-radius: 8px; }
          .field span, .metric span { display: block; color: #666; font-size: 9px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
          .field strong { display: block; margin-top: 3px; font-size: 12px; font-weight: 650; }
          .metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 16px 0 22px; }
          .metric { padding: 13px; border: 1px solid #d6d6d6; border-radius: 8px; }
          .metric strong { display: block; margin-top: 5px; font-size: 21px; letter-spacing: -.03em; }
          h2 { margin: 0 0 10px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; }
          th { padding: 9px 8px; background: #f1f1f1; border-bottom: 1px solid #cfcfcf; text-align: left; font-size: 9px; letter-spacing: .06em; }
          td { padding: 10px 8px; border-bottom: 1px solid #e5e5e5; font-size: 11px; }
          .numeric { text-align: right; white-space: nowrap; }
          .empty { padding: 18px; color: #666; text-align: center; }
          .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #d5d5d5; color: #666; font-size: 9px; line-height: 1.6; }
          @media screen { body { max-width: 850px; margin: 32px auto; padding: 32px; box-shadow: 0 4px 28px #00000016; } }
        </style>
      </head>
      <body>
        <div class="top"><div class="brand">GRADLY</div><div class="document">PERSONAL ACADEMIC RECORD<br />SEMESTER RESULT SUMMARY</div></div>
        <h1>Semester ${record.semester} result</h1>
        <p class="subtitle">Saved on ${escapeReportHtml(reportDate)} · Student-entered manual record</p>
        <div class="identity">
          <div class="field"><span>Student</span><strong>${escapeReportHtml(user?.displayName || "Student")}</strong></div>
          <div class="field"><span>Enrollment number</span><strong>${escapeReportHtml(profile.enrollment || "Not provided")}</strong></div>
          <div class="field"><span>Institution</span><strong>${escapeReportHtml(profile.institutionName || "Not provided")}</strong></div>
          <div class="field"><span>Programme / Branch</span><strong>${escapeReportHtml([profile.programName, profile.branchName].filter(Boolean).join(" · ") || "Not provided")}</strong></div>
          <div class="field"><span>Scheme</span><strong>${escapeReportHtml(profile.scheme || "Not provided")}</strong></div>
          <div class="field"><span>Record status</span><strong>Manual entry · Not institution-verified</strong></div>
        </div>
        <div class="metrics">
          <div class="metric"><span>Semester SGPA</span><strong>${record.sgpa.toFixed(3)}</strong></div>
          <div class="metric"><span>Cumulative CGPA</span><strong>${cumulativeCgpa === null ? "—" : cumulativeCgpa.toFixed(3)}</strong></div>
          <div class="metric"><span>Registered credits</span><strong>${escapeReportHtml(record.credits)}</strong></div>
        </div>
        <h2>Subject-wise grades</h2>
        <table>
          <thead><tr><th>COURSE CODE</th><th>SUBJECT</th><th class="numeric">CREDITS</th><th class="numeric">GRADE</th><th class="numeric">GRADE POINT</th></tr></thead>
          <tbody>${courseRows}</tbody>
        </table>
        <div class="footer">This report is generated from information entered and saved by the student in Gradly. It is intended for personal academic tracking and is not an official institutional marksheet or a verification of grades.</div>
      </body>
      </html>`;

    printWindow.document.open();
    printWindow.document.write(reportHtml);
    printWindow.document.close();
    printWindow.document.title = `Gradly-Semester-${record.semester}-Result`;
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 300);
  }

  function updateElectiveCourse(subject:Subject, code:string) {
    const pairGroups:Record<string,{theory:"PE6A"|"PE6B";lab:"PE6ALAB"|"PE6BLAB"}> = {
      PE6A:{theory:"PE6A",lab:"PE6ALAB"}, PE6ALAB:{theory:"PE6A",lab:"PE6ALAB"},
      PE6B:{theory:"PE6B",lab:"PE6BLAB"}, PE6BLAB:{theory:"PE6B",lab:"PE6BLAB"},
    };
    const pair=subject.electiveKind?pairGroups[subject.electiveKind]:undefined;
    if(pair) {
      const option=PE6_PAIR_OPTIONS.find(candidate=>candidate.code===code);
      setSubjects(current=>current.map(item=>{
        if(item.electiveKind===pair.theory) return {...item,courseCode:option?.code||item.electiveSlotCode,name:option?.name||"",credits:option?3:item.credits};
        if(item.electiveKind===pair.lab) return {...item,courseCode:option?.labCode||item.electiveSlotCode,name:option?.labName||"",credits:option?1:item.credits};
        return item;
      }));
      setSgpa(null); return;
    }
    setSubjects(current=>current.map(item=>{
      if(item.id!==subject.id) return item;
      if(item.electiveKind==="PE4"||item.electiveKind==="PE4LAB") {
        const option=PE4_OPTIONS.find(candidate=>candidate.code===code);
        if(!code||!option) return {...item,courseCode:item.electiveSlotCode||"",name:""};
        return item.electiveKind==="PE4"
          ? {...item,courseCode:option.code,name:option.name,credits:3}
          : {...item,courseCode:option.labCode,name:option.labName,credits:1};
      }
      const options=item.electiveKind==="OE"?getTesterOEOptions(profile,selectedSemester):item.electiveKind==="HS"?getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester):item.electiveKind==="MDM"?(mdmOptionsBySemester[selectedSemester]||[]):item.electiveKind==="PE6C"?PE6_THIRD_OPTIONS:PE5_OPTIONS;
      const option=options.find(candidate=>item.electiveKind==="MDM"?(candidate.curriculumSubjectId===code||candidate.code===code):candidate.code===code);
      return {
        ...item,
        courseCode:option?.code||item.electiveSlotCode,
        name:option?.name||"",
        credits:option?.credits??item.credits,
        curriculumSubjectId:option?.curriculumSubjectId||item.curriculumSubjectId,
        courseType:item.electiveKind==="OE"?"Open Elective (OE)":item.electiveKind==="HS"?"Humanities & Social Sciences (HS)":item.electiveKind==="MDM"?"Multidisciplinary Minor (MDM)":item.courseType,
        grade:option?(item.grade||"A++"):"",
      };
    }));
    setSgpa(null);
  }

  function addSubject() {
    if (isGuest) {
      if (countedCredits >= 20) { setNotice("Guest mode allows a maximum of 20 credits per semester."); return; }
      setSubjects(current=>[...current,{id:Math.max(0,...current.map(s=>s.id))+1,name:`Subject ${current.length+1}`,credits:Math.min(1,Math.max(0,20-countedCredits)),grade:"A++",courseCode:"",courseType:"Additional course",isCustom:true}]);
      setSgpa(null); setNotice(""); return;
    }
    setAddCourseDialogOpen(true); setAddCourseType(null); setAddCourseCode(""); setNotice("");
  }
  function confirmAddElectiveCourse() {
    if (!addCourseType || !addCourseCode) { setNotice("Choose a subject before adding it."); return; }
    if (isNepScheme(profile) && addCourseType==="UHV") { setNotice("UHV is not available in the NEP Tester course selector."); return; }
    const options:ElectiveOption[]=addCourseType==="OE"?getTesterOEOptions(profile,selectedSemester):addCourseType==="HS"?getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester):[{code:"INHS1020",name:"Universal Human Values",credits:3}];
    const option=options.find(item=>item.code===addCourseCode);
    if(!option) { setNotice("That subject is not available."); return; }
    if(addCourseType==="UHV" && uhvAlreadyUsed) { setNotice("Universal Human Values can be added only once throughout your degree."); return; }
    if(addCourseType!=="UHV"&&creditsForSemesterLimit+option.credits>28) { setNotice("Adding this course would exceed the 28-credit semester limit."); return; }
    if(subjects.some(subject=>subject.courseCode===option.code)) { setNotice("This course is already added to the semester."); return; }
    const courseType=addCourseType==="OE"?"Open Elective (OE)":addCourseType==="HS"?"Humanities & Social Sciences (HS)":"Universal Human Values (UHV)";
    const nextId=Math.max(0,...subjects.map(subject=>subject.id))+1;
    const emptySlot=addCourseType==="OE"?subjects.find(subject=>subject.electiveKind==="OE"&&(!subject.courseCode||subject.courseCode===subject.electiveSlotCode)):undefined;
    const droppedSlot=addCourseType==="OE"?droppedElectives.find(subject=>subject.electiveKind==="OE"):undefined;
    const slot=emptySlot||droppedSlot;
    if(slot){
      if(droppedSlot&&!emptySlot){const nextDropped=droppedElectives.filter(subject=>subject.id!==droppedSlot.id);setDroppedElectives(nextDropped);studentStorage.setItem("gradly_dropped_electives_"+profile.curriculumId+"_"+selectedSemester,JSON.stringify(nextDropped));}
      setSubjects(current=>[...current.filter(subject=>subject.id!==slot.id),{...slot,name:option.name,credits:option.credits,grade:"A++",courseCode:option.code,courseType,electiveKind:"OE",isCustom:false}]);
    } else setSubjects(current=>[...current,{id:nextId,name:option.name,credits:option.credits,grade:"A++",courseCode:option.code,courseType,curriculumSubjectId:(option as { curriculumSubjectId?: string }).curriculumSubjectId,electiveKind:addCourseType==="OE"||addCourseType==="HS"?addCourseType:undefined,isCustom:true}]);
    setSgpa(null); setNotice(""); setAddCourseDialogOpen(false); setAddCourseType(null); setAddCourseCode(""); playGradlySound("add");
  }
  function confirmAddManualElective() {
    if(addCourseType!=="OE"&&addCourseType!=="HS"){setNotice("Choose OE or HS before entering a custom subject.");return;}
    const name=manualSubjectName.trim(),credits=Number(manualSubjectCredits),code=manualSubjectCode.trim();
    if(!name){setNotice("Enter the subject name.");return;}
    if(!Number.isFinite(credits)||credits<=0||credits>3){setNotice("A manually added OE/HS subject must have credits greater than 0 and no more than 3.");return;}
    if(creditsForSemesterLimit+credits>28){setNotice("Adding this subject would exceed the 28-credit semester limit.");return;}
    if(subjects.some(subject=>subject.name.trim().toLowerCase()===name.toLowerCase()||(code&&String(subject.courseCode||"").trim().toLowerCase()===code.toLowerCase()))){setNotice("This subject is already present in the semester.");return;}
    const courseType=addCourseType==="OE"?"Open Elective (OE)":"Humanities & Social Sciences (HS)";
    const nextId=Math.max(0,...subjects.map(subject=>subject.id))+1;
    setSubjects(current=>[...current,{id:nextId,name,credits,grade:"A++",courseCode:code,courseType,isCustom:true}]);
    setSgpa(null);setNotice("");setAddCourseDialogOpen(false);setAddCourseType(null);setAddCourseCode("");playGradlySound("add");setManualSubjectName("");setManualSubjectCode("");setManualSubjectCredits("3");
  }
  function removeSubject(subjectId:number) {
    setSubjects(current=>{
      const selected=current.find(subject=>subject.id===subjectId);
      const paired=selected?PE6_PAIR_OPTIONS.find(option=>option.code===selected.courseCode||option.labCode===selected.courseCode):undefined;
      if(!paired) return current.filter(subject=>subject.id!==subjectId);
      return current.filter(subject=>subject.id!==subjectId&&subject.courseCode!==paired.code&&subject.courseCode!==paired.labCode);
    });
    setSgpa(null); setNotice("");
  }
  function removeElective(subjectId:number) {
    const subject=subjects.find(item=>item.id===subjectId);
    if(!subject||!(subject.electiveKind==="OE"||subject.electiveKind==="HS")) return;
    // Keep the framework slot and clear only the selected course and grade.
    setSubjects(current=>current.map(item=>item.id===subjectId
      ? {...item,name:"",grade:"",courseCode:item.electiveSlotCode||"",isCustom:false}
      : item));
    setSgpa(null);
    setNotice("");
  }

  function removeOptionalEtes1004(subjectId:number) {
    const subject=subjects.find(item=>item.id===subjectId);
    if(!subject || normalizeResultCourseCode(subject.courseCode)!=="ETES1004" || !isNewCbcsScheme(profile.scheme) || !/^IT$/i.test(profile.branchName.trim())) return;
    const key="gradly_removed_optional_courses_"+profile.curriculumId+"_"+selectedSemester;
    let removed:string[]=[];
    try { const cached=JSON.parse(studentStorage.getItem(key)||"[]"); if(Array.isArray(cached)) removed=cached.map(String); } catch { /* start with an empty removal list */ }
    if(!removed.includes("ETES1004")) removed.push("ETES1004");
    studentStorage.setItem(key,JSON.stringify(removed));
    setSubjects(current=>current.filter(item=>item.id!==subjectId));
    setSgpa(null);
    setNotice("ETES1004 – Lab: Electronics Workshop has been removed from this semester's subject list.");
  }
  async function saveSemester() {
    if(sgpa===null) { setNotice("Complete the grade selection for every subject before saving your SGPA."); return; }
    const semesterNumber=isGuest?Number(guestSemester):selectedSemester;
    let officialResultAttempt = 1;
    const officialResultSource = studentStorage.getItem("gradly_tester_online_result_source_"+semesterNumber);
    try { officialResultAttempt = Number(JSON.parse(officialResultSource||"{}").attemptNumber||1); } catch { /* default to first attempt */ }
    if(!isGuest && !isTester && semesterNumber>=currentSemester && !officialResultSource) { setNotice("You can save SGPA only for completed semesters. Promote your academic profile after this semester ends to unlock its official entry."); return; }
    const gradedCourses=subjects.filter(subject=>subject.name.trim()&&subject.credits>0);
    const degreeCreditLimit=isDirectSecondYear?121:160;
    const previouslyRegistered=results.filter(result=>result.semester!==semesterNumber).reduce((sum,result)=>sum+result.credits,0);
    if(creditsForSemesterLimit>28){setNotice("A semester cannot exceed 28 registered credits, excluding the one-time UHV allowance.");return;}
    if(previouslyRegistered+countedCredits>degreeCreditLimit){setNotice(`Your programme credit limit is ${degreeCreditLimit} credits (${isDirectSecondYear?"Direct Second Year":"Regular"} entry).`);return;}
    if(subjects.some(subject=>subject.electiveKind&&!subject.name.trim())){setNotice("Choose a course for every available elective slot before saving.");return;}
    if(!gradedCourses.length||gradedCourses.some(subject=>POINTS[subject.grade]===undefined)) { setNotice("Select a valid grade for every curriculum subject before saving."); return; }
    const row:SemesterResult={id:crypto.randomUUID(),semester:semesterNumber,sgpa,credits:countedCredits,savedAt:new Date().toISOString()};
    if(!isGuest && !isTester) {
      if(!user || !profile.curriculumId) { setNotice("Save your academic profile and select a curriculum scheme before recording results."); return; }
      setSavingSemester(true);
      try {
        const token=await user.getIdToken();
        const response=await fetch(API+"/api/student/academic/semesters",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({
          semesterNumber,attemptNumber:officialResultAttempt,courses:gradedCourses.map(subject=>({courseCode:subject.courseCode||"",courseName:subject.name,credits:subject.credits,gradeSymbol:subject.grade,gradePoint:POINTS[subject.grade]}))
        })});
        const data=await response.json();
        if(!response.ok) throw new Error(data.message||"Unable to save semester result.");
        row.id=data.semester.id;
      } catch(error) { setNotice(error instanceof Error?error.message:"Unable to save semester result."); return; }
      finally { setSavingSemester(false); }
    }
    const next=[...results.filter(item=>item.semester!==row.semester),row].sort((a,b)=>a.semester-b.semester);
    setResults(next); setSavedSubjectsBySemester(current=>({...current,[semesterNumber]:subjects}));
    if(!isGuest && !isTester) studentStorage.setItem("gradly_elective_choices_"+profile.curriculumId+"_"+semesterNumber,JSON.stringify(subjects));
    studentStorage.setItem(isGuest?"gradly_guest_semester_results":"gradly_semester_results",JSON.stringify(next));
    setNotice("");
    setSavedConfirmationSemester(semesterNumber);
  }
  function applyOnlineResultToTester(
    semesterNumber:number,
    fetchedGrades:{courseCode:string;grade:string;courseName?:string;credits?:number;useDefault?:boolean;courseCategory?:string;creditStatus?:string}[],
    sessionTitle:string,
    documentTitle:string,
    sourceUrl:string,
    attemptNumber=1
  ): boolean {
    if(semesterNumber!==selectedSemester) {
      setNotice("Select Semester "+semesterNumber+" in the workspace before applying this result.");
      return false;
    }
    // Match the student result pipeline: course codes, not names, are unique.
    const seenCodes=new Set<string>();
    fetchedGrades=fetchedGrades.filter(row=>{
      const code=normalizeResultCourseCode(row.courseCode);
      if(!code||seenCodes.has(code)) return false;
      seenCodes.add(code);
      return true;
    });
    const existingByCode=new Map<string,Subject>(subjects.map(subject=>[normalizeResultCourseCode(subject.courseCode),subject] as const));
    let finalSubjects:Subject[];
    let matchedRow:{courseCode:string;grade:string;courseName?:string;credits?:number;useDefault?:boolean}|undefined;
    let matchedSubject:Subject|undefined;
    if(attemptNumber>1) {
      const reExamGrades=new Map(fetchedGrades.map(row=>[normalizeResultCourseCode(row.courseCode),row.grade.trim().toUpperCase()]));
      finalSubjects=subjects.map(subject=>{
        const code=normalizeResultCourseCode(subject.courseCode);
        const nextGrade=reExamGrades.get(code);
        return nextGrade&&isActiveBacklogGrade(subject.grade)&&POINTS[nextGrade]!==undefined?{...subject,grade:nextGrade}:subject;
      });
      const targetCode=normalizeResultCourseCode(reExamTargetCourseCode);
      matchedRow=fetchedGrades.find(row=>normalizeResultCourseCode(row.courseCode)===targetCode);
      matchedSubject=subjects.find(subject=>normalizeResultCourseCode(subject.courseCode)===targetCode&&isActiveBacklogGrade(subject.grade));
      if(!matchedRow||!matchedSubject) {
        setReExamOutcome({success:false,title:"Result not found",message:"The selected re-examination result did not contain your selected backlog subject. Tester grades were not changed."});
        setReExamTargetCourseCode("");
        return false;
      }
      if(matchedRow.grade.trim().toUpperCase()==="D") {
        setReExamOutcome({success:false,title:"Backlog remains",message:"You still have a D grade in both exams. No grades were changed."});
        setReExamTargetCourseCode("");
        return false;
      }
      if(!finalSubjects.some((subject,index)=>subject.grade!==subjects[index]?.grade)) {
        setReExamOutcome({success:false,title:"Result not applied",message:"The re-examination grade could not be applied. Tester profile was not changed."});
        setReExamTargetCourseCode("");
        return false;
      }
    } else {
      // Preserve GECA's actual exam code for Mechanical Entrepreneurship.
      // MEOE1040 has no trustworthy online grade in this result; the review
      // component requires manual grade-card entry for this row.
      finalSubjects=fetchedGrades.map((row,index)=>{
        const code=normalizeResultCourseCode(row.courseCode);
        const existing=existingByCode.get(code)||(code==="MEOE1040"?subjects.find(subject=>subject.electiveKind==="OE"&&/entrepreneurship development/i.test(subject.name)&&!/electrical engineering/i.test(subject.name)):undefined);
        const knownNames:Record<string,string>={
          CEHS1030:"Constitution of India and Professional Ethics",
          INHS1020:"Universal Human Values-II: Understanding Harmony",
          INMC2001:"Environmental Science",
          INMC2010:"Environmental Science",
        };
        const grade=String(row.grade||"").trim().toUpperCase();
        const name=String(row.courseName||knownNames[code]||existing?.name||row.courseCode||code).trim();
        const credits=code==="INHS1020"?3:Number(row.credits??existing?.credits??0);
        const courseType=row.courseCategory||existing?.courseType||(code==="INHS1020"?"Universal Human Values (UHV)":code==="CEHS1030"?"HSSM":(code==="INMC2001"||code==="INMC2010")?"Mandatory Course":"Official GECA result");
        return {...(existing||{}),id:index+1,name,credits,grade,courseCode:String(row.courseCode||code).trim().toUpperCase(),courseType,courseCategory:row.courseCategory||existing?.courseCategory,curriculumSubjectId:existing?.curriculumSubjectId,isCustom:!existing};
      });
      const importedCodes=new Set(finalSubjects.map(subject=>normalizeResultCourseCode(subject.courseCode)));
      const preservedSelectedHs=subjects.filter(subject=>
        subject.electiveKind==="HS"&&
        normalizeResultCourseCode(subject.courseCode)&&
        !importedCodes.has(normalizeResultCourseCode(subject.courseCode))
      ).map(subject=>({...subject,grade:subject.grade||""}));
      finalSubjects=[...finalSubjects,...preservedSelectedHs];
    }
    if(!finalSubjects.length||(attemptNumber===1&&fetchedGrades.length===0)||finalSubjects.some(subject=>{
      const code=normalizeResultCourseCode(subject.courseCode);
      return !code||!subject.name.trim()||!Number.isFinite(subject.credits)||subject.credits<0||(subject.credits===0&&!["INMC2001","INMC2010"].includes(code))||(subject.grade!==""&&POINTS[subject.grade]===undefined);
    })) {
      setNotice("At least one official result row has an invalid course code, subject name, credit value or grade. Nothing was saved, so no parsed subject was silently skipped.");
      return false;
    }
    const gradedSubjects=finalSubjects.filter(subject=>POINTS[subject.grade]!==undefined);
    const totalCredits=gradedSubjects.reduce((sum,subject)=>sum+subject.credits,0);
    if(!gradedSubjects.length||totalCredits<=0) {
      setNotice("The fetched result has no graded, positive-credit subjects. Tester grades were not changed.");
      return false;
    }
    const weightedPoints=gradedSubjects.reduce((sum,subject)=>sum+subject.credits*POINTS[subject.grade],0);
    const nextSgpa=Number((weightedPoints/totalCredits).toFixed(3));
    setSubjects(finalSubjects);
    setSavedSubjectsBySemester(current=>({...current,[semesterNumber]:finalSubjects}));
    studentStorage.setItem("gradly_tester_subjects",JSON.stringify(finalSubjects));
    studentStorage.setItem("gradly_tester_online_result_subjects_"+profile.curriculumId+"_"+semesterNumber,JSON.stringify(finalSubjects));
    studentStorage.setItem("gradly_tester_online_result_source_"+semesterNumber,JSON.stringify({
      sessionTitle,documentTitle,sourceUrl,enrollmentNumber:profile.enrollment,attemptNumber,fetchedAt:new Date().toISOString(),
      appliedCourseCodes:finalSubjects.map(subject=>subject.courseCode),
    }));
    setSgpa(nextSgpa);
    const nextResults=[...results.filter(item=>item.semester!==semesterNumber),{id:"tester-result-"+semesterNumber,semester:semesterNumber,sgpa:nextSgpa,credits:totalCredits,savedAt:new Date().toISOString()}].sort((a,b)=>a.semester-b.semester);
    setResults(nextResults);
    studentStorage.setItem("gradly_semester_results",JSON.stringify(nextResults));
    if(attemptNumber>1) setReExamTargetCourseCode("");
    const backlogCount=finalSubjects.filter(subject=>isActiveBacklogGrade(subject.grade)).length;
    if(attemptNumber>1&&matchedRow&&matchedSubject) {
      setReExamOutcome({success:true,title:"Re-examination grade updated!",message:matchedSubject.name+" ("+matchedSubject.courseCode+") was updated from D to "+matchedRow.grade.trim().toUpperCase()+" using the official re-examination result. Other subject grades were left unchanged. "+(backlogCount ? backlogCount+" active backlog(s) remain." : "No active backlogs remain.")});
    } else {
      setNotice("Official result reviewed and reflected in the isolated Tester profile. "+(backlogCount ? backlogCount+" active backlog(s) remain." : "No active backlogs remain."));
    }
    return true;
  }
  function navigate(next:Section) {
    if (isGuest && !isTester && !["home","sgpa","cgpa"].includes(next)) { setLoginGate(true); setMobileOpen(false); setProfileMenuOpen(false); return; }
    if(next==="sgpa") setGradeReminderOpen(true);
    setSection(next); setMobileOpen(false); setProfileMenuOpen(false); setNotice("");
  }
  function updateSetting(key:string,value:string) { studentStorage.setItem(key,value); }
  async function deleteGuestIdentity() {
    if (!window.confirm("Permanently delete your Guest ID and guest workspace? This cannot be undone.")) return;
    const token=studentStorage.getItem("gradly_guest_session_token");
    if(!token){setNotice("No active guest session was found on this device.");return;}
    try {
      const response=await fetch(API+"/api/guest/session",{method:"DELETE",headers:{"x-guest-session":token}});
      const data=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(data.message||"Guest ID could not be deleted.");
      ["gradly_guest_id","gradly_guest_session_token","gradly_guest_institute","gradly_guest_subjects","gradly_guest_semester_results","gradly_guest_institute_request_token"].forEach(key=>studentStorage.removeItem(key));
      await signOut();
    } catch(error) { setNotice(error instanceof Error?error.message:"Guest ID could not be deleted."); }
  }
  function submitMessage(event:FormEvent) {
    event.preventDefault(); if(!message.trim()) return;
    if(editingId!==null) setMessages(current=>current.map(item=>item.id===editingId?{...item,body:message.trim()}:item));
    else setMessages(current=>[...current,{id:Date.now(),author:user?.displayName||"You",body:message.trim(),time:"Just now",mine:true}]);
    setMessage("");setEditingId(null);
  }
  async function promoteSemester() {
    if (!user || semesterPromotion) return;
    const target = Number(nextSemester);
    if (!Number.isInteger(target) || target !== Number(profile.semester) + 1) {
      setNotice("You can select only the next semester.");
      return;
    }
    if (isTester) {
      const updated = { ...profile, semester: String(target) };
      setProfile(updated); setSelectedSemester(target);
      studentStorage.setItem("gradly_student_profile", JSON.stringify(updated));
      setNotice("Test profile updated in this temporary session. No student record was changed.");
      setNextSemester("");
      return;
    }
    setSemesterPromotion(true);
    setNotice("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(API + "/api/student/profile/current-semester", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ currentSemesterNumber: target }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Semester could not be updated.");
      const updated = { ...profile, semester: String(data.currentSemesterNumber || target) };
      setProfile(updated);
      setSelectedSemester(target);
      studentStorage.setItem("gradly_student_profile", JSON.stringify(updated));
      setNotice("Current semester updated. Your academic profile is locked again.");
      setNextSemester("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Semester could not be updated.");
    } finally {
      setSemesterPromotion(false);
    }
  }
  async function deleteStudentAccount() {
    if (isGuest || isTester || !user || deletingAccount) return;
    const confirmation = window.prompt(
      "Delete your Gradly student account? Your saved academic records are currently retained for administrator review. Type DELETE to confirm."
    );
    if (confirmation !== "DELETE") return;
    setDeletingAccount(true);
    setNotice("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(API + "/api/student/profile", {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to delete your account.");
      [
        "gradly_student_profile",
        "gradly_semester_results",
        "gradly_subjects",
        "gradly_exam_profile",
        "gradly_student_exam_profile",
      ].forEach((key) => studentStorage.removeItem(key));
      await signOut();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to delete your account.");
      setDeletingAccount(false);
    }
  }
  function submitAi(event:FormEvent) {
    event.preventDefault(); if(!aiInput.trim()) return;
    const prompt=aiInput.trim();setAiMessages(current=>[...current,{role:"user",text:prompt},{role:"assistant",text:"I’ve received your question. The live institution-aware AI service is not connected yet, so I can’t verify your college’s specific rules. For now, I can help with general academic concepts once the AI backend is enabled."}]);setAiInput("");
  }
  const nepCreditProgress=getNepCreditProgress(profile,savedSubjectsBySemester);
  const degreeCreditProgress=getDegreeCreditProgress(profile,savedSubjectsBySemester);
  const programmeName=profile.programName.toLowerCase();
  const totalProgrammeSemesters=programmeName.includes("mca")||programmeName.includes("m.tech")||programmeName.includes("mtech")?4:8;

  if (onboarding && !isTester) return null;

  return <div className={"sp-shell "+(isGuest?"sp-guest-mode":"sp-user-mode")+(theme==="dark"?" sp-dark-theme":"")} style={{fontFamily:`"${fontFamily}", sans-serif`,fontSize:`${textSize}px`}}>
    <aside id="student-workspace-menu" className={"sp-sidebar "+(mobileOpen?"open":"")}>
      <a className="sp-brand" href="/" onClick={e=>{e.preventDefault();navigate("home");}}><span className="sp-brand-mark">G<small>✦</small></span><span>Gradly<small>STUDENT SPACE</small></span></a>
      <div className="sp-nav-scroll">{["WORKSPACE","SGPA ANALYSIS","CGPA ANALYSIS","CREDIT MANAGEMENT","COMMUNITY","AI ASSISTANT","ACADEMICS","SETTINGS"].map((group,index)=><section className={"sp-nav-group sp-nav-group-"+index} key={group} aria-label={group}><div className="sp-nav-label-row"><span className="sp-nav-label">{group}</span><span className="sp-nav-count">{nav.filter(item=>item.group===group).length.toString().padStart(2,"0")}</span></div><div className="sp-nav-items">{nav.filter(item=>item.group===group).map(item=>{const locked=isGuest&&!["home","sgpa","cgpa"].includes(item.id);return <button key={item.id} className={(section===item.id?"active ":"")+(locked?"sp-nav-locked":"")} onClick={()=>navigate(item.id)} aria-current={section===item.id?"page":undefined} aria-label={locked?item.label+" — sign in to unlock":item.label}><i>{item.icon}</i><span>{item.label}</span>{locked&&<small className="sp-nav-lock" aria-hidden="true">LOCKED</small>}{section===item.id&&<b/>}</button>;})}</div></section>)}</div>
      <div className="sp-sidebar-bottom">{isGuest?<div className="sp-guest-unlock"><span>✦ THE FULL EXPERIENCE</span><strong>Your next chapter is waiting.</strong><p>Unlock planners, progress insights, community and AI study tools.</p><button onClick={()=>void loginWithGoogle()}>Unlock Gradly →</button></div>:<div className="sp-sidebar-tip"><span>✦ ACADEMIC COMPANION</span><b>Progress over perfection.</b><small>Your next chapter starts here.</small></div>}<button className="sp-signout" onClick={()=>void signOut()}>↗ {isTester?"Exit tester session":isGuest?"Exit guest mode":"Sign out"}</button></div>
    </aside>
    {mobileOpen&&<button className="sp-backdrop" aria-label="Close workspace menu" onClick={()=>setMobileOpen(false)}/>}
    <main className="sp-main">
      <header className="sp-topbar"><div className="sp-top-left"><button className="sp-menu" onClick={()=>setMobileOpen(true)} aria-label="Explore workspace" aria-controls="student-workspace-menu" aria-expanded={mobileOpen}><span/><span/><span/></button><div><small>GRADLY / STUDENT</small><strong>{title}</strong></div></div><div className="sp-top-right"><span className="sp-status"><i/> {isTester?"TESTER SANDBOX":isGuest?"GUEST MODE":"STUDENT WORKSPACE"}</span>{isTester&&<button className="sp-tester-identity-switch" type="button" onClick={onChangeIdentity}><span aria-hidden="true">↔</span><span><small>TEST PROFILE</small><strong>Change institution / enrollment</strong></span></button>}<div className="sp-profile-menu-wrap"><button className="sp-avatar sp-avatar-button" aria-label="Open profile menu" aria-expanded={profileMenuOpen} onClick={()=>setProfileMenuOpen(open=>!open)}>{(user?.displayName||studentStorage.getItem("gradly_guest_id")||"G").charAt(0).toUpperCase()}</button>{profileMenuOpen&&<div className="sp-profile-dropdown"><div className="sp-profile-dropdown-head"><strong>{isGuest?(studentStorage.getItem("gradly_guest_id")||"Guest"):user?.displayName||"Student"}</strong><small>{isGuest?"Guest account":user?.email||"Signed-in student"}</small></div>{!isGuest&&<><button onClick={()=>navigate("profile")}>Academic profile</button><button onClick={()=>navigate("settings")}>Settings</button></>}{isGuest&&<><button onClick={()=>void loginWithGoogle()}>Sign in to unlock</button><button className="danger" onClick={()=>void deleteGuestIdentity()}>Delete Guest ID</button></>}<button onClick={()=>void signOut()}>{isTester?"Exit tester session":isGuest?"Exit guest mode":"Log out"}</button></div>}</div></div></header>
      <div className="sp-content">
        {notice&&<div className="sp-notice" role="status">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
        {!isGuest&&addCourseDialogOpen&&<div className="sp-save-success-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget){setAddCourseDialogOpen(false);setAddCourseType(null);setAddCourseCode("");}}}><section className="sp-add-elective-modal" role="dialog" aria-modal="true" aria-labelledby="sp-add-elective-title"><span className="sp-save-success-kicker">GRADLY · COURSE SELECTION</span><h2 id="sp-add-elective-title">Add an elective course</h2><p>Select an approved OE/HS subject or enter a missing subject manually. MDM subjects are selected directly from the existing curriculum catalogue.</p><div className="sp-add-elective-types"><button type="button" className={addCourseType==="OE"?"selected":""} onClick={()=>{setAddCourseType("OE");setAddCourseCode("");setNotice("");}}>Open Elective <strong>OE</strong></button><button type="button" className={addCourseType==="HS"?"selected":""} onClick={()=>{setAddCourseType("HS");setAddCourseCode("");setNotice("");if(isNepScheme(profile)&&profile.curriculumId){void fetch(API+`/api/academic/curricula/${encodeURIComponent(profile.curriculumId)}/semesters/${selectedSemester}/subjects?includeAllBranches=true`).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.message||"Unable to load the NEP HS catalogue.");return data;}).then(data=>{const options=hssmOptionsFromCurriculum(Array.isArray(data.data)?data.data:[]);setHsOptionsBySemester(current=>({...current,[selectedSemester]:options}));if(!options.length)setNotice("No HSSM courses are listed for this semester across the NEP branches.");}).catch(()=>setNotice("Unable to load the NEP HS catalogue. Please try again."));}}}>Humanities &amp; Social Sciences <strong>HS</strong></button>{!isNepScheme(profile)&&<button type="button" className={addCourseType==="UHV"?"selected":""} disabled={uhvAlreadyUsed} onClick={()=>{setAddCourseType("UHV");setAddCourseCode("INHS1020");setNotice("");}}>Universal Human Values <strong>UHV · 3 credits</strong></button>}</div>{addCourseType==="OE"||addCourseType==="HS"?<><label className="sp-add-elective-select">AVAILABLE {addCourseType==="OE"?"OPEN ELECTIVES":"HUMANITIES & SOCIAL SCIENCES"}<select value={addCourseCode} onChange={event=>setAddCourseCode(event.target.value)}><option value="">Select an existing subject</option>{(addCourseType==="OE"?availableOEOptions:getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester)).map(option=><option key={option.code} value={option.code} disabled={creditsForSemesterLimit+option.credits>28||subjects.some(subject=>subject.courseCode===option.code)}>{option.code.startsWith("NEP-OE-")?option.name:option.code+" · "+option.name} ({option.credits} credits)</option>)}</select></label><div className="sp-add-elective-credit-note">Not listed? Add a custom {addCourseType} subject below. Custom subject credits are capped at 3 per semester.</div><label className="sp-add-elective-select">CUSTOM SUBJECT NAME<input value={manualSubjectName} onChange={event=>setManualSubjectName(event.target.value)} placeholder="Enter the exact subject name"/></label><label className="sp-add-elective-select">COURSE CODE · OPTIONAL<input value={manualSubjectCode} onChange={event=>setManualSubjectCode(event.target.value)} placeholder="Enter course code if available"/></label><label className="sp-add-elective-select">CREDITS · MAXIMUM 3<input type="number" min="0.5" max="3" step="0.5" value={manualSubjectCredits} onChange={event=>setManualSubjectCredits(event.target.value)}/></label><button type="button" className="sp-secondary" onClick={confirmAddManualElective} disabled={!manualSubjectName.trim()||!Number.isFinite(Number(manualSubjectCredits))||Number(manualSubjectCredits)<=0||Number(manualSubjectCredits)>3}>＋ Add custom {addCourseType} subject</button></>:addCourseType==="UHV"?<p className="sp-add-elective-credit-note">UHV is exempt from the 28-credit semester limit. It may take your semester total above 28 credits.</p>:<p className="sp-add-elective-credit-note">Choose OE or HS. Professional Electives and MDM selections are handled in the semester subject table.</p>}{addCourseType!=="UHV"&&<p className="sp-add-elective-credit-note">Available semester capacity: {(28-countedCredits).toFixed(1)} credits. Subjects that exceed the limit cannot be selected.</p>}{!isNepScheme(profile)&&uhvAlreadyUsed&&<p className="sp-add-elective-credit-note">UHV has already been added in another semester or is already present in this semester.</p>}{notice&&<p className="sp-add-elective-credit-note" role="status">{notice}</p>}<div className="sp-save-success-actions"><button type="button" className="sp-secondary" onClick={()=>{setAddCourseDialogOpen(false);setAddCourseType(null);setAddCourseCode("");}}>Cancel</button><button type="button" className="sp-primary" onClick={confirmAddElectiveCourse} disabled={!addCourseCode||!addCourseType||(addCourseType==="UHV"?isNepScheme(profile)||uhvAlreadyUsed:!(addCourseType==="OE"?availableOEOptions:getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester)).some(option=>option.code===addCourseCode&&creditsForSemesterLimit+option.credits<=28&&!subjects.some(subject=>subject.courseCode===option.code)))}>{addCourseType==="UHV"?"Add UHV":"Add selected course"}</button></div></section></div>}
        {savedConfirmationSemester!==null&&<div className="sp-save-success-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSavedConfirmationSemester(null);}}><section className="sp-save-success-modal" role="dialog" aria-modal="true" aria-labelledby="sp-save-success-title"><div className="sp-save-success-mark" aria-hidden="true">✓</div><span className="sp-save-success-kicker">GRADLY · ACADEMIC RECORD</span><h2 id="sp-save-success-title">Semester {savedConfirmationSemester} grades saved</h2><p>{isGuest?"Your semester result has been saved on this device.":"Semester subject grades saved to your Gradly academic record."} You can return to this semester anytime to review or edit the grades.</p><div className="sp-save-success-actions"><button type="button" className="sp-secondary" onClick={()=>{if(!isGuest)setSelectedSemester(savedConfirmationSemester);setSavedConfirmationSemester(null);setSection("sgpa");}}>Edit saved grades</button><button type="button" className="sp-primary" onClick={()=>setSavedConfirmationSemester(null)}>Done</button></div></section></div>}
        {section==="home"&&isGuest&&<>
          <section className="sp-guest-welcome">
            <div className="sp-guest-welcome-copy">
              <span className="sp-kicker">GRADLY / GUEST WORKSPACE</span>
              <h1>Your academics.<br/><em>In better focus.</em></h1>
              <p>A clean, practical space to understand your semester and cumulative performance. Your calculations stay on this device.</p>
              <div className="sp-guest-identity"><span>GUEST ID</span><strong>@{studentStorage.getItem("gradly_guest_id")||"GUEST"}</strong><i><b/> ACTIVE</i></div>
              <div className="sp-guest-welcome-actions">
                <button className="sp-primary" onClick={()=>navigate("sgpa")}>Calculate SGPA <span>↗</span></button>
                <button className="sp-guest-text-action" onClick={()=>navigate("cgpa")}>Open CGPA calculator <span>→</span></button>
              </div>
            </div>
            <div className="sp-guest-visual" aria-hidden="true">
              <div className="sp-guest-visual-orbit orbit-one"/><div className="sp-guest-visual-orbit orbit-two"/>
              <div className="sp-guest-visual-glow"/><div className="sp-guest-visual-mark">G<span>✦</span></div>
              <div className="sp-guest-visual-chip chip-a"><small>YOUR ACADEMIC SPACE</small><b>Clear numbers.<br/>Better decisions.</b></div>
              <div className="sp-guest-visual-chip chip-b"><small>TOOLS READY</small><b>SGPA / CGPA</b></div>
            </div>
          </section>
          <section className="sp-guest-stats">
            <article><span>INSTITUTION</span><strong>{institutionLabel}</strong><small>Your selected academic home</small></article>
            <article><span>SAVED SEMESTERS</span><strong>{results.length.toString().padStart(2,"0")}</strong><small>SGPA records on this device</small></article>
            <article><span>CURRENT CGPA</span><strong>{results.length?cgpaValue.toFixed(3):"—"}</strong><small>{results.length?cgpaStanding:"Add semester results to begin"}</small></article>
          </section>
          <div className="sp-guest-section-head"><div><span className="sp-kicker">YOUR CALCULATION TOOLS</span><h2>Start with the numbers that matter.</h2><p>Both calculators are available without signing in.</p></div><span>02 AVAILABLE</span></div>
          <div className="sp-guest-tools">
            <button className="sp-guest-tool sp-guest-tool-sgpa" onClick={()=>navigate("sgpa")}><span className="sp-guest-tool-top"><span className="sp-guest-tool-icon">∑</span><small>01 / SEMESTER</small></span><strong>SGPA calculator</strong><p>Enter subject credits and grades, calculate your semester score and save it to your progress.</p><i>Open SGPA calculator <b>↗</b></i></button>
            <button className="sp-guest-tool sp-guest-tool-cgpa" onClick={()=>navigate("cgpa")}><span className="sp-guest-tool-top"><span className="sp-guest-tool-icon">◈</span><small>02 / CUMULATIVE</small></span><strong>CGPA calculator</strong><p>Combine semester performance and credits to understand your overall academic standing.</p><i>Open CGPA calculator <b>↗</b></i></button>
          </div>
          <section className="sp-guest-full-preview">
            <div className="sp-guest-preview-head"><div><span className="sp-kicker">THE COMPLETE GRADLY WORKSPACE</span><h2>Everything else, organised for you.</h2><p>Sign in to unlock the full set of academic tools and student spaces.</p></div><button onClick={()=>void loginWithGoogle()}>Unlock full access <span>→</span></button></div>
            <div className="sp-guest-preview-groups">
              <div><span>01</span><section><strong>SGPA Analysis</strong><p>Calculator · What-if Analysis · SGPA Planner · Progress Tracker</p></section><i>⌁</i></div>
              <div><span>02</span><section><strong>CGPA Analysis</strong><p>Calculator · What-if Analysis · CGPA Planner · Progress Tracker</p></section><i>◈</i></div>
              <div><span>03</span><section><strong>Community</strong><p>Group Chat · Upcoming Events & Holidays</p></section><i>☷</i></div>
              <div><span>04</span><section><strong>AI Assistant</strong><p>AI Chatbot · AI Study Planner</p></section><i>✳</i></div>
              <div><span>05</span><section><strong>Academics</strong><p>Academic Profile · Academic Management</p></section><i>◎</i></div>
              <div><span>06</span><section><strong>Settings</strong><p>Font · Light / Dark Mode · Text Size</p></section><i>⚙</i></div>
            </div>
          </section>
          <section className="sp-guest-upgrade"><div><span className="sp-kicker">YOUR NEXT STEP</span><h2>Keep your academic journey moving.</h2><p>Create your student account to save your profile, plan targets, track progress and use every Gradly feature.</p></div><button className="sp-primary" onClick={()=>void loginWithGoogle()}>Continue with Google <span>→</span></button></section>
        </>}
        {section==="home"&&!isGuest&&<>
          <section className="gd-home-hero">
            <div className="gd-home-hero-main">
              <div className="gd-home-overline"><span className="gd-live-dot"/> YOUR ACADEMIC WORKSPACE <span className="gd-overline-rule"/></div>
              <h1>Hey {name},<br/><em>your next milestone starts here.</em></h1>
              <p>One semester at a time. Keep your grades in focus, plan your next move and make every credit count.</p>
              <div className="gd-home-hero-actions">
                <button type="button" onClick={()=>navigate("sgpa")}> <span>＋</span> Build semester SGPA <b>↗</b></button>
                <button type="button" className="gd-home-text-action" onClick={()=>navigate("tracker")}>Explore my progress <b>→</b></button>
              </div>
              <div className="gd-home-context"><span>{profile.institutionName||"Your institution"}</span><i/> <span>{profile.branchName||"Academic workspace"}</span>{profile.semester&&<><i/><span>Semester {profile.semester}</span></>}</div>
            </div>
            <div className="gd-home-hero-side">
              <div className="gd-home-orbit" aria-hidden="true"><span className="gd-orbit-ring gd-orbit-ring-one"/><span className="gd-orbit-ring gd-orbit-ring-two"/><span className="gd-orbit-core">G</span><span className="gd-orbit-spark">✦</span></div>
              <div className="gd-home-hero-note"><span>YOUR JOURNEY</span><strong>{results.length?results.length+" semester"+(results.length===1?"":"s")+" recorded":"Ready for your first result"}</strong></div>
            </div>
          </section>

          <section className="gd-home-overview">
            <div className="gd-home-section-intro"><div><span className="gd-home-kicker">THE BIG PICTURE</span><h2>Your academic snapshot</h2></div><button type="button" onClick={()=>navigate("cgpa")}>Full academic record <b>↗</b></button></div>
            <div className="gd-home-metrics">
              <button type="button" className="gd-home-metric gd-metric-cgpa" onClick={()=>navigate("cgpa")}><span className="gd-metric-label"><i>◈</i> CURRENT CGPA</span><strong>{results.length?cgpaValue.toFixed(3):"—"}<small>/ 10</small></strong><span className="gd-metric-foot">{results.length?cgpaStanding:"Your CGPA appears after your first saved result"}</span><span className="gd-metric-link">View CGPA <b>↗</b></span></button>
              <button type="button" className="gd-home-metric gd-metric-sgpa" onClick={()=>navigate("sgpa")}><span className="gd-metric-label"><i>∑</i> LATEST SGPA</span><strong>{results.length?results[results.length-1].sgpa.toFixed(3):"—"}<small>/ 10</small></strong><span className="gd-metric-foot">{results.length?"Semester "+results[results.length-1].semester+" · "+(results[results.length-1].credits||0)+" credits":"Calculate your first SGPA"}</span><span className="gd-metric-link">Open SGPA <b>↗</b></span></button>
              <button type="button" className="gd-home-metric gd-metric-credits" onClick={()=>navigate("credits")}><span className="gd-metric-label"><i>▤</i> TOTAL CREDITS</span><strong>{cgpaCredits}<small> earned</small></strong><span className="gd-metric-foot">{results.length ? "Credits across " + results.length + " saved semesters" : "Your credits appear after your first saved result"}</span><span className="gd-metric-link">Explore credits <b>↗</b></span></button>
              <button type="button" className="gd-home-metric gd-metric-progress" onClick={()=>navigate("tracker")}><span className="gd-metric-label"><i>↗</i> ACADEMIC PROGRESS</span><strong>{results.length}<small> / {totalProgrammeSemesters} semesters</small></strong><span className="gd-metric-progress-track"><i style={{width:Math.min(100,(results.length/totalProgrammeSemesters)*100)+"%"}}/></span><span className="gd-metric-foot">{results.length?Math.round(Math.min(100,(results.length/totalProgrammeSemesters)*100))+"% of semester milestones recorded":"Your progress starts with the first result"}</span><span className="gd-metric-link">View progress <b>↗</b></span></button>
            </div>
          </section>

          <HomeDashboardBoost resultsCount={results.length} latestSgpa={results.length ? results[results.length-1].sgpa : null} onProgress={() => navigate("tracker")} />

          <section className="gd-home-focus">
            <div className="gd-home-section-intro"><div><span className="gd-home-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Make your next move</h2><p>Useful shortcuts for the work that matters right now.</p></div></div>
            <div className="gd-home-focus-grid">
              <button type="button" className="gd-focus-card gd-focus-dark" onClick={()=>navigate("sgpa")}><span className="gd-focus-index">01 / CALCULATE</span><span className="gd-focus-symbol">∑</span><strong>Build your SGPA</strong><p>Add your semester grades, review credits and calculate your score.</p><span className="gd-focus-cta">Start grade entry <b>↗</b></span></button>
              <button type="button" className="gd-focus-card gd-focus-light" onClick={()=>navigate("sgpaWhatIf")}><span className="gd-focus-index">02 / EXPERIMENT</span><span className="gd-focus-symbol">⌁</span><strong>Try a what-if</strong><p>Test different grade combinations before your results arrive.</p><span className="gd-focus-cta">Explore scenarios <b>↗</b></span></button>
              <button type="button" className="gd-focus-card gd-focus-outline" onClick={()=>navigate("planner")}><span className="gd-focus-index">03 / PLAN</span><span className="gd-focus-symbol">↗</span><strong>Plan your CGPA</strong><p>Set a target and compare possible paths to reach it.</p><span className="gd-focus-cta">Set a goal <b>↗</b></span></button>
            </div>
          </section>

          <section className="gd-home-toolkit">
            <div className="gd-home-section-intro"><div><span className="gd-home-kicker">YOUR GRADLY TOOLKIT</span><h2>Everything you need to move forward</h2><p>Academic tools, organised around your goals.</p></div><span className="gd-toolkit-count">06 TOOLS</span></div>
            <div className="gd-home-tool-grid">
              {[{id:"cgpa" as Section,icon:"◈",title:"CGPA analysis",copy:"Understand your cumulative score",tone:"violet",tag:"PERFORMANCE"},{id:"tracker" as Section,icon:"▥",title:"Progress tracker",copy:"See your semester-by-semester growth",tone:"mint",tag:"INSIGHTS"},{id:"cgpaWhatIf" as Section,icon:"⌁",title:"CGPA what-if",copy:"Model how future results may change CGPA",tone:"amber",tag:"SIMULATE"},{id:"sgpaPlanner" as Section,icon:"✧",title:"SGPA planner",copy:"Build grade combinations around a target",tone:"blue",tag:"PLAN"},{id:"assistant" as Section,icon:"✳",title:"Gradly AI assistant",copy:"Get help with concepts and study questions",tone:"rose",tag:"ASSIST"},{id:"credits" as Section,icon:"▤",title:"Credit analyser",copy:"Track degree requirements and earned credits",tone:"slate",tag:"DEGREE"}].map(item=><button type="button" className={"gd-tool-card gd-tool-"+item.tone} key={item.id} onClick={()=>navigate(item.id)}><span className="gd-tool-icon">{item.icon}</span><span className="gd-tool-tag">{item.tag}</span><strong>{item.title}</strong><p>{item.copy}</p><b className="gd-tool-arrow">↗</b></button>)}
            </div>
          </section>

          <section className="gd-home-lower">
            <div className="gd-home-history">
              <div className="gd-home-section-intro"><div><span className="gd-home-kicker">YOUR RECENT ACTIVITY</span><h2>Semester results</h2></div><button type="button" onClick={()=>navigate("tracker")}>View all <b>↗</b></button></div>
              {results.length>0?<div className="gd-home-result-list">{[...results].slice(-4).reverse().map((result,_index)=><div className="gd-home-result-row" key={result.id}><span className="gd-result-sem">S{String(result.semester).padStart(2,"0")}</span><div className="gd-result-info"><strong>Semester {result.semester}</strong><small>{result.credits||0} registered credits · Saved result</small></div><div className="gd-result-score"><strong>{Number(result.sgpa).toFixed(3)}</strong><small>SGPA</small></div><span className="gd-result-chevron">↗</span></div>)}</div>:<div className="gd-home-empty"><span>✦</span><div><strong>Your first milestone is waiting.</strong><p>Save a semester result and Gradly will start building your academic timeline here.</p></div><button type="button" onClick={()=>navigate("sgpa")}>Add first result ↗</button></div>}
            </div>
            <aside className="gd-home-profile">
              <span className="gd-profile-mark">◎</span><span className="gd-home-kicker">YOUR ACADEMIC IDENTITY</span><h3>Keep your profile in sync.</h3><p>Your institution, branch, scheme and semester help Gradly show the right curriculum and credit requirements.</p><div className="gd-profile-detail"><span>INSTITUTION</span><strong>{profile.institutionName||"Not set"}</strong></div><div className="gd-profile-detail"><span>PROGRAMME / BRANCH</span><strong>{profile.branchName||profile.programName||"Not set"}</strong></div><button type="button" onClick={()=>navigate("profile")}>Review profile <b>→</b></button>
            </aside>
          </section>
        </>}
        {section==="sgpa"&&<><div className="sp-sgpa-toolbar"><div className="sp-sgpa-toolbar-zoom" role="group" aria-label="Zoom entire SGPA calculator"><span>PAGE ZOOM</span><button type="button" aria-label="Zoom out" onClick={()=>setSubjectZoom(value=>Math.max(65,value-5))}>−</button><strong>{subjectZoom}%</strong><button type="button" aria-label="Zoom in" onClick={()=>setSubjectZoom(value=>Math.min(125,value+5))}>＋</button><button type="button" onClick={()=>setSubjectZoom(100)}>Reset</button></div><button type="button" className="sp-download-current-pdf sp-download-top" disabled={sgpa===null||!subjects.some(subject=>subject.name.trim()&&subject.credits>0)} onClick={()=>downloadSemesterReport({id:"draft-"+selectedSemester,semester:selectedSemester,sgpa:sgpa??0,credits:countedCredits,savedAt:new Date().toISOString()},subjects)}>↓ Download PDF</button></div><div className="sp-sgpa-zoom-stage" style={{zoom:subjectZoom/100}}><section className="sp-calculator-hero"><div className="sp-calculator-hero-copy"><span className="sp-calc-eyebrow">GRADLY · ACADEMIC TOOLS</span><h1>SGPA calculator</h1><p>Bring your semester grades together and see your performance clearly.</p></div><div className="sp-calc-art" aria-hidden="true"><div className="sp-calc-orbit sp-calc-orbit-one"/><div className="sp-calc-orbit sp-calc-orbit-two"/><div className="sp-calc-cube"><span>G</span><i>✦</i></div><div className="sp-calc-float sp-calc-float-one">A+</div><div className="sp-calc-float sp-calc-float-two">10</div></div><div className="sp-calc-glow"/></section><div className="sp-entry-modes"><button type="button" className="sp-entry-mode selected" aria-pressed="true"><span>MANUAL ENTRY</span><strong>Enter grades yourself</strong><small>Available now</small></button><TesterOnlineResultSync apiBase={API} curriculumId={profile.curriculumId} testerToken={testerToken} enrollmentNumber={profile.enrollment} selectedSemester={selectedSemester} subjects={subjects} reExamTargetCourseCode={reExamTargetCourseCode} onCancelReExam={()=>setReExamTargetCourseCode("")} onApply={applyOnlineResultToTester} /></div><div className="sp-two-col"><Card><div className="sp-card-head sp-sgpa-card-head"><div><span>YOUR SUBJECTS</span><h2>Grade entry</h2></div>{!isGuest&&<label className="sp-semester-picker">SEMESTER<select value={String(selectedSemester)} onChange={event=>{setSelectedSemester(Number(event.target.value));setSgpa(null);setNotice("");setSubjectSearch("");}}>{Array.from({length:Math.max(0,currentSemester-firstAvailableSemester+1)},(_,index)=>index+firstAvailableSemester).map(semester=><option key={semester} value={semester}>Semester {semester}{semester===currentSemester?" · Current":""}</option>)}</select></label>}<label className="sp-subject-search"><span>SEARCH SUBJECTS</span><input type="search" aria-label="Search subjects by name, code or course type" placeholder="Name or course code" value={subjectSearch} onChange={event=>setSubjectSearch(event.target.value)}/></label><b>{subjects.length} subjects</b></div>{!isGuest&&subjects.some(subject=>isActiveBacklogGrade(subject.grade))&&<div className="sp-active-backlog-notice"><b>! {subjects.filter(subject=>isActiveBacklogGrade(subject.grade)).length} active backlog{subjects.filter(subject=>isActiveBacklogGrade(subject.grade)).length===1?"":"s"}</b><span>{subjects.filter(subject=>isActiveBacklogGrade(subject.grade)).map(subject=>subject.name).slice(0,3).join(" · ")}{subjects.filter(subject=>isActiveBacklogGrade(subject.grade)).length>3?" · +"+(subjects.filter(subject=>isActiveBacklogGrade(subject.grade)).length-3)+" more":""}</span><small>Grade D is marked in red. Use Fetch official results to check a re-examination result.</small></div>}{!isGuest&&isCurrentSemesterInProgress&&<div className="sp-semester-journey"><div className="sp-semester-journey-mark"><span>✦</span></div><div className="sp-semester-journey-copy"><div className="sp-semester-journey-meta"><span className="sp-semester-live-dot"/><span>YOUR CURRENT CHAPTER</span><b>SEMESTER {currentSemester}</b></div><h3>Oh, you’re in the middle of the journey!</h3><p>Your Semester {currentSemester} is still in progress. Since the official result hasn’t been announced yet, your SGPA is not ready to be recorded. You can explore possible grade combinations and see where your efforts could take you with What-if Analysis.</p><button type="button" onClick={()=>navigate("sgpaWhatIf")}>Explore your possibilities <span>→</span></button><small>Official SGPA entry unlocks when you advance your academic profile to the next semester.</small></div><div className="sp-semester-journey-progress"><span>IN PROGRESS</span><strong>{currentSemester}</strong><small>Keep going</small></div></div>}{!isGuest&&!isCurrentSemesterInProgress&&<p className="sp-muted sp-semester-saved">{results.some(result=>result.semester===selectedSemester)?"Saved grades are loaded. You can edit and save them again.":"Completed semester · Enter grades, calculate SGPA and save it to your tracker."}</p>}{!isGuest&&loadingCurriculum&&<p className="sp-muted">Loading subjects from your curriculum…</p>}{!isGuest&&!loadingCurriculum&&subjects.length===0&&<div className="sp-empty compact"><span>◈</span><p>No subjects are configured for Semester {selectedSemester} in your selected curriculum.</p></div>}<div className={isGuest?"sp-subject-table sp-guest-subject-table":"sp-subject-table sp-curriculum-table"} style={{zoom:subjectZoom/100}}><div className={isGuest?"sp-subject-head":"sp-subject-head sp-curriculum-head"}>{isGuest?<><span>SUBJECT</span><span>CREDITS</span><span>GRADE</span><span/></>:<><span>SUBJECT</span><span>COURSE CODE</span><span>COURSE TYPE</span><span>CREDITS</span><span>GRADE</span><span/></>}</div>{visibleSubjects.map((s,index)=><div className={(isGuest?"sp-subject-row":"sp-subject-row sp-curriculum-row")+(isActiveBacklogGrade(s.grade)?" sp-subject-backlog":"")} key={s.id}><div className="sp-subject-identity">{!isGuest&&s.electiveKind?<><strong>{s.electiveKind==="OE"?"OPEN ELECTIVE · OE":s.electiveKind==="HS"?"HUMANITIES & SOCIAL SCIENCES · HS":s.electiveKind==="MDM"?"MULTIDISCIPLINARY MINOR · MDM":s.electiveKind==="PE6A"?"PROFESSIONAL ELECTIVE · I":s.electiveKind==="PE6ALAB"?"PROFESSIONAL ELECTIVE · I LAB":s.electiveKind==="PE6B"?"PROFESSIONAL ELECTIVE · II":s.electiveKind==="PE6BLAB"?"PROFESSIONAL ELECTIVE · II LAB":s.electiveKind==="PE6C"?"PROFESSIONAL ELECTIVE · III":(s.electiveKind==="PE4"||s.electiveKind==="PE4LAB")?"PROFESSIONAL ELECTIVE · PE-IV":"PROFESSIONAL ELECTIVE · PE-V"}</strong>{(s.electiveKind==="PE6ALAB"||s.electiveKind==="PE6BLAB")?<span className="sp-muted">{s.name||"Matching lab is added automatically when its theory subject is selected."}</span>:<select aria-label={"Choose "+s.electiveKind+" course"} value={s.electiveKind==="MDM"?(s.curriculumSubjectId||s.courseCode||""):s.electiveKind==="PE4LAB"?(PE4_OPTIONS.find(o=>o.labCode===s.courseCode)?.code||""):(s.courseCode===s.electiveSlotCode?"":s.courseCode||"")} onChange={e=>updateElectiveCourse(s,e.target.value)}><option value="">Choose an approved course</option>{(s.electiveKind==="OE"?availableOEOptions:s.electiveKind==="HS"?getTesterHSOptions(profile,selectedSemester,hsOptionsBySemester):s.electiveKind==="MDM"?availableMdmOptions:(s.electiveKind==="PE6A"||s.electiveKind==="PE6B")?PE6_PAIR_OPTIONS.filter(option=>option.code!==(s.electiveKind==="PE6A"?subjects.find(item=>item.electiveKind==="PE6B")?.courseCode:subjects.find(item=>item.electiveKind==="PE6A")?.courseCode)).map(({code,name})=>({code,name,credits:3})):s.electiveKind==="PE6C"?PE6_THIRD_OPTIONS:s.electiveKind==="PE5"?PE5_OPTIONS:PE4_OPTIONS).map(option=><option key={(option as { curriculumSubjectId?: string }).curriculumSubjectId||option.code} value={s.electiveKind==="MDM"?((option as { curriculumSubjectId?: string }).curriculumSubjectId||option.code):option.code}>{s.electiveKind==="MDM"?option.name+" · "+((option as { branchName?: string }).branchName||"GECA"):option.name}</option>)}</select>}{s.electiveKind==="OE"&&s.courseCode&&<label className="sp-add-elective-select sp-oe-name-override">CUSTOM OE NAME<input aria-label="Custom OE subject name" placeholder="Optional custom name for this OE" value={s.name} onChange={event=>{setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,name:event.target.value}:x));setSgpa(null);}}/></label>}</>:<input aria-label={"Subject "+(index+1)} title={s.courseCode||s.name} placeholder={"Subject "+(index+1)} value={s.name} readOnly={!isGuest&&(!s.isCustom||s.isRegisteredDiscovered)} onChange={e=>{setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,name:e.target.value}:x));setSgpa(null);}}/>}</div>{!isGuest&&<><span className="sp-course-code-cell">{s.isCustom&&!s.isRegisteredDiscovered?<input aria-label="Course code" placeholder="Course code" value={s.courseCode||""} onChange={e=>setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,courseCode:e.target.value}:x))}/>:s.courseCode||"—"}</span><span className="sp-course-type-cell">{s.courseType||"—"}</span></>}<input aria-label="Credits" type="number" min="0" max={isGuest?Math.max(0,20-(countedCredits-s.credits)):s.isCustom&&(s.courseType==="Open Elective (OE)"||s.courseType==="Humanities & Social Sciences (HS)")?3:s.isCustom?28:undefined} step="0.5" value={s.credits} readOnly={!isGuest&&(!s.isCustom||s.isRegisteredDiscovered)} onChange={e=>{const value=Math.max(0,Number(e.target.value)||0);setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,credits:isGuest?Math.min(value,Math.max(0,20-cur.filter(y=>y.id!==s.id).reduce((sum,y)=>sum+y.credits,0))):s.isCustom&&(s.courseType==="Open Elective (OE)"||s.courseType==="Humanities & Social Sciences (HS)")?Math.min(3,value):value}:x));setSgpa(null);}}/><div className="sp-grade-options" role="radiogroup" aria-label={"Choose grade for "+(s.name||"subject "+(index+1))}>{gradeNames.map(g=><button type="button" key={g} role="radio" aria-checked={s.grade===g} className={s.grade===g?"selected":""} onClick={()=>{setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,grade:String(g).trim().toUpperCase()}:x));setSgpa(null);playGradlySound("grade");}}><strong>{g}</strong><small>{POINTS[g]} pts</small></button>)}</div><button type="button" className="sp-clear-subject-grade" title="Clear selected grade" aria-label={"Clear grade for "+(s.name||"subject "+(index+1))} onClick={()=>{setSubjects(cur=>cur.map(x=>x.id===s.id?{...x,grade:""}:x));setSgpa(null);}}>×</button>{!isGuest&&isActiveBacklogGrade(s.grade)&&s.courseCode&&<button type="button" className="sp-backlog-fetch" title={"Fetch re-examination result for "+s.name} aria-label={"Fetch re-examination result for "+s.name} onClick={()=>{setReExamTargetCourseCode(s.courseCode||"");setReExamOutcome(null);setNotice("");}}>!</button>}{(!isGuest&&(s.electiveKind==="OE"||s.electiveKind==="HS"))&&<button type="button" className="sp-remove" aria-label={"Remove "+(s.name||"elective course")} title="Remove this curriculum OE/HS elective from the current semester" onClick={()=>removeElective(s.id)}>×</button>}{(!isGuest&&isNewCbcsScheme(profile.scheme)&&/^IT$/i.test(profile.branchName.trim())&&normalizeResultCourseCode(s.courseCode)==="ETES1004")&&<button type="button" className="sp-remove" aria-label="Remove Lab Electronics Workshop ETES1004" title="Remove ETES1004 from this semester" onClick={()=>removeOptionalEtes1004(s.id)}>×</button>}{(!isGuest&&s.isCustom&&!s.isRegisteredDiscovered&&(s.courseType==="Open Elective (OE)"||s.courseType==="Humanities & Social Sciences (HS)"||s.courseType==="Professional Elective (PE)"))&&<button type="button" className="sp-remove" aria-label={"Remove "+(s.name||"elective course")} title="Remove this added elective course" onClick={()=>removeSubject(s.id)}>×</button>}</div>)}</div>{subjectSearch.trim()&&visibleSubjects.length===0&&<p className="sp-subject-search-empty">No subjects match “{subjectSearch}”. Try another name or course code.</p>}<div className="sp-reset-grade-row"><button type="button" className="sp-reset-grade-button" onClick={()=>{if(window.confirm("Are you sure you want to discard all grade entries for Semester "+selectedSemester+"? This clears entered grades and the current SGPA calculation; subjects and credits stay unchanged.")){setSubjects(cur=>cur.map(subject=>({...subject,grade:""})));setSgpa(null);setNotice("Grade entries cleared for Semester "+selectedSemester+".");localStorage.removeItem("gradly_online_result_source_"+selectedSemester);localStorage.removeItem("gradly_online_result_subjects_"+profile.curriculumId+"_"+selectedSemester);}}}>Reset grades</button><span>Clear grade entries for this semester</span></div>{!isGuest&&<div className="sp-actions sp-course-management"><button type="button" className="sp-add" onClick={addSubject} >＋ Add course</button><p className="sp-muted sp-elective-credit-meter">Semester credits (limit-counted): <strong>{creditsForSemesterLimit.toFixed(1)} / 28</strong> · Total including UHV: {countedCredits.toFixed(1)} · Programme limit: {isDirectSecondYear?121:160} credits</p></div>}{isGuest&&<button className="sp-add" onClick={addSubject} disabled={countedCredits>=20}>＋ Add subject</button>}{isGuest&&<div className="sp-muted">Credits used: {countedCredits.toFixed(1)} / 20 maximum</div>}<div className="sp-actions sp-save-result-actions">{!isCurrentSemesterInProgress&&!isGuest&&<button className="sp-save-result-button" onClick={saveSemester} disabled={sgpa===null||savingSemester}>{savingSemester?"Saving…":"Save to tracker"}</button>}</div></Card><Card className="sp-result"><span>YOUR SGPA</span><div className="sp-score">{sgpa===null?"—":sgpa.toFixed(3)}<small>/ 10</small></div>{!isGuest&&subjects.some(subject=>isActiveBacklogGrade(subject.grade))&&<span className="sp-sgpa-backlog-flag" title="This SGPA includes one or more active backlogs"><b>!</b><span>SGPA includes active backlog</span></span>}<h3>{isCurrentSemesterInProgress?"Live semester estimate":sgpa===null?"Complete your grade selection":"Live SGPA"}</h3><p>{isCurrentSemesterInProgress?"This is a live estimate from your selected grades. The official SGPA is available after the semester is completed.":sgpa===null?"Choose a valid grade for every subject. Your SGPA will update automatically as you make changes.":"Your weighted semester grade point average, recalculated whenever a grade or credit changes."}</p><div className="sp-result-line"><span>Counted credits</span><b>{countedCredits}</b></div><div className="sp-result-line"><span>Weighted points</span><b>{weighted.toFixed(2)}</b></div></Card></div></div></>}
        {section==="sgpaWhatIf"&&<><SectionTitle kicker="SGPA ANALYSIS" title="SGPA what-if analysis" copy="Change your grades on the left and watch your projected SGPA update instantly. Experiment freely — your academic record stays safe."/><div className="sp-whatif-planner-banner"><div className="sp-whatif-banner-art" aria-hidden="true"><span/><span/><span/></div><div className="sp-whatif-banner-copy"><span>YOUR PERSONAL SGPA STUDIO</span><h2>Small changes. New possibilities.</h2><p>Build a semester, explore grade combinations and see where your effort could take you.</p><div className="sp-whatif-banner-points"><span>✦ Live projection</span><span>✦ Safe to experiment</span><span>✦ Curriculum-aware</span></div></div><div className="sp-whatif-banner-score"><small>PROJECTED SGPA</small><strong>{whatIfCountedCredits?whatIfLiveSgpa.toFixed(3):"—"}</strong><span>OUT OF 10</span></div></div><div className="sp-whatif-planner-controls"><label><span>PLAN FOR SEMESTER</span><select aria-label="Choose semester for What-If Analysis" value={whatIfSemester} onChange={event=>setWhatIfSemester(Number(event.target.value))}>{Array.from({length:Math.max(1,(profile.programName.toLowerCase().includes("mca")||/m\.?tech/i.test(profile.programName)?4:8)-(isDseAdmission(profile.admissionMode,profile.enrollment)?2:0))},(_,index)=>index+(isDseAdmission(profile.admissionMode,profile.enrollment)?3:1)).map(semester=><option key={semester} value={semester}>Semester {semester}</option>)}</select></label><div className="sp-whatif-controls-note"><strong>{whatIfSubjects.length}</strong><span>subjects in this plan</span><i>{whatIfLoading?"Loading curriculum…":"Live calculator ready"}</i></div></div><div className="sp-whatif-planner-layout"><Card className="sp-whatif-entry-panel"><div className="sp-whatif-panel-heading"><div><span>GRADE INPUT</span><h2>Build your report card</h2><p>Choose a grade for each subject. Your estimate updates as you go.</p></div><button type="button" className="sp-add" onClick={addWhatIfSubject} disabled={whatIfLoading}>＋ Add subject</button></div>{whatIfLoading?<div className="sp-whatif-empty"><span className="sp-whatif-spinner">◌</span><strong>Preparing your semester</strong><p>Loading the curriculum and course credits…</p></div>:whatIfSubjects.length===0?<div className="sp-whatif-empty"><strong>No subjects loaded yet</strong><p>Try another semester or add a hypothetical subject.</p><button type="button" className="sp-add" onClick={addWhatIfSubject}>＋ Add your first subject</button></div>:<div className="sp-whatif-entry-list">{whatIfSubjects.map((subject,index)=><div className="sp-whatif-entry-row" key={subject.id}><div className="sp-whatif-entry-top"><span className="sp-whatif-entry-number">{String(index+1).padStart(2,"0")}</span><div className="sp-whatif-entry-name"><input aria-label={"Subject name "+(index+1)} value={subject.name} onChange={event=>updateWhatIfSubject(subject.id,{name:event.target.value})}/><small>{subject.courseCode||"Custom subject"}</small></div><label className="sp-whatif-entry-credit"><span>CREDITS</span><input aria-label={"Credits for "+subject.name} type="number" min="0" step=".5" value={subject.credits} onChange={event=>updateWhatIfSubject(subject.id,{credits:Number(event.target.value)})}/></label><button type="button" className="sp-whatif-entry-remove" onClick={()=>removeWhatIfSubject(subject.id)} aria-label={"Remove "+subject.name}>×</button></div><div className="sp-whatif-entry-grade"><div><span>SELECT GRADE</span><strong>{subject.grade} <small>· {POINTS[subject.grade]??0} points</small></strong></div><div className="sp-grade-options sp-whatif-entry-grade-options" role="radiogroup" aria-label={"Choose grade for "+(subject.name||"subject "+(index+1))}>{gradeNames.map(grade=><button type="button" key={grade} role="radio" aria-checked={subject.grade===grade} className={subject.grade===grade?"selected":""} onClick={()=>updateWhatIfSubject(subject.id,{grade})}><strong>{grade}</strong><small>{POINTS[grade]}</small></button>)}</div></div></div>)}</div>}{whatIfNotice&&<p className="sp-muted" role="status">{whatIfNotice}</p>}<div className="sp-whatif-entry-footer"><span>✦ Your grades here are temporary and never overwrite saved results.</span><button type="button" className="sp-secondary" onClick={()=>setWhatIfSubjects(current=>current.map(subject=>({...subject,grade:"A"})))} disabled={!whatIfSubjects.length}>Set all to A</button></div></Card><aside className="sp-whatif-live-panel"><Card className="sp-whatif-live-card"><div className="sp-whatif-live-heading"><div><span>YOUR LIVE PROJECTION</span><h2>Semester {whatIfSemester}</h2></div><span className="sp-whatif-live-indicator"><i/> LIVE</span></div><div className="sp-whatif-live-score">{whatIfCountedCredits?whatIfLiveSgpa.toFixed(3):"—"}<small>/ 10</small></div><p className="sp-whatif-live-caption">Estimated SGPA based on your selected grades</p><div className="sp-whatif-live-meter"><span style={{width:Math.min(100,whatIfCountedCredits?whatIfLiveSgpa*10:0)+"%"}}/></div><div className="sp-whatif-live-stats"><div><span>Subjects</span><strong>{whatIfSubjects.length}</strong></div><div><span>Counted credits</span><strong>{whatIfCountedCredits}</strong></div><div><span>Weighted points</span><strong>{whatIfSubjects.reduce((sum,subject)=>sum+Math.max(0,subject.credits)*(POINTS[subject.grade]??0),0).toFixed(2)}</strong></div></div></Card><Card className="sp-whatif-target-panel"><div className="sp-whatif-target-heading"><span>YOUR SGPA GOAL</span><span>✦</span></div><label>Set a target SGPA<div className="sp-whatif-target-input"><input type="number" min="0" max="10" step=".01" value={whatIf} onChange={event=>setWhatIf(event.target.value)}/><small>/ 10</small></div></label><div className="sp-whatif-target-status">{whatIfCountedCredits&&Number(whatIf)>0&&whatIfLiveSgpa>=Number(whatIf)?"You’ve reached your target. Keep it up!":"Keep adjusting your grades to reach your goal."}</div><div className="sp-whatif-target-progress"><span style={{width:Math.min(100,whatIfCountedCredits?whatIfLiveSgpa/Math.max(1,Number(whatIf))*100:0)+"%"}}/></div><small className="sp-whatif-target-hint">Progress toward your target</small></Card><Card className="sp-whatif-credit-panel"><div><span>FLEXIBLE SIMULATION</span><strong>{whatIfSubjects.length}<small> subjects</small></strong></div><p>Add or remove as many hypothetical subjects as you need. This simulator does not enforce the curriculum subject-count or semester credit cap.</p></Card></aside></div><p className="sp-whatif-disclaimer">All calculations are estimates only. Changes in this simulator do not represent awarded grades or update your saved academic records.</p></>}

{section==="sgpaPlanner"&&<div className="sp-sgpa-planner-shell" onClick={handlePlannerClick}><SectionTitle kicker="CURRENT & FUTURE SEMESTER GOAL SIMULATOR" title="SGPA planner" copy="Build three independent report cards for the same exact SGPA target. Customise subjects and grades separately in each one."/><div className="sp-sgpa-planner-quickbar"><div className="sp-sgpa-planner-quickbar-copy"><span>YOUR GAME PLAN</span><strong>Set a goal · Tune your grades · Beat your target</strong><small>Every report card is a safe, independent simulation.</small></div><div className="sp-sgpa-planner-quickbar-actions"><div className="sp-sgpa-planner-goal-chip"><span>YOUR TARGET</span><strong>{targetSgpa.trim()&&Number.isFinite(Number(targetSgpa))&&Number(targetSgpa)>=0&&Number(targetSgpa)<=10?Number(targetSgpa).toFixed(2):"—"} <small>/ 10</small></strong></div><button type="button" className="sp-sgpa-planner-sound" aria-pressed={plannerSoundEnabled} onClick={()=>setPlannerSoundEnabled(value=>!value)}>{plannerSoundEnabled?"♫ Sound on":"♪ Sound off"}</button></div></div><div className="sp-sgpa-planner-hero"><div><span>{plannerSemester===currentSemester?"YOUR CURRENT SEMESTER":"YOUR FUTURE ACADEMIC MILESTONE"}</span><h2>Three independent ways to your target.</h2><p>Each report card has its own subjects, elective choices and grades. All three use the same target SGPA.</p></div><div className="sp-sgpa-planner-hero-mark"><strong>{plannerSemester}</strong><small>SEMESTER</small></div></div><Card className="sp-sgpa-planner-setup"><div className="sp-card-head"><div><span>01 / SET YOUR DESTINATION</span><h2>Choose your semester and target</h2></div></div><div className="sp-sgpa-planner-controls"><label className="sp-sgpa-planner-semester"><span>PLAN FOR SEMESTER</span><select value={plannerSemester} onChange={event=>setPlannerSemester(Number(event.target.value))}>{Array.from({length:Math.max(0,totalProgrammeSemesters-currentSemester+1)},(_,index)=>index+currentSemester).map(semester=><option key={semester} value={semester}>Semester {semester}{semester===currentSemester?" · Current semester":semester===currentSemester+1?" · Next semester":""}</option>)}</select></label><label className="sp-sgpa-planner-target"><span>DESIRED SGPA · SHARED BY ALL THREE</span><div><input type="number" min="0" max="10" step=".01" value={targetSgpa} onChange={event=>{const value=event.target.value;setTargetSgpa(value);const target=Number(value);if(value.trim()&&Number.isFinite(target)&&target>=0&&target<=10){setPlannerReportCards(cards=>cards.map(card=>{const plan=buildSgpaScenarios(target,card.subjects)[(card.id-1)%3];return {...card,subjects:card.subjects.map(subject=>({...subject,grade:plan.grades[subject.id]||"D"}))};}));}}}/><small>/ 10</small></div></label><div className="sp-sgpa-planner-fact"><span>YOUR CURRENT SEMESTER</span><strong>{currentSemester}</strong></div><div className="sp-sgpa-planner-fact"><span>SEMESTERS AFTER THIS</span><strong>{Math.max(0,(profile.programName.toLowerCase().includes("mca")||/m\.?tech/i.test(profile.programName)?4:8)-plannerSemester)}</strong></div></div><p className="sp-muted">Changing the semester loads its curriculum into three separate copies. Editing one report card never changes the other two or your saved academic record.</p></Card>{plannerNotice&&<p className="sp-muted" role="status">{plannerNotice}</p>}<div className="sp-sgpa-planner-results-heading"><div><span>02 / THREE INDEPENDENT REPORT CARDS</span><h2>Same target. Separate combinations.</h2><p>Choose subjects and grades independently in each card. Each score is recalculated live.</p></div><span className="sp-sgpa-planner-live">LIVE GOAL SIMULATOR</span></div>{plannerLoading?<Card><p className="sp-muted">Loading Semester {plannerSemester} curriculum…</p></Card>:plannerReportCards.length?<div className="sp-feature-grid sp-plan-scenarios sp-sgpa-planner-cards">{plannerReportCards.map((card,index)=>{const valid=card.subjects.filter(subject=>subject.credits>0&&POINTS[subject.grade]!==undefined);const credits=valid.reduce((sum,subject)=>sum+subject.credits,0);const weighted=valid.reduce((sum,subject)=>sum+POINTS[subject.grade]*subject.credits,0);const score=credits?weighted/credits:0;const target=Number(targetSgpa);const exact=credits>0&&Number.isFinite(target)&&Math.abs(score-target)<0.0005;return <Card key={card.id} className="sp-sgpa-planner-report"><div className="sp-sgpa-planner-report-top"><span>REPORT CARD 0{index+1}</span><span>{index===0?"BALANCED START":index===1?"CREDIT PRIORITY START":"ALTERNATIVE START"}</span></div><h3>{card.label}</h3><div className="sp-sgpa-planner-report-score">{score.toFixed(3)}<small>/ 10 SGPA</small></div><div className="sp-sgpa-planner-target-status">{exact?"EXACT TARGET MATCH":credits?("TARGET DIFFERENCE · "+(score-target>0?"+":"")+(score-target).toFixed(3)):"ADD SUBJECTS TO CALCULATE"}</div><div className="sp-sgpa-planner-score-track" role="progressbar" aria-label={"SGPA progress for "+card.label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={score}><i style={{width:(Math.max(0,Math.min(10,score))*10)+"%"}}/></div><p className="sp-muted">Shared target: {Number.isFinite(target)?target.toFixed(2):"—"} · {card.description}</p><button type="button" className="sp-secondary" onClick={()=>regeneratePlannerCardGrades(card.id)}>↻ Rebuild grades for shared target</button><div className="sp-sgpa-planner-elective-tools"><label>ADD TYPE<select value={plannerCardAddTypes[card.id]||"OE"} onChange={event=>setPlannerCardAddTypes(current=>({...current,[card.id]:event.target.value as "OE"|"HS"}))}><option value="OE">Open Elective (OE)</option><option value="HS">Humanities &amp; Social Sciences (HS)</option></select></label><label>AVAILABLE SUBJECTS<select id={"planner-course-"+card.id} defaultValue=""><option value="">Choose a subject</option>{(plannerCardAddTypes[card.id]==="HS"?getTesterHSOptions(profile,plannerSemester,hsOptionsBySemester):OE_OPTIONS.filter(option=>!Object.entries(savedSubjectsBySemester).some(([semester,rows])=>Number(semester)!==plannerSemester&&rows.some(subject=>subject.courseCode===option.code)))).filter(option=>!card.subjects.some(subject=>subject.courseCode===option.code)).map(option=><option key={option.code} value={option.code}>{option.code} · {option.name} ({option.credits} cr)</option>)}</select></label><button type="button" className="sp-add" onClick={()=>{const select=document.getElementById("planner-course-"+card.id) as HTMLSelectElement|null;addPlannerCardElective(card.id,plannerCardAddTypes[card.id]||"OE",select?.value||"");if(select)select.value="";}}>＋ Add</button></div><div className="sp-sgpa-planner-report-rows">{card.subjects.map((subject,subjectIndex)=>{const type=String(subject.courseType||"").toUpperCase();const code=String(subject.courseCode||"").toUpperCase();const removable=subject.electiveKind==="OE"||subject.electiveKind==="HS"||OE_OPTIONS.some(option=>option.code===code)||HS_OPTIONS.some(option=>option.code===code)||/OPEN ELECTIVE|HUMANITIES|SOCIAL SCIENCES/.test(type)||/(^|[^A-Z])(OE|HS)([^A-Z]|$)/.test(type)||/(OE|HS)\d{3,}/.test(code);return <div className="sp-history-row" key={subject.id}><span><b>{subject.courseCode||String(subjectIndex+1).padStart(2,"0")}</b> {subject.name}<small> · {subject.credits} cr</small></span><select aria-label={"Grade for "+subject.name+" in report card "+(index+1)} value={subject.grade} onChange={event=>updatePlannerCardSubject(card.id,subject.id,{grade:event.target.value})}>{gradeNames.map(grade=><option key={grade} value={grade}>{grade} · {POINTS[grade]} pts</option>)}</select>{removable&&<button type="button" className="sp-remove" aria-label={"Remove "+subject.name+" from report card "+(index+1)} onClick={()=>removePlannerCardSubject(card.id,subject.id)}>×</button>}</div>})}</div><div className="sp-sgpa-planner-report-foot"><span>Semester {plannerSemester} · {card.subjects.length} subjects</span><strong>{credits} credits</strong></div><p className="sp-muted">Only this report card is affected when you change its subjects or grades.</p></Card>})}</div>:<Card><p className="sp-muted">No curriculum subjects were returned for this semester.</p></Card>}<p className="sp-muted">An exact match is shown only when the calculated weighted SGPA equals the target to three decimal places. If the selected grade scale and credits cannot produce the target, adjust grades or elective subjects; Gradly will show the real score and difference rather than claiming an approximate score is exact.</p></div>}{section==="cgpa"&&<>{isGuest?<><section className="sp-calculator-hero sp-cgpa-calculator-hero"><div className="sp-calculator-hero-copy"><span className="sp-calc-eyebrow">GRADLY · ACADEMIC TOOLS</span><h1>CGPA calculator</h1><p>Bring every completed semester together and see your cumulative performance.</p></div><div className="sp-calc-glow"/></section><div className="sp-cgpa-workspace-grid"><Card><div className="sp-card-head"><div><span>SEMESTER INPUT</span><h2>Enter semester results</h2></div><b>{guestCgpaRows.length} rows</b></div><div className="sp-subject-head sp-cgpa-input-head"><span>SEMESTER</span><span>SGPA</span><span>CREDITS</span><span/></div>{guestCgpaRows.map((row,index)=><div className="sp-subject-row sp-cgpa-input-row" key={row.id}><select aria-label={"Semester "+(index+1)} value={row.semester} onChange={e=>{setGuestCgpaRows(rows=>rows.map(x=>x.id===row.id?{...x,semester:e.target.value}:x));setGuestCgpaResult(null);}}>{Array.from({length:12},(_,i)=><option key={i+1} value={String(i+1)}>Sem {i+1}</option>)}</select><input aria-label="Semester SGPA" type="number" min="0" max="10" step=".01" placeholder="e.g. 8.25" value={row.sgpa} onChange={e=>{setGuestCgpaRows(rows=>rows.map(x=>x.id===row.id?{...x,sgpa:e.target.value}:x));setGuestCgpaResult(null);}}/><input aria-label="Semester credits" type="number" min="1" max="20" step=".5" placeholder="Credits" value={row.credits} onChange={e=>{setGuestCgpaRows(rows=>rows.map(x=>x.id===row.id?{...x,credits:e.target.value}:x));setGuestCgpaResult(null);}}/><button className="sp-remove" aria-label="Remove semester" disabled={guestCgpaRows.length===1} onClick={()=>{setGuestCgpaRows(rows=>rows.filter(x=>x.id!==row.id));setGuestCgpaResult(null);}}>×</button></div>)}<div className="sp-actions"><button className="sp-add" onClick={()=>setGuestCgpaRows(rows=>[...rows,{id:Math.max(0,...rows.map(x=>x.id))+1,semester:String(Math.min(12,rows.length+1)),sgpa:"",credits:""}])} disabled={guestCgpaRows.length>=12}>＋ Add semester</button><button className="sp-primary" onClick={()=>{const valid=guestCgpaRows.filter(x=>x.sgpa!==""&&x.credits!==""&&Number(x.sgpa)>=0&&Number(x.sgpa)<=10&&Number(x.credits)>0&&Number(x.credits)<=20);if(!valid.length||valid.length!==guestCgpaRows.length){setNotice("Enter a valid SGPA from 0 to 10 and credits from 1 to 20 for every semester.");setGuestCgpaResult(null);return;}const credits=valid.reduce((sum,x)=>sum+Number(x.credits),0);setGuestCgpaResult(valid.reduce((sum,x)=>sum+Number(x.sgpa)*Number(x.credits),0)/credits);}}>Calculate CGPA →</button><button className="sp-secondary" onClick={()=>{setGuestCgpaRows([{id:1,semester:"1",sgpa:"",credits:""}]);setGuestCgpaResult(null);}}>Reset</button></div></Card><Card className="sp-result sp-cgpa-result-panel"><span>YOUR CGPA</span><div className="sp-score">{guestCgpaResult===null?"—":guestCgpaResult.toFixed(3)}<small>/ 10</small></div><h3>{guestCgpaResult===null?"Your result appears here":"Calculation complete"}</h3><p>Credit-weighted cumulative grade point average from the semester entries above.</p><div className="sp-result-line"><span>Semesters entered</span><b>{guestCgpaRows.length}</b></div><div className="sp-result-line"><span>Total credits</span><b>{guestCgpaRows.reduce((sum,x)=>sum+(Number(x.credits)||0),0)}</b></div></Card></div></>:<><div className="sp-metrics"><article><span>CURRENT CGPA</span><strong>{results.length?cgpaValue.toFixed(3):"—"}</strong><small>Credit-weighted from saved records</small></article><article><span>SEMESTERS SAVED</span><strong>{results.length}</strong><small>Academic history</small></article><article><span>TOTAL CREDITS</span><strong>{cgpaCredits}</strong><small>Across saved semesters</small></article><article><span>WEIGHTED POINTS</span><strong>{results.reduce((s,r)=>s+r.sgpa*r.credits,0).toFixed(1)}</strong><small>SGPA × semester credits</small></article></div><Card><div className="sp-card-head"><div><span>SEMESTER HISTORY</span><h2>Saved academic results</h2></div></div>{results.length?results.map(r=><div className="sp-history-row" key={r.id}><b>Semester {r.semester}</b><span>{r.credits} credits</span><strong>{r.sgpa.toFixed(3)} SGPA</strong><button onClick={()=>{const next=results.filter(x=>x.id!==r.id);setResults(next);studentStorage.setItem("gradly_semester_results",JSON.stringify(next));}}>Remove</button></div>):<div className="sp-empty"><span>◈</span><h3>Your academic history starts here</h3><p>Calculate and save a semester SGPA to build your CGPA profile.</p><button className="sp-primary" onClick={()=>navigate("sgpa")}>Calculate SGPA →</button></div>}</Card></>}</>}

{section==="cgpaWhatIf"&&<><SectionTitle kicker="CGPA ANALYSIS" title="CGPA what-if analysis" copy="Change the SGPA of each saved semester independently and see how every combination changes your cumulative result."/>
          {cgpaWhatIfRows.length?<>
            <Card className="sp-cgpa-whatif-summary"><div className="sp-cgpa-whatif-summary-top"><div><span>SIMULATED CGPA</span><strong>{cgpaWhatIfValue===null?"—":cgpaWhatIfValue.toFixed(3)}</strong><small>{cgpaWhatIfDelta>0.0005?"Higher than your saved CGPA":cgpaWhatIfDelta< -0.0005?"Lower than your saved CGPA":"Same as your saved CGPA"}</small></div><div className={cgpaWhatIfDelta>0.0005?"positive":cgpaWhatIfDelta< -0.0005?"negative":""}><span>CHANGE</span><strong>{cgpaWhatIfValue===null?"—":`${cgpaWhatIfDelta>0?"+":""}${cgpaWhatIfDelta.toFixed(3)}`}</strong><small>Saved CGPA: {cgpaValue.toFixed(3)}</small></div><div><span>FIXED CREDIT BASE</span><strong>{cgpaWhatIfCredits}</strong><small>{cgpaWhatIfRows.length} semesters · credits unchanged</small></div></div><div className="sp-cgpa-whatif-meter"><i style={{width:(cgpaWhatIfValue===null?0:Math.max(0,Math.min(100,cgpaWhatIfValue*10)))+"%"}}/></div><div className="sp-cgpa-whatif-scale"><span>0.00</span><span>10.00</span></div></Card>
            <Card><div className="sp-card-head"><div><span>SEMESTER SCENARIO BUILDER</span><h2>Adjust your semester SGPAs</h2><p className="sp-muted">Every semester is an independent input. Credits are locked to the saved semester record, preserving its credit threshold and weighting.</p></div><button type="button" className="sp-secondary" onClick={()=>setCgpaWhatIfSgpas(Object.fromEntries(results.map(row=>[row.semester,String(row.sgpa)])))}>Reset all</button></div>
              <div className="sp-cgpa-whatif-list">{cgpaWhatIfRows.map(row=><div className="sp-cgpa-whatif-row" key={row.id}><div className="sp-cgpa-whatif-sem"><span>SEMESTER</span><strong>{String(row.semester).padStart(2,"0")}</strong></div><label className="sp-cgpa-whatif-input">Hypothetical SGPA<input aria-label={`Hypothetical SGPA for semester ${row.semester}`} type="number" min="0" max="10" step=".01" value={row.sgpaInput} onChange={event=>setCgpaWhatIfSgpas(current=>({...current,[row.semester]:event.target.value}))}/>{!row.valid&&<small>Enter a value from 0.00 to 10.00</small>}</label><div className="sp-cgpa-whatif-credit"><span>FIXED CREDITS</span><strong>{row.credits}</strong></div><div className="sp-cgpa-whatif-weight"><span>WEIGHTED POINTS</span><strong>{row.valid?(row.simulatedSgpa*row.credits).toFixed(2):"—"}</strong></div><div className="sp-cgpa-whatif-change"><span>CHANGE</span><strong className={row.valid&&row.simulatedSgpa>row.sgpa+0.0005?"positive":row.valid&&row.simulatedSgpa<row.sgpa-0.0005?"negative":""}>{row.valid?`${row.simulatedSgpa-row.sgpa>0?"+":""}${(row.simulatedSgpa-row.sgpa).toFixed(2)}`:"—"}</strong></div></div>)}</div>
              <div className="sp-cgpa-whatif-foot"><span><b>Credit threshold protected</b> · semester credits cannot be changed in this simulation.</span><span>Changes are temporary and won't overwrite saved academic records.</span></div>
            </Card>
            <Card><div className="sp-card-head"><div><span>CUMULATIVE IMPACT</span><h2>How your CGPA builds</h2></div></div><div className="sp-cgpa-whatif-progression">{cgpaWhatIfRows.map((row,index)=>{const upto=cgpaWhatIfRows.slice(0,index+1);const credits=upto.reduce((sum,item)=>sum+item.credits,0);const points=upto.reduce((sum,item)=>sum+(item.valid?item.simulatedSgpa:0)*item.credits,0);const cumulative=cgpaWhatIfValid&&credits?points/credits:null;return <div className="sp-cgpa-whatif-progress" key={row.id}><span>SEM {row.semester}</span><strong>{cumulative===null?"—":cumulative.toFixed(3)}</strong><i><b style={{width:(cumulative===null?0:cumulative*10)+"%"}}/></i></div>})}</div><p className="sp-muted">The cumulative line is recalculated from the first available semester through each row using the fixed credit weights.</p></Card>
          </>:<Card><div className="sp-empty"><span>◈</span><h3>Save a semester result to start experimenting</h3><p>Once your semester SGPA and credits are saved, you can adjust each semester independently here. Your official records will remain unchanged.</p><button className="sp-primary" onClick={()=>navigate("sgpa")}>Open SGPA calculator →</button></div></Card>}
        </>}

{section==="cgpaTracker"&&<><SectionTitle kicker="CUMULATIVE PERFORMANCE INTELLIGENCE" title="CGPA progress tracker" copy="Follow your credit-weighted CGPA journey, understand every semester's influence and spot long-term patterns."/>
{cgpaCumulativeRows.length?<>
<div className="sp-tracker-overview sp-cgpa-tracker-overview"><div className="sp-tracker-score"><span>CURRENT CGPA</span><strong>{cgpaValue.toFixed(3)}</strong><small>{cgpaStanding}</small><div className="sp-tracker-score-meter"><i style={{width:(cgpaValue*10)+"%"}}/></div></div><div className="sp-tracker-stat"><span>HIGHEST CGPA</span><strong>{cgpaTrackerPeak?.cgpa.toFixed(3)}</strong><small>After semester {cgpaTrackerPeak?.semester}</small><b>Cumulative peak</b></div><div className="sp-tracker-stat"><span>LOWEST CGPA</span><strong>{cgpaTrackerLow?.cgpa.toFixed(3)}</strong><small>After semester {cgpaTrackerLow?.semester}</small><b>Earlier milestone</b></div><div className="sp-tracker-stat"><span>LATEST MOVEMENT</span><strong className={cgpaTrackerDelta>0.0005?"is-positive":cgpaTrackerDelta< -0.0005?"is-negative":""}>{cgpaCumulativeRows.length>1?(cgpaTrackerDelta>0?"+":"")+cgpaTrackerDelta.toFixed(3):"—"}</strong><small>Change after latest semester</small><b>{cgpaTrackerDelta>0.0005?"Cumulative score rising":cgpaTrackerDelta< -0.0005?"Recent result pulled it down":"Holding steady"}</b></div></div>
<div className="sp-tracker-analysis-grid sp-cgpa-tracker-insights"><Card><span className="sp-tracker-section-label">CUMULATIVE STABILITY</span><h2>How steady is your CGPA?</h2><div className="sp-tracker-extreme"><span>CGPA VARIATION</span><strong>{cgpaTrackerConsistency.toFixed(3)}</strong><b>{cgpaTrackerConsistency<0.15?"Very steady":cgpaTrackerConsistency<0.4?"Fairly consistent":"Noticeable movement"}</b><p>Standard deviation of the cumulative CGPA milestones. A smaller value means the cumulative score has moved less between milestones.</p></div><div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">↗</span><div><b>{cgpaCumulativeRows.length} cumulative milestones</b><p>{cgpaCredits} credits contribute to your current CGPA across {trackerRows.length} recorded semesters.</p></div></div></Card><Card><span className="sp-tracker-section-label">PERFORMANCE READOUT</span><h2>What your journey says</h2><div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">◎</span><div><b>{cgpaTrackerPeak?.cgpa.toFixed(3)} is your highest cumulative point</b><p>Your strongest cumulative milestone came after semester {cgpaTrackerPeak?.semester}. Later semesters can shift CGPA more gradually because the earlier credits remain in the calculation.</p></div></div><div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">⌁</span><div><b>{cgpaTrackerDelta>0.0005?"The latest semester improved your CGPA":cgpaTrackerDelta< -0.0005?"The latest semester reduced your CGPA":"The latest semester maintained your CGPA"}</b><p>{cgpaTrackerDelta>0.0005?"Keep the pattern going and protect high-credit subjects.":cgpaTrackerDelta< -0.0005?"Review the latest semester's SGPA and use the CGPA planner to model recovery paths.":"A similar SGPA to your existing CGPA will help preserve the current level."}</p></div></div></Card></div>
<Card><div className="sp-tracker-chart-head"><div><span>CREDIT-WEIGHTED JOURNEY</span><h2>CGPA milestone explorer</h2><p>Choose a chart to see how your cumulative score evolves after each completed semester.</p></div><span className="sp-tracker-record-count">{cgpaCumulativeRows.length} milestones</span></div><div className="sp-tracker-chart-switch" role="group" aria-label="CGPA chart type"><button type="button" className={cgpaTrackerChartType==="line"?"active":""} onClick={()=>setCgpaTrackerChartType("line")}>↗ Trend graph</button><button type="button" className={cgpaTrackerChartType==="bar"?"active":""} onClick={()=>setCgpaTrackerChartType("bar")}>▥ Bar chart</button><button type="button" className={cgpaTrackerChartType==="histogram"?"active":""} onClick={()=>setCgpaTrackerChartType("histogram")}>▤ Histogram</button></div>
{cgpaTrackerChartType==="line"&&<div className="sp-tracker-chart-wrap sp-cgpa-tracker-chart-wrap"><svg className="sp-tracker-svg" viewBox="0 0 760 300" role="img" aria-label="Credit-weighted CGPA trend by semester"><defs><linearGradient id="cgpaTrackerLineGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#38bdf8"/><stop offset="55%" stopColor="#818cf8"/><stop offset="100%" stopColor="#34d399"/></linearGradient><linearGradient id="cgpaTrackerAreaGradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor="#60a5fa" stopOpacity=".25"/><stop offset="100%" stopColor="#60a5fa" stopOpacity="0"/></linearGradient></defs>{[0,2,4,6,8,10].map(value=><g key={value}><line x1="54" x2="738" y1={254-value*22} y2={254-value*22} className="sp-tracker-gridline"/><text x="35" y={258-value*22} className="sp-tracker-axis-label">{value}</text></g>)}{cgpaCumulativeRows.length>1&&<><path className="sp-tracker-area" fill="url(#cgpaTrackerAreaGradient)" d={cgpaCumulativeRows.map((row,index)=>`${index===0?"M":"L"} ${54+index*(684/Math.max(1,cgpaCumulativeRows.length-1))} ${254-row.cgpa*22}`).join(" ")+" L "+(54+(cgpaCumulativeRows.length-1)*(684/Math.max(1,cgpaCumulativeRows.length-1)))+" 254 L 54 254 Z"}/><path className="sp-tracker-line" stroke="url(#cgpaTrackerLineGradient)" d={cgpaCumulativeRows.map((row,index)=>`${index===0?"M":"L"} ${54+index*(684/Math.max(1,cgpaCumulativeRows.length-1))} ${254-row.cgpa*22}`).join(" ")}/></>}{cgpaCumulativeRows.map((row,index)=><g key={row.semester}><circle className="sp-tracker-point" cx={cgpaCumulativeRows.length===1?396:54+index*(684/(cgpaCumulativeRows.length-1))} cy={254-row.cgpa*22} r="6"/><text className="sp-tracker-value" textAnchor="middle" x={cgpaCumulativeRows.length===1?396:54+index*(684/(cgpaCumulativeRows.length-1))} y={239-row.cgpa*22}>{row.cgpa.toFixed(3)}</text><text className="sp-tracker-axis-label" textAnchor="middle" x={cgpaCumulativeRows.length===1?396:54+index*(684/(cgpaCumulativeRows.length-1))} y="278">S{row.semester}</text></g>)}</svg><div className="sp-tracker-chart-caption"><span>CGPA milestones · weighted by completed credits</span><span className="sp-tracker-legend"><i className="legend-trend"/> CGPA trend</span></div></div>}
{cgpaTrackerChartType==="bar"&&<div className="sp-tracker-bars">{cgpaCumulativeRows.map(row=><div className="sp-tracker-bar-item" key={row.semester}><span className="sp-tracker-bar-value">{row.cgpa.toFixed(3)}</span><div className="sp-tracker-bar-rail"><i style={{height:(row.cgpa*10)+"%"}}/></div><b>Sem {row.semester}</b><small>{row.cumulativeCredits} cr</small></div>)}</div>}
{cgpaTrackerChartType==="histogram"&&<div className="sp-tracker-histogram"><div className="sp-tracker-histogram-plot">{cgpaTrackerHistogram.map(bin=><div className="sp-tracker-histogram-column" key={bin.label}><strong>{bin.count}</strong><i style={{height:(bin.count/Math.max(1,...cgpaTrackerHistogram.map(item=>item.count))*100)+"%"}}/><span>{bin.label}</span></div>)}</div><p>Distribution of cumulative CGPA milestones across score bands. Each semester contributes one cumulative milestone.</p></div>}</Card>
<Card><div className="sp-tracker-chart-head"><div><span>SEMESTER-BY-SEMESTER AUDIT</span><h2>Understand every CGPA milestone</h2><p>Each row shows the semester result and cumulative position after its credits are included.</p></div></div><div className="sp-tracker-table-wrap"><table className="sp-tracker-table"><thead><tr><th>SEMESTER</th><th>SGPA</th><th>SEMESTER CREDITS</th><th>TOTAL CREDITS</th><th>WEIGHTED POINTS</th><th>CGPA AFTER SEMESTER</th></tr></thead><tbody>{cgpaCumulativeRows.map(row=><tr key={row.semester}><td><b>Semester {row.semester}</b></td><td>{row.sgpa.toFixed(3)}</td><td>{row.credits}</td><td>{row.cumulativeCredits}</td><td>{row.weightedPoints.toFixed(2)}</td><td><strong>{row.cgpa.toFixed(3)}</strong></td></tr>)}</tbody></table></div><div className="sp-tracker-actions"><div><b>Want to see how a different SGPA path changes your CGPA?</b><p>Use independent semester scenarios to test alternatives without touching your saved results.</p></div><button type="button" className="sp-primary" onClick={()=>navigate("planner")}>Open CGPA planner →</button></div></Card>
</>:<Card><div className="sp-empty"><span>▥</span><h3>No cumulative history yet</h3><p>Save semester SGPA and credit records to build your CGPA progress tracker.</p><button type="button" className="sp-primary" onClick={()=>navigate("sgpa")}>Enter semester results →</button></div></Card>}</>}

{section==="planner"&&<><SectionTitle kicker="CUMULATIVE SCENARIO STUDIO" title="CGPA planner" copy="Build three independent semester-by-semester performance paths, edit each SGPA and compare the cumulative outcome without changing your saved academic record."/>
{cgpaPlannerRows.length?<>
<Card className="sp-cgpa-planner-goal"><div className="sp-card-head"><div><span>YOUR DESTINATION</span><h2>Set a CGPA target</h2><p className="sp-muted">All three scenarios use the same saved semester credit weights. The 28-credit semester cap is preserved; UHV remains outside that cap as in the SGPA rules. Only hypothetical SGPAs change.</p></div><label className="sp-cgpa-planner-target">TARGET CGPA<input type="number" min="0" max="10" step=".01" value={cgpaPlannerTarget} onChange={event=>setCgpaPlannerTarget(event.target.value)}/></label></div><div className="sp-cgpa-planner-target-scale"><span>0.00</span><span>10.00</span></div></Card>
<div className="sp-cgpa-planner-grid">{cgpaPlannerScenarioResults.map((scenario,index)=><Card key={scenario.id} className="sp-cgpa-planner-card"><div className="sp-cgpa-planner-card-head"><div><span>SCENARIO 0{index+1}</span><h2>{scenario.label}</h2><p>{scenario.description}</p></div><span className="sp-cgpa-planner-card-mark">{["A","B","C"][index]}</span></div><div className="sp-cgpa-planner-score"><strong>{scenario.cgpa===null?"—":scenario.cgpa.toFixed(3)}</strong><span>/ 10 CGPA</span><small>{scenario.delta===null?"Complete every SGPA input":scenario.delta>0.0005?`+${scenario.delta.toFixed(3)} vs saved CGPA`:scenario.delta< -0.0005?`${scenario.delta.toFixed(3)} vs saved CGPA`:"Same as saved CGPA"}</small></div><div className="sp-cgpa-planner-progress"><i style={{width:(scenario.cgpa===null?0:scenario.cgpa*10)+"%"}}/><b style={{left:(Number(cgpaPlannerTarget)>=0&&Number(cgpaPlannerTarget)<=10?Number(cgpaPlannerTarget)*10:0)+"%"}}/></div><div className="sp-cgpa-planner-target-result">{scenario.cgpa!==null&&cgpaPlannerTarget.trim()!==""&&Number.isFinite(Number(cgpaPlannerTarget))&&Number(cgpaPlannerTarget)>=0&&Number(cgpaPlannerTarget)<=10?(scenario.cgpa+0.0005>=Number(cgpaPlannerTarget)?"TARGET REACHED":"TARGET GAP · "+(Number(cgpaPlannerTarget)-scenario.cgpa).toFixed(3)):"Enter a valid target from 0 to 10"}</div><div className="sp-cgpa-planner-semesters">{scenario.rows.map(row=><label className="sp-cgpa-planner-semester" key={row.semester}><span><b>SEMESTER {String(row.semester).padStart(2,"0")}</b><small>{row.credits} fixed credits · saved {row.sgpa.toFixed(3)}</small></span><input aria-label={`Scenario ${index+1} SGPA for semester ${row.semester}`} type="number" min="0" max="10" step=".01" value={row.input} onChange={event=>setCgpaPlannerScenarios(current=>current.map(item=>item.id===scenario.id?{...item,sgpas:{...item.sgpas,[row.semester]:event.target.value}}:item))}/></label>)}</div><div className="sp-cgpa-planner-card-foot"><span>{scenario.credits} total credits</span><button type="button" onClick={()=>setCgpaPlannerScenarios(current=>current.map(item=>item.id===scenario.id?{...item,sgpas:Object.fromEntries(cgpaPlannerRows.map(row=>[row.semester,String(row.sgpa)]))}:item))}>↺ Reset this scenario</button></div></Card>)}</div>
<Card><div className="sp-card-head"><div><span>COMPARE YOUR POSSIBILITIES</span><h2>Three outcomes, one academic record</h2><p className="sp-muted">Compare each path. These are temporary simulations and never overwrite official results.</p></div></div><div className="sp-cgpa-planner-compare">{cgpaPlannerScenarioResults.map((scenario,index)=><div key={scenario.id}><span>0{index+1} · {scenario.label}</span><strong>{scenario.cgpa===null?"—":scenario.cgpa.toFixed(3)}</strong><i><b style={{width:(scenario.cgpa===null?0:scenario.cgpa*10)+"%"}}/></i><small>{scenario.cgpa===null?"Invalid or incomplete inputs":scenario.cgpa>=Number(cgpaPlannerTarget)?"At or above target":"Below target"}</small></div>)}</div><div className="sp-cgpa-whatif-foot"><span><b>Credit threshold protected</b> · saved semester credits are fixed and remain the CGPA weights.</span><span>SGPA must be between 0.00 and 10.00. Blank or invalid entries are not given a projected result.</span></div></Card>
</>:<Card><div className="sp-empty"><span>◇</span><h3>Save your first semester result to start planning</h3><p>Once semester SGPA and registered credits are saved, you can build three independent CGPA paths and edit every semester's hypothetical SGPA.</p><button type="button" className="sp-primary" onClick={()=>navigate("sgpa")}>Open SGPA calculator →</button></div></Card>}</>}
        {section==="tracker"&&<><SectionTitle kicker="PERFORMANCE INTELLIGENCE" title="SGPA progress tracker" copy="Explore your semester journey, spot your strongest results and understand exactly where your performance is rising or dipping."/>
          {trackerRows.length?<>
            <div className="sp-tracker-overview">
              <div className="sp-tracker-score"><span>YOUR AVERAGE SGPA</span><strong>{trackerAverage.toFixed(3)}</strong><small>{trackerPerformanceLabel}</small><div className="sp-tracker-score-meter"><i style={{width:(trackerAverage*10)+"%"}}/></div></div>
              <div className="sp-tracker-stat"><span>PERSONAL BEST</span><strong>{trackerPeak?.sgpa.toFixed(3)}</strong><small>Semester {trackerPeak?.semester}</small><b>Peak performance</b></div>
              <div className="sp-tracker-stat"><span>LOWEST RESULT</span><strong>{trackerLow?.sgpa.toFixed(3)}</strong><small>Semester {trackerLow?.semester}</small><b>Opportunity to improve</b></div>
              <div className="sp-tracker-stat"><span>LATEST MOVEMENT</span><strong className={trackerDelta>0?"is-positive":trackerDelta<0?"is-negative":""}>{trackerRows.length>1?(trackerDelta>0?"+":"")+trackerDelta.toFixed(2):"—"}</strong><small>{trackerRows.length>1?"Since previous semester":"Need another result"}</small><b>{trackerDelta>0?"Moving upward":trackerDelta<0?"Needs attention":"No change yet"}</b></div>
            </div>
            <Card><div className="sp-tracker-chart-head"><div><span>SEMESTER-BY-SEMESTER</span><h2>Visual performance explorer</h2><p>Switch views to see your SGPA trend from different angles.</p></div><span className="sp-tracker-record-count">{trackerRows.length} semesters</span></div>
              <div className="sp-tracker-chart-switch" role="group" aria-label="Chart type">
                <button type="button" className={trackerChartType==="line"?"active":""} onClick={()=>setTrackerChartType("line")}>↗ Trend graph</button>
                <button type="button" className={trackerChartType==="bar"?"active":""} onClick={()=>setTrackerChartType("bar")}>▥ Bar chart</button>
                <button type="button" className={trackerChartType==="histogram"?"active":""} onClick={()=>setTrackerChartType("histogram")}>▤ Histogram</button>
              </div>
              {trackerChartType==="line"&&<div className="sp-tracker-chart-wrap"><svg className="sp-tracker-svg" viewBox="0 0 760 300" role="img" aria-label="Line graph showing SGPA across semesters">
                <defs><linearGradient id="spTrackerLineGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#38bdf8"/><stop offset="55%" stopColor="#818cf8"/><stop offset="100%" stopColor="#34d399"/></linearGradient><linearGradient id="spTrackerAreaGradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor="#60a5fa" stopOpacity=".28"/><stop offset="100%" stopColor="#60a5fa" stopOpacity="0"/></linearGradient><filter id="spTrackerLineGlow" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
                {[0,2,4,6,8,10].map(value=><g key={value}><line x1="54" x2="738" y1={254-value*22} y2={254-value*22} className="sp-tracker-gridline"/><text x="36" y={258-value*22} className="sp-tracker-axis-label">{value}</text></g>)}
                {trackerRows.length>1&&<polygon points={`${trackerRows.map((row,index)=>`${trackerRows.length===1?396:70+index*(650/(trackerRows.length-1))},${254-row.sgpa*22}`).join(" ")} 720,254 70,254`} className="sp-tracker-area"/>}
                <polyline points={trackerRows.map((row,index)=>`${trackerRows.length===1?396:70+index*(650/(trackerRows.length-1))},${254-row.sgpa*22}`).join(" ")} className="sp-tracker-line"/>
                {trackerRows.map((row,index)=><g key={row.id}><circle cx={trackerRows.length===1?396:70+index*(650/(trackerRows.length-1))} cy={254-row.sgpa*22} r="7" className={row.id===trackerPeak?.id?"sp-tracker-point is-peak":row.id===trackerLow?.id?"sp-tracker-point is-low":"sp-tracker-point"}/><text x={trackerRows.length===1?396:70+index*(650/(trackerRows.length-1))} y={Math.max(18,238-row.sgpa*22)} textAnchor="middle" className="sp-tracker-value">{row.sgpa.toFixed(3)}</text><text x={trackerRows.length===1?396:70+index*(650/(trackerRows.length-1))} y="282" textAnchor="middle" className="sp-tracker-axis-label">S{row.semester}</text></g>)}
              </svg><div className="sp-tracker-chart-caption"><span className="sp-tracker-legend"><i className="legend-trend"/> SGPA trend <i className="legend-peak"/> Personal best <i className="legend-low"/> Lowest</span><span>Scale <b>0.00–10.00</b></span></div></div>}
              {trackerChartType==="bar"&&<div className="sp-tracker-bars">{trackerRows.map(row=><div className="sp-tracker-bar-item" key={row.id}><div className="sp-tracker-bar-value">{row.sgpa.toFixed(3)}</div><div className="sp-tracker-bar-rail"><i style={{height:(row.sgpa*10)+"%"}}/></div><b>Sem {row.semester}</b><small>{row.credits} credits</small></div>)}</div>}
              {trackerChartType==="histogram"&&<div className="sp-tracker-histogram"><div className="sp-tracker-histogram-plot">{trackerHistogram.map(bin=><div className="sp-tracker-histogram-column" key={bin.label}><strong>{bin.count}</strong><i style={{height:(trackerRows.length?Math.max(bin.count?12:0,bin.count/trackerRows.length*100):0)+"%"}}/><span>{bin.label}</span></div>)}</div><p>Distribution of your saved semester scores across SGPA bands. Taller columns mean more semesters fall in that range.</p></div>}
              <div className="sp-tracker-chart-foot"><span>Every chart uses saved semester results only.</span><button type="button" onClick={()=>setTrackerChartType("line")}>Reset view ↗</button></div>
            </Card>
            <div className="sp-tracker-analysis-grid">
              <Card><div className="sp-tracker-section-label">01 / YOUR PERFORMANCE STORY</div><h2>What your results are telling you</h2><div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">↗</span><div><b>{trackerOverallDelta>0?"Long-term progress is positive":trackerOverallDelta<0?"Your latest score is below your starting point":"Your score is holding steady"}</b><p>{trackerRows.length>1?`From Semester ${trackerRows[0].semester} to Semester ${trackerRows[trackerRows.length-1].semester}, your SGPA ${trackerOverallDelta>0?"increased":trackerOverallDelta<0?"decreased":"remained unchanged"} by ${Math.abs(trackerOverallDelta).toFixed(2)} points.`:"Save another semester result to reveal your long-term direction."}</p></div></div>
                <div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">◎</span><div><b>{trackerConsistency<=0.35?"Very steady performance":trackerConsistency<=0.8?"Moderate semester-to-semester variation":"Noticeable score variation"}</b><p>Your standard deviation is {trackerConsistency.toFixed(2)}. {trackerConsistency<=0.35?"Your results are tightly grouped around your average.":trackerConsistency<=0.8?"Your results move around your average, but the pattern is still fairly controlled.":"Your semester scores vary considerably; compare the subjects and study routines in your stronger and weaker semesters."}</p></div></div>
                <div className="sp-tracker-insight"><span className="sp-tracker-insight-icon">✦</span><div><b>Strongest turning point</b><p>{trackerBestChange&&trackerBestChange.change>0?`Your biggest improvement was +${trackerBestChange.change.toFixed(2)} between Semester ${trackerBestChange.from} and ${trackerBestChange.to}.`:"No upward jump between consecutive saved semesters yet. A new result will update this insight."}</p></div></div>
              </Card>
              <Card><div className="sp-tracker-section-label">02 / PEAKS & DIPS</div><h2>Know your high and low points</h2>
                <div className="sp-tracker-extreme sp-tracker-peak"><span>PERSONAL PEAK</span><strong>{trackerPeak?.sgpa.toFixed(3)}</strong><b>Semester {trackerPeak?.semester}</b><p>{trackerPeak&&trackerAverage>0?`You scored ${(trackerPeak.sgpa-trackerAverage).toFixed(2)} points above your overall average.`:"Your best recorded semester."}</p></div>
                <div className="sp-tracker-extreme sp-tracker-dip"><span>LOWEST POINT</span><strong>{trackerLow?.sgpa.toFixed(3)}</strong><b>Semester {trackerLow?.semester}</b><p>{trackerLow?`${(trackerAverage-trackerLow.sgpa).toFixed(2)} points below your overall average. Review what changed in this semester.`:"Your lowest recorded semester."}</p></div>
                {trackerWorstChange&&trackerWorstChange.change<0&&<div className="sp-tracker-drop-note">Largest semester dip: <b>{trackerWorstChange.change.toFixed(2)}</b> points from Sem {trackerWorstChange.from} to Sem {trackerWorstChange.to}.</div>}
              </Card>
            </div>
            <Card><div className="sp-card-head"><div><span>03 / SUBJECT-LEVEL INTELLIGENCE</span><h2>Which subjects helped or hurt your SGPA?</h2><p className="sp-tracker-subject-intro">Choose a semester to see how each subject's grade point and credit weight moved its SGPA up or down.</p></div><label className="sp-tracker-semester-select">ANALYSE SEMESTER<select value={String(trackerSubjectSemester)} onChange={event=>setTrackerSelectedSemester(Number(event.target.value))}>{trackerRows.map(row=><option key={row.semester} value={row.semester}>Semester {row.semester}</option>)}</select></label></div>
              {trackerSubjectRows.length?<>
                <div className="sp-tracker-subject-summary"><div><span>SEMESTER SGPA</span><strong>{trackerSubjectResult?.sgpa.toFixed(3)??"—"}</strong></div><div><span>SUBJECTS ANALYSED</span><strong>{trackerSubjectRows.length}</strong></div><div><span>HELPING</span><strong className="is-positive">{trackerHelpingSubjects.length}</strong></div><div><span>PULLING DOWN</span><strong className="is-negative">{trackerDamagingSubjects.length}</strong></div></div>
                <div className="sp-tracker-inference"><b>Gradly's inference</b><p>{trackerSubjectInference}</p>{trackerSubjectComputedSgpa!==null&&trackerSubjectResult&&Math.abs(trackerSubjectComputedSgpa-trackerSubjectResult.sgpa)>0.02&&<small>Note: the weighted SGPA recomputed from the listed subjects is {trackerSubjectComputedSgpa.toFixed(3)}, while the saved SGPA is {trackerSubjectResult.sgpa.toFixed(3)}. Small differences can come from rounding or record data.</small>}</div>
                <div className="sp-tracker-subject-columns">
                  <section className="sp-tracker-subject-group"><div className="sp-tracker-subject-group-head"><span className="sp-tracker-subject-mark helping">↑</span><div><b>Helping your SGPA</b><small>Above the semester SGPA benchmark</small></div><strong>{trackerHelpingSubjects.length}</strong></div>
                    {trackerHelpingSubjects.length?trackerHelpingSubjects.map(subject=><div className="sp-tracker-subject-row helping" key={subject.id}><div className="sp-tracker-subject-name"><b>{subject.name}</b><small>{subject.courseCode||subject.courseType||"Course"} · {subject.credits} credits</small></div><span className="sp-tracker-grade">{subject.grade}</span><span className="sp-tracker-subject-impact">+{subject.impact.toFixed(3)}<small>SGPA impact</small></span></div>):<p className="sp-tracker-subject-empty">No subject scored above the semester SGPA.</p>}
                  </section>
                  <section className="sp-tracker-subject-group"><div className="sp-tracker-subject-group-head"><span className="sp-tracker-subject-mark damaging">↓</span><div><b>Pulling your SGPA down</b><small>Below the semester SGPA benchmark</small></div><strong>{trackerDamagingSubjects.length}</strong></div>
                    {trackerDamagingSubjects.length?trackerDamagingSubjects.map(subject=><div className="sp-tracker-subject-row damaging" key={subject.id}><div className="sp-tracker-subject-name"><b>{subject.name}</b><small>{subject.courseCode||subject.courseType||"Course"} · {subject.credits} credits</small></div><span className="sp-tracker-grade">{subject.grade}</span><span className="sp-tracker-subject-impact">{subject.impact.toFixed(3)}<small>SGPA impact</small></span></div>):<p className="sp-tracker-subject-empty">No subject scored below the semester SGPA.</p>}
                  </section>
                </div>
                {trackerNeutralSubjects.length>0&&<div className="sp-tracker-neutral"><b>At the semester benchmark</b><span>{trackerNeutralSubjects.map(subject=>subject.name).join(" · ")}</span></div>}
                <div className="sp-tracker-subject-method">How impact is calculated: <b>(subject grade point − semester SGPA) × subject credits ÷ total semester credits.</b> Positive values lift the weighted average; negative values reduce it. This is a mathematical contribution, not proof that a subject caused a change in your performance.</div>
              </>:<div className="sp-tracker-subject-empty sp-tracker-subject-empty-large"><h3>Subject grades aren't available for this semester</h3><p>Gradly needs saved subject names, credits and grades to calculate which courses helped or pulled down your SGPA. Open the SGPA calculator and save the semester's subject grades to enable this breakdown.</p><button className="sp-secondary" onClick={()=>{setSelectedSemester(trackerSubjectSemester);setSection("sgpa");setNotice("");}}>Review semester grades →</button></div>}
            </Card>
            <Card><div className="sp-card-head"><div><span>SEMESTER-BY-SEMESTER REVIEW</span><h2>Your academic performance breakdown</h2></div><b>{trackerRows.length} records</b></div>
              <div className="sp-tracker-table-wrap"><table className="sp-tracker-table"><thead><tr><th>SEMESTER</th><th>SGPA</th><th>VS YOUR AVG.</th><th>CHANGE</th><th>CREDITS</th><th>CGPA</th><th>PERFORMANCE</th></tr></thead><tbody>{trackerRows.map((row,index)=>{const previous=trackerRows[index-1];const difference=row.sgpa-trackerAverage;const change=previous?row.sgpa-previous.sgpa:null;return <tr key={row.id}><td><b>Semester {row.semester}</b>{row===trackerPeak&&<small className="sp-tracker-tag">PERSONAL BEST</small>}{row===trackerLow&&trackerPeak?.id!==row.id&&<small className="sp-tracker-tag">NEEDS REVIEW</small>}</td><td><strong>{row.sgpa.toFixed(3)}</strong></td><td className={difference>=0?"is-positive":"is-negative"}>{difference>=0?"+":""}{difference.toFixed(2)}</td><td className={change===null?"":change>=0?"is-positive":"is-negative"}>{change===null?"First record":`${change>=0?"+":""}${change.toFixed(2)}`}</td><td>{row.credits}</td><td>{getCgpaThroughSemester(row.semester)?.toFixed(3)??"—"}</td><td><span className="sp-tracker-performance-pill">{row.sgpa>=8.5?"Excellent":row.sgpa>=7?"Strong":row.sgpa>=5?"Developing":"Needs focus"}</span></td></tr>})}</tbody></table></div>
            </Card>
            <Card><div className="sp-card-head"><div><span>YOUR NEXT MOVE</span><h2>Turn insights into action</h2></div></div><div className="sp-tracker-actions"><div><b>{trackerDelta<0?"Recover your recent dip":trackerDelta>0?"Build on your momentum":"Set your next benchmark"}</b><p>{trackerDelta<0?"Compare the subjects, attendance and preparation pattern from your latest semester with your stronger semesters.":trackerDelta>0?"Identify what worked in your latest semester and repeat those study habits in the next one.":"Use your personal average as a baseline and set a realistic improvement target."}</p></div><button className="sp-primary" onClick={()=>navigate("sgpaWhatIf")}>Open what-if analysis →</button><button className="sp-secondary" onClick={()=>navigate("sgpa")}>Update semester grades</button></div></Card>
          </>:<Card><div className="sp-empty"><span>▥</span><h3>Your academic story starts here</h3><p>Save your first semester SGPA to unlock trend graphs, score distributions, personal bests, semester dips and detailed performance insights.</p><button className="sp-primary" onClick={()=>navigate("sgpa")}>Add first result →</button></div></Card>}
          <Card><div className="sp-card-head"><div><span>PERFORMANCE LOG</span><h2>Saved semester records</h2></div></div>{trackerRows.map(r=><div className="sp-history-row sp-semester-history-row" key={r.id}><b>Semester {r.semester}</b><span>{r.credits} credits</span><strong>{r.sgpa.toFixed(3)} SGPA</strong><strong>{getCgpaThroughSemester(r.semester)?.toFixed(3)??"—"} CGPA</strong><small>{new Date(r.savedAt).toLocaleDateString()}</small>{!isGuest&&<><button type="button" className="sp-download-result" onClick={()=>{setSelectedSemester(r.semester);setSection("sgpa");setNotice("");}}>Edit grades</button><button type="button" className="sp-download-result" onClick={()=>downloadSemesterReport(r)}>Download PDF</button></>}</div>)}</Card></>}
        {section==="credits"&&isNepSchemeLabel(profile.scheme)&&<div className="sp-credit-experience sp-nep-credit-experience">
          <SectionTitle kicker="YOUR DEGREE · NEP PROGRESS" title="Credit analyser" copy="Your degree journey, made visible. Track overall completion, programme distribution and every category milestone."/>
          {nepCreditProgress?<><div className="sp-credit-hero sp-nep-credit-hero"><div className="sp-credit-hero-top"><div><span className="sp-credit-eyebrow">GECA NEP · {nepCreditProgress.path.toUpperCase()} JOURNEY</span><h2>{nepCreditProgress.degreePercent>=100?"Degree credit milestone reached!":"Every credit moves you forward."}</h2><p>Passed and saved subjects count towards your earned-credit progress. Keep collecting milestones.</p></div><button type="button" className="sp-credit-sound" aria-pressed={plannerSoundEnabled} onClick={()=>setPlannerSoundEnabled(value=>!value)}>{plannerSoundEnabled?"♫ Sound on":"♪ Sound off"}</button></div>
            <div className="sp-credit-progress-layout"><div className="sp-credit-ring" style={{background:"conic-gradient(#19b99a 0deg,#19b99a "+(nepCreditProgress.degreePercent*3.6)+"deg,#ffffff2c "+(nepCreditProgress.degreePercent*3.6)+"deg,#ffffff2c 360deg)"}}><div><strong>{nepCreditProgress.degreePercent.toFixed(1)}<small>%</small></strong><span>DEGREE DONE</span></div></div>
              <div className="sp-credit-hero-stats"><div className="sp-credit-stat sp-credit-stat-earned"><span>✦ DEGREE CREDITS EARNED</span><strong>{nepCreditProgress.degreeEarned.toFixed(1)} <small>/ {nepCreditProgress.degreeMinimum}</small></strong><p>{nepCreditProgress.degreePercent.toFixed(1)}% of the minimum degree-credit requirement</p></div><div className="sp-credit-stat sp-credit-stat-left"><span>◷ CREDITS TO DEGREE MINIMUM</span><strong>{nepCreditProgress.degreeRemaining.toFixed(1)}</strong><p>{nepCreditProgress.structurePercent.toFixed(1)}% of the category-wise programme structure completed</p></div></div></div>
            <div className="sp-credit-hero-footer"><span>{nepCreditProgress.categories.filter(item=>item.status==="Met").length} / {nepCreditProgress.categories.length} category milestones completed</span><span>{nepCreditProgress.earned.toFixed(1)} / {nepCreditProgress.structureTotal} structured credits earned</span></div></div>
            <div className="sp-nep-dual-progress"><div><span>DEGREE CREDIT REQUIREMENT</span><strong>{nepCreditProgress.degreeEarned.toFixed(1)} / {nepCreditProgress.degreeMinimum} cr</strong><i><b style={{width:nepCreditProgress.degreePercent+"%"}}/></i><small>{nepCreditProgress.degreePercent.toFixed(1)}% complete · {nepCreditProgress.degreeRemaining.toFixed(1)} credits remaining</small></div><div><span>CURRICULUM CATEGORY STRUCTURE</span><strong>{nepCreditProgress.earned.toFixed(1)} / {nepCreditProgress.structureTotal} cr</strong><i><b style={{width:nepCreditProgress.structurePercent+"%"}}/></i><small>{nepCreditProgress.structurePercent.toFixed(1)}% complete · category allocation only</small></div></div>
            <div className="sp-credit-section-heading"><div><span>PROGRAMME CREDIT DISTRIBUTION</span><h2>Your progress, across every learning area</h2></div><span>{nepCreditProgress.path.toUpperCase()} · {nepCreditProgress.categories.length} CATEGORIES</span></div>
            <div className="sp-nep-credit-groups">{nepCreditProgress.groups.map(group=><div className="sp-nep-credit-group" key={group.id}><span>{group.label}</span><strong>{group.earned.toFixed(1)} <small>/ {group.required} cr</small></strong><i><b style={{width:group.percent+"%"}}/></i><small>{group.percent.toFixed(1)}% complete</small></div>)}</div>
            <div className="sp-credit-section-heading"><div><span>INDIVIDUAL CATEGORY MILESTONES</span><h2>Tap a category to see your subjects</h2></div><span>MILESTONE TRACKER</span></div>
            <div className="sp-credit-category-list">{nepCreditProgress.categories.map((item,index)=><details className={"sp-credit-category sp-credit-category-"+item.category.toLowerCase()} key={item.category}><summary onClick={handlePlannerClick}><div className="sp-credit-category-top"><div className="sp-credit-category-title"><span className="sp-credit-category-index">{String(index+1).padStart(2,"0")}</span><div><strong>{item.label}</strong><small>{item.status==="Met"?"🏆 Milestone achieved":item.earned>0?"Keep going — your progress is building":"Your next milestone is waiting"}</small></div></div><div className="sp-credit-category-numbers"><strong>{item.earned.toFixed(1)} <small>/ {item.required}</small></strong><span>{item.percent.toFixed(1)}% achieved</span></div></div><div className="sp-credit-category-track"><i style={{width:item.percent+"%"}}/></div><div className="sp-credit-category-footer"><span className="sp-credit-status">{item.status==="Met"?"✓ Requirement met":item.remaining.toFixed(1)+" credits left"}</span><span>{item.remaining.toFixed(1)} remaining</span></div></summary><div className="sp-credit-subjects">{item.subjects.length?item.subjects.map((subject,index)=><div className="sp-credit-subject" key={subject.courseCode||subject.id+"-"+index}><span><b>{subject.courseCode||"—"}</b> · {subject.name}</span><strong>{Number(subject.credits)} cr</strong></div>):<p className="sp-muted">No passed subjects have been recorded in this category yet.</p>}</div></details>)}</div>
            <div className="sp-credit-footnote"><span>ⓘ</span><p>Only passed, saved subjects count as earned credits. GECA NEP A3.1 defines a category-wise programme structure of {nepCreditProgress.structureTotal} credits ({nepCreditProgress.path}); A4.1.1 separately sets the institute-level degree minimum at {nepCreditProgress.degreeMinimum} credits. The additional 6 credits are not assigned to an A3.1 category. {nepCreditProgress.unmappedEarned>0?nepCreditProgress.unmappedEarned.toFixed(1)+" passed credits are not yet mapped to a listed category; they are included in the degree-minimum total but not in category distribution.":""}</p></div>
          </>:<Card><div className="sp-empty compact"><span>▤</span><h3>Your NEP progress is ready to begin</h3><p>Save passed semester results to see your degree percentage, credit distribution and category milestones here.</p></div></Card>}</div>}
        \n        {section==="credits"&&!isNepSchemeLabel(profile.scheme)&&<div className="sp-credit-experience" onClick={handlePlannerClick}><SectionTitle kicker="YOUR DEGREE · YOUR PROGRESS" title="Credit analyser" copy={degreeCreditProgress?"Every credit counts. Track your degree journey, category by category.":"The detailed credit analyser is available for the New CBCS scheme."}/>{degreeCreditProgress?<><div className="sp-credit-hero"><div className="sp-credit-hero-top"><div><span className="sp-credit-eyebrow">NEW CBCS · {degreeCreditProgress.path.toUpperCase()} TRACK</span><h2>Your degree, in progress.</h2><p>You’re building towards your graduation milestone. Keep the momentum going.</p></div><button type="button" className="sp-credit-sound" aria-pressed={plannerSoundEnabled} onClick={()=>setPlannerSoundEnabled(value=>!value)}>{plannerSoundEnabled?"♫ Sound on":"♪ Sound off"}</button></div><div className="sp-credit-progress-layout"><div className="sp-credit-ring" style={{background:"conic-gradient(#19b99a 0deg,#19b99a "+(degreeCreditProgress.percent*3.6)+"deg,#ffffff2c "+(degreeCreditProgress.percent*3.6)+"deg,#ffffff2c 360deg)"}}><div><strong>{degreeCreditProgress.percent.toFixed(1)}<small>%</small></strong><span>ACHIEVED</span></div></div><div className="sp-credit-hero-stats"><div className="sp-credit-stat sp-credit-stat-earned"><span>✦ CREDITS ACHIEVED</span><strong>{degreeCreditProgress.earned.toFixed(1)} <small>/ {degreeCreditProgress.required}</small></strong><p>{degreeCreditProgress.percent.toFixed(1)}% of your degree requirement completed</p></div><div className="sp-credit-stat sp-credit-stat-left"><span>◷ CREDITS LEFT</span><strong>{degreeCreditProgress.remaining.toFixed(1)}</strong><p>{(100-degreeCreditProgress.percent).toFixed(1)}% remaining to reach your target</p></div></div></div><div className="sp-credit-hero-footer"><span>{degreeCreditProgress.categories.filter(item=>item.status==="Met").length} / {degreeCreditProgress.categories.length} categories completed</span><span>{degreeCreditProgress.remaining.toFixed(1)} credits to graduation</span></div></div><div className="sp-credit-section-heading"><div><span>YOUR CREDIT BREAKDOWN</span><h2>Every category. Every milestone.</h2></div><span>{degreeCreditProgress.categories.length} CATEGORIES</span></div><div className="sp-credit-category-list">{degreeCreditProgress.categories.map((item,index)=><details className={"sp-credit-category sp-credit-category-"+item.category.toLowerCase()} key={item.category}><summary><div className="sp-credit-category-top"><div className="sp-credit-category-title"><span className="sp-credit-category-index">{String(index+1).padStart(2,"0")}</span><div><strong>{item.label}</strong><small>{item.status==="Met"?"Requirement achieved":item.earned>0?"Keep going — you're making progress":"Your next milestone"}</small></div></div><div className="sp-credit-category-numbers"><strong>{item.earned.toFixed(1)} <small>/ {item.required}</small></strong><span>{item.percent.toFixed(1)}% achieved</span></div></div><div className="sp-credit-category-track"><i style={{width:item.percent+"%"}}/></div><div className="sp-credit-category-footer"><span className="sp-credit-status">{item.status==="Met"?"✓ Requirement met":item.remaining.toFixed(1)+" credits left"}</span><span>{item.remaining.toFixed(1)} remaining</span></div></summary><div className="sp-credit-subjects">{item.subjects.length?item.subjects.map((subject,index)=><div className="sp-credit-subject" key={subject.courseCode||subject.id+"-"+index}><span><b>{subject.courseCode||"—"}</b> · {subject.name}</span><strong>{Number(subject.credits)} cr</strong></div>):<p className="sp-muted">No passed subjects have been recorded in this category yet.</p>}</div></details>)}</div><div className="sp-credit-footnote"><span>ⓘ</span><p>Only passed, saved subjects count towards degree completion. UHV credits remain included in SGPA/CGPA calculations but are excluded from this degree-credit total. Environmental Studies and Induction Training are non-credit mandatory requirements.</p></div></>:<Card><div className="sp-empty compact"><span>▤</span><h3>New CBCS credit breakdown</h3><p>Select a profile configured with the New CBCS scheme to view the Regular (160-credit) or DSE (121-credit) structure. Other schemes are left unchanged.</p></div></Card>}</div>}
        {section==="community"&&<><SectionTitle kicker="LEARN TOGETHER" title="Community group chat" copy="A shared study space for classmates to exchange questions and learning material."/><div className="sp-two-col"><Card><div className="sp-card-head"><div><span>STUDENT DISCUSSION</span><h2>Group conversation</h2></div><b>Preview</b></div><div className="sp-chat-list">{messages.map(m=><div className={"sp-chat-message "+(m.mine?"mine":"")} key={m.id}><div><b>{m.author}</b><small>{m.time}</small></div><p>{m.body}</p>{m.mine&&<div className="sp-message-actions"><button onClick={()=>{setEditingId(m.id);setMessage(m.body);}}>Edit</button><button onClick={()=>setMessages(cur=>cur.filter(x=>x.id!==m.id))}>Delete</button></div>}</div>)}</div><form className="sp-chat-compose" onSubmit={submitMessage}><input value={message} onChange={e=>setMessage(e.target.value)} placeholder={editingId?"Edit your message…":"Write a message…"}/><button className="sp-primary">{editingId?"Save":"Send"} →</button></form><small className="sp-muted">Frontend preview: messages are currently local to this browser, not shared with other students.</small></Card><Card><div className="sp-card-head"><div><span>STUDY MATERIAL</span><h2>Notes library</h2></div></div><button className="sp-upload" onClick={()=>fileRef.current?.click()}>＋ Upload notes or documents</button><input ref={fileRef} type="file" hidden multiple onChange={e=>setNotes(cur=>[...cur,...Array.from(e.target.files||[]).map(f=>({name:f.name,size:(f.size/1024).toFixed(0)+" KB",file:f}))])}/>{notes.length?notes.map((n,i)=><div className="sp-note-row" key={i}><span>▤</span><div><b>{n.name}</b><small>{n.size}</small></div><button onClick={()=>setNotes(cur=>cur.filter((_,j)=>i!==j))}>Remove</button></div>):<div className="sp-empty compact"><span>▤</span><p>Your uploaded files will appear here in this preview.</p></div>}<small className="sp-muted">Cloud sharing and downloads will activate with the notes-storage API.</small></Card></div></>}
        {section==="events"&&<><SectionTitle kicker="COMMUNITY" title="Upcoming events & holidays" copy="A shared calendar for academic events, campus activities and holidays."/><Card><div className="sp-card-head"><div><span>EVENT CALENDAR</span><h2>What's coming up</h2></div><b>Campus feed</b></div><div className="sp-empty"><span>✦</span><h3>Campus calendar is ready for connection</h3><p>Upcoming events and official holiday lists will appear here once an institution calendar feed is connected. No dates are invented in this preview.</p></div></Card></>}

{section==="assistant"&&<><SectionTitle kicker="YOUR ACADEMIC COMPANION" title="AI chatbot" copy="Ask questions about study planning, concepts and your academic journey."/><Card className="sp-ai-card"><div className="sp-ai-head"><span>✳</span><div><b>Gradly AI</b><small>Academic assistant · preview</small></div><i/></div><div className="sp-ai-thread">{aiMessages.map((m,i)=><div className={"sp-ai-bubble "+m.role} key={i}>{m.text}</div>)}</div><form className="sp-chat-compose" onSubmit={submitAi}><input value={aiInput} onChange={e=>setAiInput(e.target.value)} placeholder="Ask an academic question…"/><button className="sp-primary">Send →</button></form><p className="sp-muted">This interface is a frontend preview. Institution-specific answers require approved college documents, a retrieval system and a connected AI service. Do not rely on this preview for official rules.</p></Card></>}
        {section==="aiStudyPlanner"&&<><SectionTitle kicker="AI ASSISTANT" title="AI study planner" copy="Create a study routine around your subjects, deadlines and available time."/><Card><div className="sp-card-head"><div><span>STUDY PLAN SETUP</span><h2>Build your weekly study plan</h2></div></div><div className="sp-inline-form"><label>Daily study time<input type="number" min="1" max="16" defaultValue="3"/></label><label>Priority subject<input placeholder="e.g. Engineering Mathematics"/></label><label>Target date<input type="date"/></label></div><div className="sp-empty compact"><span>✳</span><p>Connect the AI planner service to generate and adapt a personalised schedule. This screen is the setup interface; it will not pretend a plan was generated.</p></div></Card></>}

{section==="academicManagement"&&<><SectionTitle kicker="ACADEMICS" title="Academic management" copy="Manage the academic records connected to your student profile."/><Card><div className="sp-card-head"><div><span>ACADEMIC RECORD</span><h2>Institution and programme</h2></div></div><div className="sp-profile-grid"><div><span>Institution</span><b>{profile.institutionName||"Not selected"}</b></div><div><span>Programme</span><b>{profile.programName||"Not configured"}</b></div><div><span>Branch</span><b>{profile.branchName||"Not configured"}</b></div><div><span>Current semester</span><b>{profile.semester||"Not configured"}</b></div><div><span>Admission mode</span><b>{profile.admissionMode||"Not configured"}</b></div><div><span>Scheme</span><b>{profile.scheme||"Not configured"}</b></div></div><div className="sp-actions"><button className="sp-primary" onClick={()=>navigate("profile")}>View academic profile →</button></div></Card></>}

{section==="settings"&&<><SectionTitle kicker="YOUR WORKSPACE" title="Personalise Gradly" copy="Make your academic workspace comfortable, clear and easy to use."/><Card className="sp-preference-card"><div className="sp-card-head"><div><span>DISPLAY EXPERIENCE</span><h2>Choose your appearance</h2></div></div><div className="sp-theme-choices">{[{id:"light",icon:"☀",label:"Light",copy:"Bright and focused"},{id:"dark",icon:"☾",label:"Dark",copy:"Easy on the eyes"},{id:"system",icon:"◐",label:"Device",copy:"Follow your device"}].map(option=><button type="button" key={option.id} className={themeMode===option.id?"selected":""} onClick={()=>{setThemeMode(option.id as "light"|"dark"|"system");updateSetting("gradly_theme",option.id);}}><span>{option.icon}</span><strong>{option.label}</strong><small>{option.copy}</small>{themeMode===option.id&&<b>✓ Selected</b>}</button>)}</div></Card><Card className="sp-preference-card"><div className="sp-card-head"><div><span>READABILITY</span><h2>Typography</h2></div></div><div className="sp-inline-form"><label>Font family<select value={fontFamily} onChange={e=>{setFontFamily(e.target.value);updateSetting("gradly_font_family",e.target.value);}}><option>DM Sans</option><option>Manrope</option><option>Inter</option><option>Arial</option><option>Georgia</option><option>Verdana</option></select></label><label>Text size · {textSize}px<input type="range" min="12" max="20" value={textSize} onChange={e=>{setTextSize(Number(e.target.value));updateSetting("gradly_text_size",e.target.value);}}/></label></div><div className="sp-type-preview" style={{fontFamily,fontSize:textSize+"px"}}>The quick brown fox jumps over the lazy dog. <strong>Academic progress, made clearer.</strong></div><p className="sp-muted">Your appearance and typography preferences are saved in this browser.</p></Card></>}

{section==="profile"&&<><SectionTitle kicker="YOUR DETAILS" title="Academic profile" copy="Review and update your institution and academic identity."/><Card><div className="sp-card-head"><div><span>STUDENT IDENTITY</span><h2>{user?.displayName||"Student"}</h2></div><span className="sp-status"><i/> {isTester ? "Tester session" : "Google verified"}</span></div><div className="sp-profile-grid"><div><span>Email</span><b>{user?.email||"—"}</b></div><div><span>Institution</span><b>{profile.institutionName||"Not selected"}</b></div><div><span>Programme</span><b>{profile.programName||"—"}</b></div><div><span>Branch</span><b>{profile.branchName||"—"}</b></div><div><span>Semester</span><b>{profile.semester||"—"}</b></div><div><span>Enrollment</span><b>{profile.enrollment||"—"}</b></div><div><span>Admission mode</span><b>{profile.admissionMode||"—"}</b></div><div><span>Scheme</span><b>{profile.scheme||"—"}</b></div></div><div className="sp-actions"><p className="sp-muted">This profile is a read-only preview generated for the tester session. Changes to real student records are disabled.</p></div>
{!isGuest && !isTester && [0,6].includes(new Date().getMonth()) && Number(profile.semester) > 0 && <div className="sp-actions" style={{marginTop:14,alignItems:"end"}}><label className="sp-muted">Promote to next semester<select value={nextSemester} onChange={event=>setNextSemester(event.target.value)}><option value="">Select semester</option><option value={String(Number(profile.semester)+1)}>Semester {Number(profile.semester)+1}</option></select></label><button className="sp-secondary" type="button" onClick={()=>void promoteSemester()} disabled={semesterPromotion || !nextSemester}>{semesterPromotion?"Updating…":"Update semester"}</button></div>}</Card>{!isTester && <><Card className="sp-preference-card"><div className="sp-card-head"><div><span>ACCOUNT CONTROL</span><h2>Delete Gradly account</h2></div></div><p className="sp-muted">This closes your Gradly student account and deletes your saved academic profile and semester records. Signing in again starts a new academic setup. Minimal account and audit history may remain for security and administrator review.</p><div className="sp-actions"><button className="sp-secondary" type="button" onClick={() => void deleteStudentAccount()} disabled={deletingAccount || isGuest || isTester}>{deletingAccount ? "Deleting account…" : "Delete my Gradly account"}</button></div>{notice && <p className="sp-muted" role="alert">{notice}</p>}</Card><Card><div className="sp-card-head"><div><span>SUPPORT</span><h2>Contact the developer</h2></div></div><p className="sp-muted">Report an issue, suggest a feature or share feedback about Gradly.</p><a className="sp-primary sp-link" href="https://github.com/jugal4096/gradly/issues" target="_blank" rel="noreferrer">Contact developer ↗</a></Card></>}</>}
      </div>
      <footer className="sp-footer"><span>© {new Date().getFullYear()} Gradly</span><span>CALCULATE · UNDERSTAND · PLAN</span><span>Built for your next chapter ✦</span></footer>
    </main>

    {gradeReminderOpen&&section==="sgpa"&&<div className="sp-modal-backdrop top"><section className="sp-modal sp-request-modal"><div className="sp-modal-head"><div><span className="sp-kicker">A QUICK CHECK BEFORE YOU START</span><h2>Enter your grades carefully</h2><p>Even one incorrect grade or credit value can change your SGPA. Before continuing, verify each subject, its credits and the grade you select. Your result will recalculate automatically whenever you make a change.</p></div><button type="button" aria-label="Close grade reminder" onClick={()=>setGradeReminderOpen(false)}>×</button></div><div className="sp-actions"><button className="sp-primary" type="button" onClick={()=>setGradeReminderOpen(false)}>I’ve checked — continue →</button></div></section></div>}

    {reExamOutcome&&<div className="sp-modal-backdrop top"><section className="sp-modal sp-request-modal" role="dialog" aria-modal="true"><div className="sp-modal-head"><div><span className="sp-kicker">{reExamOutcome.success?"GRADLY · RESULT UPDATED":"GRADLY · RE-EXAMINATION"}</span><h2>{reExamOutcome.title}</h2><p>{reExamOutcome.message}</p></div><button type="button" aria-label="Close re-examination result" onClick={()=>setReExamOutcome(null)}>×</button></div><div className="sp-actions"><button className="sp-primary" type="button" onClick={()=>setReExamOutcome(null)}>Done</button></div></section></div>}
    {loginGate&&<div className="sp-modal-backdrop top"><section className="sp-modal sp-request-modal"><div className="sp-modal-head"><div><span className="sp-kicker">GRADLY ACCOUNT</span><h2>Unlock your student workspace</h2><p>This feature is available to signed-in students. Your guest calculations remain on this device.</p></div><button onClick={()=>setLoginGate(false)}>×</button></div><div className="sp-actions"><button className="sp-primary" onClick={()=>void loginWithGoogle()}>Continue with Google →</button><button className="sp-secondary" onClick={()=>setLoginGate(false)}>Maybe later</button></div></section></div>}

  </div>;
}
