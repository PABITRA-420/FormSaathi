import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { LANGUAGE_META, t, tf, UI_TEXT } from "../src/lib/i18n";

function assertLocalizedTreeComplete(node: unknown, path: string): void {
  if (Array.isArray(node)) {
    node.forEach((item, idx) => assertLocalizedTreeComplete(item, `${path}[${idx}]`));
    return;
  }
  if (node && typeof node === "object") {
    const record = node as Record<string, unknown>;
    if ("en" in record && "hi" in record && "bn" in record) {
      for (const lang of ["en", "hi", "bn"] as const) {
        const val = record[lang];
        assert.equal(
          typeof val,
          "string",
          `Expected string at ${path}.${lang}`
        );
        assert.ok(
          String(val).trim().length > 0,
          `Expected non-empty translation at ${path}.${lang}`
        );
      }
      return;
    }
    for (const [key, val] of Object.entries(record)) {
      assertLocalizedTreeComplete(val, `${path}.${key}`);
    }
  }
}

describe("Multilingual i18n Parity Suite", () => {
  it("1. Every UI_TEXT entry has non-empty English, Hindi, and Bengali translations", () => {
    assertLocalizedTreeComplete(UI_TEXT, "UI_TEXT");
  });

  it("2. LANGUAGE_META defines en-IN, hi-IN, and bn-IN speech codes", () => {
    assert.equal(LANGUAGE_META.en.speechCode, "en-IN");
    assert.equal(LANGUAGE_META.hi.speechCode, "hi-IN");
    assert.equal(LANGUAGE_META.bn.speechCode, "bn-IN");
  });

  it("3. t() and tf() resolve translations and interpolate placeholders cleanly", () => {
    assert.equal(t(UI_TEXT.nav.home, "en"), "Home");
    assert.equal(t(UI_TEXT.nav.home, "hi"), "होम");
    assert.equal(t(UI_TEXT.nav.home, "bn"), "হোম");

    assert.equal(
      tf(UI_TEXT.eligibility.stepOf, "en", { step: 2, total: 6 }),
      "Step 2 of 6"
    );
    assert.equal(
      tf(UI_TEXT.eligibility.stepOf, "hi", { step: 2, total: 6 }),
      "चरण 2 / 6"
    );
    assert.equal(
      tf(UI_TEXT.eligibility.stepOf, "bn", { step: 2, total: 6 }),
      "ধাপ 2 / 6"
    );
  });
});
