"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { loadLines, pickLine } = require("../src/voices");

test("bundled lines load and have unique ids", () => {
  const lines = loadLines(path.join(__dirname, "..", "voices"));
  assert.equal(lines.length, 24);
  assert.equal(new Set(lines.map((line) => line.id)).size, 24);
});

test("m3lsh.* voices every card and an id recording overrides it", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "m3lsh-"));
  fs.writeFileSync(path.join(directory, "lines.json"),
    JSON.stringify([{ id: "a", text: "x" }, { id: "b", text: "y" }]));
  fs.writeFileSync(path.join(directory, "m3lsh.m4a"), "");
  fs.writeFileSync(path.join(directory, "b.mp3"), "");
  const lines = loadLines(directory);
  assert.equal(lines[1].audio, "b.mp3");
  assert.equal(lines[0].audio, "m3lsh.m4a");
});

test("editions load alone or together", () => {
  const directory = path.join(__dirname, "..", "voices");
  assert.ok(loadLines(directory, "en").every((line) => line.word === "FUUUCK!"));
  const both = loadLines(directory, "both");
  assert.equal(both.length, 48);
  assert.equal(new Set(both.map((line) => line.id)).size, 48);
});

test("lines do not repeat back to back", () => {
  const lines = [{ id: "a", audio: null }, { id: "b", audio: null }];
  assert.equal(pickLine(lines, "a", () => 0).id, "b");
});

test("a missing pack falls back to the classic line", () => {
  assert.equal(loadLines("/missing")[0].id, "classic");
});
