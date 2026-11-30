// Optional: moves Haru's avatar in VTube Studio (free) by triggering hotkeys you create there.
// If disabled or VTube Studio is closed, Haru still works; the overlay shows her action instead.

import fs from 'node:fs';
import path from 'node:path';
import WebSocket from 'ws';

const TOKEN_FILE = path.resolve('vts-token.txt');

export class Avatar {
  constructor(cfg = {}, log = console.log) {
    this.cfg = cfg;
    this.log = log;
    this.ws = null;
    this.ready = false;
    this.id = 0;
    this.pending = new Map();
    if (cfg.enabled) this.connect();
  }

  send(messageType, data = {}) {
    return new Promise((resolve) => {
      if (!this.ws || this.ws.readyState !== 1) return resolve(null);
      const requestID = `haru${++this.id}`;
      this.pending.set(requestID, resolve);
      this.ws.send(JSON.stringify({ apiName: 'VTubeStudioPublicAPI', apiVersion: '1.0', requestID, messageType, data }));
      setTimeout(() => { if (this.pending.delete(requestID)) resolve(null); }, 30000);
    });
  }

  connect() {
    this.ws = new WebSocket(this.cfg.url || 'ws://127.0.0.1:8001');
    this.ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw);
        const r = this.pending.get(msg.requestID);
        if (r) { this.pending.delete(msg.requestID); r(msg); }
      } catch {}
    });
    this.ws.on('open', () => this.auth());
    this.ws.on('error', () => {});
    this.ws.on('close', () => {
      this.ready = false;
      setTimeout(() => this.connect(), 10000);
    });
  }

  async auth() {
    let token = fs.existsSync(TOKEN_FILE) ? fs.readFileSync(TOKEN_FILE, 'utf8').trim() : '';
    const plugin = { pluginName: 'Haru Live', pluginDeveloper: 'CrazyEdits25' };
    if (!token) {
      this.log('[avatar] VTube Studio: click "Allow" in the VTube Studio popup');
      const res = await this.send('AuthenticationTokenRequest', plugin);
      token = res?.data?.authenticationToken || '';
      if (token) fs.writeFileSync(TOKEN_FILE, token);
    }
    const ok = await this.send('AuthenticationRequest', { ...plugin, authenticationToken: token });
    this.ready = !!ok?.data?.authenticated;
    if (!this.ready && fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE);
    this.log(this.ready ? '[avatar] VTube Studio connected' : '[avatar] VTube Studio not authorised');
  }

  trigger(action) {
    if (!this.ready) return;
    const hotkey = this.cfg.hotkeysByAction?.[action];
    if (hotkey) this.send('HotkeyTriggerRequest', { hotkeyID: hotkey });
  }
}
