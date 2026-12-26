"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  DEFAULT_PREFERENCES,
  normalizePreferences,
  normalizeShortcut
} = require("../src/preferences");
const { createSpeechCommand, parseSpeechResult } = require("../src/speech");

test("desktop defaults enable speech and animation with a global shortcut", () => {
  assert.deepEqual(DEFAULT_PREFERENCES, {
    shortcut: "Alt+Shift+M",
    speech: true,
    animation: true,
    edition: "both"
  });
});

test("shortcut normalization accepts modifiers and supported keys", () => {
  assert.equal(normalizeShortcut("Shift+Alt+M"), "Alt+Shift+M");
  assert.equal(normalizeShortcut("Control+Shift+F12"), "Control+Shift+F12");
  assert.equal(normalizeShortcut("Alt+Shift+Space"), "Alt+Shift+Space");
});

test("shortcuts without two modifiers or with invalid keys are rejected", () => {
  assert.equal(normalizeShortcut("M"), null);
  assert.equal(normalizeShortcut("Control+A"), null);
  assert.equal(normalizeShortcut("Alt+Escape"), null);
  assert.equal(normalizeShortcut("Alt+Alt+M"), null);
});

test("invalid saved preferences safely return to desktop defaults", () => {
  assert.deepEqual(normalizePreferences({
    shortcut: "M",
    speech: "yes",
    animation: false
  }), {
    shortcut: "Alt+Shift+M",
    speech: true,
    animation: false,
    edition: "both"
  });
});

test("speech prefers Arabic voices and uses an audible English transliteration fallback", () => {
  const script = Buffer.from(createSpeechCommand(), "base64").toString("utf16le");
  assert.ok(script.indexOf("ar-EG") < script.indexOf("ar-*"));
  assert.ok(script.indexOf("ar-*") < script.indexOf("en-*"));
  assert.match(script, /Mah-lesh! Everything is fine\. Do-over approved!/);
});

test("speech test reports its voice or gives an actionable failure", () => {
  assert.deepEqual(parseSpeechResult(0, "M3LSH_VOICE=Microsoft David [en-US]\nM3LSH_FALLBACK=1", ""), {
    ok: true,
    voice: "Microsoft David [en-US]",
    fallback: true
  });
  assert.deepEqual(parseSpeechResult(2, "M3LSH_ERROR=NO_VOICE", ""), {
    ok: false,
    message: "No enabled Windows speech voice was found."
  });
});
