"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("m3lsh", {
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setPreference: (key, value) => ipcRenderer.invoke("settings:set-preference", key, value),
  setShortcut: (shortcut) => ipcRenderer.invoke("settings:set-shortcut", shortcut),
  testSpeech: () => ipcRenderer.invoke("speech:test"),
  showReminder: () => ipcRenderer.invoke("reminder:show"),
  quit: () => ipcRenderer.invoke("app:quit"),
  onOverlayShow: (callback) => {
    ipcRenderer.on("overlay:show", (_event, options) => callback(options));
  }
});
