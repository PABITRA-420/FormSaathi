import { t } from "@/lib/i18n";
import { DEMO_OPPORTUNITIES } from "@/lib/opportunities/sources";
import { OFFICIAL_COMPETITION_DIRECTORIES } from "@/lib/opportunities/competitions/providers/officialDirectories";
import { OFFICIAL_INDIAN_JOB_SOURCES } from "@/lib/opportunities/providers/indianOfficialJobs";
import { OFFICIAL_INDIAN_INTERNSHIP_SOURCES } from "@/lib/opportunities/providers/indianOfficialSources";
import { UnifiedOpportunity } from "@/lib/opportunities/unified/types";
import { SCHOLARSHIPS } from "@/lib/scholarships";
import { PRE_APPLICATION_MISTAKES } from "@/lib/scholarships/guidance";
import { CORPORATE_SCHOLARSHIPS } from "@/lib/scholarships/providers/corporate";
import { NATIONAL_OFFICIAL_SCHOLARSHIPS } from "@/lib/scholarships/providers/national";
import { WEST_BENGAL_SCHOLARSHIPS } from "@/lib/scholarships/providers/westBengal";
import { Language, NormalizedScholarship, Opportunity } from "@/types";
import { KnowledgeCategory, KnowledgeDocument } from "./types";

function mapScholarshipToKnowledgeDoc(sch: NormalizedScholarship): KnowledgeDocument {
  const eligibilityParts = [
    sch.eligibleDegrees.length > 0 ? `Degrees: ${sch.eligibleDegrees.join(", ")}` : "",
    sch.eligibleBranches.length > 0 ? `Branches: ${sch.eligibleBranches.join(", ")}` : "",
    sch.eligibleStates.length > 0 ? `States: ${sch.eligibleStates.join(", ")}` : "All India",
    sch.maxIncomeLakh !== null ? `Family income ≤ ₹${sch.maxIncomeLakh} Lakh` : "",
    sch.minAcademicPercentage !== null ? `Min ${sch.minAcademicPercentage}% marks` : "",
    ...sch.specialConditions,
  ].filter(Boolean);

  return {
    id: `rag-sch-${sch.id}`,
    isDemo: sch.isDemo,
    title: sch.title,
    organisation: sch.provider,
    category: "scholarship",
    sourceName: sch.sourceName,
    sourceBadge: sch.dataSourceType,
    url: sch.applicationUrl || sch.officialSourceUrl,
    description: sch.description,
    keywords: [
      sch.category,
      sch.scholarshipType,
      ...sch.eligibleDegrees,
      ...sch.eligibleBranches,
      ...sch.eligibleStates,
      ...sch.requiredDocuments,
    ],
    facts: {
      benefit: `${sch.amountLabel}${sch.benefitType ? ` (${sch.benefitType})` : ""}`,
      eligibility: eligibilityParts.join(" • "),
      documents: sch.requiredDocuments,
      deadline: sch.deadline,
      freshVsRenewal: sch.freshVsRenewalNote,
      verificationNotes: sch.verificationNotes,
    },
    constraints: {
      degrees: sch.eligibleDegrees,
      branches: sch.eligibleBranches,
      academicYears: sch.eligibleAcademicYears,
      states: sch.eligibleStates,
      maxIncomeLakh: sch.maxIncomeLakh,
      institutionTypes: sch.eligibleInstitutionTypes,
    },
    rawScholarship: sch,
  };
}

function mapOpportunityToKnowledgeDoc(opp: Opportunity): KnowledgeDocument {
  const category: KnowledgeCategory =
    opp.engineeringDomain === "research" && opp.category === "internship"
      ? "research"
      : (opp.category as KnowledgeCategory);

  return {
    id: `rag-opp-${opp.id}`,
    isDemo: opp.isDemo,
    title: opp.title,
    organisation: opp.organisation,
    category,
    sourceName: opp.sourceName,
    sourceBadge: opp.sourceBadge || (opp.isDemo ? "DEMO" : "OFFICIAL SOURCE"),
    url: opp.isDemo ? null : opp.applicationUrl || opp.sourceUrl,
    description: opp.description,
    keywords: [
      opp.category,
      opp.workMode,
      opp.location,
      opp.engineeringDomain || "",
      opp.competitionSubCategory || "",
      opp.experienceClassification || "",
      ...opp.requiredDegrees,
      ...opp.requiredBranches,
      ...opp.requiredSkills,
    ].filter(Boolean),
    facts: {
      benefit: opp.prizeOrReward || opp.stipendOrSalary,
      eligibility: opp.eligibilityCriteria,
      deadline: opp.deadline,
      verificationNotes: `${opp.location} • ${opp.workMode}${opp.eventDatesLabel ? ` • ${opp.eventDatesLabel}` : ""}`,
    },
    constraints: {
      degrees: opp.requiredDegrees,
      branches: opp.requiredBranches,
      academicYears: opp.eligibleYears,
      institutionTypes: opp.institutionTypes,
      maxIncomeLakh: opp.maxIncomeLakh,
    },
    rawOpportunity: opp,
  };
}

function mapUnifiedToKnowledgeDoc(item: UnifiedOpportunity): KnowledgeDocument | null {
  if (item.originalScholarship) {
    return mapScholarshipToKnowledgeDoc(item.originalScholarship);
  }
  if (item.originalOpportunity) {
    return mapOpportunityToKnowledgeDoc(item.originalOpportunity);
  }
  return null;
}

function buildStaticGuidanceDocs(lang: Language): KnowledgeDocument[] {
  const mistakeDocs: KnowledgeDocument[] = PRE_APPLICATION_MISTAKES.map((tip) => ({
    id: `rag-guide-${tip.id}`,
    isDemo: false,
    title: tip.title[lang] || tip.title.en,
    organisation: "FormSaathi Rejection Shield",
    category: "guidance",
    sourceName: "FormSaathi Rejection Shield",
    sourceBadge: "VERIFIED GUIDE",
    url: "/documents",
    description: `${tip.title.en}. ${tip.detail.en} | ${tip.title[lang]} ${tip.detail[lang]}`,
    keywords: [
      "rejection",
      "rejected",
      "mistake",
      "npci",
      "dbt",
      "aadhaar",
      "bank",
      "mismatch",
      "dob",
      "certificate",
      "income",
      "caste",
      "scan",
      "kb",
      "mb",
      "pdf",
      "jpg",
    ],
    facts: {
      benefit: tip.title[lang],
      eligibility: tip.detail[lang],
      verificationNotes: tip.detail.en,
    },
  }));

  const docSpecsDoc: KnowledgeDocument = {
    id: "rag-guide-doc-sizes",
    isDemo: false,
    title:
      lang === "hi"
        ? "पोर्टल दस्तावेज़ साइज, फ़ोटो और स्कैन दिशानिर्देश (NSP, SVMCM)"
        : lang === "bn"
        ? "পোর্টাল নথির সাইজ, ছবি ও স্ক্যানের নিয়ম (NSP, SVMCM)"
        : "Portal Document Size, Photo & Scan Guidelines (NSP, SVMCM)",
    organisation: "FormSaathi Document Optimizer",
    category: "guidance",
    sourceName: "FormSaathi Document Optimizer",
    sourceBadge: "VERIFIED GUIDE",
    url: "/documents",
    description:
      "Standard Indian scholarship portal file limits: Passport Photo 20–50 KB (max 420px wide), Signature Scan 10–20 KB (max 320px), NSP Portal Scan ≤ 200 KB, SVMCM Portal Scan ≤ 400 KB. Pro members can compress JPG/PNG locally in the browser without uploading files to any server.",
    keywords: [
      "photo",
      "signature",
      "size",
      "kb",
      "mb",
      "compress",
      "optimizer",
      "nsp",
      "svmcm",
      "scan",
      "pdf",
      "jpg",
      "upload",
      "document",
    ],
    facts: {
      benefit: "100% browser-only local size check & compression (no server uploads)",
      eligibility:
        "Passport Photo: 20–50 KB • Signature: 10–20 KB • NSP Scan: ≤ 200 KB • SVMCM Scan: ≤ 400 KB",
      documents: [
        "Passport Photo (20–50 KB)",
        "Signature Scan (10–20 KB)",
        "NSP Scan (≤ 200 KB)",
        "SVMCM Scan (≤ 400 KB)",
      ],
    },
  };

  const privacySafetyDoc: KnowledgeDocument = {
    id: "rag-guide-privacy-safety",
    isDemo: false,
    title:
      lang === "hi"
        ? "FormSaathi गोपनीयता, सुरक्षा और शून्य-शुल्क नीति"
        : lang === "bn"
        ? "FormSaathi গোপনীয়তা, নিরাপত্তা ও বিনামূল্যের নীতি"
        : "FormSaathi Privacy, Safety & Zero-Fee Policy",
    organisation: "FormSaathi Safety Policy",
    category: "platform",
    sourceName: "FormSaathi Safety Charter",
    sourceBadge: "OFFICIAL POLICY",
    url: "/help",
    description:
      "FormSaathi never asks for Aadhaar numbers, bank passwords, OTPs, or sensitive documents, and never auto-submits external forms. Legitimate government & CSR scholarships never charge registration fees — always verify and apply directly on official portals such as scholarships.gov.in or svmcm.wb.gov.in.",
    keywords: [
      "privacy",
      "aadhaar",
      "aadhar",
      "otp",
      "bank",
      "password",
      "fee",
      "fees",
      "free",
      "scam",
      "fraud",
      "safe",
      "safety",
      "auto",
      "submit",
    ],
    facts: {
      benefit: "100% free official portal guidance; zero Aadhaar/OTP collection",
      eligibility:
        "Guests explore Demo items safely; Signed-In accounts unlock official/live listings & Supabase cloud sync.",
    },
  };

  const platformWorkflowsDoc: KnowledgeDocument = {
    id: "rag-platform-tools",
    isDemo: false,
    title:
      lang === "hi"
        ? "FormSaathi टूल्स: 60-सेकंड पात्रता जांच, रिन्यूअल ट्रैकर, हेल्पडेस्क और Pro"
        : lang === "bn"
        ? "FormSaathi টুলস: ৬০-সেকেন্ডের যোগ্যতা যাচাই, নবায়ন ট্র্যাকার, হেল্পডেস্ক ও Pro"
        : "FormSaathi Tools: 60-Second Eligibility Check, Renewal Tracker, Helpdesk & Pro",
    organisation: "FormSaathi Platform",
    category: "platform",
    sourceName: "FormSaathi Platform Guide",
    sourceBadge: "PLATFORM GUIDE",
    url: "/recommendations",
    description:
      "Use /eligibility for the 6-step 60-Second Eligibility Quiz (signed-in only), /progress for Application Status & Multi-Year Renewal Tracking with Google Calendar and .ics reminders, /helpdesk for 20-second Cyber Café & College Helpdesk slips + batch CSV, /recommendations for unified ranked opportunities, and /pro for EN/HI/BN SOP & Financial-Need drafting.",
    keywords: [
      "eligibility",
      "quiz",
      "renewal",
      "calendar",
      "ics",
      "progress",
      "helpdesk",
      "cyber",
      "cafe",
      "csv",
      "sop",
      "pro",
      "resume",
      "recommendations",
    ],
    facts: {
      benefit:
        "Eligibility quiz (/eligibility), Renewal .ics & Google Calendar (/progress), Walk-in Helpdesk (/helpdesk), SOP Studio (/pro)",
      eligibility: "Core discovery, checklists, calendar reminders, and 20s helpdesk are free forever.",
    },
  };

  return [...mistakeDocs, docSpecsDoc, privacySafetyDoc, platformWorkflowsDoc];
}

export function buildKnowledgeBase(options: {
  isSignedIn: boolean;
  lang: Language;
  liveItems?: UnifiedOpportunity[];
}): KnowledgeDocument[] {
  const { isSignedIn, lang, liveItems } = options;
  const docs: KnowledgeDocument[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (doc: KnowledgeDocument | null) => {
    if (!doc || seenIds.has(doc.id)) return;
    seenIds.add(doc.id);
    docs.push(doc);
  };

  if (!isSignedIn) {
    // Guest Mode: ONLY Demo catalog + static platform/rejection guidance
    for (const demo of SCHOLARSHIPS) {
      pushUnique({
        id: `rag-demo-${demo.id}`,
        isDemo: true,
        title: `${t(demo.name, lang)} (DEMO)`,
        organisation: t(demo.provider, lang),
        category: "scholarship",
        sourceName: "FormSaathi Demo Catalog",
        sourceBadge: "DEMO",
        url: null,
        description: `${t(demo.summary, lang)} ${t(demo.verifiedPortalNote, lang)}`,
        keywords: [
          demo.category,
          ...demo.eligibilityCriteria.courses,
          ...demo.eligibilityCriteria.states,
          ...demo.requiredDocuments.map((d) => t(d.label, lang)),
        ],
        facts: {
          benefit: t(demo.amountLabel, lang),
          eligibility: [
            demo.eligibilityCriteria.courses.join(", "),
            demo.eligibilityCriteria.states.length > 0
              ? demo.eligibilityCriteria.states.join(", ")
              : "All India",
            demo.eligibilityCriteria.maxIncomeLakh !== null
              ? `Income ≤ ₹${demo.eligibilityCriteria.maxIncomeLakh}L`
              : "",
          ]
            .filter(Boolean)
            .join(" • "),
          documents: demo.requiredDocuments.map((d) => t(d.label, lang)),
          deadline: t(demo.deadlineLabel, lang),
          verificationNotes: t(demo.verifiedPortalNote, lang),
        },
        constraints: {
          degrees: demo.eligibilityCriteria.courses,
          academicYears: demo.eligibilityCriteria.years,
          states: demo.eligibilityCriteria.states,
          maxIncomeLakh: demo.eligibilityCriteria.maxIncomeLakh,
          institutionTypes: demo.eligibilityCriteria.institutionTypes,
        },
        rawDemoScholarship: demo,
      });
    }
    for (const demoOpp of DEMO_OPPORTUNITIES) {
      pushUnique(mapOpportunityToKnowledgeDoc({ ...demoOpp, isDemo: true }));
    }
  } else {
    // Signed-In Mode: Real official + live opportunities (no DEMO items)
    for (const sch of [
      ...NATIONAL_OFFICIAL_SCHOLARSHIPS,
      ...WEST_BENGAL_SCHOLARSHIPS,
      ...CORPORATE_SCHOLARSHIPS,
    ]) {
      pushUnique(mapScholarshipToKnowledgeDoc(sch));
    }

    if (Array.isArray(liveItems) && liveItems.length > 0) {
      for (const item of liveItems) {
        if (item.isDemo) continue;
        pushUnique(mapUnifiedToKnowledgeDoc(item));
      }
    }

    for (const opp of [
      ...OFFICIAL_INDIAN_INTERNSHIP_SOURCES,
      ...OFFICIAL_INDIAN_JOB_SOURCES,
      ...OFFICIAL_COMPETITION_DIRECTORIES,
    ]) {
      pushUnique(mapOpportunityToKnowledgeDoc(opp));
    }
  }

  for (const guide of buildStaticGuidanceDocs(lang)) {
    pushUnique(guide);
  }

  return docs;
}
