"use strict";

const { app, BrowserWindow, dialog, globalShortcut, ipcMain, screen } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { createSpeechCommand, parseSpeechResult } = require("./src/speech");
const { loadLines, pickLine } = require("./src/voices");
const {
  DEFAULT_PREFERENCES,
  EDITION_CHOICES,
  normalizePreferences,
  normalizeShortcut
} = require("./src/preferences");

const settingsPath = path.join(app.getPath("userData"), "settings.json");
const appRoot = __dirname;
let preferences = { ...DEFAULT_PREFERENCES };
let settingsWindow;
let overlayWindow;
let roamTimer;
let dismissTimer;
let shortcutRegistered = false;
let speechProcess;
let previousLineId = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (settingsWindow) {
      settingsWindow.show();
      settingsWindow.focus();
    }
    showReminder();
  });

  app.whenReady().then(() => {
    loadPreferences();
    shortcutRegistered = registerShortcut(preferences.shortcut);
    createSettingsWindow();
    showReminder();
  }).catch((error) => {
    console.error("M3Lsh could not start:", error);
    dialog.showErrorBox("M3Lsh could not start", error.message);
    app.quit();
  });

  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
    clearTimeout(roamTimer);
    clearTimeout(dismissTimer);
  });
}

function loadPreferences() {
  try {
    preferences = normalizePreferences(JSON.parse(fs.readFileSync(settingsPath, "utf8")));
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) {
      console.error("M3Lsh could not read preferences:", error);
    } else if (error instanceof SyntaxError) {
      console.warn("M3Lsh preferences were invalid; defaults were restored.");
    }
    preferences = { ...DEFAULT_PREFERENCES };
  }
  persistPreferences();
}

function persistPreferences(value = preferences) {
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function createSettingsWindow() {
  settingsWindow = new BrowserWindow({
    width: 380,
    height: 700,
    minWidth: 340,
    minHeight: 560,
    title: "M3Lsh — معلش",
    backgroundColor: "#fffdf7",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(appRoot, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  settingsWindow.loadFile(path.join(appRoot, "app", "settings.html"));
  settingsWindow.on("closed", () => {
    settingsWindow = null;
    app.quit();
  });
}

function registerShortcut(shortcut) {
  const normalized = normalizeShortcut(shortcut);
  if (!normalized) return false;

  try {
    return globalShortcut.register(normalized, showReminder);
  } catch (error) {
    console.error(`M3Lsh could not register ${normalized}:`, error);
    return false;
  }
}

async function showReminder() {
  if (!app.isReady()) return;
  clearTimeout(roamTimer);
  clearTimeout(dismissTimer);
  if (overlayWindow) {
    overlayWindow.close();
    overlayWindow = null;
  }

  const size = { width: 350, height: 235 };
  const pointer = screen.getCursorScreenPoint();
  const workArea = screen.getDisplayNearestPoint(pointer).workArea;
  const maxX = Math.max(workArea.x, workArea.x + workArea.width - size.width);
  const maxY = Math.max(workArea.y, workArea.y + workArea.height - size.height);
  const start = {
    x: randomBetween(workArea.x, maxX),
    y: randomBetween(workArea.y, maxY)
  };
  const end = {
    x: randomBetween(workArea.x, maxX),
    y: randomBetween(workArea.y, maxY)
  };

  overlayWindow = new BrowserWindow({
    ...size,
    x: start.x,
    y: start.y,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    focusable: false,
    hasShadow: false,
    webPreferences: {
      autoplayPolicy: "no-user-gesture-required",
      preload: path.join(appRoot, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const line = pickLine(loadLines(path.join(appRoot, "voices"), preferences.edition), previousLineId);
  previousLineId = line.id;
  overlayWindow.setAlwaysOnTop(true, "floating");
  overlayWindow.setVisibleOnAllWorkspaces(true);
  overlayWindow.loadFile(path.join(appRoot, "app", "overlay.html"));
  overlayWindow.once("ready-to-show", () => {
    if (!overlayWindow) return;
    overlayWindow.webContents.send("overlay:show", {
      animation: preferences.animation,
      line,
      playAudio: preferences.speech
    });
    overlayWindow.showInactive();
    if (preferences.speech && !line.audio) {
      speakReminder(line.edition).then((result) => {
        if (!result.ok) console.warn("M3Lsh could not speak the reminder:", result.message);
      });
    }
    if (preferences.animation) startRoaming(start, end);
    dismissTimer = setTimeout(() => {
      if (overlayWindow) {
        overlayWindow.close();
        overlayWindow = null;
      }
    }, 5200);
  });
}

function startRoaming(start, end) {
  const beganAt = Date.now();
  const travelDuration = 4300;

  function move() {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    const progress = Math.min((Date.now() - beganAt) / travelDuration, 1);
    const eased = progress * progress * (3 - 2 * progress);
    const x = Math.round(start.x + (end.x - start.x) * eased);
    const y = Math.round(start.y + (end.y - start.y) * eased);
    overlayWindow.setPosition(x, y, false);
    if (progress < 1) roamTimer = setTimeout(move, 40);
  }

  roamTimer = setTimeout(move, 40);
}

function speakReminder(edition) {
  if (process.platform !== "win32") {
    return Promise.resolve({ ok: false, message: "Windows speech is only available in the Windows app." });
  }
  if (speechProcess) {
    return Promise.resolve({ ok: false, message: "The previous speech is still playing." });
  }

  const encodedScript = createSpeechCommand(edition);

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timeout;
    const settle = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      speechProcess = null;
      resolve(result);
    };

    try {
      const child = spawn("powershell.exe", [
        "-NoLogo",
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
        encodedScript
      ], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      speechProcess = child;
      child.stdout.setEncoding("utf8");
      child.stderr.setEncoding("utf8");
      child.stdout.on("data", (chunk) => { stdout += chunk; });
      child.stderr.on("data", (chunk) => { stderr += chunk; });
      child.once("error", (error) => {
        settle({ ok: false, message: error.message });
      });
      child.once("close", (code) => {
        settle(parseSpeechResult(code, stdout, stderr));
      });
      timeout = setTimeout(() => {
        child.kill();
        settle({ ok: false, message: "Windows speech timed out before finishing." });
      }, 15000);
    } catch (error) {
      settle({ ok: false, message: error.message });
    }
  });
}

function randomBetween(minimum, maximum) {
  return Math.round(minimum + Math.random() * (maximum - minimum));
}

ipcMain.handle("settings:get", () => ({
  ...preferences,
  shortcutRegistered
}));

ipcMain.handle("settings:set-preference", (_event, key, value) => {
  const valid = key === "edition"
    ? EDITION_CHOICES.includes(value)
    : ["speech", "animation"].includes(key) && typeof value === "boolean";
  if (!valid) {
    return { ok: false, message: "That preference is not supported." };
  }
  const updated = { ...preferences, [key]: value };
  try {
    persistPreferences(updated);
  } catch (error) {
    console.error("M3Lsh could not save preferences:", error);
    return { ok: false, message: "The preference could not be saved on this PC." };
  }
  preferences = updated;
  return { ok: true, preferences };
});

ipcMain.handle("settings:set-shortcut", (_event, requestedShortcut) => {
  const shortcut = normalizeShortcut(requestedShortcut);
  if (!shortcut) {
    return { ok: false, message: "Use at least two modifiers and a letter, number, Space, or F1–F12." };
  }

  const oldShortcut = preferences.shortcut;
  if (shortcut === oldShortcut && shortcutRegistered) {
    return { ok: true, shortcut, shortcutRegistered: true };
  }

  globalShortcut.unregister(oldShortcut);
  const registered = registerShortcut(shortcut);
  if (!registered) {
    shortcutRegistered = registerShortcut(oldShortcut);
    return {
      ok: false,
      shortcutRegistered,
      message: "Windows could not reserve that key combination. Your previous shortcut was kept."
    };
  }

  const updated = { ...preferences, shortcut };
  try {
    persistPreferences(updated);
  } catch (error) {
    console.error("M3Lsh could not save the new shortcut:", error);
    globalShortcut.unregister(shortcut);
    shortcutRegistered = registerShortcut(oldShortcut);
    return {
      ok: false,
      shortcutRegistered,
      message: "The shortcut could not be saved. Your previous shortcut was restored."
    };
  }

  preferences = updated;
  shortcutRegistered = true;
  return { ok: true, shortcut, shortcutRegistered: true };
});

ipcMain.handle("reminder:show", () => {
  showReminder();
  return { ok: true };
});

ipcMain.handle("speech:test", () => {
  const line = pickLine(loadLines(path.join(appRoot, "voices"), preferences.edition), previousLineId);
  if (!line.audio) return speakReminder(line.edition);
  return { ok: true, voice: "the M3Lsh recording", audio: line.audio };
});

ipcMain.handle("app:quit", () => app.quit());
