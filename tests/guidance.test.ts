import { describe, it } from "node:test";
import assert from "node:assert/strict";

import type { NormalizedScholarship, Scholarship } from "../src/types";
import {
  evaluateDemoDocumentReadiness,
  evaluateDocumentReadiness,
  getDemoPlainLanguageSummary,
  getPlainLanguageSummary,
  PRE_APPLICATION_MISTAKES,
} from "../src/lib/scholarships/guidance";

const sampleNormalized: NormalizedScholarship = {
  id: "sch-sample",
  isDemo: false,
  title: "Sample Merit Scholarship",
  provider: "State Board",
  description: "Merit-cum-means scheme.",
  category: "State",
  scholarshipType: "State",
  academicYear: "2026-27",
  eligibleDegrees: ["B.Tech", "B.Sc"],
  eligibleBranches: [],
  eligibleAcademicYears: ["1st Year", "2nd Year"],
  eligibleGraduationYears: [],
  minAcademicPercentage: 60,
  maxIncomeLakh: 2.5,
  eligibleInstitutionTypes: ["Government"],
  eligibleStates: ["West Bengal"],
  eligibleLocations: ["West Bengal"],
  specialConditions: ["Permanent domicile required"],
  amountLabel: "₹60,000 / year",
  benefitType: "Annual Stipend",
  duration: "1 Year",
  openingDate: null,
  deadline: null,
  applicationUrl: "https://example.org",
  officialSourceUrl: "https://example.org",
  sourceName: "Official Portal",
  dataSourceType: "OFFICIAL SOURCE",
  applicationStatus: "OPEN",
  freshVsRenewalNote: "Fresh & Renewal",
  publishedDate: null,
  lastVerifiedAt: "2026-11-27",
  lastFetchedAt: "2026-11-27",
  verificationNotes: "Check official portal",
  requiredDocuments: [
    "Previous qualifying marksheet",
    "Family income certificate",
    "College bonafide / enrollment proof",
  ],
};

const sampleDemo: Scholarship = {
  id: "demo-1",
  isDemo: true,
  name: { en: "Demo Scheme", hi: "डेमो योजना", bn: "ডেমো প্রকল্প" },
  provider: { en: "Demo Provider", hi: "डेमो प्रदाता", bn: "ডেমো প্রদানকারী" },
  category: "Merit",
  amountLabel: { en: "₹50,000 / year", hi: "₹50,000 / वर्ष", bn: "₹50,000 / বছর" },
  deadlineLabel: { en: "Dec 31", hi: "31 दिसंबर", bn: "৩১ ডিসেম্বর" },
  summary: { en: "Demo summary", hi: "डेमो सारांश", bn: "ডেমো সারাংশ" },
  verifiedPortalUrl: null,
  verifiedPortalNote: { en: "Demo note", hi: "डेमो नोट", bn: "ডেমো নোট" },
  eligibilityCriteria: {
    courses: ["B.Tech"],
    years: ["1st Year"],
    institutionTypes: ["Government"],
    maxIncomeLakh: 2.5,
    states: [],
  },
  requiredDocuments: [
    {
      id: "doc-marksheet",
      label: { en: "Marksheet", hi: "अंकतालिका", bn: "মার্কশিট" },
      tip: { en: "Keep PDF", hi: "PDF रखें", bn: "PDF রাখুন" },
      required: true,
    },
    {
      id: "doc-income",
      label: { en: "Income Certificate", hi: "आय प्रमाण पत्र", bn: "আয়ের শংসাপত্র" },
      tip: { en: "Current year", hi: "चालू वर्ष", bn: "চলতি বছর" },
      required: true,
    },
  ],
  applicationSteps: [{ en: "Apply online", hi: "ऑनलाइन आवेदन करें", bn: "অনলাইনে আবেদন করুন" }],
};

describe("Scholarship Guidance & Document Readiness Suite", () => {
  it("1. Evaluates document readiness via keyword mapping, deduplication, and missing labels", () => {
    const empty = evaluateDocumentReadiness([], {});
    assert.deepEqual(empty, {
      readyCount: 0,
      totalCount: 0,
      isReady: false,
      missingLabels: [],
      matchedDocIds: [],
    });

    const partial = evaluateDocumentReadiness(
      [
        "Qualifying exam marksheet",
        "Qualifying exam marksheet",
        "Family income certificate",
        "Special Caste Validity Form",
      ],
      { "doc-marksheet": true, "doc-income": false }
    );
    assert.equal(partial.totalCount, 3);
    assert.equal(partial.readyCount, 1);
    assert.equal(partial.isReady, false);
    assert.deepEqual(partial.missingLabels, [
      "Family income certificate",
      "Special Caste Validity Form",
    ]);
    assert.deepEqual(partial.matchedDocIds, ["doc-marksheet", "doc-income"]);

    const ready = evaluateDocumentReadiness(
      ["Marksheet", "Bank Passbook", "Fee Receipt", "Domicile Proof", "Bonafide"],
      {
        "doc-marksheet": true,
        "doc-passbook-note": true,
        "doc-fee-receipt": true,
        "doc-domicile": true,
        "doc-bonafide": true,
      }
    );
    assert.equal(ready.isReady, true);
    assert.equal(ready.readyCount, 5);
  });

  it("2. Evaluates demo document readiness by exact checklist IDs", () => {
    const res = evaluateDemoDocumentReadiness(
      [
        { id: "doc-marksheet", label: "Marksheet" },
        { id: "doc-income", label: "Income Certificate" },
      ],
      { "doc-marksheet": true }
    );
    assert.equal(res.readyCount, 1);
    assert.equal(res.totalCount, 2);
    assert.equal(res.isReady, false);
    assert.deepEqual(res.missingLabels, ["Income Certificate"]);
  });

  it("3. Builds multilingual plain-language summaries for official and demo scholarships", () => {
    const enSummary = getPlainLanguageSummary(sampleNormalized, "en");
    assert.equal(enSummary.howMuch, "₹60,000 / year (Annual Stipend)");
    assert.ok(enSummary.whoQualifies.includes("Residents of West Bengal"));
    assert.ok(enSummary.whoQualifies.includes("Family income ≤ ₹2.5 Lakh"));
    assert.ok(enSummary.whoQualifies.includes("Min 60% marks"));
    assert.equal(enSummary.exactDocs.length, 3);

    const hiSummary = getPlainLanguageSummary(sampleNormalized, "hi");
    assert.ok(hiSummary.whoQualifies.includes("निवासी: West Bengal"));
    assert.ok(hiSummary.whoQualifies.includes("न्यूनतम 60% अंक"));

    const bnSummary = getPlainLanguageSummary(sampleNormalized, "bn");
    assert.ok(bnSummary.whoQualifies.includes("রাজ্য: West Bengal"));
    assert.ok(bnSummary.whoQualifies.includes("ন্যূনতম 60% নম্বর"));

    const noDocsFallback = getPlainLanguageSummary(
      { ...sampleNormalized, requiredDocuments: [] },
      "en"
    );
    assert.equal(noDocsFallback.exactDocs.length, 4);

    const demoHi = getDemoPlainLanguageSummary(sampleDemo, "hi");
    assert.equal(demoHi.howMuch, "₹50,000 / वर्ष");
    assert.ok(demoHi.whoQualifies.includes("अखिल भारतीय"));
    assert.deepEqual(demoHi.exactDocs, ["अंकतालिका", "आय प्रमाण पत्र"]);
  });

  it("4. Rejection shield tips provide complete EN/HI/BN titles and details", () => {
    assert.ok(PRE_APPLICATION_MISTAKES.length >= 4);
    for (const tip of PRE_APPLICATION_MISTAKES) {
      assert.ok(tip.title.en.trim().length > 0);
      assert.ok(tip.title.hi.trim().length > 0);
      assert.ok(tip.title.bn.trim().length > 0);
      assert.ok(tip.detail.en.trim().length > 0);
      assert.ok(tip.detail.hi.trim().length > 0);
      assert.ok(tip.detail.bn.trim().length > 0);
    }
  });
});
