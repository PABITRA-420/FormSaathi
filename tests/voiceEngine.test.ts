import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type { StudentProfile } from "../src/types";
import {
  buildMatchedScholarshipsList,
  generateAssistantReply,
  getNextMissingQuestion,
  getSpeechRecognitionConstructor,
  isAffirmativeReply,
  isNegativeReply,
  isSpeechSynthesisSupported,
} from "../src/lib/voiceEngine";

const emptyProfile: StudentProfile = {
  name: "",
  course: "",
  year: "",
  institutionType: "",
  annualIncome: "",
  state: "",
  category: "",
  firstGen: true,
  skills: "",
};

const completeWbProfile: StudentProfile = {
  name: "Riya",
  course: "B.Tech",
  branch: "ECE",
  year: "2nd Year",
  institutionType: "Government",
  annualIncome: "Below ₹2.5 Lakh",
  state: "West Bengal",
  category: "General",
  firstGen: true,
  skills: "Verilog, Python",
};

describe("Voice Engine & Multilingual NLP Suite", () => {
  it("1. Browser speech capability helpers safely return false/null in Node environment", () => {
    assert.equal(getSpeechRecognitionConstructor(), null);
    assert.equal(isSpeechSynthesisSupported(), false);
  });

  it("2. Extracts profile fields from English, Hindi, and Bengali speech with confirm-before-save", () => {
    const enRes = generateAssistantReply(
      "I am a 3rd year B.Tech student in a Government college with 2 lakh income from West Bengal",
      emptyProfile,
      "en"
    );
    assert.equal(enRes.detectedUpdates.course, "B.Tech");
    assert.equal(enRes.detectedUpdates.year, "3rd Year");
    assert.equal(enRes.detectedUpdates.institutionType, "Government");
    assert.equal(enRes.detectedUpdates.annualIncome, "Below ₹2.5 Lakh");
    assert.equal(enRes.detectedUpdates.state, "West Bengal");
    assert.equal(enRes.reply.confirmation?.confirmed, false);

    const hiRes = generateAssistantReply(
      "मैं बीटेक तीसरे वर्ष में सरकारी कॉलेज से हूँ, आय 6 लाख, उत्तर प्रदेश",
      emptyProfile,
      "hi"
    );
    assert.equal(hiRes.detectedUpdates.course, "B.Tech");
    assert.equal(hiRes.detectedUpdates.year, "3rd Year");
    assert.equal(hiRes.detectedUpdates.institutionType, "Government");
    assert.equal(hiRes.detectedUpdates.annualIncome, "₹5 Lakh – ₹8 Lakh");
    assert.equal(hiRes.detectedUpdates.state, "Uttar Pradesh");
    assert.equal(hiRes.reply.lang, "hi");

    const bnRes = generateAssistantReply(
      "আমি বি.টেক ২য় বর্ষে সরকারি কলেজে পড়ি, আয় ২ লক্ষ, পশ্চিমবঙ্গ",
      emptyProfile,
      "bn"
    );
    assert.equal(bnRes.detectedUpdates.course, "B.Tech");
    assert.equal(bnRes.detectedUpdates.year, "2nd Year");
    assert.equal(bnRes.detectedUpdates.institutionType, "Government");
    assert.equal(bnRes.detectedUpdates.annualIncome, "Below ₹2.5 Lakh");
    assert.equal(bnRes.detectedUpdates.state, "West Bengal");
    assert.equal(bnRes.reply.lang, "bn");
  });

  it("3. Handles income range boundary strings accurately without misclassifying 5-8L as 2.5-5L", () => {
    const midHigh = generateAssistantReply("Family income is 5 to 8 lakh", emptyProfile, "en");
    assert.equal(midHigh.detectedUpdates.annualIncome, "₹5 Lakh – ₹8 Lakh");

    const midLow = generateAssistantReply("Family income is 2.5 to 5 lakh", emptyProfile, "en");
    assert.equal(midLow.detectedUpdates.annualIncome, "₹2.5 Lakh – ₹5 Lakh");

    const high = generateAssistantReply("Family income is above 8 lakh", emptyProfile, "en");
    assert.equal(high.detectedUpdates.annualIncome, "Above ₹8 Lakh");
  });

  it("4. Progressive onboarding asks one missing field at a time until profile is complete", () => {
    assert.equal(getNextMissingQuestion(emptyProfile, "en")?.field, "course");
    assert.equal(
      getNextMissingQuestion({ ...emptyProfile, course: "B.Sc" }, "hi")?.field,
      "year"
    );
    assert.equal(
      getNextMissingQuestion({ ...emptyProfile, course: "B.Sc", year: "1st Year" }, "bn")?.field,
      "institutionType"
    );
    assert.equal(
      getNextMissingQuestion(
        { ...emptyProfile, course: "B.Sc", year: "1st Year", institutionType: "Aided" },
        "en"
      )?.field,
      "annualIncome"
    );
    assert.equal(
      getNextMissingQuestion(
        {
          ...emptyProfile,
          course: "B.Sc",
          year: "1st Year",
          institutionType: "Aided",
          annualIncome: "Below ₹2.5 Lakh",
        },
        "en"
      )?.field,
      "state"
    );
    assert.equal(getNextMissingQuestion(completeWbProfile, "en"), null);
  });

  it("5. Respects Guest (demo) vs Signed-In (official) boundaries for scholarship queries", () => {
    const guestRes = generateAssistantReply("find scholarships", completeWbProfile, "en", false);
    assert.ok((guestRes.reply.matchedScholarships?.length ?? 0) > 0);
    assert.ok(guestRes.reply.matchedScholarships?.every((s) => s.badge === "DEMO"));

    const signedInRes = generateAssistantReply(
      "find West Bengal scholarships",
      completeWbProfile,
      "en",
      true
    );
    assert.ok((signedInRes.reply.matchedScholarships?.length ?? 0) > 0);
    assert.ok(signedInRes.reply.matchedScholarships?.every((s) => s.badge !== "DEMO"));
    assert.ok(
      signedInRes.reply.matchedScholarships?.some((s) => s.id.startsWith("wb-"))
    );
  });

  it("6. Routes internship, research, job, hackathon, document, and unified intents", () => {
    const guestIntern = generateAssistantReply("find internships", completeWbProfile, "en", false);
    assert.equal(guestIntern.reply.actions?.[0]?.href, "/opportunities?category=internship");
    assert.ok(guestIntern.reply.matchedScholarships?.every((s) => s.badge === "DEMO" && s.url === null));

    const signedInResearch = generateAssistantReply(
      "show research fellowship",
      completeWbProfile,
      "en",
      true
    );
    assert.equal(signedInResearch.reply.actions?.[0]?.href, "/opportunities?category=research");

    const signedInJobs = generateAssistantReply(
      "mechanical jobs for freshers",
      completeWbProfile,
      "en",
      true
    );
    assert.equal(signedInJobs.reply.actions?.[0]?.href, "/opportunities?category=job");

    const hackathons = generateAssistantReply(
      "online beginner hackathons",
      completeWbProfile,
      "en",
      true
    );
    assert.equal(hackathons.reply.actions?.[0]?.href, "/opportunities");
    assert.ok((hackathons.reply.matchedScholarships?.length ?? 0) > 0);

    const closingSoon = generateAssistantReply(
      "show closing soon deadlines",
      completeWbProfile,
      "en",
      true
    );
    assert.equal(closingSoon.reply.actions?.[0]?.href, "/recommendations?section=closing_soon");

    const saved = generateAssistantReply("show saved opportunities", completeWbProfile, "bn", true);
    assert.equal(saved.reply.actions?.[0]?.href, "/recommendations?filter=saved");

    const docs = generateAssistantReply("दस्तावेज़ सूची दिखाएं", completeWbProfile, "hi", true);
    assert.equal(docs.reply.actions?.[0]?.href, "/documents");

    const apply = generateAssistantReply("how do I apply?", completeWbProfile, "en", false);
    assert.ok(apply.reply.actions?.some((a) => a.href === "/eligibility"));
  });

  it("7. Evaluates complete fallback matches and multilingual yes/no confirmation replies", () => {
    const matched = buildMatchedScholarshipsList(completeWbProfile, "en");
    assert.ok(matched.length > 0);

    const fallback = generateAssistantReply("hello", completeWbProfile, "en", false);
    assert.ok((fallback.reply.matchedScholarships?.length ?? 0) > 0);

    assert.equal(isAffirmativeReply("Yes"), true);
    assert.equal(isAffirmativeReply("हाँ सही है"), true);
    assert.equal(isAffirmativeReply("হ্যাঁ"), true);
    assert.equal(isAffirmativeReply("maybe"), false);

    assert.equal(isNegativeReply("No, change it"), true);
    assert.equal(isNegativeReply("नहीं"), true);
    assert.equal(isNegativeReply("না"), true);
    assert.equal(isNegativeReply("hello"), false);
  });
});
