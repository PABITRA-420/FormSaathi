import { Language, NormalizedScholarship, Scholarship } from "@/types";
import { t } from "@/lib/i18n";

export interface PlainLanguageSummary {
  howMuch: string;
  whoQualifies: string;
  exactDocs: string[];
}

export interface RejectionMistakeTip {
  id: string;
  title: Record<Language, string>;
  detail: Record<Language, string>;
}

export const PRE_APPLICATION_MISTAKES: RejectionMistakeTip[] = [
  {
    id: "npci-dbt",
    title: {
      en: "Bank account not seeded with Aadhaar (NPCI DBT)",
      hi: "बैंक खाता आधार (NPCI DBT) से सीड न होना",
      bn: "ব্যাংক অ্যাকাউন্ট আধারের (NPCI DBT) সাথে লিংক না থাকা",
    },
    detail: {
      en: "Most government scholarships fail during payout if your bank account is not NPCI-DBT enabled. Confirm with your bank branch before applying.",
      hi: "यदि आपका बैंक खाता NPCI-DBT सक्षम नहीं है तो सरकारी छात्रवृत्ति का पैसा अटक सकता है। आवेदन से पहले बैंक में जांच कराएं।",
      bn: "ব্যাংক অ্যাকাউন্ট NPCI-DBT সক্রিয় না থাকলে সরকারি বৃত্তির টাকা আটকে যায়। আবেদনের আগে ব্যাংকে নিশ্চিত করুন।",
    },
  },
  {
    id: "name-mismatch",
    title: {
      en: "Name or Date of Birth mismatch",
      hi: "नाम या जन्मतिथि में अंतर",
      bn: "নাম বা জন্মতারিখের অমিল",
    },
    detail: {
      en: "Spelling, initials, and DOB must match character-for-character across Aadhaar, 10th/12th marksheet, and bank passbook.",
      hi: "आधार, अंकतालिका और बैंक पासबुक में नाम की स्पेलिंग और जन्मतिथि बिल्कुल एक जैसी होनी चाहिए।",
      bn: "আধার, মার্কশিট এবং ব্যাংক পাসবুকে নামের বানান ও জন্মতারিখ হুবহু এক হতে হবে।",
    },
  },
  {
    id: "expired-cert",
    title: {
      en: "Outdated income or caste certificate",
      hi: "पुराना आय या जाति प्रमाण पत्र",
      bn: "পুরনো আয় বা জাতিগত শংসাপত্র",
    },
    detail: {
      en: "Always upload an income/domicile certificate issued by a competent authority for the current financial/academic year.",
      hi: "हमेशा चालू वित्तीय/शैक्षणिक वर्ष के लिए सक्षम अधिकारी द्वारा जारी आय/निवास प्रमाण पत्र अपलोड करें।",
      bn: "সবসময় চলতি অর্থবছরের জন্য উপযুক্ত কর্তৃপক্ষের দেওয়া আয়/বাসস্থান শংসাপত্র আপলোড করুন।",
    },
  },
  {
    id: "blurry-scan",
    title: {
      en: "Blurry scans or wrong file size",
      hi: "धुंधला स्कैन या गलत फ़ाइल साइज",
      bn: "ঝাপসা স্ক্যান বা ভুল ফাইল সাইজ",
    },
    detail: {
      en: "Avoid cropped corners, shadows, or exceeding portal KB/MB limits. Keep clear PDF/JPG scans under the stated size.",
      hi: "दस्तावेज़ के कोने न कटें और फ़ाइल साइज पोर्टल की सीमा के भीतर रखें। साफ PDF/JPG स्कैन अपलोड करें।",
      bn: "নথির কোণা যেন না কাটে এবং ফাইল সাইজ পোর্টালের সীমার মধ্যে থাকে তা নিশ্চিত করুন।",
    },
  },
];

const DOC_KEYWORD_MAP: Array<{ pattern: RegExp; docId: string }> = [
  { pattern: /marksheet|scorecard|transcript|grade/i, docId: "doc-marksheet" },
  { pattern: /income/i, docId: "doc-income" },
  { pattern: /bonafide|enrollment|admission|college id|student id/i, docId: "doc-bonafide" },
  { pattern: /bank|passbook|ifsc|account/i, docId: "doc-passbook-note" },
  { pattern: /sop|statement of purpose|essay/i, docId: "doc-sop" },
  { pattern: /domicile|residence|resident/i, docId: "doc-domicile" },
  { pattern: /fee|tuition|receipt/i, docId: "doc-fee-receipt" },
  { pattern: /first[- ]?gen|declaration/i, docId: "doc-firstgen-decl" },
];

export interface DocumentReadinessResult {
  readyCount: number;
  totalCount: number;
  isReady: boolean;
  missingLabels: string[];
  matchedDocIds: string[];
}

export function evaluateDocumentReadiness(
  requiredDocLabels: string[],
  checkedDocs: Record<string, boolean>
): DocumentReadinessResult {
  const uniqueLabels = Array.from(
    new Set(requiredDocLabels.map((l) => l.trim()).filter(Boolean))
  );

  if (uniqueLabels.length === 0) {
    return {
      readyCount: 0,
      totalCount: 0,
      isReady: false,
      missingLabels: [],
      matchedDocIds: [],
    };
  }

  let readyCount = 0;
  const missingLabels: string[] = [];
  const matchedDocIds: string[] = [];

  for (const label of uniqueLabels) {
    const mapping = DOC_KEYWORD_MAP.find((entry) => entry.pattern.test(label));
    if (mapping) {
      matchedDocIds.push(mapping.docId);
      if (checkedDocs[mapping.docId]) {
        readyCount++;
      } else {
        missingLabels.push(label);
      }
    } else {
      missingLabels.push(label);
    }
  }

  return {
    readyCount,
    totalCount: uniqueLabels.length,
    isReady: readyCount === uniqueLabels.length,
    missingLabels,
    matchedDocIds: Array.from(new Set(matchedDocIds)),
  };
}

export function evaluateDemoDocumentReadiness(
  docs: Array<{ id: string; label: string }>,
  checkedDocs: Record<string, boolean>
): DocumentReadinessResult {
  if (docs.length === 0) {
    return {
      readyCount: 0,
      totalCount: 0,
      isReady: false,
      missingLabels: [],
      matchedDocIds: [],
    };
  }

  let readyCount = 0;
  const missingLabels: string[] = [];
  const matchedDocIds: string[] = [];

  for (const d of docs) {
    matchedDocIds.push(d.id);
    if (checkedDocs[d.id]) {
      readyCount++;
    } else {
      missingLabels.push(d.label);
    }
  }

  return {
    readyCount,
    totalCount: docs.length,
    isReady: readyCount === docs.length,
    missingLabels,
    matchedDocIds,
  };
}

export function getPlainLanguageSummary(
  s: NormalizedScholarship,
  lang: Language
): PlainLanguageSummary {
  const howMuch = s.benefitType
    ? `${s.amountLabel} (${s.benefitType})`
    : s.amountLabel;

  const qualParts: string[] = [];
  if (s.eligibleDegrees.length > 0) {
    qualParts.push(s.eligibleDegrees.slice(0, 4).join(", "));
  }
  if (s.eligibleStates.length > 0) {
    qualParts.push(
      lang === "hi"
        ? `निवासी: ${s.eligibleStates.join(", ")}`
        : lang === "bn"
        ? `রাজ্য: ${s.eligibleStates.join(", ")}`
        : `Residents of ${s.eligibleStates.join(", ")}`
    );
  } else {
    qualParts.push(
      lang === "hi" ? "अखिल भारतीय" : lang === "bn" ? "সর্বভারতীয়" : "All India"
    );
  }
  if (s.maxIncomeLakh !== null) {
    qualParts.push(
      lang === "hi"
        ? `पारिवारिक आय ≤ ₹${s.maxIncomeLakh} लाख`
        : lang === "bn"
        ? `পারিবারিক আয় ≤ ₹${s.maxIncomeLakh} লক্ষ`
        : `Family income ≤ ₹${s.maxIncomeLakh} Lakh`
    );
  }
  if (s.minAcademicPercentage !== null) {
    qualParts.push(
      lang === "hi"
        ? `न्यूनतम ${s.minAcademicPercentage}% अंक`
        : lang === "bn"
        ? `ন্যূনতম ${s.minAcademicPercentage}% নম্বর`
        : `Min ${s.minAcademicPercentage}% marks`
    );
  }
  if (s.specialConditions.length > 0 && qualParts.length < 4) {
    qualParts.push(s.specialConditions[0]);
  }

  const exactDocs =
    s.requiredDocuments.length > 0
      ? s.requiredDocuments
      : ["Marksheet", "Income Certificate", "Bonafide Certificate", "Bank Passbook"];

  return {
    howMuch,
    whoQualifies: qualParts.join(" • "),
    exactDocs,
  };
}

export function getDemoPlainLanguageSummary(
  s: Scholarship,
  lang: Language
): PlainLanguageSummary {
  const c = s.eligibilityCriteria;
  const qualParts: string[] = [];
  if (c.courses.length > 0) qualParts.push(c.courses.slice(0, 4).join(", "));
  if (c.states.length > 0) {
    qualParts.push(c.states.join(", "));
  } else {
    qualParts.push(
      lang === "hi" ? "अखिल भारतीय" : lang === "bn" ? "সর্বভারতীয়" : "All India"
    );
  }
  if (c.maxIncomeLakh !== null) {
    qualParts.push(`Income ≤ ₹${c.maxIncomeLakh}L`);
  }

  return {
    howMuch: t(s.amountLabel, lang),
    whoQualifies: qualParts.join(" • "),
    exactDocs: s.requiredDocuments.map((d) => t(d.label, lang)),
  };
}
