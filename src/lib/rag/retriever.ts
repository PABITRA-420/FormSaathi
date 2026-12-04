import { matchCompetition } from "@/lib/opportunities/competitions/matcher";
import { matchOpportunity } from "@/lib/opportunities/matcher";
import { evaluateEligibility } from "@/lib/scholarships";
import { matchNormalizedScholarship } from "@/lib/scholarships/matcher";
import { Language, StudentProfile } from "@/types";
import { KnowledgeDocument, RetrievedChunk } from "./types";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "am",
  "was",
  "were",
  "be",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "and",
  "or",
  "by",
  "from",
  "what",
  "which",
  "who",
  "when",
  "where",
  "why",
  "how",
  "can",
  "do",
  "does",
  "did",
  "i",
  "me",
  "my",
  "you",
  "your",
  "please",
  "tell",
  "show",
  "give",
  "find",
  "get",
  "about",
  "any",
  "all",
  "need",
  "want",
  "check",
  "list",
  "क्या",
  "कैसे",
  "कौन",
  "कब",
  "मुझे",
  "मेरा",
  "मेरी",
  "के",
  "लिए",
  "में",
  "है",
  "हैं",
  "और",
  "या",
  "की",
  "का",
  "को",
  "से",
  "बताएं",
  "दिखाएं",
  "क्यों",
  "कहाँ",
  "कहां",
  "कौनसा",
  "कौनसी",
  "कैसे",
  "কী",
  "কি",
  "কেন",
  "কখন",
  "কোথায়",
  "কিভাবে",
  "কীভাবে",
  "আমার",
  "আমি",
  "জন্য",
  "এবং",
  "বা",
  "হয়",
  "আছে",
  "দাও",
  "বলো",
  "দেখাও",
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  svmcm: ["vivekananda", "bikash", "bhavan", "west", "bengal"],
  vivekananda: ["svmcm", "bikash", "bengal"],
  bikash: ["svmcm", "vivekananda"],
  aikyashree: ["wbmdfc", "minority", "west", "bengal"],
  minority: ["aikyashree", "wbmdfc"],
  oasis: ["sc", "st", "obc", "backward", "west", "bengal"],
  nsp: ["national", "scholarship", "portal", "otr", "central", "ugc", "aicte"],
  pragati: ["aicte", "female", "women", "girl", "technical"],
  saksham: ["aicte", "disability"],
  csss: ["central", "sector", "moe", "ministry"],
  hdfc: ["parivartan", "ecss", "crisis"],
  parivartan: ["hdfc", "ecss"],
  reliance: ["foundation", "undergraduate", "postgraduate"],
  lnt: ["l&t", "build", "india", "civil", "electrical"],
  "l&t": ["lnt", "build", "india", "civil", "electrical"],
  isro: ["space", "vssc", "iirs", "nrsc", "sac", "trainee"],
  drdo: ["defence", "defense", "laboratory"],
  srfp: ["iasc", "insa", "nasi", "summer", "research", "fellowship"],
  iasc: ["srfp", "research", "fellowship"],
  sih: ["smart", "india", "hackathon"],
  npci: ["dbt", "aadhaar", "bank", "seeding", "rejection"],
  dbt: ["npci", "aadhaar", "bank", "seeding", "rejection"],
  aadhaar: ["npci", "dbt", "privacy", "name", "dob", "mismatch"],
  aadhar: ["npci", "dbt", "privacy", "aadhaar"],
  rejection: ["reject", "rejected", "mistake", "npci", "dbt", "mismatch", "blurry"],
  reject: ["rejection", "mistake", "npci", "dbt"],
  rejected: ["rejection", "mistake", "npci", "dbt"],
  photo: ["size", "kb", "compress", "optimizer", "passport"],
  signature: ["size", "kb", "compress", "optimizer"],
  compress: ["optimizer", "kb", "size", "photo", "scan"],
  size: ["kb", "mb", "limit", "optimizer", "compress", "200", "400", "50"],
  kb: ["size", "limit", "optimizer", "200", "400", "50"],
  fee: ["fees", "free", "scam", "fraud", "charge"],
  fees: ["fee", "free", "scam"],
  scam: ["fraud", "fee", "privacy", "safety"],
  renewal: ["renew", "progress", "calendar", "ics"],
  btech: ["b.tech", "engineering", "degree"],
  be: ["b.tech", "engineering"],
  // Multilingual EN/HI/BN/Hinglish/Banglish bridges
  "छात्रवृत्ति": ["scholarship", "scholarships", "scheme"],
  "छात्रवृत्तियाँ": ["scholarship", "scholarships"],
  "बৃত্তি": ["scholarship"],
  "বৃত্তি": ["scholarship", "scholarships", "scheme"],
  bitti: ["scholarship", "scholarships"],
  chhatravritti: ["scholarship", "scholarships"],
  "दस्तावेज़": ["document", "documents", "certificate", "marksheet", "kb"],
  "नथि": ["document"],
  "নথি": ["document", "documents", "certificate"],
  "নথিপত্র": ["document", "documents", "certificate"],
  kagaj: ["document", "documents"],
  "अस्वीकृत": ["rejection", "reject", "npci", "dbt"],
  "বাতিল": ["rejection", "reject", "npci", "dbt"],
  "आधार": ["aadhaar", "npci", "dbt", "privacy"],
  "আধার": ["aadhaar", "npci", "dbt", "privacy"],
  "बैंक": ["bank", "npci", "dbt", "passbook"],
  "ব্যাংক": ["bank", "npci", "dbt", "passbook"],
  "आय": ["income", "certificate", "lakh"],
  "আয়": ["income", "certificate", "lakh"],
  "इंटर्नशिप": ["internship", "internships"],
  "ইন্টার্নশিপ": ["internship", "internships"],
  "नौकरी": ["job", "jobs", "fresher"],
  "চাকরি": ["job", "jobs", "fresher"],
  "रिसर्च": ["research", "fellowship", "srfp"],
  "গবেষণা": ["research", "fellowship", "srfp"],
  "हैकथॉन": ["hackathon", "sih"],
  "হ্যাকাথন": ["hackathon", "sih"],
  "नवीनीकरण": ["renewal", "calendar", "progress"],
  "নবায়ন": ["renewal", "calendar", "progress"],
  "फ़ोटो": ["photo", "kb", "size", "optimizer"],
  "ছবি": ["photo", "kb", "size", "optimizer"],
  "साइज": ["size", "kb", "optimizer"],
  "সাইজ": ["size", "kb", "optimizer"],
  "अल्पसंख्यक": ["minority", "aikyashree"],
  "সংখ্যালঘু": ["minority", "aikyashree"],
};

const PLURAL_STEM_MAP: Record<string, string> = {
  scholarships: "scholarship",
  internships: "internship",
  jobs: "job",
  hackathons: "hackathon",
  competitions: "competition",
  fellowships: "fellowship",
  documents: "document",
  mistakes: "mistake",
  schemes: "scheme",
  grants: "grant",
  degrees: "degree",
  branches: "branch",
  colleges: "college",
  students: "student",
  certificates: "certificate",
  marksheets: "marksheet",
  renewals: "renewal",
  fees: "fee",
};

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[₹,;:!?()[\]{}"'“”‘’/\\|•→–—]/g, " ")
    .split(/\s+/)
    .map((tok) => {
      const clean = tok.replace(/^\.+|\.+$/g, "").trim();
      return PLURAL_STEM_MAP[clean] || clean;
    })
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

export function expandQueryTerms(query: string): string[] {
  const baseTokens = tokenizeText(query);
  const expanded = new Set<string>(baseTokens);

  for (const token of baseTokens) {
    const cleanDot = token.replace(/\./g, "");
    if (cleanDot !== token && cleanDot.length >= 2) expanded.add(cleanDot);

    const syns = QUERY_SYNONYMS[token] || QUERY_SYNONYMS[cleanDot];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }

  return Array.from(expanded);
}

function buildSnippet(doc: KnowledgeDocument): string {
  const parts = [
    doc.facts.benefit ? `Support: ${doc.facts.benefit}` : "",
    doc.facts.eligibility ? `Eligibility: ${doc.facts.eligibility}` : "",
    doc.facts.documents && doc.facts.documents.length > 0
      ? `Docs: ${doc.facts.documents.slice(0, 4).join(", ")}`
      : "",
  ].filter(Boolean);
  return parts.join(" • ") || doc.description.slice(0, 180);
}

function evaluateProfileFit(
  doc: KnowledgeDocument,
  profile: StudentProfile,
  lang: Language
): { pct?: number; status?: string } {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (doc.rawScholarship) {
    const res = matchNormalizedScholarship(profile, doc.rawScholarship, todayIso);
    return { pct: res.percentage, status: res.status };
  }
  if (doc.rawDemoScholarship) {
    const res = evaluateEligibility(profile, doc.rawDemoScholarship, lang);
    return { pct: res.score, status: res.status };
  }
  if (doc.rawOpportunity) {
    const isComp =
      Boolean(doc.rawOpportunity.competitionSubCategory) ||
      ["hackathon", "competition", "ambassador", "fellowship"].includes(
        doc.rawOpportunity.category
      );
    const res = isComp
      ? matchCompetition(profile, doc.rawOpportunity, todayIso)
      : matchOpportunity(profile, doc.rawOpportunity, todayIso);
    return { pct: res.percentage, status: res.eligibilityStatus };
  }
  return {};
}

export function retrieveRelevantChunks(params: {
  query: string;
  docs: KnowledgeDocument[];
  profile: StudentProfile;
  lang: Language;
  topK?: number;
}): RetrievedChunk[] {
  const { query, docs, profile, lang, topK = 4 } = params;
  const queryTerms = expandQueryTerms(query);
  const queryLower = query.toLowerCase();

  // Precompute document corpus tokens & IDF
  const corpusFields = docs.map((doc) => {
    const titleTokens = new Set(tokenizeText(`${doc.title} ${doc.id}`));
    const orgTokens = new Set(tokenizeText(`${doc.organisation} ${doc.sourceName}`));
    const keyTokens = new Set(tokenizeText(doc.keywords.join(" ")));
    const factTokens = new Set(
      tokenizeText(
        `${doc.facts.benefit || ""} ${doc.facts.eligibility || ""} ${(doc.facts.documents || []).join(" ")} ${doc.facts.freshVsRenewal || ""}`
      )
    );
    const descTokens = new Set(
      tokenizeText(`${doc.description} ${doc.facts.verificationNotes || ""}`)
    );
    const allTokens = new Set([
      ...titleTokens,
      ...orgTokens,
      ...keyTokens,
      ...factTokens,
      ...descTokens,
    ]);
    return { doc, titleTokens, orgTokens, keyTokens, factTokens, descTokens, allTokens };
  });

  const N = Math.max(1, corpusFields.length);
  const idfMap = new Map<string, number>();
  for (const term of queryTerms) {
    let df = 0;
    for (const entry of corpusFields) {
      if (
        entry.allTokens.has(term) ||
        Array.from(entry.allTokens).some((dt) => dt.startsWith(term) && term.length >= 6)
      ) {
        df += 1;
      }
    }
    idfMap.set(term, Math.log(1 + (N - df + 0.5) / (df + 0.5)));
  }

  const wantsScholarship = queryTerms.some((t) =>
    ["scholarship", "scholarships", "scheme", "schemes"].includes(t)
  );
  const wantsInternship = queryTerms.some((t) =>
    ["internship", "internships", "intern"].includes(t)
  );
  const wantsJob = queryTerms.some((t) => ["job", "jobs", "fresher", "career"].includes(t));
  const wantsResearch = queryTerms.some((t) =>
    ["research", "fellowship", "srfp"].includes(t)
  );
  const wantsHackathon = queryTerms.some((t) =>
    ["hackathon", "hackathons", "competition", "sih", "ambassador"].includes(t)
  );
  const wantsGuidance = queryTerms.some((t) =>
    [
      "rejection",
      "reject",
      "npci",
      "dbt",
      "aadhaar",
      "mistake",
      "kb",
      "size",
      "compress",
      "photo",
      "signature",
      "scam",
      "fee",
      "privacy",
    ].includes(t)
  );

  const hasSpecificNamedQuery = corpusFields.some((c) => {
    const titleWords = tokenizeText(c.doc.title);
    return titleWords.some((w) => w.length >= 4 && queryLower.includes(w));
  });

  const scored: RetrievedChunk[] = [];

  for (const entry of corpusFields) {
    let lexicalScore = 0;
    const matchedTerms: string[] = [];

    for (const term of queryTerms) {
      const idf = idfMap.get(term) ?? 1;
      let fieldWeight = 0;
      const matchToken = (set: Set<string>) =>
        set.has(term) ||
        (term.length >= 6 && Array.from(set).some((t) => t.startsWith(term)));

      if (matchToken(entry.titleTokens)) fieldWeight += 3.8;
      if (matchToken(entry.orgTokens)) fieldWeight += 2.4;
      if (matchToken(entry.keyTokens)) fieldWeight += 2.4;
      if (matchToken(entry.factTokens)) fieldWeight += 1.8;
      if (matchToken(entry.descTokens)) fieldWeight += 1.1;

      if (fieldWeight > 0) {
        lexicalScore += fieldWeight * idf;
        matchedTerms.push(term);
      }
    }

    // Category alignment boost
    if (wantsScholarship && entry.doc.category === "scholarship") lexicalScore += 1.6;
    if (wantsInternship && entry.doc.category === "internship") lexicalScore += 1.8;
    if (wantsJob && entry.doc.category === "job") lexicalScore += 1.8;
    if (wantsResearch && (entry.doc.category === "research" || entry.doc.category === "fellowship")) {
      lexicalScore += 2.0;
    }
    if (
      wantsHackathon &&
      ["hackathon", "competition", "ambassador"].includes(entry.doc.category)
    ) {
      lexicalScore += 2.0;
    }
    if (wantsGuidance && (entry.doc.category === "guidance" || entry.doc.category === "platform")) {
      lexicalScore += 2.4;
    }

    const { pct, status } = evaluateProfileFit(entry.doc, profile, lang);

    // Profile-aware reranking (soft boost unless user named a specific scheme explicitly)
    let profileBoost = 0;
    if (typeof pct === "number") {
      if (status === "NOT_ELIGIBLE" || status === "ineligible" || status === "CLOSED" || status === "expired") {
        profileBoost = hasSpecificNamedQuery ? -0.5 : -3.0;
      } else {
        profileBoost = (pct / 100) * 2.2;
        if (
          profile.state &&
          entry.doc.constraints?.states &&
          entry.doc.constraints.states.some(
            (st) => st.toLowerCase() === profile.state.toLowerCase()
          )
        ) {
          profileBoost += 1.8;
        }
        if (
          profile.branch &&
          entry.doc.constraints?.branches &&
          entry.doc.constraints.branches.some((b) =>
            b.toLowerCase().includes(profile.branch!.toLowerCase())
          )
        ) {
          profileBoost += 1.0;
        }
      }
    }

    const totalScore = Math.round((lexicalScore + profileBoost) * 100) / 100;
    if (lexicalScore > 0.35 || (wantsScholarship && entry.doc.category === "scholarship" && typeof pct === "number" && pct >= 50)) {
      scored.push({
        doc: entry.doc,
        score: totalScore,
        matchedTerms: Array.from(new Set(matchedTerms)),
        profileMatchPct: pct,
        profileStatus: status,
        snippet: buildSnippet(entry.doc),
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}
