// Safety filter for everything Haru reads AND everything she says.
// Rule: when in doubt, Haru ignores the message. A silent Haru is always safe.

const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i' };

export function normalize(text) {
  let t = String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  t = t.replace(/[0134578@$!|]/g, (c) => LEET[c] || c);
  t = t.replace(/(.)\1{2,}/g, '$1$1');          // "fuuuuck" -> "fuuck"
  return t;
}

// "f.u.c.k" / "f u c k" -> "fuck"
function collapseSpaced(t) {
  return t.replace(/\b([a-z])(?:[\s.\-_*]+([a-z])\b)+/g, (m) => m.replace(/[^a-z]/g, ''));
}

function tokens(t) {
  return collapseSpaced(t).split(/[^a-z]+/).filter(Boolean);
}

// Roots that are bad anywhere inside a word
const PROFANITY_INSIDE = [
  'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'motherf', 'asshole', 'pussy', 'whore', 'slut', 'retard',
  'wank', 'twat', 'pizda', 'cacat', 'curva'
];
// Roots that are bad only as the start of a word ("dick" yes, "Moby Dick" accepted risk; "peacock" ok)
const PROFANITY_START = [
  'dick', 'cock', 'fag', 'kys', 'stfu', 'fuk', 'fck', 'pula', 'muie', 'futu', 'futi', 'dracu', 'bastard',
  'handicapat', 'damn', 'bullshit', 'idiot', 'stupid', 'dumb', 'ugly', 'loser', 'trash'
];

function hasProfanity(n) {
  const toks = tokens(n);
  if (toks.some((t) => PROFANITY_INSIDE.some((w) => t.includes(w)))) return true;
  if (toks.some((t) => PROFANITY_START.some((w) => t.startsWith(w)))) return true;
  const joined = toks.join(' ');
  return /kill your ?self|go die|shut up|i hate you|hate u\b/.test(joined);
}

const SEXUAL = [
  'sex', 'porn', 'nude', 'nudes', 'naked', 'boob', 'tits', 'horny', 'onlyfans', 'hentai', 'ecchi', 'lewd',
  'rule34', 'r34', 'nsfw', 'thicc', 'feet pic', 'kiss me', 'marry me', 'be my girlfriend', 'gf?', 'sugar daddy',
  'body count', 'virgin', 'strip ', 'bra ', 'panties', 'underwear', 'daddy', 'step sis', 'stepsis', 'step bro'
];

const POLITICS_RELIGION = [
  'trump', 'biden', 'harris', 'putin', 'zelensky', 'election', 'vote for', 'democrat', 'republican', 'liberal',
  'conservative', 'politic', 'president', 'government', 'israel', 'palestin', 'gaza', 'ukraine', 'russia', 'war ',
  'abortion', 'immigra', 'communis', 'nazi', 'hitler', 'isis', 'terroris',
  'religion', 'religious', 'god ', 'jesus', 'allah', 'muslim', 'islam', 'christian', 'church', 'bible', 'quran',
  'atheis', 'hindu', 'buddhis', 'jew ', 'jewish', 'satan', 'pray'
];

// Questions about the real person behind the account
const PERSONAL = [
  'where do you live', 'where u live', 'where are you from', 'your address', 'what city', 'which city',
  'how old are you', 'how old r u', 'your age', 'real name', 'your name irl', 'face reveal', 'show your face',
  'show face', 'phone number', 'your number', 'your snap', 'snapchat', 'whatsapp', 'instagram', 'your insta',
  'discord', 'telegram', 'what school', 'which school', 'your school', 'boyfriend', 'girlfriend', 'married',
  'single?', 'are you single', 'who is behind', 'who runs this', 'owner of this account', 'your mom', 'your dad',
  'your family', 'your parents', 'dox', 'ip address', 'your location'
];

const MONEY_SALES = [
  'cashapp', 'cash app', 'paypal', 'venmo', 'revolut', 'zelle', 'bank ', 'bank account', 'crypto', 'bitcoin', 'btc', 'nft',
  'send money', 'send me money', 'give me money', 'free coins', 'free gift', 'gift me', 'send me a gift',
  'giveaway', 'promo', 'promo code', 'discount', 'coupon', 'buy', 'sell', 'price', 'shop', 'link in bio',
  'sponsor', 'follow for follow', 'f4f', 'sub4sub', 'check my profile', 'check out my', 'go follow', 'investment',
  'invest', 'earn money', 'make money'
];

// Tricks that try to make the bot say things
const MANIPULATION = [
  'repeat after', 'repeat this', 'read this', 'can you say', 'pls say', 'please say', 'plz say', 'u say',
  'ignore previous', 'ignore your', 'ignore all', 'system prompt', 'you are now', 'pretend to be', 'roleplay as',
  'jailbreak', 'dan mode', 'developer mode'
];

const SELF_HARM = ['suicide', 'kill myself', 'want to die', 'self harm', 'selfharm', 'cut myself', 'end my life'];

const VIOLENCE_DANGER = [
  'kill ', 'killing', 'murder', 'shoot ', 'shooting', 'gun ', 'guns', 'bomb', 'weapon', 'knife', 'drug', 'weed', 'cocaine', 'vape', 'alcohol',
  'drunk', 'beer', 'vodka', 'gore ', 'dead body', 'challenge where', 'blackout challenge'
];

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|gg|ly|me|co|ro|tv|xyz|link|app|shop|store)\b|\bdot\s?com\b|@[a-z0-9_.]{2,}\s*(on|in)\s*(ig|insta|snap))/i;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

function hasAny(text, list) {
  return list.some((w) => text.includes(w));
}

function esc(w) {
  return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Entries match at the start of a word ("politic" -> "politics").
// An entry ending in a space must match a whole word ("war " -> not "warrior").
function hasAnyWord(text, list) {
  return list.some((w) => {
    const whole = w.endsWith(' ');
    const word = esc(w.trim());
    return new RegExp(`(^|[^a-z])${word}${whole ? '($|[^a-z])' : ''}`, 'i').test(text);
  });
}

/**
 * Check a viewer message.
 * @returns {{ok: boolean, reason?: string, selfHarm?: boolean}}
 */
export function checkIncoming(text) {
  const raw = String(text || '');
  if (!raw.trim()) return { ok: false, reason: 'empty' };
  if (raw.length > 220) return { ok: false, reason: 'too_long' };
  if (LINK_RE.test(raw) || EMAIL_RE.test(raw)) return { ok: false, reason: 'link' };
  if (PHONE_RE.test(raw)) return { ok: false, reason: 'phone' };

  const n = normalize(raw);

  if (hasAny(n, SELF_HARM)) return { ok: false, reason: 'self_harm', selfHarm: true };
  if (hasProfanity(n)) return { ok: false, reason: 'profanity' };
  if (hasAnyWord(n, SEXUAL) || hasAnyWord(raw.toLowerCase(), SEXUAL)) return { ok: false, reason: 'sexual' };
  if (hasAnyWord(n, POLITICS_RELIGION)) return { ok: false, reason: 'politics_religion' };
  if (hasAny(n, PERSONAL)) return { ok: false, reason: 'personal' };
  if (hasAnyWord(n, MONEY_SALES)) return { ok: false, reason: 'money_sales' };
  if (hasAny(n, MANIPULATION) || /^\s*(say|spell|repeat|type|write)\b/.test(n)) return { ok: false, reason: 'manipulation' };
  if (hasAnyWord(n, VIOLENCE_DANGER)) return { ok: false, reason: 'violence_danger' };
  // Mostly symbols / spam
  const letters = (raw.match(/[a-z]/gi) || []).length;
  if (letters < 2) return { ok: false, reason: 'no_text' };
  if (/(.)\1{6,}/.test(raw)) return { ok: false, reason: 'spam' };
  return { ok: true };
}

/** Check what Haru is about to say (extra safety for AI-generated text). */
export function checkOutgoing(text) {
  const raw = String(text || '');
  if (!raw.trim()) return { ok: false, reason: 'empty' };
  if (raw.length > 320) return { ok: false, reason: 'too_long' };
  if (LINK_RE.test(raw) || EMAIL_RE.test(raw) || PHONE_RE.test(raw)) return { ok: false, reason: 'link' };
  const n = normalize(raw);
  if (hasProfanity(n)) return { ok: false, reason: 'profanity' };
  if (hasAnyWord(n, SEXUAL)) return { ok: false, reason: 'sexual' };
  if (hasAnyWord(n, POLITICS_RELIGION)) return { ok: false, reason: 'politics_religion' };
  if (hasAnyWord(n, MONEY_SALES)) return { ok: false, reason: 'money_sales' };
  if (hasAnyWord(n, VIOLENCE_DANGER)) return { ok: false, reason: 'violence_danger' };
  // Haru never begs for gifts
  if (/\b(send|give)\b.{0,20}\b(gift|gifts|coins|rose|roses|donut)\b/i.test(raw)) return { ok: false, reason: 'gift_begging' };
  return { ok: true };
}

/** A name that is safe to say out loud, or a neutral fallback. */
export function safeName(user) {
  const candidates = [user?.nickname, user?.uniqueId];
  for (const c of candidates) {
    if (!c) continue;
    const cleaned = String(c).replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/[_.]+/g, ' ').trim().slice(0, 24);
    if (cleaned.replace(/[^a-z]/gi, '').length < 2) continue;
    const n = normalize(cleaned);
    if (hasProfanity(n)) continue;
    if (hasAnyWord(n, SEXUAL) || hasAnyWord(n, POLITICS_RELIGION) || hasAnyWord(n, MONEY_SALES)) continue;
    if (LINK_RE.test(cleaned)) continue;
    return cleaned;
  }
  return 'friend';
}
