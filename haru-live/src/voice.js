// Haru's voice: free, offline Windows text-to-speech (built into Windows, no download).
// Each line runs in its own short PowerShell process, so STOP can cut her off instantly.
// On non-Windows machines (or voice disabled) she is "silent": we only wait as long as speaking would take.

import { spawn } from 'node:child_process';

const PS_SCRIPT = `
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$want = $env:HARU_VOICE
if ($want) {
  $v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Name -like "*$want*" } | Select-Object -First 1
  if ($v) { $s.SelectVoice($v.VoiceInfo.Name) }
  else {
    $f = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Gender -eq 'Female' -and $_.VoiceInfo.Culture.Name -like 'en*' } | Select-Object -First 1
    if ($f) { $s.SelectVoice($f.VoiceInfo.Name) }
  }
}
$s.Rate = [int]$env:HARU_RATE
$s.Speak($env:HARU_TEXT)
`;

export function estimateSeconds(text) {
  const words = String(text).split(/\s+/).filter(Boolean).length;
  return Math.max(1.5, words / 2.6);
}

export class Voice {
  constructor(cfg = {}, log = console.log) {
    this.cfg = cfg;
    this.log = log;
    this.proc = null;
    this.timer = null;
    this.useTts = cfg.enabled !== false && process.platform === 'win32';
  }

  /** Speak and resolve when finished (or stopped). */
  speak(text) {
    this.stop();
    return new Promise((resolve) => {
      if (!this.useTts) {
        this.timer = setTimeout(() => { this.timer = null; resolve(); }, estimateSeconds(text) * 1000);
        this._resolve = resolve;
        return;
      }
      const proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS_SCRIPT], {
        windowsHide: true,
        env: {
          ...process.env,
          HARU_TEXT: text,
          HARU_VOICE: this.cfg.windowsVoiceContains || '',
          HARU_RATE: String(this.cfg.rate ?? 0),
        },
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      this.proc = proc;
      this._resolve = resolve;
      proc.stderr.on('data', (d) => this.log('[voice] ' + String(d).trim()));
      proc.on('error', (e) => { this.log('[voice] cannot start Windows voice: ' + e.message); this.useTts = false; });
      proc.on('exit', () => { if (this.proc === proc) this.proc = null; resolve(); });
    });
  }

  stop() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.proc) { try { this.proc.kill(); } catch {} this.proc = null; }
    if (this._resolve) { const r = this._resolve; this._resolve = null; r(); }
  }
}
