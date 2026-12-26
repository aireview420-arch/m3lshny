"use strict";

function createSpeechCommand(edition = "ar") {
  if (edition === "en") return encode(englishScript());
  const script = [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Speech",
    "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    "try {",
    "  $voices = @($s.GetInstalledVoices() | Where-Object { $_.Enabled })",
    "  $voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -eq 'ar-EG' } | Select-Object -First 1",
    "  if (-not $voice) { $voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like 'ar-*' } | Select-Object -First 1 }",
    "  $fallback = $false",
    "  $text = 'معلش!'",
    "  if (-not $voice) {",
    "    $voice = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1",
    "    $fallback = $true",
    "    $text = 'Mah-lesh! Everything is fine. Do-over approved!'",
    "  }",
    "  if (-not $voice -and $voices.Count -gt 0) { $voice = $voices[0] }",
    "  if (-not $voice) { Write-Output 'M3LSH_ERROR=NO_VOICE'; exit 2 }",
    "  $s.SelectVoice($voice.VoiceInfo.Name)",
    "  Write-Output ('M3LSH_VOICE=' + $voice.VoiceInfo.Name + ' [' + $voice.VoiceInfo.Culture.Name + ']')",
    "  if ($fallback) { Write-Output 'M3LSH_FALLBACK=1' }",
    "  $prompt = $s.SpeakAsync($text)",
    "  $deadline = (Get-Date).AddSeconds(8)",
    "  while (-not $prompt.IsCompleted -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 100 }",
    "  if (-not $prompt.IsCompleted) { $s.SpeakAsyncCancelAll(); Write-Output 'M3LSH_ERROR=PLAYBACK_TIMEOUT'; exit 3 }",
    "} finally { $s.Dispose() }"
  ].join("\r\n");

  return encode(script);
}

function englishScript() {
  return [
    "$ErrorActionPreference = 'Stop'",
    "Add-Type -AssemblyName System.Speech",
    "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    "try {",
    "  $voice = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1",
    "  if (-not $voice) { Write-Output 'M3LSH_ERROR=NO_VOICE'; exit 2 }",
    "  $s.SelectVoice($voice.VoiceInfo.Name)",
    "  Write-Output ('M3LSH_VOICE=' + $voice.VoiceInfo.Name + ' [' + $voice.VoiceInfo.Culture.Name + ']')",
    "  $s.Rate = -7",
    "  $s.Speak('Fuck!')",
    "} finally { $s.Dispose() }"
  ].join("\r\n");
}

function encode(script) {
  return Buffer.from(script, "utf16le").toString("base64");
}

function parseSpeechResult(code, stdout, stderr) {
  const voice = stdout.match(/M3LSH_VOICE=(.+)/)?.[1]?.trim();
  if (code === 0 && voice) {
    return {
      ok: true,
      voice,
      fallback: stdout.includes("M3LSH_FALLBACK=1")
    };
  }

  const detail = stderr.trim() || (stdout.includes("M3LSH_ERROR=NO_VOICE")
    ? "No enabled Windows speech voice was found."
    : stdout.includes("M3LSH_ERROR=PLAYBACK_TIMEOUT")
      ? "Windows could not finish playing the voice. Check your output device and volume."
    : `Windows speech ended with code ${code}.`);
  return { ok: false, message: detail };
}

module.exports = { createSpeechCommand, parseSpeechResult };
