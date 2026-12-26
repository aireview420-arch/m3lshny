"use strict";

const DEFAULT_PREFERENCES = Object.freeze({
  shortcut: "Alt+Shift+M",
  speech: true,
  animation: true,
  edition: "both"
});

const EDITION_CHOICES = ["both", "ar", "en"];

const MODIFIER_ORDER = ["Control", "Alt", "Shift", "Super"];
const VALID_KEYS = new Set([
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  "Space",
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`)
]);

function normalizeShortcut(shortcut) {
  if (typeof shortcut !== "string") return null;
  const parts = shortcut.split("+");
  const key = parts.pop();
  const modifiers = parts;

  if (!VALID_KEYS.has(key) || modifiers.length < 2) return null;
  if (modifiers.some((modifier) => !MODIFIER_ORDER.includes(modifier))) return null;
  if (new Set(modifiers).size !== modifiers.length) return null;

  return [
    ...MODIFIER_ORDER.filter((modifier) => modifiers.includes(modifier)),
    key
  ].join("+");
}

function normalizePreferences(value) {
  const preferences = value && typeof value === "object" ? value : {};
  return {
    shortcut: normalizeShortcut(preferences.shortcut) || DEFAULT_PREFERENCES.shortcut,
    speech: typeof preferences.speech === "boolean" ? preferences.speech : DEFAULT_PREFERENCES.speech,
    animation: typeof preferences.animation === "boolean"
      ? preferences.animation
      : DEFAULT_PREFERENCES.animation,
    edition: EDITION_CHOICES.includes(preferences.edition)
      ? preferences.edition
      : DEFAULT_PREFERENCES.edition
  };
}

module.exports = {
  DEFAULT_PREFERENCES,
  EDITION_CHOICES,
  normalizePreferences,
  normalizeShortcut
};
