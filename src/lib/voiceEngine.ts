import { Language, StudentProfile, VoiceMessage } from "@/types";
import { COURSE_OPTIONS, INCOME_OPTIONS, STATE_OPTIONS, YEAR_OPTIONS, SCHOLARSHIPS, evaluateEligibility } from "./scholarships";
import { DEMO_OPPORTUNITIES } from "./opportunities/sources";
import { OFFICIAL_INDIAN_INTERNSHIP_SOURCES } from "./opportunities/providers/indianOfficialSources";
import { OFFICIAL_INDIAN_JOB_SOURCES } from "./opportunities/providers/indianOfficialJobs";
import { OFFICIAL_COMPETITION_DIRECTORIES } from "./opportunities/competitions/providers/officialDirectories";
import { matchCompetition } from "./opportunities/competitions/matcher";
import { matchOpportunity } from "./opportunities/matcher";
import { NATIONAL_OFFICIAL_SCHOLARSHIPS } from "./scholarships/providers/national";
import { WEST_BENGAL_SCHOLARSHIPS } from "./scholarships/providers/westBengal";
import { CORPORATE_SCHOLARSHIPS } from "./scholarships/providers/corporate";
import { matchNormalizedScholarship } from "./scholarships/matcher";

// Type declarations for browser Web Speech API
interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string; confidence: number };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

export function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

let activeSpeechSession = 0;
let activeWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

function clearWatchdogTimer(): void {
  if (activeWatchdogTimer) {
    clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
}

function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  if (!voicesListenerAttached && typeof window.speechSynthesis.addEventListener === "function") {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      const updated = window.speechSynthesis.getVoices();
      if (updated.length > 0) {
        cachedVoices = updated;
      }
    });
  }
  return cachedVoices.length > 0 ? cachedVoices : voices;
}

export function selectVoiceForLang(
  voices: SpeechSynthesisVoice[],
  lang: Language
): SpeechSynthesisVoice | undefined {
  const code = lang === "hi" ? "hi-IN" : lang === "bn" ? "bn-IN" : "en-IN";
  const exactMatches = voices.filter((v) => v.lang.toLowerCase() === code.toLowerCase());
  if (exactMatches.length > 0) {
    return exactMatches.find((v) => v.localService) || exactMatches[0];
  }
  const prefixMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  if (prefixMatches.length > 0) {
    return prefixMatches.find((v) => v.localService) || prefixMatches[0];
  }
  return undefined;
}

export function prepareTextForSpeech(text: string, lang: Language): string {
  const rupeeWord = lang === "hi" ? "रुपये " : lang === "bn" ? "টাকা " : "rupees ";
  const lakhWord = lang === "hi" ? " लाख" : lang === "bn" ? " লক্ষ" : " lakh";

  return text
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/•/g, ", ")
    .replace(/→/g, " ")
    .replace(/₹\s*/g, rupeeWord)
    .replace(/(\d+(?:\.\d+)?)\s*L\b/gi, `$1${lakhWord}`)
    .replace(/\b([BM])\.([A-Za-z]+)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitIntoSpeechChunks(text: string, maxLen = 160): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let buffer = "";

  const pushWrapped = (segment: string) => {
    const words = segment.split(/\s+/);
    let line = "";
    for (const word of words) {
      if (!line) {
        line = word;
      } else if (`${line} ${word}`.length <= maxLen) {
        line = `${line} ${word}`;
      } else {
        chunks.push(line);
        line = word;
      }
    }
    if (line) chunks.push(line);
  };

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length > maxLen) {
      if (buffer) {
        chunks.push(buffer);
        buffer = "";
      }
      pushWrapped(sentence);
      continue;
    }
    if (!buffer) {
      buffer = sentence;
    } else if (`${buffer} ${sentence}`.length <= maxLen) {
      buffer = `${buffer} ${sentence}`;
    } else {
      chunks.push(buffer);
      buffer = sentence;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export function speakText(
  text: string,
  lang: Language,
  onEnd?: () => void,
  options?: { rate?: number }
): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  try {
    activeSpeechSession += 1;
    const sessionId = activeSpeechSession;
    clearWatchdogTimer();
    window.speechSynthesis.cancel();

    const prepared = prepareTextForSpeech(text, lang);
    const chunks = splitIntoSpeechChunks(prepared);
    if (chunks.length === 0) {
      onEnd?.();
      return false;
    }

    const code = lang === "hi" ? "hi-IN" : lang === "bn" ? "bn-IN" : "en-IN";
    const rate = options?.rate && options.rate >= 0.7 && options.rate <= 1.5 ? options.rate : 0.98;
    const voice = selectVoiceForLang(getAvailableVoices(), lang);

    const speakChunk = (index: number) => {
      if (sessionId !== activeSpeechSession) return;
      if (index >= chunks.length) {
        clearWatchdogTimer();
        onEnd?.();
        return;
      }

      const chunk = chunks[index];
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = code;
      utterance.rate = rate;
      utterance.pitch = 1.0;
      if (voice) utterance.voice = voice;

      let settled = false;
      const advance = () => {
        if (settled) return;
        settled = true;
        clearWatchdogTimer();
        speakChunk(index + 1);
      };

      utterance.onend = advance;
      utterance.onerror = () => {
        if (settled) return;
        settled = true;
        clearWatchdogTimer();
        if (sessionId === activeSpeechSession) {
          onEnd?.();
        }
      };

      // Watchdog prevents stuck speaking state when browsers drop SpeechSynthesis onend
      activeWatchdogTimer = setTimeout(advance, Math.max(8000, chunk.length * 140));
      window.speechSynthesis.speak(utterance);
    };

    speakChunk(0);
    return true;
  } catch {
    clearWatchdogTimer();
    return false;
  }
}

export function stopSpeaking(): void {
  activeSpeechSession += 1;
  clearWatchdogTimer();
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

function detectCourse(text: string): string | null {
  const lower = text.toLowerCase();
  if (
    lower.includes("b.tech") ||
    lower.includes("btech") ||
    /\bb\.?e\.?\b/i.test(text) ||
    lower.includes("bachelor of engineering") ||
    lower.includes("bachelor of technology") ||
    lower.includes("engineering") ||
    lower.includes("बीटेक") ||
    lower.includes("बी.टेक") ||
    lower.includes("বিটেক") ||
    lower.includes("বি.টেক") ||
    lower.includes("ইঞ্জিনিয়ারিং")
  ) {
    return "B.Tech";
  }
  if (
    lower.includes("b.sc") ||
    lower.includes("bsc") ||
    lower.includes("bachelor of science") ||
    lower.includes("science") ||
    lower.includes("बीएससी") ||
    lower.includes("বিএসসি") ||
    lower.includes("বি.এসসি") ||
    lower.includes("বিজ্ঞান")
  ) {
    return "B.Sc";
  }
  if (
    lower.includes("b.com") ||
    lower.includes("bcom") ||
    lower.includes("bachelor of commerce") ||
    lower.includes("commerce") ||
    lower.includes("बीकॉम") ||
    lower.includes("বিকম") ||
    lower.includes("বি.কম")
  ) {
    return "B.Com";
  }
  if (
    /\bb\.?a\.?\b/i.test(text) ||
    lower.includes("bachelor of arts") ||
    lower.includes("arts") ||
    lower.includes("बीए") ||
    lower.includes("বিএ") ||
    lower.includes("বি.এ")
  ) {
    return "B.A";
  }
  if (
    lower.includes("diploma") ||
    lower.includes("polytechnic") ||
    lower.includes("डिप्लोमा") ||
    lower.includes("ডিপ্লোমা")
  ) {
    return "Diploma";
  }
  if (lower.includes("mbbs") || lower.includes("medical") || lower.includes("এমবিবিএস")) return "MBBS";
  if (lower.includes("m.sc") || lower.includes("msc") || lower.includes("এমএসসি")) return "M.Sc";
  if (lower.includes("m.tech") || lower.includes("mtech") || lower.includes("এমটেক")) return "M.Tech";
  return COURSE_OPTIONS.find((c) => lower.includes(c.toLowerCase())) || null;
}

function detectBranch(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\bece\b/.test(lower) || lower.includes("electronics and communication") || lower.includes("vlsi")) {
    return "ECE";
  }
  if (/\bcse\b/.test(lower) || lower.includes("computer science") || lower.includes("computer engineering")) {
    return "CSE";
  }
  if (/\bit\b/.test(lower) || lower.includes("information technology")) {
    return "IT";
  }
  if (lower.includes("mechanical") || /\bmech\b/.test(lower)) return "Mechanical";
  if (lower.includes("civil")) return "Civil";
  if (lower.includes("electrical") || /\beee\b/.test(lower)) return "Electrical";
  if (lower.includes("chemical")) return "Chemical";
  if (lower.includes("aerospace") || lower.includes("aeronautical")) return "Aerospace";
  if (lower.includes("metallurg")) return "Metallurgy";
  if (lower.includes("biotech") || lower.includes("biotechnology")) return "Biotech";
  return null;
}

function detectCategory(text: string): StudentProfile["category"] | null {
  const lower = text.toLowerCase();
  if (/\bobc\b/.test(lower) || lower.includes("ओबीसी")) return "OBC";
  if (/\bews\b/.test(lower) || lower.includes("ईडब्ल्यूएस")) return "EWS";
  if (/\bsc\b/.test(lower) || lower.includes("scheduled caste") || lower.includes("अनुसूचित जाति") || lower.includes("তফসিলি জাতি")) {
    return "SC";
  }
  if (/\bst\b/.test(lower) || lower.includes("scheduled tribe") || lower.includes("अनुसूचित जनजाति") || lower.includes("তফসিলি উপজাতি")) {
    return "ST";
  }
  if (lower.includes("general category") || lower.includes("unreserved") || /\bgen\b/.test(lower)) {
    return "General";
  }
  return null;
}

function detectYear(text: string, expectedField?: keyof StudentProfile): string | null {
  const normalized = normalizeDigits(text).toLowerCase().trim();
  if (expectedField === "year") {
    if (normalized === "1") return "1st Year";
    if (normalized === "2") return "2nd Year";
    if (normalized === "3") return "3rd Year";
    if (normalized === "4") return "4th Year";
  }
  if (
    normalized.includes("first") ||
    normalized.includes("1st") ||
    normalized.includes("pahla") ||
    normalized.includes("pehla") ||
    normalized.includes("prothom") ||
    normalized.includes("प्रथम") ||
    normalized.includes("पहला") ||
    normalized.includes("पहले") ||
    normalized.includes("फर्स्ट") ||
    normalized.includes("প্রথম") ||
    normalized.includes("1ম") ||
    normalized.includes("ফার্স্ট")
  ) {
    return "1st Year";
  }
  if (
    normalized.includes("second") ||
    normalized.includes("2nd") ||
    normalized.includes("doosra") ||
    normalized.includes("dusra") ||
    normalized.includes("dwitiya") ||
    normalized.includes("द्वितीय") ||
    normalized.includes("दूसरा") ||
    normalized.includes("दूसरे") ||
    normalized.includes("सेकंड") ||
    normalized.includes("দ্বিতীয়") ||
    normalized.includes("দ্বিতিয়") ||
    normalized.includes("2য়") ||
    normalized.includes("সেকেন্ড")
  ) {
    return "2nd Year";
  }
  if (
    normalized.includes("third") ||
    normalized.includes("3rd") ||
    normalized.includes("teesra") ||
    normalized.includes("tisra") ||
    normalized.includes("tritiya") ||
    normalized.includes("तीसरे") ||
    normalized.includes("तीसरा") ||
    normalized.includes("तृतीय") ||
    normalized.includes("थर्ड") ||
    normalized.includes("তৃতীয়") ||
    normalized.includes("তৃতিয়") ||
    normalized.includes("3য়") ||
    normalized.includes("থার্ড") ||
    normalized.includes("তিন বছর") ||
    normalized.includes("তিন বর্ষ")
  ) {
    return "3rd Year";
  }
  if (
    normalized.includes("fourth") ||
    normalized.includes("4th") ||
    normalized.includes("final") ||
    normalized.includes("chautha") ||
    normalized.includes("chaturtha") ||
    normalized.includes("चौथे") ||
    normalized.includes("चौथा") ||
    normalized.includes("फोर्थ") ||
    normalized.includes("চতুর্থ") ||
    normalized.includes("4র্থ") ||
    normalized.includes("ফোর্থ") ||
    normalized.includes("ফাইনাল")
  ) {
    return "4th Year";
  }
  return YEAR_OPTIONS.find((y) => normalized.includes(y.toLowerCase())) || null;
}

function detectInstitution(text: string): StudentProfile["institutionType"] | null {
  const lower = text.toLowerCase();
  if (
    lower.includes("govt") ||
    lower.includes("government") ||
    lower.includes("sarkari") ||
    lower.includes("sorkari") ||
    lower.includes("सरकारी") ||
    lower.includes("সরকারি")
  ) {
    return "Government";
  }
  if (lower.includes("aided") || lower.includes("सहायता") || lower.includes("পোষিত")) return "Aided";
  if (
    lower.includes("private") ||
    lower.includes("besorkari") ||
    lower.includes("प्राइवेट") ||
    lower.includes("निजी") ||
    lower.includes("বেসরকারি")
  ) {
    return "Private";
  }
  return null;
}

function normalizeDigits(text: string): string {
  const bnDigits = "০১২৩৪৫৬৭৮৯";
  const hiDigits = "०१२३४५६७८९";
  return text
    .replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)))
    .replace(/[०-९]/g, (d) => String(hiDigits.indexOf(d)));
}

function detectIncome(text: string, expectedField?: keyof StudentProfile): string | null {
  const normalized = normalizeDigits(text).toLowerCase().trim();

  // 1. Exact option match first (e.g. clicking quick reply chip "₹5 Lakh – ₹8 Lakh")
  const exact = INCOME_OPTIONS.find((opt) => opt.value.toLowerCase() === text.trim().toLowerCase());
  if (exact) return exact.value;

  // 2. Above 8 Lakh (check before 8 lakh)
  if (
    normalized.includes("above 8") ||
    normalized.includes("more than 8") ||
    normalized.includes("9 lakh") ||
    normalized.includes("10 lakh") ||
    normalized.includes("9 lac") ||
    normalized.includes("10 lac") ||
    normalized.includes("8 लाख से अधिक") ||
    normalized.includes("8 लाख से ज्यादा") ||
    normalized.includes("8 লক্ষের বেশি") ||
    normalized.includes("8 লাখের বেশি")
  ) {
    return INCOME_OPTIONS[3].value;
  }

  // 3. 5 Lakh - 8 Lakh (check BEFORE 2.5-5 Lakh so "5-8 lakh" or "5 to 8 lakh" never matches "5 lakh"!)
  if (
    /5\s*[-–toसेথেকে]+\s*8/.test(normalized) ||
    normalized.includes("6 lakh") ||
    normalized.includes("7 lakh") ||
    normalized.includes("8 lakh") ||
    normalized.includes("6 lac") ||
    normalized.includes("7 lac") ||
    normalized.includes("8 lac") ||
    normalized.includes("6 लाख") ||
    normalized.includes("7 लाख") ||
    normalized.includes("8 लाख") ||
    normalized.includes("6 লক্ষ") ||
    normalized.includes("7 লক্ষ") ||
    normalized.includes("8 লক্ষ") ||
    normalized.includes("6 লাখ") ||
    normalized.includes("7 লাখ") ||
    normalized.includes("8 লাখ")
  ) {
    return INCOME_OPTIONS[2].value;
  }

  // 4. 2.5 Lakh - 5 Lakh
  if (
    /2\.?5\s*[-–toसेথেকে]+\s*5/.test(normalized) ||
    normalized.includes("3 lakh") ||
    normalized.includes("4 lakh") ||
    normalized.includes("5 lakh") ||
    normalized.includes("3 lac") ||
    normalized.includes("4 lac") ||
    normalized.includes("5 lac") ||
    normalized.includes("3 लाख") ||
    normalized.includes("4 लाख") ||
    normalized.includes("5 लाख") ||
    normalized.includes("तीन लाख") ||
    normalized.includes("चार लाख") ||
    normalized.includes("पांच लाख") ||
    normalized.includes("3 লক্ষ") ||
    normalized.includes("4 লক্ষ") ||
    normalized.includes("5 লক্ষ") ||
    normalized.includes("3 লাখ") ||
    normalized.includes("4 লাখ") ||
    normalized.includes("5 লাখ")
  ) {
    return INCOME_OPTIONS[1].value;
  }

  // 5. Below 2.5 Lakh
  if (
    normalized.includes("below 2.5") ||
    normalized.includes("1 lakh") ||
    normalized.includes("2 lakh") ||
    normalized.includes("1 lac") ||
    normalized.includes("2 lac") ||
    normalized.includes("2.5") ||
    normalized.includes("below 2") ||
    normalized.includes("low income") ||
    normalized.includes("1 लाख") ||
    normalized.includes("2 लाख") ||
    normalized.includes("दो लाख") ||
    normalized.includes("कम") ||
    normalized.includes("1 লক্ষ") ||
    normalized.includes("2 লক্ষ") ||
    normalized.includes("1 লাখ") ||
    normalized.includes("2 লাখ") ||
    normalized.includes("কম")
  ) {
    return INCOME_OPTIONS[0].value;
  }

  // 6. Contextual numeric shorthand when answering the family income prompt directly (e.g. "2", "4.5", "6", "10")
  if (expectedField === "annualIncome") {
    const numMatch = /^(\d+(?:\.\d+)?)\s*(?:l|lac|lakhs?)?$/i.exec(normalized);
    if (numMatch) {
      const val = Number(numMatch[1]);
      if (val <= 2.5) return INCOME_OPTIONS[0].value;
      if (val <= 5) return INCOME_OPTIONS[1].value;
      if (val <= 8) return INCOME_OPTIONS[2].value;
      return INCOME_OPTIONS[3].value;
    }
  }

  return null;
}

const STATE_ALIASES: Record<string, string> = {
  "west bengal": "West Bengal",
  "pashchim bangal": "West Bengal",
  "poschim bongo": "West Bengal",
  "kolkata": "West Bengal",
  "পশ্চিমবঙ্গ": "West Bengal",
  "पश्चिम बंगाल": "West Bengal",
  "uttar pradesh": "Uttar Pradesh",
  "उत्तर प्रदेश": "Uttar Pradesh",
  "উত্তর প্রদেশ": "Uttar Pradesh",
  "bihar": "Bihar",
  "बिहार": "Bihar",
  "বিহার": "Bihar",
  "maharashtra": "Maharashtra",
  "महाराष्ट्र": "Maharashtra",
  "মহারাষ্ট্র": "Maharashtra",
  "tamil nadu": "Tamil Nadu",
  "तमिलनाडु": "Tamil Nadu",
  "তামিলনাড়ু": "Tamil Nadu",
  "karnataka": "Karnataka",
  "कर्नाटक": "Karnataka",
  "কর্ণাটক": "Karnataka",
  "rajasthan": "Rajasthan",
  "राजस्थान": "Rajasthan",
  "রাজস্থান": "Rajasthan",
  "odisha": "Odisha",
  "ओडिशा": "Odisha",
  "ওড়িশা": "Odisha",
  "madhya pradesh": "Madhya Pradesh",
  "मध्य प्रदेश": "Madhya Pradesh",
  "delhi": "Delhi",
  "दिल्ली": "Delhi",
  "দিল্লি": "Delhi",
  "assam": "Assam",
  "असम": "Assam",
  "আসাম": "Assam",
  "gujarat": "Gujarat",
  "गुजरात": "Gujarat",
  "গুজরাট": "Gujarat",
  "kerala": "Kerala",
  "केरल": "Kerala",
  "কেরালা": "Kerala",
  "telangana": "Telangana",
  "तेलंगाना": "Telangana",
  "তেলেঙ্গানা": "Telangana",
  "andhra pradesh": "Andhra Pradesh",
  "आंध्र प्रदेश": "Andhra Pradesh",
  "অন্ধ্রপ্রদেশ": "Andhra Pradesh",
  "punjab": "Punjab",
  "पंजाब": "Punjab",
  "পাঞ্জাব": "Punjab",
  "haryana": "Haryana",
  "हरियाणा": "Haryana",
  "হরিয়ানা": "Haryana",
  "jharkhand": "Jharkhand",
  "झारखंड": "Jharkhand",
  "ঝাড়খণ্ড": "Jharkhand",
  "chhattisgarh": "Chhattisgarh",
  "छत्तीसगढ़": "Chhattisgarh",
  "uttarakhand": "Uttarakhand",
  "उत्तराखंड": "Uttarakhand",
  "himachal pradesh": "Himachal Pradesh",
  "हिमाचल प्रदेश": "Himachal Pradesh",
  "jammu and kashmir": "Jammu & Kashmir",
  "tripura": "Tripura",
  "त्रिपुरा": "Tripura",
  "ত্রিপুরা": "Tripura",
  "goa": "Goa",
};

function detectState(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [alias, canonical] of Object.entries(STATE_ALIASES)) {
    if (lower.includes(alias)) return canonical;
  }
  return STATE_OPTIONS.find((s) => lower.includes(s.toLowerCase())) || null;
}

export function getNextMissingQuestion(profile: StudentProfile, lang: Language): {
  field: keyof StudentProfile;
  question: string;
  quickReplies: string[];
} | null {
  if (!profile.course) {
    return {
      field: "course",
      question:
        lang === "hi"
          ? "आप वर्तमान में कौन सा पाठ्यक्रम (कोर्स) पढ़ रहे हैं?"
          : lang === "bn"
          ? "আপনি বর্তমানে কোন কোর্সে পড়াশোনা করছেন?"
          : "What course are you studying?",
      quickReplies: ["B.Tech", "B.Sc", "B.Com", "B.A", "Diploma"],
    };
  }
  if (!profile.year) {
    return {
      field: "year",
      question:
        lang === "hi"
          ? "आप किस वर्ष (Year) में हैं?"
          : lang === "bn"
          ? "আপনি কোন বর্ষে (Year) পড়ছেন?"
          : "Which year are you in?",
      quickReplies: YEAR_OPTIONS,
    };
  }
  if (!profile.institutionType) {
    return {
      field: "institutionType",
      question:
        lang === "hi"
          ? "आपके कॉलेज या संस्थान का प्रकार क्या है?"
          : lang === "bn"
          ? "আপনার কলেজ বা প্রতিষ্ঠানের ধরন কী?"
          : "What is your institution type?",
      quickReplies: ["Government", "Aided", "Private"],
    };
  }
  if (!profile.annualIncome) {
    return {
      field: "annualIncome",
      question:
        lang === "hi"
          ? "आपके परिवार की अनुमानित वार्षिक आय कितनी है?"
          : lang === "bn"
          ? "আপনার পরিবারের আনুমানিক বার্ষিক আয় কত?"
          : "What is your approximate family income?",
      quickReplies: INCOME_OPTIONS.map((i) => i.value),
    };
  }
  if (!profile.state) {
    return {
      field: "state",
      question:
        lang === "hi"
          ? "आप किस राज्य में रहते हैं?"
          : lang === "bn"
          ? "আপনি কোন রাজ্যে থাকেন?"
          : "Which state do you live in?",
      quickReplies: ["West Bengal", "Uttar Pradesh", "Bihar", "Maharashtra", "Tamil Nadu"],
    };
  }
  return null;
}

export type AssistantCommand =
  | { type: "set_lang"; lang: Language }
  | { type: "navigate"; href: string };

function detectLanguageSwitch(lower: string): Language | null {
  const wantsSwitch =
    lower.includes("switch to") ||
    lower.includes("speak in") ||
    lower.includes("talk in") ||
    lower.includes("change language") ||
    lower.includes("mein bolo") ||
    lower.includes("मे बोल") ||
    lower.includes("में बात") ||
    lower.includes("में बोल") ||
    lower.includes("ভাষায়") ||
    lower.includes("বাংলায় বল") ||
    lower.includes("হিন্দিতে বল");

  if (!wantsSwitch) return null;
  if (lower.includes("hindi") || lower.includes("हिन्दी") || lower.includes("हिंदी") || lower.includes("হিন্দি")) {
    return "hi";
  }
  if (lower.includes("bengali") || lower.includes("bangla") || lower.includes("বাংলা") || lower.includes("बंगाली")) {
    return "bn";
  }
  if (lower.includes("english") || lower.includes("अंग्रेजी") || lower.includes("ইংরেজি")) {
    return "en";
  }
  return null;
}

export function generateAssistantReply(
  input: string,
  profile: StudentProfile,
  lang: Language,
  isSignedIn = false,
  context?: { expectedField?: keyof StudentProfile }
): {
  reply: Omit<VoiceMessage, "id" | "timestamp">;
  detectedUpdates: Partial<StudentProfile>;
  command?: AssistantCommand;
} {
  const lower = input.toLowerCase();

  // 1. Voice language switch command
  const targetLang = detectLanguageSwitch(lower);
  if (targetLang) {
    const confirmText =
      targetLang === "hi"
        ? "ठीक है! अब मैं आपसे हिन्दी में बात करूँगा। बताइए, मैं आपकी कैसे मदद कर सकता हूँ?"
        : targetLang === "bn"
        ? "ঠিক আছে! এখন থেকে আমি আপনার সাথে বাংলায় কথা বলব। বলুন, আমি কীভাবে সাহায্য করতে পারি?"
        : "Got it! I have switched to English. How can I help you today?";
    return {
      detectedUpdates: {},
      command: { type: "set_lang", lang: targetLang },
      reply: {
        role: "assistant",
        lang: targetLang,
        text: confirmText,
      },
    };
  }

  const detectedUpdates: Partial<StudentProfile> = {};

  const course = detectCourse(input);
  const branch = detectBranch(input);
  const category = detectCategory(input);
  const year = detectYear(input, context?.expectedField);
  const inst = detectInstitution(input);
  const income = detectIncome(input, context?.expectedField);
  const state = detectState(input);

  const hasOpportunitySearchIntent =
    lower.includes("internship") ||
    lower.includes("intern") ||
    lower.includes("job") ||
    lower.includes("hackathon") ||
    lower.includes("competition") ||
    lower.includes("ambassador") ||
    lower.includes("research") ||
    lower.includes("fellowship") ||
    lower.includes("scholarship") ||
    lower.includes("इंटर्नशिप") ||
    lower.includes("ইন্টার্নশিপ") ||
    lower.includes("नौकरी") ||
    lower.includes("চাকরি") ||
    lower.includes("छात्रवृत्ति") ||
    lower.includes("বৃত্তি");

  if (course && course !== profile.course) detectedUpdates.course = course;
  if (branch && branch !== profile.branch && (!hasOpportunitySearchIntent || course || year || inst || income || state)) {
    detectedUpdates.branch = branch;
  }
  if (category && category !== profile.category) detectedUpdates.category = category;
  if (year && year !== profile.year) detectedUpdates.year = year;
  if (inst && inst !== profile.institutionType) detectedUpdates.institutionType = inst;
  if (income && income !== profile.annualIncome) detectedUpdates.annualIncome = income;
  if (state && state !== profile.state && !hasOpportunitySearchIntent) {
    detectedUpdates.state = state;
  }

  const detectedEntries = Object.entries(detectedUpdates) as Array<[keyof StudentProfile, string]>;

  // If we detected profile details from natural speech, confirm before saving!
  if (detectedEntries.length > 0) {
    const summaryParts: string[] = [];
    if (detectedUpdates.year) summaryParts.push(detectedUpdates.year);
    if (detectedUpdates.course) summaryParts.push(detectedUpdates.course);
    if (detectedUpdates.branch) summaryParts.push(detectedUpdates.branch);
    if (detectedUpdates.institutionType) summaryParts.push(`${detectedUpdates.institutionType} college`);
    if (detectedUpdates.annualIncome) summaryParts.push(detectedUpdates.annualIncome);
    if (detectedUpdates.state) summaryParts.push(detectedUpdates.state);
    if (detectedUpdates.category) summaryParts.push(`${detectedUpdates.category} category`);

    const summaryStr = summaryParts.join(", ");
    const [primaryField, primaryValue] = detectedEntries[0];

    const text =
      lang === "hi"
        ? `मैंने सुना: ${summaryStr}। क्या मैं इसे आपकी प्रोफ़ाइल में सहेज लूं ताकि सही छात्रवृत्तियाँ खोज सकूं?`
        : lang === "bn"
        ? `আমি শুনেছি: ${summaryStr}। সঠিক বৃত্তি খোঁজার জন্য আমি কি এটি আপনার প্রোফাইলে সংরক্ষণ করব?`
        : `I heard: ${summaryStr}. Please confirm if I should save this to your profile before checking scholarships.`;

    return {
      detectedUpdates,
      reply: {
        role: "assistant",
        lang,
        text,
        confirmation: {
          field: primaryField,
          value: String(primaryValue),
          label: summaryStr,
          confirmed: false,
        },
      },
    };
  }

  // Rejection Shield & Privacy Safety FAQ intent
  const asksRejectionOrSafety =
    lower.includes("npci") ||
    lower.includes("dbt") ||
    lower.includes("aadhaar") ||
    lower.includes("aadhar") ||
    lower.includes("rejection") ||
    lower.includes("rejected") ||
    lower.includes("reject") ||
    lower.includes("mistake") ||
    lower.includes("scam") ||
    lower.includes("fraud") ||
    lower.includes("अस्वीकृत") ||
    lower.includes("आधार") ||
    lower.includes("বাতিল") ||
    lower.includes("আধার");

  if (asksRejectionOrSafety) {
    const text =
      lang === "hi"
        ? "आवेदन अस्वीकृति से बचने के 4 मुख्य नियम: 1) अपना बैंक खाता आधार (NPCI-DBT) से सीड कराएं। 2) आधार, 10वीं/12वीं अंकतालिका और बैंक पासबुक में नाम व जन्मतिथि बिल्कुल एक जैसी रखें। 3) चालू वर्ष का आय/जाति प्रमाण पत्र अपलोड करें। 4) सरकारी छात्रवृत्तियाँ हमेशा मुफ़्त होती हैं — FormSaathi कभी आधार नंबर या OTP नहीं मांगता।"
        : lang === "bn"
        ? "আবেদন বাতিল হওয়া এড়াতে ৪টি মূল নিয়ম: ১) ব্যাংক অ্যাকাউন্ট আধারের (NPCI-DBT) সাথে লিংক রাখুন। ২) আধার, মার্কশিট ও ব্যাংক পাসবুকে নাম ও জন্মতারিখ হুবহু এক রাখুন। ৩) চলতি বছরের আয় বা জাতিগত শংসাপত্র দিন। ৪) সরকারি বৃত্তির কোনো ফি নেই — FormSaathi কখনো আধার বা OTP চায় না।"
        : "Top 4 Rejection Shield rules: 1) Ensure your bank account is Aadhaar-seeded for NPCI-DBT payouts. 2) Keep spelling and DOB identical across Aadhaar, marksheets, and bank passbook. 3) Use current-year income/caste certificates within portal KB limits. 4) Government scholarships charge zero fees — FormSaathi never collects Aadhaar numbers or OTPs.";

    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        actions: [
          {
            label:
              lang === "hi"
                ? "दस्तावेज़ और ऑप्टिमाइज़र खोलें"
                : lang === "bn"
                ? "নথিপত্র ও অপ্টিমাইজার খুলুন"
                : "Open Documents & Optimizer",
            href: "/documents",
          },
          {
            label:
              lang === "hi"
                ? "सहायता व सुरक्षा देखें"
                : lang === "bn"
                ? "সাহায্য ও নিরাপত্তা দেখুন"
                : "View Safety Guide",
            href: "/help",
          },
        ],
      },
    };
  }

  // Hands-free Navigation commands
  const navCommandTargets: Array<{ match: boolean; href: string; label: Record<Language, string>; reply: Record<Language, string> }> = [
    {
      match:
        lower.includes("open progress") ||
        lower.includes("my progress") ||
        lower.includes("renewal") ||
        lower.includes("प्रगति खोल") ||
        lower.includes("নবায়ন") ||
        lower.includes("অগ্রগতি"),
      href: "/progress",
      label: { en: "Open My Progress", hi: "मेरी प्रगति खोलें", bn: "আমার অগ্রগতি খুলুন" },
      reply: {
        en: "Opening My Progress & Renewal Tracker so you can review saved items and calendar reminders.",
        hi: "आपकी प्रगति और नवीनीकरण ट्रैकर खोल रहा हूँ जहाँ आप सहेजी गई योजनाएं और कैलेंडर रिमाइंडर देख सकते हैं।",
        bn: "আমার অগ্রগতি ও নবায়ন ট্র্যাকার খুলছি যেখানে আপনি সংরক্ষিত বৃত্তি ও ক্যালেন্ডার রিমাইন্ডার দেখতে পারবেন।",
      },
    },
    {
      match:
        lower.includes("open helpdesk") ||
        lower.includes("cyber cafe") ||
        lower.includes("हेल्पडेस्क खोल") ||
        lower.includes("হেল্পডেস্ক"),
      href: "/helpdesk",
      label: { en: "Open Helpdesk Mode", hi: "हेल्पडेस्क मोड खोलें", bn: "হেল্পডেস্ক মোড খুলুন" },
      reply: {
        en: "Opening the 20-second Helpdesk Mode for walk-in student eligibility checks.",
        hi: "छात्रों की त्वरित पात्रता जांच के लिए 20-सेकंड हेल्पडेस्क मोड खोल रहा हूँ।",
        bn: "শিক্ষার্থীদের দ্রুত যোগ্যতা যাচাইয়ের জন্য ২০-সেকেন্ডের হেল্পডেস্ক মোড খুলছি।",
      },
    },
    {
      match:
        lower.includes("open profile") ||
        lower.includes("edit profile") ||
        lower.includes("प्रोफ़ाइल खोल") ||
        lower.includes("প্রোফাইল খুলুন"),
      href: "/profile",
      label: { en: "Open My Profile", hi: "मेरी प्रोफ़ाइल खोलें", bn: "আমার প্রোফাইল খুলুন" },
      reply: {
        en: "Opening My Profile so you can review or edit your education and family details.",
        hi: "आपकी शिक्षा और परिवार से जुड़े विवरण देखने या बदलने के लिए मेरी प्रोफ़ाइल खोल रहा हूँ।",
        bn: "আপনার শিক্ষা ও পারিবারিক তথ্য দেখতে বা পরিবর্তন করতে আমার প্রোফাইল খুলছি।",
      },
    },
    {
      match:
        lower.includes("open eligibility") ||
        lower.includes("eligibility quiz") ||
        lower.includes("पात्रता जांच खोल") ||
        lower.includes("যোগ্যতা যাচাই খুলুন"),
      href: "/eligibility",
      label: { en: "Start Eligibility Check", hi: "पात्रता जांच शुरू करें", bn: "যোগ্যতা যাচাই শুরু করুন" },
      reply: {
        en: "Opening the 60-second Eligibility Check.",
        hi: "60-सेकंड पात्रता जांच खोल रहा हूँ।",
        bn: "৬০-সেকেন্ডের যোগ্যতা যাচাই খুলছি।",
      },
    },
  ];

  for (const nav of navCommandTargets) {
    if (nav.match) {
      return {
        detectedUpdates: {},
        command: { type: "navigate", href: nav.href },
        reply: {
          role: "assistant",
          lang,
          text: nav.reply[lang],
          actions: [{ label: nav.label[lang], href: nav.href }],
        },
      };
    }
  }

  // Hackathons, Competitions & Student Ambassador intents (English, Hindi, Bengali)
  const wantsHackathon =
    lower.includes("hackathon") ||
    lower.includes("hackathons") ||
    lower.includes("हैकाथॉन") ||
    lower.includes("হ্যাকাথন");
  const wantsCompetition =
    lower.includes("competition") ||
    lower.includes("competitions") ||
    lower.includes("प्रतियोगिता") ||
    lower.includes("প্রতিযোগিতা");
  const wantsAmbassador =
    lower.includes("ambassador") ||
    lower.includes("एंबेसडर") ||
    lower.includes("অ্যাম্বাসাডর");

  if (wantsHackathon || wantsCompetition || wantsAmbassador) {
    const mentionsEceComp = lower.includes("ece") || lower.includes("vlsi");
    const wantsOnlineComp =
      lower.includes("online") || lower.includes("ऑनलाइन") || lower.includes("অনলাইন");
    const wantsBeginnerComp =
      lower.includes("beginner") || lower.includes("शुरुआती") || lower.includes("নতুন");

    const tempProfile: StudentProfile = {
      ...profile,
      ...(mentionsEceComp && !profile.branch ? { branch: "ECE" } : {}),
    };

    const hits = OFFICIAL_COMPETITION_DIRECTORIES.filter((opp) => {
      if (wantsAmbassador && opp.competitionSubCategory !== "student_ambassador") {
        return false;
      }
      if (wantsOnlineComp && opp.workMode !== "Remote" && opp.workMode !== "Hybrid") {
        return false;
      }
      if (wantsBeginnerComp && !opp.beginnerFriendly) return false;
      if (mentionsEceComp) {
        const hay = `${opp.title} ${opp.description} ${opp.requiredBranches.join(" ")}`.toLowerCase();
        if (!hay.includes("ece") && !hay.includes("iot") && !hay.includes("hardware")) {
          return false;
        }
      }
      return true;
    })
      .map((opp) => ({ opp, match: matchCompetition(tempProfile, opp) }))
      .sort((a, b) => b.match.percentage - a.match.percentage)
      .slice(0, 3);

    const text =
      lang === "hi"
        ? `यहाँ ${hits.length} आधिकारिक हैकाथॉन / प्रतियोगिता / एंबेसडर अवसर हैं। पात्रता और अंतिम तिथियों की पुष्टि आधिकारिक पोर्टल पर करें:`
        : lang === "bn"
        ? `এখানে ${hits.length}টি অফিসিয়াল হ্যাকাথন / প্রতিযোগিতা / অ্যাম্বাসাডর সুযোগ রয়েছে। যোগ্যতা ও শেষ তারিখ অফিসিয়াল পোর্টালে যাচাই করুন:`
        : `Here are ${hits.length} relevant hackathons, competitions, and ambassador programmes (please verify current dates and eligibility on the official organizer website):`;

    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        matchedScholarships: hits.map(({ opp, match }) => ({
          id: opp.id,
          name: opp.title,
          amount: `${opp.sourceBadge || "OFFICIAL DIRECTORY"} • ${match.percentage}%`,
          reasons:
            match.reasons.length > 0
              ? match.reasons
              : ["Verify current season dates on official portal"],
        })),
        actions: [
          {
            label:
              lang === "hi"
                ? "सभी हैकाथॉन और प्रतियोगिताएं देखें"
                : lang === "bn"
                ? "সব হ্যাকাথন ও প্রতিযোগিতা দেখুন"
                : "Open Hackathons & Competitions",
            href: "/opportunities",
          },
        ],
      },
    };
  }

  // Scholarship discovery intents (government, West Bengal, engineering, closing soon)
  const wantsScholarship =
    lower.includes("scholarship") ||
    lower.includes("scholarships") ||
    lower.includes("छात्रवृत्ति") ||
    lower.includes("বৃত্তি");

  if (wantsScholarship) {
    if (!isSignedIn) {
      const demoHits = buildMatchedScholarshipsList(profile, lang);
      return {
        detectedUpdates: {},
        reply: {
          role: "assistant",
          lang,
          text:
            lang === "hi"
              ? `यहाँ आपकी प्रोफ़ाइल से मेल खाने वाली ${demoHits.length} डेमो छात्रवृत्तियाँ हैं (वास्तविक सरकारी योजनाओं के लिए साइन इन करें):`
              : lang === "bn"
              ? `আপনার প্রোফাইলের সাথে মিলে যাওয়া ${demoHits.length}টি ডেমো বৃত্তি এখানে রয়েছে (আসল সরকারি বৃত্তির জন্য সাইন ইন করুন):`
              : `Here are ${demoHits.length} demonstration scholarships matched to your profile (Sign in to unlock official & live scholarships):`,
          matchedScholarships: demoHits.map((d) => ({ ...d, badge: "DEMO" })),
          actions: [
            {
              label:
                lang === "hi"
                  ? "सभी छात्रवृत्तियाँ देखें"
                  : lang === "bn"
                  ? "সব বৃত্তি দেখুন"
                  : "Open Find Scholarships",
              href: "/scholarships",
            },
          ],
        },
      };
    }

    const wantsGov =
      lower.includes("government") ||
      lower.includes("govt") ||
      lower.includes("nsp") ||
      lower.includes("सरकारी") ||
      lower.includes("সরকারি");
    const wantsWb =
      lower.includes("west bengal") ||
      lower.includes("svmcm") ||
      lower.includes("aikyashree") ||
      lower.includes("oasis") ||
      lower.includes("पশ্চिम बंगाल") ||
      lower.includes("পশ্চিমবঙ্গ");
    const wantsEng =
      lower.includes("engineering") ||
      lower.includes("b.tech") ||
      lower.includes("stem") ||
      lower.includes("mechanical") ||
      lower.includes("civil") ||
      lower.includes("electrical") ||
      lower.includes("इंजीनियरिंग") ||
      lower.includes("ইঞ্জিনিয়ারিং");
    const wantsClosingSoon =
      lower.includes("closing") ||
      lower.includes("deadline") ||
      lower.includes("अंतिम तिथि") ||
      lower.includes("শেষ তারিখ");

    const allOfficial = [
      ...NATIONAL_OFFICIAL_SCHOLARSHIPS,
      ...WEST_BENGAL_SCHOLARSHIPS,
      ...CORPORATE_SCHOLARSHIPS,
    ];

    const filteredPool = allOfficial.filter((sch) => {
      if (wantsWb) return sch.category === "West Bengal";
      if (wantsGov) return sch.category === "Government" || sch.category === "West Bengal";
      if (wantsEng) return sch.eligibleDegrees.includes("B.Tech");
      return true;
    });

    const ranked = filteredPool
      .map((sch) => ({ sch, match: matchNormalizedScholarship(profile, sch) }))
      .filter((x) => x.match.status !== "NOT_ELIGIBLE" && x.match.status !== "CLOSED")
      .sort((a, b) => b.match.percentage - a.match.percentage)
      .slice(0, 3);

    const disclaimer =
      lang === "hi"
        ? "ध्यान दें: यह पात्रता प्रारंभिक है; अंतिम निर्णय आधिकारिक छात्रवृत्ति पोर्टल द्वारा किया जाता है।"
        : lang === "bn"
        ? "মনে রাখবেন: এই যোগ্যতা প্রাথমিক; চূড়ান্ত সিদ্ধান্ত অফিসিয়াল বৃত্তি কর্তৃপক্ষ নেয়।"
        : "Note: Eligibility is preliminary—the official scholarship authority makes the final decision.";

    const baseText = wantsClosingSoon
      ? lang === "hi"
        ? "आधिकारिक पोर्टल की अंतिम तिथियां समय-समय पर बदलती हैं, इसलिए कृपया सीधे पोर्टल पर जांचें।"
        : lang === "bn"
        ? "অফিসিয়াল পোর্টালের শেষ তারিখ পরিবর্তিত হয়, তাই সরাসরি পোর্টালে যাচাই করুন।"
        : "Official portal deadlines vary by academic cycle; please verify current dates directly on each official portal."
      : lang === "hi"
      ? `यहाँ आपकी प्रोफ़ाइल से मेल खाती ${ranked.length} आधिकारिक छात्रवृत्तियाँ हैं:`
      : lang === "bn"
      ? `আপনার প্রোফাইলের সাথে মিলে যাওয়া ${ranked.length}টি অফিসিয়াল বৃত্তি এখানে রয়েছে:`
      : `Here are ${ranked.length} official scholarships matched to your profile:`;

    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text: `${baseText} ${disclaimer}`,
        matchedScholarships: ranked.map(({ sch, match }) => ({
          id: sch.id,
          name: sch.title,
          amount: `${sch.amountLabel} • ${match.percentage}% Match`,
          badge: sch.dataSourceType,
          url: sch.applicationUrl || sch.officialSourceUrl,
          reasons:
            match.satisfied.length > 0
              ? match.satisfied
              : ["Check official portal for current eligibility & dates"],
        })),
        actions: [
          {
            label:
              lang === "hi"
                ? "सभी छात्रवृत्तियाँ देखें"
                : lang === "bn"
                ? "সব বৃত্তি দেখুন"
                : "Open Find Scholarships",
            href: "/scholarships",
          },
        ],
      },
    };
  }

  // Opportunity discovery intents (internships, research, jobs, engineering branches)
  const wantsInternship =
    lower.includes("internship") ||
    lower.includes("intern") ||
    lower.includes("इंटर्नशिप") ||
    lower.includes("ইন্টার্নশিপ");
  const wantsResearch =
    lower.includes("research") ||
    lower.includes("fellowship") ||
    lower.includes("srfp") ||
    lower.includes("रिसर्च") ||
    lower.includes("গবেষণা");
  const wantsJob =
    lower.includes("job") ||
    lower.includes("jobs") ||
    lower.includes("नौकरी") ||
    lower.includes("চাকরি");
  const wantsRemote =
    lower.includes("remote") || lower.includes("रिमोट") || lower.includes("রিমোট");
  const mentionsEce = lower.includes("ece") || lower.includes("electronics");
  const mentionsMech = lower.includes("mechanical") || lower.includes("mech");
  const mentionsCivil = lower.includes("civil") || lower.includes("structural");
  const mentionsElectrical = lower.includes("electrical") || lower.includes("eee");
  const mentionsChem = lower.includes("chemical");

  const wantsFresher =
    lower.includes("fresher") ||
    lower.includes("graduate") ||
    lower.includes("trainee") ||
    lower.includes("फ्रेशर") ||
    lower.includes("ফ্রেশার");
  const wantsVlsi = lower.includes("vlsi") || lower.includes("semiconductor");
  const wantsSoftware =
    lower.includes("software") || lower.includes("developer") || lower.includes("সফটওয়্যার");

  if (wantsInternship || wantsJob || wantsResearch) {
    const targetCategory = wantsJob
      ? "job"
      : wantsResearch
      ? "research"
      : "internship";
    const tempProfile: StudentProfile = {
      ...profile,
      ...((mentionsEce || wantsVlsi) && !profile.branch ? { branch: "ECE" } : {}),
      ...(mentionsMech && !profile.branch ? { branch: "Mechanical" } : {}),
      ...(mentionsCivil && !profile.branch ? { branch: "Civil" } : {}),
      ...(mentionsElectrical && !profile.branch ? { branch: "Electrical" } : {}),
      ...(mentionsChem && !profile.branch ? { branch: "Chemical" } : {}),
      ...(wantsSoftware && !profile.branch ? { branch: "CSE" } : {}),
      ...(wantsRemote && !profile.preferredWorkMode ? { preferredWorkMode: "Remote" } : {}),
    };

    const pool = !isSignedIn
      ? DEMO_OPPORTUNITIES
      : wantsJob
      ? OFFICIAL_INDIAN_JOB_SOURCES
      : OFFICIAL_INDIAN_INTERNSHIP_SOURCES;

    const hits = pool
      .filter((opp) => {
        if (opp.status === "expired") return false;
        if (wantsJob && opp.category !== "job") return false;
        if (wantsResearch) {
          if (opp.category !== "research" && opp.engineeringDomain !== "research") {
            return false;
          }
        } else if (wantsInternship && opp.category !== "internship") {
          return false;
        }
        if (wantsRemote && opp.workMode !== "Remote") return false;
        if (wantsFresher && opp.experienceClassification === "experience_required") {
          return false;
        }
        const hay = `${opp.title} ${opp.description} ${opp.requiredBranches.join(" ")}`.toLowerCase();
        if ((mentionsEce || wantsVlsi) && !hay.includes("ece") && !hay.includes("vlsi") && !hay.includes("embedded") && !hay.includes("semiconductor")) {
          return false;
        }
        if (mentionsMech && !hay.includes("mechanical")) return false;
        if (mentionsCivil && !hay.includes("civil") && !hay.includes("structural")) return false;
        if (mentionsElectrical && !hay.includes("electrical")) return false;
        if (mentionsChem && !hay.includes("chemical")) return false;
        return true;
      })
      .map((opp) => ({ opp, match: matchOpportunity(tempProfile, opp) }))
      .sort((a, b) => b.match.percentage - a.match.percentage)
      .slice(0, 3);

    const categoryLabel =
      targetCategory === "research"
        ? "research & fellowship"
        : targetCategory;

    const text =
      hits.length > 0
        ? !isSignedIn
          ? lang === "hi"
            ? `यहाँ आपकी प्रोफ़ाइल से मेल खाने वाले ${hits.length} डेमो ${categoryLabel} अवसर हैं (वास्तविक अवसरों के लिए साइन इन करें):`
            : lang === "bn"
            ? `আপনার প্রোফাইলের সাথে মিলে যাওয়া ${hits.length}টি ডেমো ${categoryLabel} সুযোগ এখানে রয়েছে (আসল সুযোগের জন্য সাইন ইন করুন):`
            : `Here are ${hits.length} demonstration ${categoryLabel} opportunities matched to your profile (Sign in for real & live listings):`
          : lang === "hi"
          ? `यहाँ आपकी प्रोफ़ाइल से मेल खाने वाले ${hits.length} आधिकारिक ${categoryLabel} अवसर हैं:`
          : lang === "bn"
          ? `আপনার প্রোফাইলের সাথে মিলে যাওয়া ${hits.length}টি অফিসিয়াল ${categoryLabel} সুযোগ এখানে রয়েছে:`
          : `Here are ${hits.length} official ${categoryLabel} opportunities matched to your profile:`
        : lang === "hi"
        ? "अभी सटीक मिलान नहीं मिला। कृपया संबंधित पेज पर सभी फ़िल्टर आज़माएं या अपनी प्रोफ़ाइल अपडेट करें।"
        : lang === "bn"
        ? "এই মুহূর্তে সঠিক মিল পাওয়া যায়নি। অনুগ্রহ করে সংশ্লিষ্ট পেজে ফিল্টার দেখুন বা প্রোফাইল আপডেট করুন।"
        : "I couldn't find an exact match for that filter right now. Open the opportunities directory or update your branch & skills in My Profile.";

    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        matchedScholarships: hits.map(({ opp, match }) => ({
          id: opp.id,
          name: opp.title,
          amount: `${opp.stipendOrSalary} • ${match.percentage}% Match`,
          badge: !isSignedIn ? "DEMO" : opp.sourceBadge || "OFFICIAL SOURCE",
          url: isSignedIn ? opp.applicationUrl : null,
          reasons:
            match.reasons.length > 0
              ? match.reasons
              : match.verificationNeeded.map((v) => `Needs verification: ${v}`),
        })),
        actions: [
          {
            label:
              targetCategory === "research"
                ? "Open Research & Fellowships"
                : targetCategory === "job"
                ? "Open Find Jobs"
                : "Open Find Internships",
            href: `/opportunities?category=${targetCategory}`,
          },
        ],
      },
    };
  }

  // Phase 5.6 Unified Recommendation Intents
  const wantsUnifiedClosingSoon =
    lower.includes("closing soon") ||
    lower.includes("deadline") ||
    lower.includes("जल्द बंद") ||
    lower.includes("শীঘ্রই শেষ");
  const wantsUnifiedSaved =
    lower.includes("saved") ||
    lower.includes("सहेजे गए") ||
    lower.includes("সংরক্ষিত");
  const wantsUnifiedRecommendations =
    wantsUnifiedClosingSoon ||
    wantsUnifiedSaved ||
    lower.includes("best opportunities") ||
    lower.includes("recommend") ||
    lower.includes("for me right now") ||
    lower.includes("ece background") ||
    lower.includes("what should i apply") ||
    lower.includes("सबसे अच्छे अवसर") ||
    lower.includes("मेरे लिए अवसर") ||
    lower.includes("সেরা সুযোগ") ||
    lower.includes("আমার জন্য সুযোগ");

  if (wantsUnifiedRecommendations) {
    const targetHref = wantsUnifiedClosingSoon
      ? "/recommendations?section=closing_soon"
      : wantsUnifiedSaved
      ? "/recommendations?filter=saved"
      : "/recommendations";

    const text = wantsUnifiedClosingSoon
      ? lang === "hi"
        ? "मैंने आपके लिए जल्द बंद होने वाले अवसरों का सेक्शन तैयार किया है। ध्यान दें: ये प्रारंभिक मिलान हैं — अंतिम पात्रता और अंतिम तिथि आधिकारिक पोर्टल पर अवश्य जांचें।"
        : lang === "bn"
        ? "আমি আপনার জন্য শীঘ্রই শেষ হতে চলা সুযোগগুলোর তালিকা তৈরি করেছি। মনে রাখবেন: এগুলো প্রাথমিক মিল — চূড়ান্ত যোগ্যতা ও শেষ তারিখ অফিসিয়াল পোর্টালে যাচাই করুন।"
        : "I've opened the Closing Soon unified recommendations for you. Note: match scores are preliminary guidance — always verify final eligibility and deadlines on the official portal."
      : wantsUnifiedSaved
      ? lang === "hi"
        ? "आप अपने सहेजे गए और ट्रैक किए गए सभी अवसर 'Opportunities For You' पेज पर देख सकते हैं।"
        : lang === "bn"
        ? "আপনি আপনার সংরক্ষিত ও ট্র্যাক করা সব সুযোগ 'Opportunities For You' পেজে দেখতে পারেন।"
        : "You can review all your saved and tracked opportunities in one place on the Opportunities For You page."
      : lang === "hi"
      ? "आपकी प्रोफ़ाइल के आधार पर छात्रवृत्ति, इंटर्नशिप, नौकरी, हैकथॉन और छात्र नेतृत्व के सर्वोत्तम अवसर एक साथ 'Opportunities For You' में रैंक किए गए हैं। ध्यान दें: यह केवल प्रारंभिक पात्रता मार्गदर्शन है — अंतिम पुष्टि आधिकारिक पोर्टल पर करें।"
      : lang === "bn"
      ? "আপনার প্রোফাইল অনুযায়ী বৃত্তি, ইন্টার্নশিপ, চাকরি, হ্যাকাথন এবং স্টুডেন্ট লিডারশিপের সেরা সুযোগগুলো একসাথে 'Opportunities For You'-তে সাজানো হয়েছে। মনে রাখবেন: এটি কেবল প্রাথমিক যোগ্যতা নির্দেশিকা — চূড়ান্ত তথ্য অফিসিয়াল পোর্টালে যাচাই করুন।"
      : "I've ranked your top opportunities across scholarships, internships, jobs, hackathons, and leadership in one unified feed on Opportunities For You. These are preliminary eligibility estimates — please confirm final criteria on each official portal.";

    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        actions: [
          {
            label:
              lang === "hi"
                ? "आपके लिए अवसर खोलें"
                : lang === "bn"
                ? "আপনার জন্য সুযোগ খুলুন"
                : wantsUnifiedClosingSoon
                ? "View Closing Soon"
                : wantsUnifiedSaved
                ? "View Saved Opportunities"
                : "Open Opportunities For You",
            href: targetHref,
          },
        ],
      },
    };
  }

  // Document checklist intent
  if (lower.includes("document") || lower.includes("checklist") || lower.includes("दस्तावेज़") || lower.includes("নথি")) {
    const text =
      lang === "hi"
        ? "ज्यादातर छात्रवृत्तियों के लिए आपको अंकतालिका, पारिवारिक आय प्रमाण पत्र, और कॉलेज बोनाफाइड प्रमाण पत्र की आवश्यकता होती है। मैं आपको दस्तावेज़ सूची पेज पर ले जा सकता हूँ।"
        : lang === "bn"
        ? "বেশিরভাগ বৃত্তির জন্য মার্কশিট, পারিবারিক আয়ের শংসাপত্র এবং কলেজ বোনাফাইড শংসাপত্র প্রয়োজন। আপনি নথিপত্র তালিকা পেজে গিয়ে প্রতিটি নথি টিক দিতে পারেন।"
        : "For most scholarships, you will need your previous marksheet, family income certificate, and college bonafide certificate. You can track them on the Document Checklist page.";
    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        actions: [
          {
            label: lang === "hi" ? "दस्तावेज़ सूची खोलें" : lang === "bn" ? "নথিপত্র তালিকা খুলুন" : "Open Document Checklist",
            href: "/documents",
          },
        ],
      },
    };
  }

  // Application help intent
  if (lower.includes("apply") || lower.includes("application") || lower.includes("आवेदन") || lower.includes("আবেদন")) {
    const text =
      lang === "hi"
        ? "FormSaathi आपकी तैयारी में मदद करता है, लेकिन सुरक्षा के लिए हम कभी भी अपने आप फॉर्म जमा नहीं करते। सबसे पहले अपनी पात्रता जांचें और दस्तावेज़ तैयार करें।"
        : lang === "bn"
        ? "FormSaathi আপনাকে প্রস্তুতিতে সাহায্য করে, তবে নিরাপত্তার জন্য আমরা কখনো নিজে থেকে ফর্ম জমা দিই না। প্রথমে আপনার যোগ্যতা যাচাই করুন এবং নথিপত্র প্রস্তুত করুন।"
        : "FormSaathi guides your preparation step by step, and for your safety we never submit forms automatically. Let's check your eligibility and document readiness first.";
    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        text,
        actions: [
          {
            label: lang === "hi" ? "पात्रता जांच शुरू करें" : lang === "bn" ? "যোগ্যতা যাচাই শুরু করুন" : "Start Eligibility Check",
            href: "/eligibility",
          },
          {
            label: lang === "hi" ? "डेमो छात्रवृत्तियाँ देखें" : lang === "bn" ? "ডেমো বৃত্তি দেখুন" : "Browse Demo Scholarships",
            href: "/scholarships",
          },
        ],
      },
    };
  }

  // Check if profile has missing fields -> ask one question at a time
  const nextQ = getNextMissingQuestion(profile, lang);
  if (nextQ) {
    return {
      detectedUpdates: {},
      reply: {
        role: "assistant",
        lang,
        expectedField: nextQ.field,
        text: nextQ.question,
        actions: nextQ.quickReplies.slice(0, 4).map((q) => ({
          label: q,
          promptText: q,
        })),
      },
    };
  }

  // Profile is complete -> summarize matching scholarships respecting Guest (Demo) vs Signed-In (Official)
  const matchedList = isSignedIn
    ? buildOfficialScholarshipsList(profile, lang)
    : buildMatchedScholarshipsList(profile, lang);

  const text = isSignedIn
    ? lang === "hi"
      ? `आपकी प्रोफ़ाइल (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}) के आधार पर, ${matchedList.length} आधिकारिक छात्रवृत्तियाँ उपयुक्त हो सकती हैं:`
      : lang === "bn"
      ? `আপনার প্রোফাইল (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}) অনুযায়ী ${matchedList.length}টি অফিসিয়াল বৃত্তি মানানসই হতে পারে:`
      : `Based on your profile (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}), here are ${matchedList.length} official scholarships that may fit:`
    : lang === "hi"
    ? `आपकी प्रोफ़ाइल (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}) के आधार पर, आपको ${matchedList.length} डेमो छात्रवृत्तियाँ मिल सकती हैं। नीचे प्रत्येक का कारण देखें:`
    : lang === "bn"
    ? `আপনার প্রোফাইল (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}) অনুযায়ী আপনি ${matchedList.length}টি ডেমো বৃত্তির জন্য যোগ্য হতে পারেন। নিচে কারণ দেখুন:`
    : `Based on your profile (${profile.course}, ${profile.year}, ${profile.institutionType}, ${profile.annualIncome}, ${profile.state}), here are ${matchedList.length} matching demonstration scholarships and why each may fit:`;

  return {
    detectedUpdates: {},
    reply: {
      role: "assistant",
      lang,
      text,
      matchedScholarships: matchedList,
      actions: [
        {
          label: lang === "hi" ? "सभी छात्रवृत्तियाँ देखें" : lang === "bn" ? "সব বৃত্তি দেখুন" : "Browse All Scholarships",
          href: "/scholarships",
        },
        {
          label: lang === "hi" ? "दस्तावेज़ सूची देखें" : lang === "bn" ? "নথিপত্র তালিকা দেখুন" : "View Document Checklist",
          href: "/documents",
        },
      ],
    },
  };
}

export function buildOfficialScholarshipsList(
  profile: StudentProfile,
  lang: Language
): NonNullable<VoiceMessage["matchedScholarships"]> {
  const allOfficial = [
    ...NATIONAL_OFFICIAL_SCHOLARSHIPS,
    ...WEST_BENGAL_SCHOLARSHIPS,
    ...CORPORATE_SCHOLARSHIPS,
  ];
  return allOfficial
    .map((sch) => ({ sch, match: matchNormalizedScholarship(profile, sch) }))
    .filter((x) => x.match.status !== "NOT_ELIGIBLE" && x.match.status !== "CLOSED")
    .sort((a, b) => b.match.percentage - a.match.percentage)
    .slice(0, 3)
    .map(({ sch, match }) => ({
      id: sch.id,
      name: sch.title,
      amount: `${sch.amountLabel} • ${match.percentage}% ${lang === "hi" ? "मिलान" : lang === "bn" ? "মিল" : "Match"}`,
      badge: sch.dataSourceType,
      url: sch.applicationUrl || sch.officialSourceUrl,
      reasons:
        match.satisfied.length > 0
          ? match.satisfied
          : [
              lang === "hi"
                ? "आधिकारिक पोर्टल पर पात्रता और तिथियां जांचें"
                : lang === "bn"
                ? "অফিসিয়াল পোর্টালে যোগ্যতা ও তারিখ যাচাই করুন"
                : "Check official portal for current eligibility & dates",
            ],
    }));
}

export function buildMatchedScholarshipsList(
  profile: StudentProfile,
  lang: Language
): NonNullable<VoiceMessage["matchedScholarships"]> {
  return SCHOLARSHIPS.map((s) => ({
    scholarship: s,
    eval: evaluateEligibility(profile, s, lang),
  }))
    .filter((item) => item.eval.status === "eligible")
    .map((item) => ({
      id: item.scholarship.id,
      name: item.scholarship.name[lang] || item.scholarship.name.en,
      amount: item.scholarship.amountLabel[lang] || item.scholarship.amountLabel.en,
      badge: "DEMO",
      reasons: item.eval.reasons,
    }));
}

function matchesReplyPrefix(text: string, prefixes: string[]): boolean {
  const lower = text.trim().toLowerCase();
  return prefixes.some(
    (w) =>
      lower === w ||
      lower.startsWith(`${w} `) ||
      lower.startsWith(`${w},`) ||
      lower.startsWith(`${w}.`) ||
      lower.startsWith(`${w}!`)
  );
}

export function isAffirmativeReply(text: string): boolean {
  return matchesReplyPrefix(text, [
    "yes",
    "yeah",
    "yep",
    "correct",
    "confirm",
    "right",
    "ok",
    "okay",
    "haan",
    "ha",
    "bilkul",
    "ekdom",
    "thik ache",
    "हाँ",
    "हां",
    "जी हाँ",
    "हाँ",
    "হ্যাঁ",
  ]);
}

export function isNegativeReply(text: string): boolean {
  return matchesReplyPrefix(text, [
    "no",
    "nope",
    "wrong",
    "incorrect",
    "edit",
    "change",
    "nahi",
    "naa",
    "mat karo",
    "नहीं",
    "না",
  ]);
}
