// Haru's core: turns live events (joins, chat, gifts) into one safe line at a time.

import { EventEmitter } from 'node:events';
import { checkIncoming, checkOutgoing, safeName } from './safety.js';
import {
  answer, isQuestionLike, IDLE_QUESTIONS, IDLE_JOKES, ENGAGEMENT_LINES, SELF_HARM_LINE, pick,
} from './brain.js';

const ACTION_EMOJI = { wave: '👋', heart: '💖', dance: '💃', spin: '🌀', special: '✨', mega: '🌟', talk: '💬' };

export function giftMenu(gifts) {
  return gifts.filter((g) => !g.hideInMenu).map((g) => ({
    label: g.label,
    action: g.action,
    emoji: ACTION_EMOJI[g.action] || '🎁',
    text: { wave: 'wave + thank you', heart: 'heart + thank you', dance: 'dance!', spin: 'spin!',
      special: 'special anime pose', mega: 'full transformation' }[g.action] || g.action,
  }));
}

export function pickGiftRule(gifts, giftName, totalDiamonds) {
  const name = String(giftName || '').toLowerCase();
  const byValue = gifts.filter((g) => g.minDiamonds).sort((a, b) => b.minDiamonds - a.minDiamonds);
  for (const g of byValue) if (totalDiamonds >= g.minDiamonds) return g;
  for (const g of gifts) if (g.match && name.includes(g.match)) return g;
  return gifts.find((g) => g.default) || { action: 'wave', say: 'Thank you {name} for the {gift}!' };
}

export class Haru extends EventEmitter {
  constructor(config, { voice, avatar, now = () => Date.now() } = {}) {
    super();
    this.cfg = config;
    this.t = config.timing;
    this.voice = voice;
    this.avatar = avatar;
    this.now = now;
    this.enabled = true;
    this.speaking = false;
    this.gifts = [];
    this.questions = [];
    this.joins = [];
    this.greeted = new Set();
    this.lastSpokeAt = now();
    this.lastGreetAt = 0;
    this.lastShareAt = now();
    this.lastSelfHarmAt = 0;
    this.idleIndex = 0;
    this.stats = { answered: 0, ignored: 0, gifts: 0, greeted: 0 };
    this.timer = null;
  }

  log(kind, msg) { this.emit('log', { kind, msg, at: new Date().toISOString() }); }

  // ---------------- input ----------------
  handle(ev) {
    if (!this.enabled) return;
    if (ev.type === 'join') return this.onJoin(ev.user);
    if (ev.type === 'chat') return this.onChat(ev.user, ev.text);
    if (ev.type === 'gift') return this.onGift(ev);
  }

  onJoin(user) {
    const key = user?.uniqueId || user?.nickname;
    if (!key || this.greeted.has(key)) return;
    this.greeted.add(key);
    const name = safeName(user);
    if (name === 'friend') return;               // do not greet names that failed the filter
    if (this.joins.length < 12) this.joins.push(name);
  }

  onChat(user, text) {
    const name = safeName(user);
    const verdict = checkIncoming(text);
    if (!verdict.ok) {
      this.stats.ignored++;
      this.log('ignored', `${name}: [${verdict.reason}]`);
      if (verdict.selfHarm && this.now() - this.lastSelfHarmAt > 120000) {
        this.lastSelfHarmAt = this.now();
        this.questions.unshift({ special: SELF_HARM_LINE });
      }
      return;
    }
    if (!isQuestionLike(text)) { this.log('chat', `${name}: ${text}`); return; }
    if (this.questions.length >= this.t.maxQueuedQuestions) this.questions.shift(); // drop oldest
    this.questions.push({ name, text: String(text).trim() });
    this.log('question', `${name}: ${text}`);
  }

  onGift({ user, giftName, diamonds = 1, count = 1 }) {
    const name = safeName(user);
    const total = (Number(diamonds) || 1) * (Number(count) || 1);
    const rule = pickGiftRule(this.cfg.gifts, giftName, total);
    const gift = count > 1 ? `${count} ${giftName}s` : String(giftName || 'gift');
    // merge repeated gifts from the same person into one thank-you
    const existing = this.gifts.find((g) => g.name === name);
    if (existing) {
      existing.total += total;
      existing.gift = 'gifts';
      const byValue = pickGiftRule(this.cfg.gifts, '', existing.total);
      if (byValue.minDiamonds) existing.rule = byValue;
    } else if (this.gifts.length < 10) {
      this.gifts.push({ name, gift, total, rule });
    }
    this.stats.gifts++;
    this.log('gift', `${name}: ${gift} (${total} coins)`);
  }

  // ---------------- control ----------------
  start() {
    this.enabled = true;
    this.lastSpokeAt = this.now();
    this.emit('state', { enabled: true });
    this.log('control', 'Haru STARTED');
  }

  stop() {
    this.enabled = false;
    this.gifts = []; this.questions = []; this.joins = [];
    this.voice?.stop();
    this.speaking = false;
    this.emit('say', { text: '', action: 'none', kind: 'stopped' });
    this.emit('state', { enabled: false });
    this.log('control', 'Haru STOPPED');
  }

  run(intervalMs = 250) {
    this.timer = setInterval(() => this.tick().catch((e) => this.log('error', e.message)), intervalMs);
  }

  close() { clearInterval(this.timer); this.voice?.stop(); }

  // ---------------- output ----------------
  async nextLine() {
    const now = this.now();
    const sinceSpoke = (now - this.lastSpokeAt) / 1000;
    if (sinceSpoke < this.t.minSecondsBetweenReplies) return null;

    if (this.gifts.length) {
      const g = this.gifts.shift();
      return { kind: 'gift', action: g.rule.action, text: g.rule.say.replace(/\{name\}/g, g.name).replace(/\{gift\}/g, g.gift) };
    }
    if (this.questions.length) {
      const q = this.questions.shift();
      if (q.special) return { kind: 'care', action: 'heart', text: q.special };
      const reply = await answer(q.text, q.name, this.cfg.brain);
      const echo = q.text.length <= 90 ? `${q.name} asks: ${q.text}` : `${q.name} has a question!`;
      this.stats.answered++;
      return { kind: 'answer', action: 'talk', text: `${echo} ${reply}`, caption: `@${q.name} asks: ${q.text.length <= 90 ? q.text : '...'}`, reply };
    }
    if (this.joins.length && (now - this.lastGreetAt) / 1000 >= this.t.minSecondsBetweenGreetings) {
      const names = this.joins.splice(0, 3);
      this.lastGreetAt = now;
      this.stats.greeted += names.length;
      const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
      return { kind: 'greet', action: 'wave', text: pick([`Welcome ${list}! Grab a seat, we're talking anime!`, `Hiii ${list}! Welcome to the anime corner!`, `Hey ${list}! So happy you're here!`]) };
    }
    if (sinceSpoke >= this.t.idleSecondsBeforeTalking) {
      if ((now - this.lastShareAt) / 1000 >= this.t.minSecondsBetweenShareReminders) {
        this.lastShareAt = now;
        return { kind: 'engage', action: 'wave', text: pick(ENGAGEMENT_LINES) };
      }
      this.idleIndex++;
      const text = this.idleIndex % 3 === 0 ? pick(IDLE_JOKES) : IDLE_QUESTIONS[this.idleIndex % IDLE_QUESTIONS.length];
      return { kind: 'idle', action: 'talk', text };
    }
    return null;
  }

  async tick() {
    if (!this.enabled || this.speaking) return;
    this.speaking = true;
    try {
      const line = await this.nextLine();
      if (!line || !this.enabled) return;
      // Final safety gate on what Haru says. The echoed viewer question was already checked on the way in.
      const toCheck = line.reply ?? line.text;
      if (!checkOutgoing(toCheck).ok) { this.log('blocked-output', line.text); return; }
      this.lastSpokeAt = this.now();
      this.emit('say', { ...line, caption: line.caption ? `${line.caption}\n${line.reply}` : line.text });
      this.avatar?.trigger(line.action);
      this.log('haru', line.text);
      await this.voice?.speak(line.text);
      this.lastSpokeAt = this.now();
      if (this.enabled) this.emit('say', { text: '', action: 'none', kind: 'done' });
    } finally {
      this.speaking = false;
    }
  }
}
