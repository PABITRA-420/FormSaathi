import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type { StudentProfile } from "../src/types";
import { UI_TEXT } from "../src/lib/i18n";
import {
  buildMatchedScholarshipsList,
  buildOfficialScholarshipsList,
import {
  buildMatchedScholarshipsList,
  generateAssistantReply,
  getNextMissingQuestion,
  getSpeechRecognitionConstructor,
  isAffirmativeReply,
  isNegativeReply,
  isSpeechSynthesisSupported,
  prepareTextForSpeech,
  selectVoiceForLang,
  splitIntoSpeechChunks,
} from "../src/lib/voiceEngine";

const emptyProfile: StudentProfile = {
  name: "",
  course: "",
  branch: "",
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

describe("Voice Assistant Engine & Multilingual NLU Suite", () => {
describe("Voice Engine & Multilingual NLP Suite", () => {
  it("1. Browser speech capability helpers safely return false/null in Node environment", () => {
    assert.equal(getSpeechRecognitionConstructor(), null);
    assert.equal(isSpeechSynthesisSupported(), false);
  });

  it("2. Normalizes text for natural TTS and chunks long messages at sentence boundaries", () => {
    const clean = prepareTextForSpeech(
      "B.Tech • ₹2.5L limit → check https://scholarships.gov.in/ now.",
      "en"
    );
    assert.equal(clean, "B Tech , rupees 2.5 lakh limit check now.");

    const bnClean = prepareTextForSpeech("B.Tech • ₹2.5L সীমা", "bn");
    assert.equal(bnClean, "B Tech , টাকা 2.5 লক্ষ সীমা");

    const longText =
      "First sentence explains eligibility cleanly. Second sentence reminds you about NPCI DBT bank seeding! Third sentence confirms zero fee on government portals? Fourth sentence wraps up your checklist.";
    const chunks = splitIntoSpeechChunks(longText, 90);
    assert.ok(chunks.length >= 2);
    assert.ok(chunks.every((c) => c.length <= 90));
    assert.equal(chunks.join(" "), longText);
  });

  it("3. Selects regional local voice over fallback voice accurately", () => {
    const fakeVoices = [
      { lang: "en-US", localService: true, name: "US" },
      { lang: "hi-IN", localService: false, name: "Hindi Cloud" },
      { lang: "hi-IN", localService: true, name: "Hindi Local" },
      { lang: "bn-IN", localService: true, name: "Bengali Local" },
    ] as unknown as SpeechSynthesisVoice[];

    assert.equal(selectVoiceForLang(fakeVoices, "hi")?.name, "Hindi Local");
    assert.equal(selectVoiceForLang(fakeVoices, "bn")?.name, "Bengali Local");
    assert.equal(selectVoiceForLang(fakeVoices, "en")?.name, "US");
    assert.equal(
      selectVoiceForLang(
        [{ lang: "fr-FR", localService: true, name: "French" }] as unknown as SpeechSynthesisVoice[],
        "en"
      ),
      undefined
    );
  });

  it("4. Extracts profile fields (including branch, category & expanded states) across EN/HI/BN/Hinglish", () => {
    const enRes = generateAssistantReply(
      "I am a 3rd year B.E. ECE student from OBC category in a Government college, Gujarat, 2 lakh income",
  it("2. Extracts profile fields from English, Hindi, and Bengali speech with confirm-before-save", () => {
    const enRes = generateAssistantReply(
      "I am a 3rd year B.Tech student in a Government college with 2 lakh income from West Bengal",
      emptyProfile,
      "en"
    );
    assert.equal(enRes.detectedUpdates.course, "B.Tech");
    assert.equal(enRes.detectedUpdates.branch, "ECE");
    assert.equal(enRes.detectedUpdates.category, "OBC");
    assert.equal(enRes.detectedUpdates.year, "3rd Year");
    assert.equal(enRes.detectedUpdates.institutionType, "Government");
    assert.equal(enRes.detectedUpdates.annualIncome, "Below ₹2.5 Lakh");
    assert.equal(enRes.detectedUpdates.state, "Gujarat");
    assert.equal(enRes.reply.confirmation?.confirmed, false);

    const hinglishRes = generateAssistantReply(
      "main teesra year BTech sarkari college se hu",
      emptyProfile,
      "hi"
    );
    assert.equal(hinglishRes.detectedUpdates.course, "B.Tech");
    assert.equal(hinglishRes.detectedUpdates.year, "3rd Year");
    assert.equal(hinglishRes.detectedUpdates.institutionType, "Government");

    const banglishRes = generateAssistantReply(
      "ami 2nd year B.Tech student sorkari college kolkata, আয় ২ লক্ষ",
      emptyProfile,
      "bn"
    );
    assert.equal(banglishRes.detectedUpdates.course, "B.Tech");
    assert.equal(banglishRes.detectedUpdates.year, "2nd Year");
    assert.equal(banglishRes.detectedUpdates.institutionType, "Government");
    assert.equal(banglishRes.detectedUpdates.state, "West Bengal");
    assert.equal(banglishRes.detectedUpdates.annualIncome, "Below ₹2.5 Lakh");
  });

  it("5. Resolves contextual numeric shorthand when answering expectedField prompts", () => {
    const yearReply = generateAssistantReply("3", emptyProfile, "en", false, {
      expectedField: "year",
    });
    assert.equal(yearReply.detectedUpdates.year, "3rd Year");

    const lowIncomeReply = generateAssistantReply("2", emptyProfile, "en", false, {
      expectedField: "annualIncome",
    });
    assert.equal(lowIncomeReply.detectedUpdates.annualIncome, "Below ₹2.5 Lakh");

    const midIncomeReply = generateAssistantReply("6", emptyProfile, "en", false, {
      expectedField: "annualIncome",
    });
    assert.equal(midIncomeReply.detectedUpdates.annualIncome, "₹5 Lakh – ₹8 Lakh");

    const highIncomeReply = generateAssistantReply("10", emptyProfile, "en", false, {
      expectedField: "annualIncome",
    });
    assert.equal(highIncomeReply.detectedUpdates.annualIncome, "Above ₹8 Lakh");

    const nextQ = getNextMissingQuestion(emptyProfile, "en");
    assert.equal(nextQ?.field, "course");
    const promptMsg = generateAssistantReply("hello", emptyProfile, "en");
    assert.equal(promptMsg.reply.expectedField, "course");
  });

  it("6. Handles voice language switch, navigation commands, and Rejection Shield FAQ intents", () => {
    const switchHi = generateAssistantReply("Please switch to Hindi", completeWbProfile, "en");
    assert.deepEqual(switchHi.command, { type: "set_lang", lang: "hi" });
    assert.equal(switchHi.reply.lang, "hi");

    const switchBn = generateAssistantReply("বাংলায় বলো", completeWbProfile, "en");
    assert.deepEqual(switchBn.command, { type: "set_lang", lang: "bn" });
    assert.equal(switchBn.reply.lang, "bn");

    const navProgress = generateAssistantReply("open progress", completeWbProfile, "en");
    assert.deepEqual(navProgress.command, { type: "navigate", href: "/progress" });
    assert.equal(navProgress.reply.actions?.[0]?.href, "/progress");

    const rejection = generateAssistantReply(
      "how do I avoid rejection and NPCI DBT issues?",
      completeWbProfile,
      "en"
    );
    assert.ok(rejection.reply.text.includes("NPCI-DBT"));
    assert.equal(rejection.reply.actions?.[0]?.href, "/documents");
  });

  it("7. Enforces Guest (DEMO) vs Signed-In (OFFICIAL) separation across queries and profile fallback", () => {
    const guestQuery = generateAssistantReply("find scholarships", completeWbProfile, "en", false);
    assert.ok(guestQuery.reply.matchedScholarships?.every((s) => s.badge === "DEMO"));

    const signedInQuery = generateAssistantReply(
      "find West Bengal scholarships",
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
    assert.ok((signedInQuery.reply.matchedScholarships?.length ?? 0) > 0);
    assert.ok(signedInQuery.reply.matchedScholarships?.every((s) => s.badge !== "DEMO"));
    assert.ok(signedInQuery.reply.matchedScholarships?.some((s) => s.id.startsWith("wb-")));

    const guestFallback = generateAssistantReply("hello", completeWbProfile, "en", false);
    assert.ok(guestFallback.reply.matchedScholarships?.every((s) => s.badge === "DEMO"));

    const signedInFallback = generateAssistantReply("hello", completeWbProfile, "en", true);
    assert.ok((signedInFallback.reply.matchedScholarships?.length ?? 0) > 0);
    assert.ok(signedInFallback.reply.matchedScholarships?.every((s) => s.badge !== "DEMO"));

    assert.ok(buildOfficialScholarshipsList(completeWbProfile, "en").length > 0);
    assert.ok(buildMatchedScholarshipsList(completeWbProfile, "en").length > 0);
  });

  it("8. Supports multilingual & punctuated affirmative/negative confirmations and complete UI_TEXT.voice parity", () => {
    assert.equal(isAffirmativeReply("Yes, that's right"), true);
    assert.equal(isAffirmativeReply("bilkul"), true);
    assert.equal(isAffirmativeReply("ekdom"), true);
    assert.equal(isAffirmativeReply("हाँ सही है"), true);
    assert.equal(isAffirmativeReply("হ্যাঁ"), true);

    assert.equal(isNegativeReply("No, change it"), true);
    assert.equal(isNegativeReply("nahi"), true);
    assert.equal(isNegativeReply("नहीं"), true);
    assert.equal(isNegativeReply("না"), true);
    assert.equal(isNegativeReply("hello"), false);

    for (const [key, entry] of Object.entries(UI_TEXT.voice)) {
      assert.ok(entry.en.trim().length > 0, `Missing en for voice.${key}`);
      assert.ok(entry.hi.trim().length > 0, `Missing hi for voice.${key}`);
      assert.ok(entry.bn.trim().length > 0, `Missing bn for voice.${key}`);
    }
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
