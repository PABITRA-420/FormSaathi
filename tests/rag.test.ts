import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type { StudentProfile } from "../src/types";
import {
  buildKnowledgeBase,
  buildRagLlmSystemPrompt,
  expandQueryTerms,
  retrieveRelevantChunks,
  runRagQuery,
} from "../src/lib/rag";

const wbStudent: StudentProfile = {
  name: "Ananya",
  course: "B.Tech",
  branch: "ECE",
  year: "2nd Year",
  institutionType: "Government",
  annualIncome: "Below ₹2.5 Lakh",
  state: "West Bengal",
  category: "General",
  firstGen: true,
  skills: "Verilog, Embedded Systems, Python",
};

const mhStudent: StudentProfile = {
  ...wbStudent,
  state: "Maharashtra",
};

describe("RAG Knowledge Base, Retriever & Grounded Generator Suite", () => {
  it("1. Strictly isolates Guest (DEMO only) vs Signed-In (Official/Live only) knowledge bases", () => {
    const guestDocs = buildKnowledgeBase({ isSignedIn: false, lang: "en" });
    const signedInDocs = buildKnowledgeBase({ isSignedIn: true, lang: "en" });

    const guestSchemeOpps = guestDocs.filter(
      (d) => d.category !== "guidance" && d.category !== "platform"
    );
    assert.ok(guestSchemeOpps.length > 0);
    assert.ok(guestSchemeOpps.every((d) => d.isDemo === true));
    assert.equal(guestDocs.some((d) => d.id === "rag-sch-wb-svmcm"), false);

    const signedInSchemeOpps = signedInDocs.filter(
      (d) => d.category !== "guidance" && d.category !== "platform"
    );
    assert.ok(signedInSchemeOpps.length > 0);
    assert.ok(signedInSchemeOpps.every((d) => d.isDemo === false));
    assert.ok(signedInDocs.some((d) => d.id === "rag-sch-wb-svmcm"));
  });

  it("2. Expands multilingual EN/HI/BN/Hinglish queries and retrieves exact top-ranked scheme", () => {
    const terms = expandQueryTerms("বৃত্তি নথিপত্র এবং সংখ্যালঘু");
    assert.ok(terms.includes("scholarship"));
    assert.ok(terms.includes("document"));
    assert.ok(terms.includes("aikyashree"));

    const docs = buildKnowledgeBase({ isSignedIn: true, lang: "en" });
    const svmcmChunks = retrieveRelevantChunks({
      query: "What documents and amount does SVMCM give?",
      docs,
      profile: wbStudent,
      lang: "en",
    });
    assert.ok(svmcmChunks.length > 0);
    assert.equal(svmcmChunks[0].doc.id, "rag-sch-wb-svmcm");

    const aikyashreeChunks = retrieveRelevantChunks({
      query: "সংখ্যালঘু বৃত্তি",
      docs,
      profile: wbStudent,
      lang: "bn",
    });
    assert.ok(aikyashreeChunks.length > 0);
    assert.equal(aikyashreeChunks[0].doc.id, "rag-sch-wb-aikyashree");
  });

  it("3. Retrieves Rejection Shield & Portal Document KB limits accurately", () => {
    const kbQuery = runRagQuery({
      query: "What passport photo size and NSP PDF KB limit is required?",
      profile: wbStudent,
      lang: "en",
      isSignedIn: true,
    });
    assert.ok(kbQuery.citations.length > 0);
    assert.equal(kbQuery.citations[0].id, "rag-guide-doc-sizes");
    assert.ok(kbQuery.answerText.includes("20–50 KB"));
    assert.ok(kbQuery.answerText.includes("200 KB"));

    const npciQuery = runRagQuery({
      query: "छात्रवृत्ति अस्वीकृत होने और NPCI DBT से कैसे बचें?",
      profile: wbStudent,
      lang: "hi",
      isSignedIn: false,
    });
    assert.ok(npciQuery.citations.some((c) => c.id === "rag-guide-npci-dbt"));
    assert.ok(npciQuery.answerText.includes("NPCI-DBT"));
  });

  it("4. Synthesizes grounded document, comparison, and official portal answers with citations", () => {
    const svmcmDocsRes = runRagQuery({
      query: "What documents are needed for SVMCM?",
      profile: wbStudent,
      lang: "en",
      isSignedIn: true,
    });
    assert.ok(svmcmDocsRes.answerText.includes("Family income certificate"));
    assert.equal(svmcmDocsRes.citations[0].url, "https://svmcm.wb.gov.in/");
    assert.equal(svmcmDocsRes.retrievalMode, "rag-local");

    const compareRes = runRagQuery({
      query: "Compare HDFC Parivartan and Reliance Foundation scholarships",
      profile: wbStudent,
      lang: "en",
      isSignedIn: true,
    });
    assert.ok(compareRes.answerText.includes("Comparison"));
    assert.ok(compareRes.citations.some((c) => c.id === "rag-sch-corp-hdfc-parivartan-ecss"));
    assert.ok(compareRes.citations.some((c) => c.id === "rag-sch-corp-reliance-foundation"));
  });

  it("5. Reranks scholarships by student profile fit and avoids hallucination on unmatched queries", () => {
    const wbRes = runRagQuery({
      query: "recommend scholarships for me",
      profile: wbStudent,
      lang: "en",
      isSignedIn: true,
    });
    const mhRes = runRagQuery({
      query: "recommend scholarships for me",
      profile: mhStudent,
      lang: "en",
      isSignedIn: true,
    });
    assert.ok(wbRes.matchedScholarships.some((m) => m.id === "rag-sch-wb-svmcm"));
    assert.equal(
      mhRes.matchedScholarships.some((m) => m.id === "rag-sch-wb-svmcm"),
      false
    );

    const unknownRes = runRagQuery({
      query: "xylophone zorblax quasar blitzen",
      profile: wbStudent,
      lang: "en",
      isSignedIn: true,
    });
    assert.equal(unknownRes.citations.length, 0);
    assert.equal(unknownRes.matchedScholarships.length, 0);
  });

  it("6. Builds strict grounded LLM system prompt respecting target language & privacy rules", () => {
    const promptHi = buildRagLlmSystemPrompt("hi");
    assert.ok(promptHi.includes("Hindi"));
    assert.ok(promptHi.includes("RETRIEVED_CONTEXT"));
    assert.ok(promptHi.includes("Aadhaar"));
  });
});
