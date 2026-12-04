import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  isValidIsoDate,
} from "../src/lib/calendar";

describe("Calendar Reminder Utilities Suite", () => {
  it("1. Validates YYYY-MM-DD ISO dates accurately", () => {
    assert.equal(isValidIsoDate("2026-11-28"), true);
    assert.equal(isValidIsoDate(" 2026-12-31 "), true);
    assert.equal(isValidIsoDate("28-11-2026"), false);
    assert.equal(isValidIsoDate("2026/11/28"), false);
    assert.equal(isValidIsoDate(""), false);
    assert.equal(isValidIsoDate(null), false);
    assert.equal(isValidIsoDate(undefined), false);
  });

  it("2. Builds RFC 5545 .ics calendar payload with year-boundary rollover and escaping", () => {
    const ics = buildIcsContent({
      title: "SVMCM Renewal, Phase 1; Track\\Check",
      dateIso: "2026-12-31",
      description: "Line 1\nLine 2, keep docs ready",
      url: "https://svmcm.wb.gov.in/",
    });

    assert.ok(ics);
    assert.ok(ics.includes("\r\n"));
    assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
    assert.ok(ics.endsWith("END:VCALENDAR"));
    assert.ok(ics.includes("DTSTART;VALUE=DATE:20261231"));
    assert.ok(ics.includes("DTEND;VALUE=DATE:20270101"));
    assert.ok(ics.includes("SUMMARY:SVMCM Renewal\\, Phase 1\\; Track\\\\Check"));
    assert.ok(ics.includes("DESCRIPTION:Line 1\\nLine 2\\, keep docs ready\\nOfficial Portal: https://svmcm.wb.gov.in/\\nReminder created via FormSaathi"));
    assert.ok(ics.includes("URL:https://svmcm.wb.gov.in/"));
    assert.ok(ics.includes("TRIGGER:-P2D"));
  });

  it("3. Omits URL line when url is missing and rejects invalid dates", () => {
    const ics = buildIcsContent({
      title: "NSP Deadline",
      dateIso: "2026-02-28",
    });
    assert.ok(ics);
    assert.ok(ics.includes("DTSTART;VALUE=DATE:20260228"));
    assert.ok(ics.includes("DTEND;VALUE=DATE:20260301"));
    assert.equal(ics.includes("URL:"), false);

    assert.equal(buildIcsContent({ title: "Bad", dateIso: "invalid" }), null);
    assert.equal(buildIcsContent({ title: "Bad", dateIso: "2026-99-99" }), null);
  });

  it("4. Builds valid Google Calendar template URLs with all-day date range and portal location", () => {
    const rawUrl = buildGoogleCalendarUrl({
      title: "Scholarship Renewal: AICTE Pragati",
      dateIso: "2026-11-30",
      description: "Submit renewal marksheet",
      url: "https://scholarships.gov.in/",
    });
    assert.ok(rawUrl);

    const parsed = new URL(rawUrl);
    assert.equal(parsed.origin, "https://calendar.google.com");
    assert.equal(parsed.pathname, "/calendar/render");
    assert.equal(parsed.searchParams.get("action"), "TEMPLATE");
    assert.equal(parsed.searchParams.get("text"), "Scholarship Renewal: AICTE Pragati");
    assert.equal(parsed.searchParams.get("dates"), "20261130/20261201");
    assert.equal(parsed.searchParams.get("location"), "https://scholarships.gov.in/");
    assert.ok(parsed.searchParams.get("details")?.includes("Submit renewal marksheet"));

    assert.equal(buildGoogleCalendarUrl({ title: "Bad", dateIso: "2026-13-40" }), null);
  });
});
