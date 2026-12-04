import { Language, RagCitation, StudentProfile, VoiceMessage } from "@/types";
import { RagAnswerResult, RetrievedChunk } from "./types";

function detectQueryFocus(queryLower: string) {
  return {
    wantsCompare:
      queryLower.includes("compare") ||
      queryLower.includes(" vs ") ||
      queryLower.includes("versus") ||
      queryLower.includes("difference") ||
      queryLower.includes("better") ||
      queryLower.includes("तुलना") ||
      queryLower.includes("पार्थक्य") ||
      queryLower.includes("পার্থক্য"),
    wantsDocs:
      queryLower.includes("document") ||
      queryLower.includes("documents") ||
      queryLower.includes("doc ") ||
      queryLower.includes("kagaj") ||
      queryLower.includes("kb") ||
      queryLower.includes("size") ||
      queryLower.includes("photo") ||
      queryLower.includes("signature") ||
      queryLower.includes("दस्तावेज़") ||
      queryLower.includes("নথি") ||
      queryLower.includes("নথিপত্র"),
    wantsAmount:
      queryLower.includes("how much") ||
      queryLower.includes("amount") ||
      queryLower.includes("stipend") ||
      queryLower.includes("money") ||
      queryLower.includes("benefit") ||
      queryLower.includes("prize") ||
      queryLower.includes("कितना") ||
      queryLower.includes("कितनी") ||
      queryLower.includes("राशि") ||
      queryLower.includes("কত") ||
      queryLower.includes("টাকা"),
    wantsEligibility:
      queryLower.includes("eligible") ||
      queryLower.includes("eligibility") ||
      queryLower.includes("qualify") ||
      queryLower.includes("criteria") ||
      queryLower.includes("who can") ||
      queryLower.includes("पात्र") ||
      queryLower.includes("যোগ্য"),
    wantsDeadline:
      queryLower.includes("deadline") ||
      queryLower.includes("last date") ||
      queryLower.includes("when") ||
      queryLower.includes("renewal") ||
      queryLower.includes("अंतिम") ||
      queryLower.includes("শেষ তারিখ") ||
      queryLower.includes("नবায়ন"),
  };
}

function buildCitations(chunks: RetrievedChunk[]): RagCitation[] {
  return chunks.map(({ doc, snippet }) => ({
    id: doc.id,
    title: doc.title,
    sourceName: doc.sourceName,
    sourceBadge: doc.sourceBadge,
    category: doc.category,
    url: doc.url,
    snippet,
  }));
}

function buildMatchedCards(
  chunks: RetrievedChunk[],
  lang: Language
): NonNullable<VoiceMessage["matchedScholarships"]> {
  return chunks
    .filter(({ doc }) => doc.category !== "guidance" && doc.category !== "platform")
    .slice(0, 3)
    .map(({ doc, profileMatchPct }) => {
      const reasons: string[] = [];
      if (doc.facts.eligibility) reasons.push(doc.facts.eligibility);
      if (doc.facts.documents && doc.facts.documents.length > 0) {
        const prefix =
          lang === "hi"
            ? "दस्तावेज़: "
            : lang === "bn"
            ? "নথি: "
            : "Docs: ";
        reasons.push(`${prefix}${doc.facts.documents.slice(0, 4).join(", ")}`);
      }
      if (reasons.length === 0 && doc.facts.verificationNotes) {
        reasons.push(doc.facts.verificationNotes);
      }

      const matchSuffix =
        typeof profileMatchPct === "number"
          ? ` • ${profileMatchPct}% ${lang === "hi" ? "मिलान" : lang === "bn" ? "মিল" : "Match"}`
          : "";

      return {
        id: doc.id,
        name: doc.title,
        amount: `${doc.facts.benefit || doc.organisation}${matchSuffix}`,
        badge: doc.sourceBadge,
        url: doc.url,
        reasons,
      };
    });
}

function buildContextualActions(
  chunks: RetrievedChunk[],
  lang: Language
): NonNullable<VoiceMessage["actions"]> {
  const actions: NonNullable<VoiceMessage["actions"]> = [];
  const seenHrefs = new Set<string>();
  const addAction = (en: string, hi: string, bn: string, href: string) => {
    if (seenHrefs.has(href)) return;
    seenHrefs.add(href);
    actions.push({
      label: lang === "hi" ? hi : lang === "bn" ? bn : en,
      href,
    });
  };

  for (const { doc } of chunks) {
    if (doc.category === "scholarship") {
      addAction("Open Find Scholarships", "सभी छात्रवृत्तियाँ देखें", "সব বৃত্তি দেখুন", "/scholarships");
    } else if (doc.category === "guidance") {
      addAction("Open Document Checklist & Optimizer", "दस्तावेज़ व ऑप्टिमाइज़र खोलें", "নথিপত্র ও অপ্টিমাইজার খুলুন", "/documents");
    } else if (doc.category === "internship" || doc.category === "job" || doc.category === "research" || doc.category === "hackathon" || doc.category === "competition") {
      addAction("Explore Opportunities", "सभी अवसर देखें", "সব সুযোগ দেখুন", "/recommendations");
    } else if (doc.category === "platform" && doc.url) {
      addAction("Open Guide", "गाइड खोलें", "গাইড খুলুন", doc.url);
    }
  }

  if (actions.length === 0) {
    addAction("Open For You Feed", "आपके लिए अवसर देखें", "আপনার জন্য সুযোগ দেখুন", "/recommendations");
  }
  return actions.slice(0, 3);
}

export function buildGroundedRagAnswer(params: {
  query: string;
  chunks: RetrievedChunk[];
  profile: StudentProfile;
  lang: Language;
  isSignedIn: boolean;
}): RagAnswerResult {
  const { query, chunks, lang, isSignedIn } = params;
  const focus = detectQueryFocus(query.toLowerCase());

  if (chunks.length === 0) {
    const emptyText =
      lang === "hi"
        ? `मुझे इस प्रश्न का सटीक मिलान नहीं मिला। आप SVMCM, NSP, AICTE Pragati, HDFC Parivartan, ISRO/DRDO इंटर्नशिप, दस्तावेज़ साइज (KB), या NPCI-DBT अस्वीकृति सुरक्षा के बारे में पूछ सकते हैं।${!isSignedIn ? " (आधिकारिक योजनाओं के लिए साइन इन करें।)" : ""}`
        : lang === "bn"
        ? `এই প্রশ্নের জন্য সরাসরি কোনো তথ্য মেলেনি। আপনি SVMCM, NSP, AICTE Pragati, HDFC Parivartan, ISRO/DRDO ইন্টার্নশিপ, নথির সাইজ (KB), বা NPCI-DBT বাতিল-সুরক্ষা সম্পর্কে জিজ্ঞাসা করতে পারেন।${!isSignedIn ? " (অফিসিয়াল প্রকল্পের জন্য সাইন ইন করুন।)" : ""}`
        : `I could not find a direct match in the knowledge base. Try asking about SVMCM, NSP, AICTE Pragati, HDFC Parivartan, ISRO/DRDO internships, portal photo/PDF KB sizes, or NPCI-DBT rejection rules.${!isSignedIn ? " (Sign in to search official & live opportunities.)" : ""}`;

    return {
      answerText: emptyText,
      citations: [],
      matchedScholarships: [],
      actions: [
        {
          label: lang === "hi" ? "सभी छात्रवृत्तियाँ देखें" : lang === "bn" ? "সব বৃত্তি দেখুন" : "Browse Scholarships",
          href: "/scholarships",
        },
        {
          label: lang === "hi" ? "दस्तावेज़ सूची खोलें" : lang === "bn" ? "নথিপত্র তালিকা খুলুন" : "Open Document Checklist",
          href: "/documents",
        },
      ],
      retrievalMode: "rag-local",
      usedChunks: [],
    };
  }

  const top = chunks[0];
  const citations = buildCitations(chunks);
  const matchedScholarships = buildMatchedCards(chunks, lang);
  const actions = buildContextualActions(chunks, lang);

  // 1. Guidance or platform knowledge hit
  if (top.doc.category === "guidance" || top.doc.category === "platform") {
    const guideItems = chunks.filter(
      (c) => c.doc.category === "guidance" || c.doc.category === "platform"
    );
    const lines = guideItems.slice(0, 3).map((c, idx) => {
      const detail = c.doc.facts.eligibility || c.doc.facts.benefit || c.doc.description;
      return `${idx + 1}. ${c.doc.title}: ${detail}`;
    });
    const intro =
      lang === "hi"
        ? "ज्ञान आधार से सटीक मार्गदर्शन:"
        : lang === "bn"
        ? "জ্ঞানভাণ্ডার থেকে যাচাইকৃত নির্দেশিকা:"
        : "From FormSaathi's verified guidance:";

    return {
      answerText: `${intro} ${lines.join(" ")}`,
      citations,
      matchedScholarships,
      actions,
      retrievalMode: "rag-local",
      usedChunks: chunks,
    };
  }

  // 2. Comparison across 2+ retrieved schemes/opportunities
  const schemeChunks = chunks.filter(
    (c) => c.doc.category !== "guidance" && c.doc.category !== "platform"
  );
  if (focus.wantsCompare && schemeChunks.length >= 2) {
    const compareLines = schemeChunks.slice(0, 3).map(({ doc }) => {
      const benefit = doc.facts.benefit || "Check official portal";
      const elig = doc.facts.eligibility || doc.description;
      return `• ${doc.title}: ${benefit} (${elig})`;
    });
    const header =
      lang === "hi"
        ? "संबंधित योजनाओं की तुलना:"
        : lang === "bn"
        ? "প্রাসঙ্গিক প্রকল্পগুলোর তুলনা:"
        : "Comparison from retrieved sources:";

    return {
      answerText: `${header} ${compareLines.join(" ")}`,
      citations,
      matchedScholarships,
      actions,
      retrievalMode: "rag-local",
      usedChunks: chunks,
    };
  }

  // 3. Targeted fact synthesis grounded strictly in top retrieved chunk(s)
  const doc = top.doc;
  const parts: string[] = [];

  if (focus.wantsDocs && doc.facts.documents && doc.facts.documents.length > 0) {
    parts.push(
      lang === "hi"
        ? `${doc.title} के लिए आवश्यक दस्तावेज़: ${doc.facts.documents.join(", ")}।`
        : lang === "bn"
        ? `${doc.title}-এর জন্য প্রয়োজনীয় নথিপত্র: ${doc.facts.documents.join(", ")}।`
        : `Documents needed for ${doc.title}: ${doc.facts.documents.join(", ")}.`
    );
  } else if (focus.wantsAmount && doc.facts.benefit) {
    parts.push(
      lang === "hi"
        ? `${doc.title} से मिलने वाली सहायता: ${doc.facts.benefit}।`
        : lang === "bn"
        ? `${doc.title}-এ প্রাপ্ত সুবিধা: ${doc.facts.benefit}।`
        : `${doc.title} provides: ${doc.facts.benefit}.`
    );
  } else if (focus.wantsEligibility && doc.facts.eligibility) {
    parts.push(
      lang === "hi"
        ? `${doc.title} पात्रता: ${doc.facts.eligibility}।`
        : lang === "bn"
        ? `${doc.title} যোগ্যতা: ${doc.facts.eligibility}।`
        : `${doc.title} eligibility: ${doc.facts.eligibility}.`
    );
  } else if (focus.wantsDeadline) {
    const dateNote =
      doc.facts.deadline ||
      doc.facts.freshVsRenewal ||
      doc.facts.verificationNotes ||
      "Check official portal for current cycle dates.";
    parts.push(`${doc.title}: ${dateNote}`);
  } else {
    parts.push(`${doc.title} (${doc.organisation}): ${doc.description}`);
    if (doc.facts.benefit) {
      parts.push(
        lang === "hi"
          ? `सहायता: ${doc.facts.benefit}।`
          : lang === "bn"
          ? `সহায়তা: ${doc.facts.benefit}।`
          : `Support: ${doc.facts.benefit}.`
      );
    }
  }

  if (!focus.wantsEligibility && doc.facts.eligibility) {
    parts.push(
      lang === "hi"
        ? `पात्रता: ${doc.facts.eligibility}।`
        : lang === "bn"
        ? `যোগ্যতা: ${doc.facts.eligibility}।`
        : `Eligibility: ${doc.facts.eligibility}.`
    );
  }

  if (schemeChunks.length > 1) {
    const others = schemeChunks
      .slice(1, 3)
      .map((c) => c.doc.title)
      .join(", ");
    parts.push(
      lang === "hi"
        ? `अन्य संबंधित विकल्प: ${others}।`
        : lang === "bn"
        ? `অন্যান্য প্রাসঙ্গিক বিকল্প: ${others}।`
        : `Related matches: ${others}.`
    );
  }

  const disclaimer = !isSignedIn
    ? lang === "hi"
      ? "यह डेमो उदाहरण है — वास्तविक योजनाओं के लिए साइन इन करें।"
      : lang === "bn"
      ? "এটি ডেমো উদাহরণ — আসল প্রকল্প দেখতে সাইন ইন করুন।"
      : "This is a demonstration entry — sign in to search official & live listings."
    : lang === "hi"
    ? "अंतिम पात्रता और तिथियां हमेशा आधिकारिक पोर्टल पर सत्यापित करें।"
    : lang === "bn"
    ? "চূড়ান্ত যোগ্যতা ও তারিখ সর্বদা অফিসিয়াল পোর্টালে যাচাই করুন।"
    : "Always verify final dates and eligibility on the official portal.";

  parts.push(disclaimer);

  return {
    answerText: parts.join(" "),
    citations,
    matchedScholarships,
    actions,
    retrievalMode: "rag-local",
    usedChunks: chunks,
  };
}

export function buildRagLlmSystemPrompt(lang: Language): string {
  const targetLanguage =
    lang === "hi" ? "Hindi (हिन्दी)" : lang === "bn" ? "Bengali (বাংলা)" : "English";

  return [
    "You are FormSaathi, a privacy-first scholarship & student opportunity assistant for Indian students.",
    `Respond clearly and concisely in ${targetLanguage} (3–5 sentences max).`,
    "STRICT GROUNDING RULE: Answer ONLY using facts from the RETRIEVED_CONTEXT and STUDENT_PROFILE below.",
    "Never invent scholarship amounts, percentages, income limits, or deadlines not present in RETRIEVED_CONTEXT.",
    "Never ask for Aadhaar numbers, bank passwords, or OTPs.",
    "Remind the user to verify final criteria on the official portal.",
  ].join(" ");
}
