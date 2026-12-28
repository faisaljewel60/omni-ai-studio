/**
 * Self-Learning Persistent AI Memory & Knowledge Engine
 * - Automatically analyzes every user message & AI reply (Bengali + English)
 *   with ZERO manual input required!
 * - Extracts & updates structured facts (name, location, profession, preferences, goals,
 *   custom remembered facts), tracks recurring topic knowledge day-by-day,
 *   and stores searchable episodic memory summaries in localStorage.
 * - Recalls relevant memories automatically for every Live Voice Chat & Script Studio turn.
 */

const MEMORY_STORAGE_KEY = 'omni_ai_long_term_memory_v1';
const MAX_FACTS = 60;
const MAX_EPISODES = 80;

export const DEFAULT_MEMORY_STATE = {
  autoLearn: true,
  facts: [], // { id, type: 'identity'|'preference'|'goal'|'note', key, value, count, createdAt, updatedAt }
  topics: {}, // { [topicName]: { count, lastSeen } }
  episodes: [], // { id, date, userText, summary, keywords }
  totalInteractions: 0,
  lastUpdated: null,
};

function safeRead() {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_MEMORY_STATE };
  try {
    const raw = JSON.parse(localStorage.getItem(MEMORY_STORAGE_KEY) || '{}');
    return {
      ...DEFAULT_MEMORY_STATE,
      ...raw,
      facts: Array.isArray(raw.facts) ? raw.facts : [],
      topics: raw.topics && typeof raw.topics === 'object' ? raw.topics : {},
      episodes: Array.isArray(raw.episodes) ? raw.episodes : [],
    };
  } catch {
    return { ...DEFAULT_MEMORY_STATE };
  }
}

function safeWrite(state) {
  if (typeof localStorage === 'undefined') return state;
  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Trim oldest episodes if localStorage is tight
    const trimmed = { ...state, episodes: (state.episodes || []).slice(0, 30) };
    try {
      localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
    return trimmed;
  }
  return state;
}

export function loadMemory() {
  return safeRead();
}

export function saveMemory(nextState) {
  return safeWrite(nextState);
}

export function setAutoLearnEnabled(enabled) {
  const mem = safeRead();
  mem.autoLearn = Boolean(enabled);
  return safeWrite(mem);
}

export function deleteMemoryFact(id) {
  const mem = safeRead();
  mem.facts = mem.facts.filter((f) => f.id !== id);
  return safeWrite(mem);
}

export function clearAllMemory() {
  const fresh = { ...DEFAULT_MEMORY_STATE };
  return safeWrite(fresh);
}

function cleanPhrase(str) {
  return (str || '')
    .replace(/^[,\s।?!:;-]+|[,\s।?!:;-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function upsertFact(facts, { type, key, value }) {
  const cleanedVal = cleanPhrase(value);
  if (!cleanedVal || cleanedVal.length < 2) return false;
  const now = new Date().toISOString();

  // If singleton key (like user_name, user_location, user_work), update existing entry
  const singletonKeys = new Set(['user_name', 'user_location', 'user_work', 'user_channel']);
  const existingIdx = facts.findIndex((f) =>
    singletonKeys.has(key)
      ? f.key === key
      : f.key === key && f.value.toLowerCase() === cleanedVal.toLowerCase()
  );

  if (existingIdx >= 0) {
    const prev = facts[existingIdx];
    const changed = prev.value !== cleanedVal;
    facts[existingIdx] = {
      ...prev,
      value: cleanedVal,
      count: (prev.count || 1) + 1,
      updatedAt: now,
    };
    return changed;
  }

  facts.unshift({
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    key,
    value: cleanedVal,
    count: 1,
    createdAt: now,
    updatedAt: now,
  });
  return true;
}

function detectTopics(text) {
  const found = [];
  const rules = [
    ['YouTube & Video Creation', /(ইউটিউব|ভিডিও|থাম্বনেইল|রিলস|শর্টস|চ্যানেল|youtube|video|thumbnail|reels|shorts)/i],
    ['AI & Technology', /(এআই|টেকনোলজি|অ্যাপ|সফটওয়্যার|সফটওয়্যার|কোডিং|মোবাইল|কম্পিউটার|ai|tech|coding|app|software)/i],
    ['Business & Income', /(ব্যবসা|ইনকাম|আয়|আয়|ফ্রিল্যান্সিং|মার্কেটিং|টাকা|business|income|freelance|startup)/i],
    ['Study & Education', /(পড়াশোনা|পড়াশোনা|পরীক্ষা|শিক্ষা|ইংরেজি|গণিত|কোর্স|study|exam|learn|education)/i],
    ['News & Politics', /(নিউজ|সংবাদ|রাজনীতি|নির্বাচন|ইতিহাস|news|politics|history)/i],
    ['Design & Voiceover', /(ভয়েস|ভয়েস|অ্যাভাটার|ডিজাইন|পোস্টার|ব্যাকগ্রাউন্ড|voice|avatar|design|poster)/i],
    ['Health & Lifestyle', /(স্বাস্থ্য|ঘুম|ব্যায়াম|খাবার|ভ্রমণ|health|sleep|fitness|travel)/i],
  ];
  for (const [label, regex] of rules) {
    if (regex.test(text)) found.push(label);
  }
  return found;
}

function extractKeywords(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F\u0600-\u06FF\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 12);
}

/**
 * Automatically analyzes user input & AI reply to extract personal facts, preferences,
 * goals, explicit remembered notes, recurring topics, and episodic history.
 * Returns `{ memory, learnedCount, newlyLearned }`.
 */
export function learnFromInteraction({ userText = '', aiReply = '' }) {
  const mem = safeRead();
  const q = (userText || '').trim();
  if (!q || !mem.autoLearn) {
    return { memory: mem, learnedCount: 0, newlyLearned: [] };
  }

  const now = new Date().toISOString();
  const newlyLearned = [];
  const tryAdd = (fact) => {
    const added = upsertFact(mem.facts, fact);
    if (added) newlyLearned.push(fact);
  };

  // 1. Name extraction (Bangla & English)
  const nameBn = q.match(/(?:আমার\s+নাম|আমি\s+হলাম|আমাকে\s+ডাকবে)\s+([^\n।,?!]{2,35})/i);
  const nameEn = q.match(/(?:my name is|call me|i am called)\s+([a-zA-Z][a-zA-Z\s.-]{1,35})/i);
  if (nameBn?.[1]) {
    const cleaned = nameBn[1].replace(/\s*(বলে|নামে|হয়|হয়)$/i, '').trim();
    if (!/(কি|কী|কে|what)/i.test(cleaned)) {
      tryAdd({ type: 'identity', key: 'user_name', value: cleaned });
    }
  } else if (nameEn?.[1]) {
    tryAdd({ type: 'identity', key: 'user_name', value: nameEn[1] });
  }

  // 2. Location extraction
  const locBn = q.match(/(?:আমি)\s+([^\n।,?!]{2,30}?)\s+(?:থাকি|বসবাস করি|এর বাসিন্দা)/i);
  const locEn = q.match(/(?:i live in|i am from|i'm from)\s+([a-zA-Z\s,.-]{2,35})/i);
  if (locBn?.[1] && !/(কোথায়|কোথায়|যেখানে)/i.test(locBn[1])) {
    tryAdd({ type: 'identity', key: 'user_location', value: locBn[1] });
  } else if (locEn?.[1]) {
    tryAdd({ type: 'identity', key: 'user_location', value: locEn[1] });
  }

  // 3. Work / Profession / Channel
  const workBn = q.match(/(?:আমি\s+একজন|আমার\s+পেশা|আমি\s+কাজ\s+করি)\s+([^\n।,?!]{2,45})/i);
  const workEn = q.match(/(?:i work as|my job is|i am a|i'm a)\s+([a-zA-Z\s-]{3,40})/i);
  if (workBn?.[1]) {
    tryAdd({ type: 'identity', key: 'user_work', value: workBn[1] });
  } else if (workEn?.[1] && !/^(looking|trying|going|asking)/i.test(workEn[1])) {
    tryAdd({ type: 'identity', key: 'user_work', value: workEn[1] });
  }

  // 4. Preferences (Likes / Dislikes)
  const likeBn = q.match(/(?:আমার\s+পছন্দ|আমি\s+পছন্দ\s+করি|আমি\s+ভালোবাসি|আমার\s+ভালো\s+লাগে)\s+([^\n।,?!]{2,65})/i);
  const likeEn = q.match(/(?:i like|i love|i prefer|my favorite is)\s+([^\n.?!]{2,65})/i);
  if (likeBn?.[1]) {
    tryAdd({ type: 'preference', key: 'likes', value: likeBn[1] });
  } else if (likeEn?.[1]) {
    tryAdd({ type: 'preference', key: 'likes', value: likeEn[1] });
  }

  // 5. Goals & Plans
  const goalBn = q.match(/(?:আমার\s+লক্ষ্য|আমি\s+চাই|আমি\s+শিখতে\s+চাই|আমি\s+বানাতে\s+চাই|আমি\s+করতে\s+চাই)\s+([^\n।?!]{3,85})/i);
  const goalEn = q.match(/(?:my goal is|i want to|i'm trying to|i plan to)\s+([^\n.?!]{3,85})/i);
  if (goalBn?.[1]) {
    tryAdd({ type: 'goal', key: 'goal', value: goalBn[1] });
  } else if (goalEn?.[1]) {
    tryAdd({ type: 'goal', key: 'goal', value: goalEn[1] });
  }

  // 6. Explicit "Remember this" commands
  const remBn = q.match(/(?:মনে\s+রাখবে|মনে\s+রেখো|মনে\s+রাখো|সেভ\s+করো|নোট\s+করো|মেমোরিতে\s+রাখো)[:\s,]*(.+)/i);
  const remEn = q.match(/(?:remember that|remember|save to memory|note that)[:\s,]*(.+)/i);
  if (remBn?.[1]) {
    tryAdd({ type: 'note', key: 'remembered', value: remBn[1] });
  } else if (remEn?.[1]) {
    tryAdd({ type: 'note', key: 'remembered', value: remEn[1] });
  }

  // 7. Day-by-day Topic Knowledge Gathering
  const topics = detectTopics(`${q} ${aiReply}`);
  for (const topic of topics) {
    const existing = mem.topics[topic] || { count: 0, lastSeen: now };
    mem.topics[topic] = { count: existing.count + 1, lastSeen: now };
  }

  // 8. Episodic memory log (skip tiny 1-word greetings)
  if (q.length >= 8) {
    const keywords = extractKeywords(q);
    mem.episodes.unshift({
      id: `ep-${Date.now()}`,
      date: now,
      userText: q.slice(0, 180),
      summary: (aiReply || '').replace(/<thinking>[\s\S]*?<\/thinking>/gi, '').trim().slice(0, 180),
      keywords,
    });
    mem.episodes = mem.episodes.slice(0, MAX_EPISODES);
  }

  mem.facts = mem.facts.slice(0, MAX_FACTS);
  mem.totalInteractions = (mem.totalInteractions || 0) + 1;
  mem.lastUpdated = now;

  const saved = safeWrite(mem);
  return { memory: saved, learnedCount: newlyLearned.length, newlyLearned };
}

/**
 * Checks if the user is directly asking the AI about its own memory of them
 * (works 100% offline & zero-API-key in pure Bangla or English!).
 */
export function tryAnswerFromMemory(userText, isBn = true) {
  const q = (userText || '').trim();
  const mem = safeRead();

  const findKey = (k) => mem.facts.find((f) => f.key === k)?.value || '';

  if (/(আমার নাম কি|আমার নাম কী|what is my name|do you know my name)/i.test(q)) {
    const name = findKey('user_name');
    if (name) {
      return isBn
        ? `হ্যাঁ, আমার মেমোরিতে আছে—আপনার নাম ${name}!`
        : `Yes, I remember from my memory—your name is ${name}!`;
    }
    return isBn
      ? 'আপনার নাম এখনো আমাকে বলেননি। আমাকে বলুন "আমার নাম ..."—আমি সাথে সাথে আমার মেমোরিতে সেভ করে নেবো!'
      : 'You have not told me your name yet. Say "My name is ..." and I will automatically save it to my memory!';
  }

  if (/(আমি কোথায় থাকি|আমি কোথায় থাকি|where do i live)/i.test(q)) {
    const loc = findKey('user_location');
    if (loc) {
      return isBn ? `আমার মেমোরি অনুযায়ী আপনি ${loc} থাকেন।` : `From my memory, you live in ${loc}.`;
    }
  }

  if (/(আমার সম্পর্কে কি জানো|আমার সম্পর্কে কী জানো|তোমার মেমোরিতে কি আছে|তোমার মেমোরিতে কী আছে|what do you know about me|what is in your memory|what do you remember)/i.test(q)) {
    if (mem.facts.length === 0 && Object.keys(mem.topics).length === 0) {
      return isBn
        ? 'আমার মেমোরি এখন নতুন। আপনি আমার সাথে যত কথা বলবেন—যেমন আপনার নাম, পছন্দ, কাজ বা লক্ষ্য—আমি নিজে থেকেই সব শিখে আমার মেমোরি আপডেট করে নেবো!'
        : 'My memory is fresh! As we talk about your name, preferences, work, and goals, I will automatically learn and update my memory day by day.';
    }

    const parts = [];
    const name = findKey('user_name');
    const loc = findKey('user_location');
    const work = findKey('user_work');
    if (name) parts.push(isBn ? `আপনার নাম ${name}` : `your name is ${name}`);
    if (loc) parts.push(isBn ? `আপনি ${loc} থাকেন` : `you live in ${loc}`);
    if (work) parts.push(isBn ? `আপনার কাজ ${work}` : `your work is ${work}`);

    const goals = mem.facts.filter((f) => f.type === 'goal').slice(0, 2).map((f) => f.value);
    if (goals.length) {
      parts.push(isBn ? `আপনার লক্ষ্য: ${goals.join(', ')}` : `your goals: ${goals.join(', ')}`);
    }

    const notes = mem.facts.filter((f) => f.type === 'note' || f.type === 'preference').slice(0, 3).map((f) => f.value);
    if (notes.length) {
      parts.push(isBn ? `পছন্দ ও নোট: ${notes.join(', ')}` : `preferences & notes: ${notes.join(', ')}`);
    }

    const topTopics = Object.entries(mem.topics)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3)
      .map(([k]) => k);
    if (topTopics.length) {
      parts.push(
        isBn
          ? `আপনি সবচেয়ে বেশি আলোচনা করেন: ${topTopics.join(', ')}`
          : `your top topics: ${topTopics.join(', ')}`
      );
    }

    return isBn
      ? `আমার মেমোরিতে আপনার সম্পর্কে যা শিখেছি: ${parts.join('। ')}। (মোট ${mem.totalInteractions}টি কথোপকথন থেকে শেখা।)`
      : `Here is what I have learned about you in my memory: ${parts.join('. ')}. (Learned across ${mem.totalInteractions} interactions.)`;
  }

  return null;
}

/**
 * Builds a concise memory context string to inject into AI prompts so every answer
 * remembers the user's personal facts, goals, preferences, and relevant past chats!
 */
export function buildMemoryContext(currentQuery = '') {
  const mem = safeRead();
  const lines = [];

  if (mem.facts.length > 0) {
    const factLines = mem.facts
      .slice(0, 12)
      .map((f) => `- [${f.type}/${f.key}]: ${f.value}`)
      .join('\n');
    lines.push(`Long-Term Self-Learned Memory about this User:\n${factLines}`);
  }

  const topTopics = Object.entries(mem.topics)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([topic, info]) => `${topic} (${info.count}x)`);
  if (topTopics.length > 0) {
    lines.push(`User's Recurring Knowledge & Interest Areas: ${topTopics.join(', ')}`);
  }

  // Recall relevant past episodes matching query keywords
  const qWords = extractKeywords(currentQuery);
  if (qWords.length > 0 && mem.episodes.length > 0) {
    const scored = mem.episodes
      .map((ep) => {
        const overlap = qWords.filter((w) => (ep.keywords || []).includes(w)).length;
        return { ep, overlap };
      })
      .filter((x) => x.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 3);

    if (scored.length > 0) {
      const epLines = scored
        .map(({ ep }) => `- Past chat (${ep.date.slice(0, 10)}): User asked "${ep.userText}"`)
        .join('\n');
      lines.push(`Relevant Past Conversations from Memory:\n${epLines}`);
    }
  }

  return lines.join('\n\n');
}

/**
 * Generates proactive, clickable 1-tap topic suggestions for any studio tab
 * ('script' | 'thumbnail' | 'voice' | 'image') based on self-learned memory & recent topics.
 */
export function getSmartSuggestions(tab = 'script', lang = 'bn-BD') {
  const mem = safeRead();
  const isBn = lang.startsWith('bn');
  const latestEp = mem.episodes?.[0]?.userText || '';
  const topTopics = Object.entries(mem.topics || {})
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 2)
    .map(([k]) => k);
  const topGoal = mem.facts?.find((f) => f.type === 'goal')?.value || '';

  const suggestions = [];

  const isPersonalIntro = /(আমার নাম|আমি .*থাকি|my name is|i live in|মনে রাখ|remember that)/i;
  const usableEp = (mem.episodes || []).find(
    (ep) => ep?.userText && ep.userText.length >= 8 && !isPersonalIntro.test(ep.userText)
  )?.userText;

  if (usableEp) {
    const snippet = usableEp.slice(0, 55);
    if (tab === 'thumbnail') {
      suggestions.push(snippet);
    } else if (tab === 'script') {
      suggestions.push(
        isBn ? `"${snippet}" নিয়ে একটি আকর্ষণীয় ইউটিউব স্ক্রিপ্ট লেখো` : `Write an engaging YouTube script about "${snippet}"`
      );
    } else if (tab === 'voice') {
      suggestions.push(
        isBn ? `হ্যালো বন্ধুরা, আজ আমরা আলোচনা করবো ${snippet} সম্পর্কে।` : `Hello everyone, today we will talk about ${snippet}.`
      );
    } else if (tab === 'image') {
      suggestions.push(
        isBn ? `${snippet} — সিনেম্যাটিক হাই-কোয়ালিটি ভিজ্যুয়াল` : `Cinematic high-detail artwork of ${snippet}`
      );
    }
  }

  if (topGoal) {
    suggestions.push(
      tab === 'thumbnail'
        ? topGoal
        : tab === 'image'
        ? isBn
          ? `${topGoal} — প্রিমিয়াম কভার আর্ট`
          : `Premium cover artwork for ${topGoal}`
        : isBn
        ? `আমার লক্ষ্য "${topGoal}" অর্জনের ৫টি ধাপ দাও`
        : `Give me a 5-step plan for my goal: "${topGoal}"`
    );
  }

  for (const topic of topTopics) {
    if (tab === 'thumbnail') {
      suggestions.push(
        isBn ? `${topic} নিয়ে বড় পরিবর্তন ও অজানা সত্য` : `The Big Shift in ${topic}`
      );
    } else if (tab === 'script') {
      suggestions.push(
        isBn ? `${topic} বিষয়ে ৩টি ভাইরাল ভিডিও আইডিয়া দাও` : `Give me 3 viral video ideas for ${topic}`
      );
    } else if (tab === 'voice') {
      suggestions.push(
        isBn
          ? `আসসালামু আলাইকুম! আজকের ভিডিওতে আমরা ${topic} সম্পর্কে গুরুত্বপূর্ণ তথ্য জানবো।`
          : `Welcome! Today we are exploring key insights about ${topic}.`
      );
    } else if (tab === 'image') {
      suggestions.push(
        isBn
          ? `${topic} থিমে আধুনিক নিয়ন সিনেম্যাটিক পোস্টার`
          : `Modern cinematic neon visual themed around ${topic}`
      );
    }
  }

  // Helpful built-in starter suggestions if memory is still fresh
  if (suggestions.length < 3) {
    const defaults =
      tab === 'thumbnail'
        ? isBn
          ? [
              'বাংলাদেশে এআই টেকনোলজির ভবিষ্যৎ ও নতুন সুযোগ',
              'ইতিহাসের সবচেয়ে বড় অজানা রহস্য',
              'অনলাইন ব্যবসা ও ফ্রিল্যান্সিং শুরু করার সঠিক গাইড',
            ]
          : [
              'The Future of AI Technology in 2026',
              'Hidden Secrets of World History',
              'How to Build Online Income Step by Step',
            ]
        : tab === 'voice'
        ? isBn
          ? [
              'হ্যালো বন্ধুরা! আজকের ভিডিওতে আমরা জানবো কীভাবে এআই ব্যবহার করে আপনার কাজ আরও সহজ করা যায়।',
              'সময় ব্যবস্থাপনা ও সঠিক পরিকল্পনা আপনাকে যেকোনো লক্ষ্যে পৌঁছে দিতে পারে।',
              'বাংলাদেশের নতুন প্রযুক্তি ও ডিজিটাল ভবিষ্যৎ নিয়ে থাকছে বিশেষ প্রতিবেদন।',
            ]
          : [
              'Hello everyone! Today we will explore how AI can simplify your creative workflow.',
              'Consistency and smart planning are the keys to achieving any goal.',
              'Here is our special report on the latest breakthroughs in technology.',
            ]
        : tab === 'image'
        ? isBn
          ? [
              'রাতের ঢাকা শহরের নিয়ন আলোর সাইবারপাঙ্ক দৃশ্য, 4K সিনেম্যাটিক',
              'আধুনিক ক্রিয়েটর স্টুডিও ডেস্ক, ওয়ার্ম লাইটিং, রিয়েলিস্টিক ফটোগ্রাফি',
              'ভবিষ্যতের এআই রোবট ও মানুষের বন্ধুত্ব, ড্রামাটিক লাইটিং',
            ]
          : [
              'Futuristic neon cityscape at night, 4K cinematic photography',
              'Modern AI creator studio desk with warm ambient lighting',
              'Dramatic editorial portrait with glowing rim light',
            ]
        : isBn
        ? [
            'ইউটিউব চ্যানেল দ্রুত গ্রো করার ৫টি কার্যকর পরামর্শ দাও',
            'পড়াশোনা ও কাজে মনোযোগ বাড়ানোর সেরা উপায় কী?',
            'নতুন এআই টুলস দিয়ে কীভাবে সময় বাঁচাবো?',
          ]
        : [
            'Give me 5 practical tips to grow a YouTube channel fast',
            'How can I stay focused and productive every day?',
            'How can AI tools save me time in daily work?',
          ];

    for (const d of defaults) {
      if (suggestions.length < 3 && !suggestions.includes(d)) suggestions.push(d);
    }
  }

  return suggestions.slice(0, 3);
}

