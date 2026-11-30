import { EngineeringDomainType } from "@/types";

const ECE_VLSI_KEYWORDS = [
  "vlsi",
  "semiconductor",
  "chip design",
  "embedded",
  "fpga",
  "rtl",
  "verilog",
  "systemverilog",
  "digital electronics",
  "analog",
  "mixed signal",
  "signal processing",
  "telecommunication",
  "iot",
  "robotics",
  "ece",
  "hardware",
  "pcb",
  "microcontroller",
];

const RESEARCH_KEYWORDS = [
  "research",
  "fellowship",
  "srfp",
  "scientist",
  "laboratory",
  "lab ",
  "phd",
  "iisc",
  "iit",
  "isro",
  "drdo",
  "csir",
];

const CSE_SOFTWARE_KEYWORDS = [
  "software",
  "web development",
  "full stack",
  "frontend",
  "backend",
  "react",
  "typescript",
  "python",
  "artificial intelligence",
  "machine learning",
  "data science",
  "cybersecurity",
  "cloud",
  "mobile",
  "android",
  "ios",
  "devops",
];

const MECHANICAL_KEYWORDS = ["mechanical", "mechatronics", "thermodynamics", "solidworks", "ansys", "catia", "automobile", "manufacturing", "production", "cad"];
const CIVIL_KEYWORDS = ["civil", "structural", "construction", "geotechnical", "surveying", "staad", "revit", "highway"];
const ELECTRICAL_KEYWORDS = ["electrical", "power systems", "plc", "scada", "substation", "high voltage"];
const CHEMICAL_KEYWORDS = ["chemical", "process engineering", "petrochemical", "polymer"];
const AEROSPACE_KEYWORDS = ["aerospace", "aeronautical", "avionics", "propulsion", "uav"];
const METALLURGY_KEYWORDS = ["metallurgy", "metallurgical", "materials engineering", "steel"];
const BIOTECH_KEYWORDS = ["biotech", "biotechnology", "biomedical", "bioinformatics"];

export function classifyEngineeringDomain(
  text: string,
  isResearchSource = false
): EngineeringDomainType {
  const lower = text.toLowerCase();
  if (ECE_VLSI_KEYWORDS.some((k) => lower.includes(k))) return "ece_vlsi";
  if (isResearchSource || RESEARCH_KEYWORDS.some((k) => lower.includes(k))) {
    return "research";
  }
  if (CSE_SOFTWARE_KEYWORDS.some((k) => lower.includes(k))) return "cse_software";
  if (MECHANICAL_KEYWORDS.some((k) => lower.includes(k))) return "mechanical";
  if (CIVIL_KEYWORDS.some((k) => lower.includes(k))) return "civil";
  if (ELECTRICAL_KEYWORDS.some((k) => lower.includes(k))) return "electrical";
  if (CHEMICAL_KEYWORDS.some((k) => lower.includes(k))) return "chemical";
  if (AEROSPACE_KEYWORDS.some((k) => lower.includes(k))) return "aerospace";
  if (METALLURGY_KEYWORDS.some((k) => lower.includes(k))) return "metallurgy";
  if (BIOTECH_KEYWORDS.some((k) => lower.includes(k))) return "biotech";
  return "other";
}
