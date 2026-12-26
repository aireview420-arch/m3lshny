"use strict";

window.m3lsh.onOverlayShow(({ animation, line, playAudio }) => {
  const english = line.edition === "en";
  document.body.classList.toggle("english", english);
  document.getElementById("word").textContent = line.word;
  document.getElementById("line").textContent = line.text;
  for (const id of ["word", "line"]) {
    document.getElementById(id).dir = english ? "ltr" : "rtl";
    document.getElementById(id).lang = english ? "en" : "ar";
  }
  document.getElementById("note").textContent = line.en;
  if (playAudio && line.audio) {
    new Audio(`../voices/${line.audio}`).play().catch((error) => {
      console.warn("M3Lsh could not play the recording:", error.message);
    });
  }
  document.body.classList.toggle("pop", Boolean(animation));
  document.body.classList.toggle("static", !animation);
});
