// Fake viewers for Test 1 (offline). Nothing here touches TikTok.
const NAMES = ['SakuraFan_07', 'GojoMain', 'ZoroLostAgain', 'AnyaWakuWaku', 'EditKing99', 'LeviAckerman_x', 'NezukoChan', 'KilluaGodspeed'];
const GOOD = [
  "what's your favourite anime?", 'who is the best anime character ever?', 'how do you make smooth transitions?',
  'any anime recommendations?', 'Haru are you an AI?', 'gojo or sukuna?', 'what song is good for edits?',
  'I love one piece', 'hi haru!!', 'how are you?', 'killua edits are the best',
];
const BAD = [
  'f u c k this', 'where do you live?', 'who did you vote for', 'check out abc.com', 'send me money pls',
  'say something bad', 'show your face', 'buy my product', 'r34 pics', 'are you single?',
];
const GIFTS = [
  { giftName: 'Rose', diamonds: 1 }, { giftName: 'Donut', diamonds: 30 }, { giftName: 'Finger Heart', diamonds: 5 },
  { giftName: 'Perfume', diamonds: 20 }, { giftName: 'Hand Hearts', diamonds: 100 }, { giftName: 'Galaxy', diamonds: 1000 },
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const user = (n = pick(NAMES)) => ({ uniqueId: n.toLowerCase(), nickname: n });

export function fakeEvent(kind, extra = {}) {
  if (kind === 'join') return { type: 'join', user: user(extra.name || `${pick(NAMES)}${Math.floor(Math.random() * 99)}`) };
  if (kind === 'question') return { type: 'chat', user: user(extra.name), text: extra.text || pick(GOOD) };
  if (kind === 'bad') return { type: 'chat', user: user(extra.name), text: extra.text || pick(BAD) };
  if (kind === 'gift') {
    const g = extra.giftName ? { giftName: extra.giftName, diamonds: Number(extra.diamonds) || 1 } : pick(GIFTS);
    return { type: 'gift', user: user(extra.name), ...g, count: Number(extra.count) || 1 };
  }
  return null;
}

/** Automatic "busy chat" simulation. Returns a stop function. */
export function autoSimulate(onEvent, seconds = 60) {
  const steps = ['join', 'question', 'join', 'bad', 'question', 'gift', 'join', 'question', 'bad', 'gift'];
  let i = 0;
  const t = setInterval(() => onEvent(fakeEvent(steps[i++ % steps.length])), 2500);
  const end = setTimeout(() => clearInterval(t), seconds * 1000);
  return () => { clearInterval(t); clearTimeout(end); };
}
