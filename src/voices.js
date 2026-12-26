"use strict";

const fs = require("node:fs");
const path = require("node:path");

const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg"];
const FALLBACK_LINE = Object.freeze({
  id: "classic",
  text: "ولا يهمك، حصل خير",
  en: "DO-OVER APPROVED",
  audio: null,
  edition: "ar",
  word: "معلش!"
});

const EDITIONS = Object.freeze({
  ar: { file: "lines.json", recording: "m3lsh", word: "معلش!" },
  en: { file: "lines-en.json", recording: "fuuuck", word: "FUUUCK!" }
});

function findRecording(directory, name) {
  const extension = AUDIO_EXTENSIONS.find((candidate) =>
    fs.existsSync(path.join(directory, name + candidate)));
  return extension ? name + extension : null;
}

// voices/m3lsh.mp3 and voices/fuuuck.mp3 (or .wav, .m4a, .ogg) voice every card of their edition.
// voices/<id>.mp3 optionally overrides it for one card.
function loadLines(directory, edition = "ar") {
  const names = edition === "both" ? Object.keys(EDITIONS) : [edition];
  const lines = names.flatMap((name) => loadEdition(directory, name));
  return lines.length ? lines : [FALLBACK_LINE];
}

function loadEdition(directory, edition) {
  const { file, recording, word } = EDITIONS[edition];
  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(path.join(directory, file), "utf8"));
  } catch (error) {
    console.warn("M3Lsh could not read a joke file:", error.message);
    return [];
  }
  if (!Array.isArray(entries)) return [];
  const shared = findRecording(directory, recording);

  return entries
    .filter((entry) => entry && /^[\w-]+$/.test(entry.id) && typeof entry.text === "string")
    .map((entry) => ({
      id: entry.id,
      text: entry.text,
      en: typeof entry.en === "string" ? entry.en : "",
      audio: findRecording(directory, entry.id) || shared,
      edition,
      word
    }));
}

// Never the same card twice in a row.
function pickLine(lines, previousId, random = Math.random) {
  const fresh = lines.filter((line) => line.id !== previousId);
  const choices = fresh.length ? fresh : lines;
  return choices[Math.floor(random() * choices.length)];
}

module.exports = { loadLines, pickLine };
