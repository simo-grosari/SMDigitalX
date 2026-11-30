// Haru Live - start here.
//   npm run test-offline           -> Test 1: fake viewers, nothing touches TikTok
//   npm run read-only -- <creator> -> Test 2: read another creator's LIVE chat (Haru stays silent by default)
//   npm run live                   -> real LIVE on the account in config.json
import fs from 'node:fs';
import path from 'node:path';
import { Haru, giftMenu } from './haru.js';
import { Voice } from './voice.js';
import { Avatar } from './avatar.js';
import { startServer } from './server.js';
import { startHotkeys } from './hotkeys.js';
import { fakeEvent, autoSimulate } from './fake.js';

const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const mode = arg('mode', 'offline');
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));

const config = JSON.parse(fs.readFileSync(path.resolve('config.json'), 'utf8'));
fs.mkdirSync('logs', { recursive: true });
const logFile = path.join('logs', `haru-${new Date().toISOString().slice(0, 10)}.log`);

let server;
const log = (msg) => {
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  console.log(line);
  fs.appendFileSync(logFile, line + '\n');
};

const voiceOn = mode === 'readonly' ? args.includes('--voice') : config.voice.enabled;
const voice = new Voice({ ...config.voice, enabled: voiceOn }, log);
const avatar = new Avatar(config.vtubeStudio, log);
const haru = new Haru(config, { voice, avatar });

const state = () => ({ enabled: haru.enabled, mode, account: target(), stats: haru.stats, menu: giftMenu(config.gifts), voice: voiceOn });
function target() {
  if (mode === 'live') return config.tiktokUser;
  if (mode === 'readonly') return (arg('user') || positional[0] || '').replace(/^@/, '');
  return '(offline test)';
}

let stopAuto = null;
server = startServer({
  port: config.port,
  getState: state,
  api: {
    stop: () => { haru.stop(); return state(); },
    start: () => { haru.start(); return state(); },
    fake: (d) => {
      if (mode !== 'offline') return { ok: false, error: 'Fake events only in offline test mode' };
      const ev = fakeEvent(d.kind, d);
      if (ev) haru.handle(ev);
      return { ok: !!ev };
    },
    auto: () => {
      if (mode !== 'offline') return { ok: false };
      stopAuto?.();
      stopAuto = autoSimulate((ev) => haru.handle(ev), 60);
      return { ok: true };
    },
  },
});

haru.on('say', (s) => server.broadcast('say', s));
haru.on('state', () => server.broadcast('state', state()));
haru.on('log', (l) => {
  server.broadcast('log', l);
  log(`${l.kind.padEnd(14)} ${l.msg}`);
  server.broadcast('state', state());
});

startHotkeys(config.hotkeys, { onStop: () => haru.stop(), onStart: () => haru.start() }, log);
haru.run();

const base = `http://localhost:${config.port}`;
log('==============================================');
log(`Haru is running. Mode: ${mode.toUpperCase()}`);
log(`Control panel:      ${base}/panel`);
log(`OBS caption source: ${base}/overlay`);
log(`OBS gift menu:      ${base}/menu`);
log(`Stop Haru: ${config.hotkeys.stop}   Start Haru: ${config.hotkeys.start}   Close: Ctrl+C`);
log('==============================================');

async function connectLoop(username) {
  const { connectTikTok } = await import('./tiktok.js');
  for (;;) {
    try {
      const conn = await connectTikTok(username, (ev) => {
        if (ev.type === 'chat') server.broadcast('log', { kind: 'raw-chat', msg: `${ev.user?.uniqueId}: ${ev.text}` });
        haru.handle(ev);
      }, log);
      await new Promise((resolve) => conn.on('disconnected', resolve));
      log('[tiktok] Reconnecting in 15 seconds...');
    } catch (e) {
      log(`[tiktok] @${username} is not LIVE yet or cannot be reached (${e?.constructor?.name || 'error'}: ${e?.message || e}). Retrying in 20 seconds...`);
    }
    await new Promise((r) => setTimeout(r, 20000));
  }
}

if (mode === 'live' || mode === 'readonly') {
  const user = target();
  if (!user) {
    log('Please give a creator name, for example:  npm run read-only -- someanimecreator');
    process.exit(1);
  }
  if (mode === 'readonly') log(`READ-ONLY test on @${user}. Haru's voice is ${voiceOn ? 'ON' : 'OFF (captions only)'}. Nothing is ever posted.`);
  connectLoop(user);
}

process.on('SIGINT', () => { haru.close(); server.close(); process.exit(0); });
