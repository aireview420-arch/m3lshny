"use strict";

const status = document.getElementById("status");
const shortcutHint = document.getElementById("shortcut-hint");
const shortcutLabel = document.getElementById("shortcut");
const recordButton = document.getElementById("record-shortcut");
const testSpeechButton = document.getElementById("test-speech");
const soundHint = document.getElementById("sound-hint");
const controls = {
  speech: document.getElementById("speech"),
  animation: document.getElementById("animation")
};

const choiceButtons = [...document.querySelectorAll(".choice")];
let recordingShortcut = false;

window.m3lsh.getSettings().then((settings) => {
  controls.speech.checked = settings.speech;
  controls.animation.checked = settings.animation;
  markChoice(settings.edition);
  shortcutLabel.textContent = settings.shortcut;
  shortcutHint.textContent = settings.shortcutRegistered
    ? "Ready whenever M3Lsh is open."
    : "That shortcut is unavailable. Choose another one.";
});

const STATUS = {
  ar: "معلش only. Your shortcut now says معلش.",
  en: "FUUUCK only. Your shortcut now swears.",
  both: "Both. Your shortcut picks one at random."
};

function markChoice(edition) {
  for (const button of choiceButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.edition === edition));
  }
}

// Picking a voice saves it for the shortcut and shows a card straight away.
async function choose(edition) {
  const result = await window.m3lsh.setPreference("edition", edition);
  if (!result.ok) {
    status.textContent = result.message;
    return;
  }
  markChoice(edition);
  status.textContent = STATUS[edition];
  window.m3lsh.showReminder();
}

for (const button of choiceButtons) {
  button.addEventListener("click", () => choose(button.dataset.edition));
}

testSpeechButton.addEventListener("click", async () => {
  testSpeechButton.disabled = true;
  testSpeechButton.textContent = "Speaking…";
  soundHint.textContent = "Testing the voice…";
  let result;
  try {
    result = await window.m3lsh.testSpeech();
    if (result.ok && result.audio) await new Audio(`../voices/${result.audio}`).play();
  } catch (error) {
    result = { ok: false, message: error.message };
  }
  testSpeechButton.disabled = false;
  testSpeechButton.textContent = "Play test";

  if (!result.ok) {
    soundHint.textContent = `Could not speak: ${result.message}`;
    return;
  }
  soundHint.textContent = result.fallback
    ? `Played with ${result.voice}. Install a Windows Arabic voice for Arabic pronunciation.`
    : `Played with ${result.voice}.`;
});

for (const [key, control] of Object.entries(controls)) {
  control.addEventListener("change", async () => {
    const result = await window.m3lsh.setPreference(key, control.checked);
    status.textContent = result.ok ? "Preference saved on this PC." : result.message;
  });
}

recordButton.addEventListener("click", () => {
  recordingShortcut = true;
  recordButton.textContent = "Press keys…";
  shortcutHint.textContent = "Press a modifier and a letter, number, Space, or F1–F12.";
});

window.addEventListener("keydown", async (event) => {
  if (!recordingShortcut) {
    const plain = !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey;
    const button = choiceButtons[["1", "2", "3"].indexOf(event.key)];
    if (plain && !event.repeat && button) choose(button.dataset.edition);
    return;
  }
  event.preventDefault();
  event.stopPropagation();

  if (["Alt", "Control", "Shift", "Meta"].includes(event.key)) return;

  const key = acceleratorKey(event);
  if (!key) {
    shortcutHint.textContent = "That key is not supported. Try a letter, number, Space, or function key.";
    return;
  }

  const modifiers = [];
  if (event.ctrlKey) modifiers.push("Control");
  if (event.altKey) modifiers.push("Alt");
  if (event.shiftKey) modifiers.push("Shift");
  if (event.metaKey) modifiers.push("Super");
  if (modifiers.length === 0) {
    shortcutHint.textContent = "Use at least two modifiers, such as Alt+Shift.";
    return;
  }
  if (modifiers.length < 2) {
    shortcutHint.textContent = "Use at least two modifiers, such as Alt+Shift.";
    return;
  }

  recordingShortcut = false;
  recordButton.textContent = "Change";
  const result = await window.m3lsh.setShortcut([...modifiers, key].join("+"));
  if (result.ok) {
    shortcutLabel.textContent = result.shortcut;
    shortcutHint.textContent = "Ready whenever M3Lsh is open.";
    status.textContent = "Desktop shortcut saved.";
  } else {
    shortcutHint.textContent = result.message;
    status.textContent = "The shortcut could not be changed.";
  }
}, true);

function acceleratorKey(event) {
  if (event.code === "Space") return "Space";
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
  if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
  if (/^F(?:[1-9]|1[0-2])$/.test(event.key)) return event.key;
  return null;
}
