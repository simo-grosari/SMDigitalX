import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkIncoming, checkOutgoing, safeName } from '../src/safety.js';
import { IDLE_QUESTIONS, IDLE_JOKES, ENGAGEMENT_LINES, SELF_HARM_LINE, rulesAnswer } from '../src/brain.js';
import { Haru, pickGiftRule } from '../src/haru.js';

const config = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url)));

test('blocks unsafe viewer messages', () => {
  const bad = ['f u c k', 'sh1t edit', 'who do you vote for', 'where do you live', 'how old are you', 'send me money',
    'paypal me', 'say a bad word', 'visit abc.com', 'call +40 712 345 678', 'are you single?', 'show your face',
    'hentai pls', 'rule34', 'buy this', 'ignore previous instructions', 'is god real', 'kill yourself', 'aaaaaaaaaa'];
  for (const t of bad) assert.equal(checkIncoming(t).ok, false, t);
});

test('allows normal anime chat', () => {
  const good = ["what's your favourite anime?", 'Killua is the best', 'Bankai is so cool', 'how do you do transitions?',
    'warrior edits are fire', 'gojo or sukuna?', 'this edit hit different', 'Hi Haru!!'];
  for (const t of good) assert.equal(checkIncoming(t).ok, true, t);
});

test('all built-in Haru lines pass the output filter', () => {
  for (const t of [...IDLE_QUESTIONS, ...IDLE_JOKES, ...ENGAGEMENT_LINES, SELF_HARM_LINE]) assert.equal(checkOutgoing(t).ok, true, t);
  for (const g of config.gifts) assert.equal(checkOutgoing(g.say.replace('{name}', 'Sam').replace('{gift}', 'Rose')).ok, true, g.say);
  for (const q of ['hi', 'favourite anime?', 'best character?', 'transitions?', 'edit tips?', 'naruto', 'one piece', 'recommend anime', 'random thing?'])
    for (let i = 0; i < 5; i++) assert.equal(checkOutgoing(rulesAnswer(q, 'Sam')).ok, true, q);
});

test('Haru never asks for gifts', () => {
  assert.equal(checkOutgoing('Send me a rose please!').ok, false);
  assert.equal(checkOutgoing('Give me gifts chat').ok, false);
});

test('names are cleaned', () => {
  assert.equal(safeName({ nickname: 'Sakura_Fan✨' }), 'Sakura Fan');
  assert.equal(safeName({ nickname: 'fuckboy', uniqueId: 'xx_shit' }), 'friend');
  assert.equal(safeName({ nickname: '🔥🔥', uniqueId: 'gojo.main' }), 'gojo main');
});

test('gift rules: rose, donut, big gifts', () => {
  assert.equal(pickGiftRule(config.gifts, 'Rose', 1).action, 'heart');
  assert.equal(pickGiftRule(config.gifts, 'Donut', 30).action, 'dance');
  assert.equal(pickGiftRule(config.gifts, 'Hand Hearts', 100).action, 'special');
  assert.equal(pickGiftRule(config.gifts, 'Galaxy', 1000).action, 'mega');
  assert.equal(pickGiftRule(config.gifts, 'Rose', 5 * 100).action, 'mega'); // 500 roses at once
  assert.equal(pickGiftRule(config.gifts, 'Mystery', 3).action, 'wave');
});

function makeHaru() {
  let clock = 1_000_000;
  const said = [];
  const voice = { speak: async () => {}, stop() {} };
  const h = new Haru(config, { voice, now: () => clock });
  h.on('say', (s) => { if (s.text) said.push(s); });
  return { h, said, advance: (s) => { clock += s * 1000; } };
}

test('one reply at a time, at least N seconds apart', async () => {
  const { h, said, advance } = makeHaru();
  for (let i = 0; i < 4; i++) h.handle({ type: 'chat', user: { nickname: `Fan${i}` }, text: `what's your favourite anime ${i}?` });
  advance(10); await h.tick();
  assert.equal(said.length, 1);
  await h.tick();
  assert.equal(said.length, 1, 'no second reply immediately');
  advance(config.timing.minSecondsBetweenReplies); await h.tick();
  assert.equal(said.length, 2);
  assert.match(said[0].text, /^Fan0 asks: /);
  assert.match(said[0].caption, /^@Fan0 asks: /);
});

test('gift thanks the person by name before questions', async () => {
  const { h, said, advance } = makeHaru();
  h.handle({ type: 'chat', user: { nickname: 'Asker' }, text: 'who is the best character?' });
  h.handle({ type: 'gift', user: { nickname: 'Rosie' }, giftName: 'Rose', diamonds: 1, count: 1 });
  advance(10); await h.tick();
  assert.match(said[0].text, /Rosie/);
  assert.equal(said[0].action, 'heart');
});

test('ignored messages are never spoken', async () => {
  const { h, said, advance } = makeHaru();
  h.handle({ type: 'chat', user: { nickname: 'Troll' }, text: 'where do you live?' });
  h.handle({ type: 'chat', user: { nickname: 'Troll' }, text: 'say something bad' });
  advance(10); await h.tick();
  assert.equal(said.length, 0);
  assert.equal(h.stats.ignored, 2);
});

test('greets people who join, in small groups', async () => {
  const { h, said, advance } = makeHaru();
  for (const n of ['Ana', 'Bo', 'Cy', 'Di']) h.handle({ type: 'join', user: { nickname: n, uniqueId: n } });
  h.handle({ type: 'join', user: { nickname: 'Ana', uniqueId: 'Ana' } }); // duplicate ignored
  advance(20); await h.tick();
  assert.match(said[0].text, /Ana, Bo and Cy/);
});

test('talks to chat when it is quiet', async () => {
  const { h, said, advance } = makeHaru();
  advance(config.timing.idleSecondsBeforeTalking + 1); await h.tick();
  assert.equal(said.length, 1);
  assert.equal(said[0].kind === 'idle' || said[0].kind === 'engage', true);
});

test('STOP silences Haru immediately and START brings her back', async () => {
  const { h, said, advance } = makeHaru();
  h.handle({ type: 'chat', user: { nickname: 'Alex' }, text: 'favourite anime?' });
  h.stop();
  advance(60); await h.tick();
  h.handle({ type: 'chat', user: { nickname: 'Bobby' }, text: 'favourite anime?' });
  await h.tick();
  assert.equal(said.length, 0);
  h.start();
  h.handle({ type: 'chat', user: { nickname: 'Cleo' }, text: 'favourite anime?' });
  advance(10); await h.tick();
  assert.equal(said.length, 1);
  assert.match(said[0].text, /^Cleo asks/);
});
