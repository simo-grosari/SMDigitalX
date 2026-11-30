// Global keyboard shortcuts on Windows (no extra programs): F9 = stop Haru, F10 = start Haru.
import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';

export function startHotkeys(cfg, { onStop, onStart }, log = console.log) {
  if (process.platform !== 'win32') {
    log('[hotkeys] Global keys work on Windows only. Use the control panel buttons here.');
    return null;
  }
  const script = path.resolve('scripts', 'hotkeys.ps1');
  const proc = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script,
    '-StopKey', cfg.stop || 'F9', '-StartKey', cfg.start || 'F10'], { windowsHide: true });
  readline.createInterface({ input: proc.stdout }).on('line', (line) => {
    const l = line.trim();
    if (l === 'STOP') onStop();
    else if (l === 'START') onStart();
    else if (l === 'READY') log(`[hotkeys] Ready: ${cfg.stop || 'F9'} = STOP Haru, ${cfg.start || 'F10'} = START Haru`);
    else if (l) log('[hotkeys] ' + l);
  });
  proc.stderr.on('data', (d) => log('[hotkeys] ' + String(d).trim()));
  proc.on('error', (e) => log('[hotkeys] could not start: ' + e.message));
  return proc;
}
