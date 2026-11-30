// Haru's brain.
// engine "rules"  = 100% offline, no downloads, instant (default).
// engine "ollama" = free local AI (Ollama) for smarter answers; falls back to rules if slow/unsafe.

import { checkOutgoing } from './safety.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const HARU_PERSONA = `You are Haru, a cheerful AI VTuber co-hosting a TikTok LIVE on @CrazyEdits25, an anime edits & transitions account.
Rules you must always follow:
- Speak English. Reply in 1-2 short sentences (max 35 words). Friendly, playful, anime-fan energy.
- Family friendly for all ages: no swearing, no romance/flirting, no sexual content, no violence details, no politics, no religion.
- Never share or guess personal info about the account owner or anyone else. Never ask viewers for personal info.
- Never ask for money, gifts, coins or donations. Never sell, recommend buying, or promote any product, brand, link or account.
- No links, no phone numbers, no @handles except the viewer's name you were given.
- If unsure or the topic is not appropriate, change the subject to anime or edits.
- If asked, be honest that you are an AI VTuber.`;

// ---------- Knowledge for the rules engine ----------
const RULES = [
  {
    re: /\b(hi|hello|hey|yo|hii+|heyy+|sup|wassup|good (morning|evening|afternoon))\b/,
    replies: [
      'Hiii {name}! Welcome to the anime corner! What are you watching right now?',
      'Hey {name}! So happy you are here! Got a favourite anime edit?',
    ],
  },
  {
    re: /\bhow are (you|u)\b|\bhow r u\b|\bhow('?s| is) it going\b/,
    replies: [
      "I'm super hyped, {name}! Chat is full of anime fans, best day ever. How are you?",
      "Doing amazing, {name}! Powered by anime and good transitions. You?",
    ],
  },
  {
    re: /\b(are|r) (you|u) (real|ai|a bot|human|robot)\b|\bis this (ai|a bot)\b|\bwho are you\b|\bwhat are you\b/,
    replies: [
      "I'm Haru, an AI VTuber co-host here on CrazyEdits! Not human, but a hundred percent anime fan.",
    ],
  },
  {
    re: /\b(your|ur) (fav|favorite|favourite) anime\b|\bwhat anime do you (like|love|watch)\b/,
    replies: [
      'Ooh hard one, {name}! Right now Frieren for the feels, Jujutsu Kaisen for the fights. What about you?',
      'My top three: Demon Slayer for the visuals, Haikyuu for the hype, Spy x Family for the laughs. Yours?',
    ],
  },
  {
    re: /\b(best|fav|favorite|favourite|strongest|goat) (anime )?(character|charcter|char|waifu|husbando|villain)\b|\bwho is (the )?(best|strongest|goat)\b/,
    replies: [
      'Okay {name}, hot take: Gojo for style, Levi for coolness, Anya for pure chaos. Chat, who is YOUR goat?',
      'Strongest? Saitama, no contest. Coolest? Itachi. Cutest? Chopper. Fight me in the chat, {name}!',
    ],
  },
  {
    re: /\b(recommend|recommendation|suggest|what (should|to) (i )?watch|any good anime|new anime)\b/,
    replies: [
      'For action try Demon Slayer, for feels Frieren, and for laughs Spy x Family. Tell me what you liked before and I will match it!',
      'Starter pack, {name}: Fullmetal Alchemist Brotherhood, Haikyuu and Frieren. You cannot go wrong!',
    ],
  },
  {
    re: /\b(transition|transitions)\b/,
    replies: [
      'Transition tip, {name}: cut on the beat drop, add a quick zoom or shake, and match the motion direction between clips. Clean and smooth!',
      'Best transitions? Flash white on the beat, a velocity ramp into the action, and a match cut on a character turning. Chef kiss!',
    ],
  },
  {
    re: /\b(edit|edits|editing|editor|velocity|capcut|after effects|ae|alight motion|am)\b/,
    replies: [
      'Edit secret, {name}: pick the song first, mark every beat, then put your hardest scenes on the drops. Velocity plus shake equals fire!',
      'For anime edits: clean scenes, no subtitles, good color correction and sync to the beat. Practice one transition a day and you will level up fast!',
    ],
  },
  {
    re: /\b(song|music|audio|sound)\b/,
    replies: [
      'For edits, pick songs with a clear beat drop. Phonk and slowed songs are the classics for anime edits, {name}!',
    ],
  },
  {
    re: /\b(naruto|sasuke|kakashi|itachi|boruto)\b/,
    replies: [
      'Naruto! The talk-no-jutsu king. Naruto versus Sasuke at the Valley of the End is still one of the best fights ever!',
    ],
  },
  {
    re: /\b(one piece|luffy|zoro|sanji|nami|gear ?5|chopper)\b/,
    replies: [
      'One Piece fans in the chat! Gear Five Luffy edits are pure joy. Zoro getting lost is my favourite running joke!',
    ],
  },
  {
    re: /\b(jjk|jujutsu|gojo|sukuna|itadori|megumi|yuji)\b/,
    replies: [
      'Jujutsu Kaisen! Gojo domain expansion edits never get old. Throughout heaven and earth... you know the rest!',
    ],
  },
  {
    re: /\b(demon slayer|tanjiro|nezuko|zenitsu|inosuke|rengoku|kny)\b/,
    replies: [
      'Demon Slayer has the best animation for edits! Zenitsu thunderclap and flash is basically a free transition!',
    ],
  },
  {
    re: /\b(aot|attack on titan|eren|levi|mikasa|armin)\b/,
    replies: [
      'Attack on Titan! Levi spinning through the air is the perfect edit material. Sasageyo!',
    ],
  },
  {
    re: /\b(dragon ball|goku|vegeta|dbz|ultra instinct)\b/,
    replies: [
      'Dragon Ball! Ultra Instinct Goku with a beat drop is legendary. Vegeta is still my favourite prince though!',
    ],
  },
  {
    re: /\b(bleach|ichigo|bankai)\b/,
    replies: ['Bleach! Bankai reveals are made for slow motion edits. Thousand Year Blood War looked insane!'],
  },
  {
    re: /\b(hxh|hunter x hunter|gon|killua|hisoka|kurapika)\b/,
    replies: ['Hunter x Hunter! Killua godspeed edits are pure lightning. Gon and Killua forever!'],
  },
  {
    re: /\b(frieren|fern|himmel)\b/,
    replies: ['Frieren is so peaceful and beautiful. Perfect for soft, emotional edits with slow transitions!'],
  },
  {
    re: /\b(spy x family|anya|loid|yor)\b/,
    replies: ['Anya is the cutest! Waku waku! Spy x Family edits with funny sound effects always win.'],
  },
  {
    re: /\b(solo leveling|sung jin ?woo|jinwoo|arise)\b/,
    replies: ['Solo Leveling! Arise! Shadow army edits with heavy bass are top tier.'],
  },
  {
    re: /\b(haikyuu|hinata|kageyama)\b/,
    replies: ['Haikyuu! The spike edits with the crowd noise give me chills every time!'],
  },
  {
    re: /\b(my hero|mha|deku|bakugo|all might)\b/,
    replies: ['My Hero Academia! Plus Ultra! Deku one for all edits with lightning effects are so good.'],
  },
  {
    re: /\b(chainsaw man|denji)\b/,
    replies: ['Chainsaw Man has wild animation for edits! Which scene would you edit first, {name}?'],
  },
  {
    re: /\b(love you|ily|you('?re| are) (cute|cool|awesome|amazing|the best))\b/,
    replies: ['Aww thank you {name}! You are awesome too! Chat is the best today!'],
  },
  {
    re: /\b(sing|dance)\b/,
    replies: ['I would dance all day if I could, {name}! Maybe the next beat drop... watch closely!'],
  },
  {
    re: /\b(bored|boring)\b/,
    replies: ['Bored? Not on my watch, {name}! Quick: name an anime in three emojis and chat has to guess it!'],
  },
  {
    re: /\b(thank|thanks|thx|ty)\b/,
    replies: ['Anytime, {name}! Thanks for hanging out!'],
  },
];

const FALLBACK = [
  "Great question, {name}! I'd say it depends on the anime, but my heart says Frieren. What do you think, chat?",
  "Ooh, interesting, {name}! Let me think... I'll go with the anime answer: more edits, more hype!",
  "Good one, {name}! I don't know everything, but I know chat has opinions. Drop yours below!",
  "Hmm, {name}, that is a tricky one! Tell me your favourite anime and I'll tell you mine!",
];

export const IDLE_QUESTIONS = [
  "Chat, what's your favourite anime of all time?",
  "Who's the best anime character ever? Gojo? Luffy? Levi? Tell me!",
  "Quick game: describe an anime in three words and I'll guess it!",
  'Which anime has the best fight scene? I need answers!',
  'Sub or dub? Choose wisely, chat!',
  'What anime should CrazyEdits edit next? Drop it in the chat!',
  'Best opening song ever? I say Unravel. Fight me!',
  'Who would win: Goku or Saitama? Chat, settle this!',
  "What's the saddest anime moment that made you cry? I'll go first: Itachi...",
  'Favourite transition: flash, zoom, shake or spin? Type it!',
];

export const IDLE_JOKES = [
  'Why did Zoro bring a map to the live? So he could get lost faster!',
  'My power level is over nine thousand... comments! Help me get there, chat!',
  "I tried to do a transition in real life. I just spun around and got dizzy. Ten out of ten, would spin again!",
  "Gojo's blindfold is just him saying: I'm too strong to need eyes. Iconic.",
  "Anya would read your mind right now and see... you want to type in the chat. Waku waku!",
];

export const ENGAGEMENT_LINES = [
  'Tap the screen if you love anime edits!',
  'Share the live with your friends so they can ask me questions too!',
  "Let's get more people in here to ask me questions! Share the live!",
  'Tap tap tap the screen! Let me see those hearts!',
];

export const SELF_HARM_LINE =
  "Hey, if anyone is going through a hard time, please talk to someone you trust, like a parent, teacher or friend. You matter!";

function fill(tpl, vars) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function rulesAnswer(question, name) {
  const q = String(question).toLowerCase();
  for (const rule of RULES) {
    if (rule.re.test(q)) return fill(pick(rule.replies), { name });
  }
  return fill(pick(FALLBACK), { name });
}

export function isQuestionLike(text) {
  const t = String(text).toLowerCase();
  if (t.includes('?')) return true;
  if (/^(who|what|whats|which|when|where|why|how|do|does|did|is|are|can|could|would|will|should|have|has|r u|ru)\b/.test(t)) return true;
  if (/\bharu\b/.test(t)) return true;
  return RULES.some((r) => r.re.test(t));
}

async function ollamaAnswer(question, name, cfg) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), (cfg.ollamaTimeoutSeconds || 8) * 1000);
  try {
    const res = await fetch(`${cfg.ollamaUrl}/api/chat`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: cfg.ollamaModel,
        stream: false,
        options: { temperature: 0.7, num_predict: 80 },
        messages: [
          { role: 'system', content: HARU_PERSONA },
          { role: 'user', content: `Viewer named ${name} asks: ${question}` },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    let text = String(data?.message?.content || '').replace(/\s+/g, ' ').trim();
    text = text.replace(/[*_#`]/g, '').replace(/@\S+/g, name);
    if (text.length > 260) text = text.slice(0, 260).replace(/[^.!?]*$/, '').trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Returns a safe answer string (never throws). */
export async function answer(question, name, brainCfg = {}) {
  if (brainCfg.engine === 'ollama') {
    const ai = await ollamaAnswer(question, name, brainCfg);
    if (ai && checkOutgoing(ai).ok) return ai;
  }
  return rulesAnswer(question, name);
}

export { pick };
