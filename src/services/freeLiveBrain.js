/**
 * Zero-Key Crystal-Clear Bangla & Multilingual AI Brain
 * 1. Instant Local Basic Q&A, Voice Calculator & Everyday Advice (<5ms, works offline, 100% pure Bangla)
 * 2. English-Bridge Free AI (bn -> en -> Smart Free AI -> fluent bn) so Bengali answers are NEVER garbled
 * 3. Free Bengali Wikipedia (bn.wikipedia.org) factual lookup fallback
 * 4. Structured Offline Advisor fallback
 */

import { tryAnswerFromMemory, buildMemoryContext } from './memoryEngine.js';

export const THINKING_ADVISOR_PROMPT = `You are a thoughtful, practical AI Advisor & Problem Solver.
When answering:
1. First think step-by-step inside <thinking>...</thinking> tags (briefly analyze the user's goal, root cause, key trade-offs, and best approach).
2. After </thinking>, give clear, honest, empathetic, actionable advice with numbered steps and practical next moves.`;

export function parseThinkingReply(rawText) {
  const text = (rawText || '').trim();
  const match = text.match(/<thinking>([\s\S]*?)<\/thinking>/i);
  if (!match) {
    return { thinking: '', answer: text };
  }
  const thinking = match[1].trim();
  const answer = text.replace(match[0], '').trim();
  return { thinking, answer: answer || text };
}

/**
 * Automatically detects the user's spoken/typed language from script and Banglish keywords:
 * returns { code: 'bn-BD' | 'en-US' | 'hi-IN' | 'ar-AE', short: 'bn' | 'en' | 'hi' | 'ar', label: string }
 */
export function detectSpokenLanguage(text, fallback = 'bn-BD') {
  const s = (text || '').trim();
  if (!s) {
    const short = fallback.split('-')[0].toLowerCase();
    return { code: fallback, short, label: short === 'bn' ? 'বাংলা' : short.toUpperCase() };
  }
  if (/[\u0980-\u09FF]/.test(s)) {
    return { code: 'bn-BD', short: 'bn', label: 'বাংলা' };
  }
  if (/[\u0900-\u097F]/.test(s)) {
    return { code: 'hi-IN', short: 'hi', label: 'हिन्दी' };
  }
  if (/[\u0600-\u06FF]/.test(s)) {
    return { code: 'ar-AE', short: 'ar', label: 'العربية' };
  }
  // Check Romanized Bengali (Banglish)
  if (
    /\b(ami|tumi|apni|kemon|acho|achen|ki|kivabe|kothay|kono|amar|tomar|bangla|bolte|bolo|somossa|somadhan|korbo|hobe|na|ache)\b/i.test(
      s
    )
  ) {
    return { code: 'bn-BD', short: 'bn', label: 'বাংলা' };
  }
  if (/[a-zA-Z]/.test(s)) {
    return { code: 'en-US', short: 'en', label: 'English' };
  }
  return { code: fallback, short: fallback.split('-')[0].toLowerCase(), label: 'বাংলা' };
}

function bnToEnDigits(str) {
  const map = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
  return (str || '').replace(/[০-৯]/g, (d) => map[d] || d);
}

function enToBnDigits(str) {
  const map = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  return String(str).replace(/[0-9]/g, (d) => map[d] || d);
}

function tryVoiceCalculator(rawText, isBn) {
  const normalized = bnToEnDigits(rawText)
    .replace(/যোগ|plus/gi, '+')
    .replace(/বিয়োগ|বিয়োগ|minus/gi, '-')
    .replace(/গুণ|গুন|into|times|×|x/gi, '*')
    .replace(/ভাগ|divided by|÷/gi, '/');

  // Percentage: e.g. "500 এর 20 শতাংশ" or "20% of 500"
  const pctBn = normalized.match(/(\d+(?:\.\d+)?)\s*(?:এর|er)\s*(\d+(?:\.\d+)?)\s*(?:শতাংশ|পার্সেন্ট|%)/i);
  if (pctBn) {
    const base = parseFloat(pctBn[1]);
    const pct = parseFloat(pctBn[2]);
    const ans = Number(((base * pct) / 100).toFixed(2));
    return isBn
      ? `${enToBnDigits(base)} এর ${enToBnDigits(pct)} শতাংশ হলো ${enToBnDigits(ans)}।`
      : `${pct}% of ${base} is ${ans}.`;
  }

  // Basic binary arithmetic: a (+|-|*|/) b
  const arith = normalized.match(/(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)/);
  if (arith) {
    const a = parseFloat(arith[1]);
    const op = arith[2];
    const b = parseFloat(arith[3]);
    if (op === '/' && b === 0) {
      return isBn ? 'শূন্য দিয়ে কোনো সংখ্যাকে ভাগ করা যায় না।' : 'Cannot divide by zero.';
    }
    const raw = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
    const ans = Number(raw.toFixed(2));
    return isBn
      ? `হিসাবের উত্তর হলো ${enToBnDigits(ans)}।`
      : `The answer is ${ans}.`;
  }
  return null;
}

/**
 * Instant, 100% accurate built-in answers for basic everyday questions (zero API, zero latency).
 */
export function tryInstantBasicAnswer(userText, lang = 'bn-BD') {
  const q = (userText || '').trim();
  if (!q) return null;
  const isBn = lang.startsWith('bn') || /[\u0980-\u09FF]/.test(q);

  // 1. Live Voice Calculator
  const calc = tryVoiceCalculator(q, isBn);
  if (calc) return calc;

  // 2. Greetings & Identity
  if (/^(হ্যালো|হাই|হেলো|সালাম|আসসালামু\s*আলাইকুম|নমস্কার|শুভ\s*সকাল|শুভ\s*সন্ধ্যা|hello|hi|hey|salam|assalamu)/i.test(q) && q.length < 45) {
    return isBn
      ? 'ওয়ালাইকুম আসসালাম! হ্যালো, আমি ওমনি এআই ভয়েস অ্যাসিস্ট্যান্ট। আপনার যেকোনো প্রশ্ন বা সমস্যা বলুন, আমি সাথে সাথে উত্তর ও সমাধান দিচ্ছি।'
      : 'Hello! I am Omni AI Voice Assistant. Ask me any question or problem and I will help you right away.';
  }

  if (/(কেমন আছো|কেমন আছেন|কি খবর|কী খবর|how are you)/i.test(q) && q.length < 40) {
    return isBn
      ? 'আমি একদম ভালো আছি! আপনি কেমন আছেন? আজ আপনাকে কীভাবে সাহায্য করতে পারি বলুন।'
      : 'I am doing great, thank you! How are you today, and how can I help you?';
  }

  if (/(তোমার নাম কি|তোমার নাম কী|তুমি কে|আপনি কে|কে বানিয়েছে|কে বানিয়েছে|who made you|who are you|your name)/i.test(q)) {
    return isBn
      ? 'আমার নাম ওমনি এআই স্টুডিও অ্যাসিস্ট্যান্ট। আমাকে তৈরি করেছেন ফয়সাল আহমেদ জুয়েল। আমি আপনাকে যেকোনো প্রশ্নের উত্তর, পরামর্শ, স্ক্রিপ্ট, বাংলা ভয়েস ওভার, থাম্বনেইল এবং অ্যাভাটার তৈরিতে সাহায্য করতে পারি।'
      : 'I am Omni AI Studio Assistant, created by Faisal Ahamed Jewel. I can answer questions, give advice, write scripts, and help you create Bangla voiceovers, thumbnails, and avatars.';
  }

  if (/(ধন্যবাদ|থ্যাংক ইউ|thanks|thank you)/i.test(q) && q.length < 35) {
    return isBn
      ? 'আপনাকেও অনেক ধন্যবাদ! আর কোনো প্রশ্ন বা সাহায্য লাগলে যেকোনো সময় বলবেন।'
      : 'You are very welcome! Ask me anytime whenever you need help.';
  }

  // 3. Time, Date & Day
  if (/(কয়টা বাজে|কয়টা বাজে|সময় কত|সময় কত|এখন কয়টা|what time|current time)/i.test(q)) {
    const timeStr = new Date().toLocaleTimeString(isBn ? 'bn-BD' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return isBn ? `এখন সময় ${timeStr}।` : `The current time is ${timeStr}.`;
  }

  if (/(আজ কি বার|আজ কী বার|আজ কত তারিখ|আজকের তারিখ|what date|what day|today'?s date)/i.test(q)) {
    const dateStr = new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return isBn ? `আজ ${dateStr}।` : `Today is ${dateStr}.`;
  }

  // 4. Bangladesh & Basic General Knowledge
  if (/(বাংলাদেশের রাজধানী|capital of bangladesh)/i.test(q)) {
    return isBn ? 'বাংলাদেশের রাজধানী ঢাকা।' : 'The capital of Bangladesh is Dhaka.';
  }
  if (/(জাতীয় ফুল|জাতীয় ফুল|national flower)/i.test(q)) {
    return isBn ? 'বাংলাদেশের জাতীয় ফুল শাপলা।' : 'The national flower of Bangladesh is the White Water Lily (Shapla).';
  }
  if (/(জাতীয় ফল|জাতীয় ফল|national fruit)/i.test(q)) {
    return isBn ? 'বাংলাদেশের জাতীয় ফল কাঁঠাল।' : 'The national fruit of Bangladesh is Jackfruit.';
  }
  if (/(জাতীয় পাখি|জাতীয় পাখি|national bird)/i.test(q)) {
    return isBn ? 'বাংলাদেশের জাতীয় পাখি দোয়েল।' : 'The national bird of Bangladesh is the Oriental Magpie-Robin (Doyel).';
  }
  if (/(জাতীয় মাছ|জাতীয় মাছ|national fish)/i.test(q)) {
    return isBn ? 'বাংলাদেশের জাতীয় মাছ ইলিশ।' : 'The national fish of Bangladesh is Hilsa (Ilish).';
  }
  if (/(জাতীয় পশু|জাতীয় পশু|national animal)/i.test(q)) {
    return isBn ? 'বাংলাদেশের জাতীয় পশু রয়েল বেঙ্গল টাইগার।' : 'The national animal of Bangladesh is the Royal Bengal Tiger.';
  }
  if (/(স্বাধীনতা দিবস|independence day)/i.test(q)) {
    return isBn ? 'বাংলাদেশের মহান স্বাধীনতা দিবস ২৬শে মার্চ।' : 'Bangladesh Independence Day is March 26.';
  }
  if (/(বিজয় দিবস|বিজয় দিবস|victory day)/i.test(q)) {
    return isBn ? 'বাংলাদেশের মহান বিজয় দিবস ১৬ই ডিসেম্বর।' : 'Bangladesh Victory Day is December 16.';
  }
  if (/(মাতৃভাষা দিবস|ভাষা দিবস|mother language day)/i.test(q)) {
    return isBn ? 'আন্তর্জাতিক মাতৃভাষা দিবস ২১শে ফেব্রুয়ারি।' : 'International Mother Language Day is February 21.';
  }

  return null;
}

/**
 * Free CORS-enabled translation helper (Google Translate public gtx endpoint).
 */
export async function translateTextFree(text, from = 'auto', to = 'bn', signal) {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      from
    )}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(trimmed.slice(0, 1400))}`;
    const res = await fetch(url, { signal });
    if (!res.ok) return '';
    const data = await res.json();
    if (!Array.isArray(data?.[0])) return '';
    return data[0].map((seg) => seg?.[0] || '').join('').trim();
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return '';
  }
}

/**
 * Free Bengali / English Wikipedia summary search (100% pure, fluent factual answers).
 */
async function searchWikipediaSummary(query, isBn, signal) {
  const wikiHost = isBn ? 'bn.wikipedia.org' : 'en.wikipedia.org';
  const cleaned = query
    .replace(/(সম্পর্কে বলো|সম্পর্কে জানো|কি|কী|কে ছিলেন|কে|কাকে বলে|বলো|জানাও|বলুন|what is|who is|tell me about)/gi, ' ')
    .replace(/[?!।,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) return '';

  try {
    const searchUrl = `https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleaned
    )}&srlimit=1&utf8=1&format=json&origin=*`;
    const sRes = await fetch(searchUrl, { signal });
    if (!sRes.ok) return '';
    const sData = await sRes.json();
    const title = sData?.query?.search?.[0]?.title;
    if (!title) return '';

    const sumUrl = `https://${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const sumRes = await fetch(sumUrl, { signal });
    if (!sumRes.ok) return '';
    const sumData = await sumRes.json();
    const extract = (sumData?.extract || '').trim();
    if (!extract) return '';

    // Keep first 2-3 clear sentences so it sounds great spoken aloud
    const sentences = extract.split(/(?<=[.!?।])\s+/).filter(Boolean);
    return sentences.slice(0, 3).join(' ');
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return '';
  }
}

function localAdvisorFallback(userText, lang = 'bn-BD', withThinking = false) {
  const q = (userText || '').trim();
  const isBn = lang.startsWith('bn') || /[\u0980-\u09FF]/.test(q);
  const lower = q.toLowerCase();

  let thinking = '';
  let answer = '';

  if (/(ব্যাটারি|চার্জ|ফোন|মোবাইল|হ্যাং|স্লো|গরম|battery|phone|hang|slow)/i.test(q)) {
    thinking = isBn
      ? 'মোবাইলের সাধারণ সমস্যা (ব্যাটারি/স্লো): ব্যাকগ্রাউন্ড অ্যাপ, ব্রাইটনেস ও স্টোরেজ ক্লিনআপ সমাধান হিসেবে সবচেয়ে কার্যকর।'
      : 'Phone battery/speed issue: background apps, brightness, and storage cleanup.';
    answer = isBn
      ? 'ফোনের ব্যাটারি ও স্পিড ভালো রাখার ৩টি সহজ উপায়: ১. স্ক্রিনের ব্রাইটনেস কমিয়ে অটো-ব্রাইটনেস চালু রাখুন। ২. অপ্রয়োজনীয় ব্যাকগ্রাউন্ড অ্যাপ ও লোকেশন/ব্লুটুথ বন্ধ রাখুন। ৩. ফোনের স্টোরেজ অন্তত ২০ শতাংশ ফাঁকা রাখুন এবং সপ্তাহে একবার ফোন রিস্টার্ট দিন।'
      : 'Three quick fixes for phone speed and battery: lower screen brightness, close unused background apps, and keep at least 20% storage free.';
  } else if (/(ব্যবসা|ইনকাম|আয়|আয়|ক্যারিয়ার|ক্যারিয়ার|চাকরি|ফ্রিল্যান্সিং|business|career|income|job|freelance)/i.test(q)) {
    thinking = isBn
      ? 'ক্যারিয়ার ও আয়ের পরামর্শ: ১) নির্দিষ্ট স্কিল নির্বাচন, ২) ছোট পোর্টফোলিও তৈরি, ৩) ধারাবাহিক অনুশীলন।'
      : 'Career/business advice: pick one core skill, build visible portfolio samples, iterate weekly.';
    answer = isBn
      ? 'আয় ও ক্যারিয়ার গড়ার ৩টি বাস্তব পরামর্শ: ১. ভিডিও এডিটিং, ডিজাইন, কনটেন্ট ক্রিয়েশন বা কোডিং—এর যেকোনো একটি স্কিল বেছে প্রতিদিন ১ ঘণ্টা শিখুন। ২. বড় খরচের আগে ৩ থেকে ৫টি স্যাম্পল কাজ তৈরি করে সোশ্যাল মিডিয়া বা ক্লায়েন্টদের দেখান। ৩. প্রতি সপ্তাহে নিজের কাজের মান যাচাই করে আরও উন্নত করুন।'
      : 'Three practical steps: focus on one high-demand skill 1 hour daily, build 3-5 visible sample projects first, and improve weekly from real feedback.';
  } else if (/(পড়াশোনা|পড়াশোনা|পরীক্ষা|ফোকাস|অলসতা|study|exam|focus|productivity|habit)/i.test(q)) {
    thinking = isBn
      ? 'পড়াশোনা ও মনোযোগ: Pomodoro পদ্ধতি ও মোবাইল ডিস্ট্র্যাকশন কমানো।'
      : 'Study focus: 25-minute sprints and removing distractions.';
    answer = isBn
      ? 'পড়াশোনায় মনোযোগ বাড়ানোর উপায়: ১. ২৫ মিনিট মনোযোগ দিয়ে পড়ে ৫ মিনিট বিরতি নিন। ২. পড়ার সময় ফোন সাইলেন্ট করে দূরে রাখুন। ৩. কঠিন অধ্যায়গুলো দিনের শুরুতে পড়ে রাতে ১০ মিনিট রিভিশন দিন।'
      : 'To boost study focus: study in 25-minute blocks with 5-minute breaks, put your phone away, and review notes for 10 minutes each night.';
  } else if (/(ইউটিউব|ভিডিও|স্ক্রিপ্ট|থাম্বনেইল|রিলস|কনটেন্ট|youtube|video|script|reels|content)/i.test(q)) {
    thinking = isBn
      ? 'কনটেন্ট গ্রোথ: শক্তিশালী ৩-সেকেন্ড হুক, পরিষ্কার থাম্বনেইল ও নিয়মিত আপলোড।'
      : 'Content growth: sharp 3-second hook, bold thumbnail, consistent posting.';
    answer = isBn
      ? 'ইউটিউব বা রিলস দ্রুত গ্রো করার পরামর্শ: ১. প্রথম ৩ সেকেন্ডে দর্শকের কৌতূহল জাগানো হুক দিন। ২. পরিষ্কার বাংলা ভয়েস ও আকর্ষণীয় থাম্বনেইল ব্যবহার করুন—দুইটাই এই অ্যাপে ফ্রি বানানো যায়। ৩. ভিডিওর শেষে দর্শককে কমেন্ট করার জন্য একটি সহজ প্রশ্ন রাখুন।'
      : 'Open with a 3-second hook, pair clean audio with a bold high-contrast thumbnail, and close with one engaging question.';
  } else if (/(ব্যাকগ্রাউন্ড|অ্যাভাটার|avatar|background|ভয়েস|ভয়েস|voice|ছবি|image|এরর|মেসেজ|error)/i.test(lower)) {
    thinking = isBn
      ? 'ইউজার অ্যাপের ফিচার বা টেকনিক্যাল সাহায্য চাইছেন।'
      : 'User is asking about app features or troubleshooting.';
    answer = isBn
      ? 'কোনো API Key ছাড়াই এই অ্যাপে আপনি সরাসরি লাইভ বাংলা ভয়েস চ্যাট, স্ক্রিপ্ট ও পরামর্শ, ফ্রি বাংলা ভয়েস ওভার, অটো থাম্বনেইল মেকার, ব্যাকগ্রাউন্ড রিমুভার এবং কাস্টম অ্যাভাটার তৈরি করতে পারবেন। কোনো নির্দিষ্ট সমস্যা থাকলে স্পষ্ট করে বলুন, আমি ধাপে ধাপে সমাধান বলছি।'
      : 'Without any API key, you can use Live Voice Chat, Script & Advisor, Free Bangla Voiceover, Thumbnail Maker, Background Remover, and Avatar Studio right inside this app.';
  } else {
    thinking = isBn
      ? `প্রশ্ন "${q.slice(0, 60)}" বিশ্লেষণ করা হয়েছে।`
      : `Analyzed "${q.slice(0, 60)}".`;
    answer = isBn
      ? `আপনার প্রশ্নটি শুনেছি। আরও স্পষ্টভাবে উত্তর দেওয়ার জন্য বিষয়টি একটু বিস্তারিত বলুন—যেমন আপনি কোন বিষয়ে পরামর্শ, তথ্য বা সমাধান চাইছেন? আপনি যেকোনো সাধারণ জ্ঞান, হিসাব, পড়াশোনা, মোবাইল সমস্যা বা কনটেন্ট আইডিয়া নিয়ে সরাসরি জিজ্ঞেস করতে পারেন।`
      : `I heard your question. Could you share a little more detail about what advice, fact, or solution you need? Feel free to ask about general knowledge, math, study tips, tech issues, or creative ideas.`;
  }

  return withThinking ? `<thinking>\n${thinking}\n</thinking>\n\n${answer}` : answer;
}

export async function generateFreeAiReply({
  messages = [],
  systemPrompt = '',
  lang = 'auto',
  thinkingMode = false,
  signal,
  onChunk,
}) {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const detected =
    lang === 'auto'
      ? detectSpokenLanguage(lastUser, 'bn-BD')
      : detectSpokenLanguage(lastUser, lang);
  const targetShort = detected.short; // 'bn' | 'en' | 'hi' | 'ar'
  const isBn = targetShort === 'bn';
  const needsTranslate = targetShort !== 'en';

  // STAGE 0: Direct Self-Learned Memory Recall (e.g. "আমার নাম কী?", "আমার সম্পর্কে কী জানো?")
  const memoryDirect = tryAnswerFromMemory(lastUser, isBn);
  if (memoryDirect) {
    const out = thinkingMode
      ? `<thinking>\n${isBn ? 'আমার নিজস্ব দীর্ঘমেয়াদি মেমোরি থেকে তথ্য যাচাই করা হয়েছে।' : 'Retrieved directly from long-term self-learned memory.'}\n</thinking>\n\n${memoryDirect}`
      : memoryDirect;
    onChunk?.(out);
    return out;
  }

  // STAGE 1: Instant Built-in Basic Q&A & Voice Calculator (<5ms!)
  const instant = tryInstantBasicAnswer(lastUser, detected.code);
  if (instant) {
    const out = thinkingMode
      ? `<thinking>\n${isBn ? 'সরাসরি বেসিক প্রশ্ন ও হিসাব শনাক্ত করে তাৎক্ষণিক উত্তর দেওয়া হয়েছে।' : 'Matched instant basic Q&A / calculator.'}\n</thinking>\n\n${instant}`
      : instant;
    onChunk?.(out);
    return out;
  }

  // STAGE 2: English-Bridge Free AI (with Self-Learned Memory injected!)
  try {
    const enQuestion = needsTranslate
      ? (await translateTextFree(lastUser, 'auto', 'en', signal)) || lastUser
      : lastUser;

    const memCtx = buildMemoryContext(lastUser);
    const enSystem = [
      thinkingMode ? THINKING_ADVISOR_PROMPT : '',
      'Answer clearly, accurately, and concisely in natural plain English (2 to 4 helpful sentences unless asked for more). No markdown asterisks or bullet symbols.',
      memCtx,
      !needsTranslate && systemPrompt ? systemPrompt : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const recentContext = messages
      .slice(-6, -1)
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener?.('abort', onExternalAbort, { once: true });

    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: [
            { role: 'system', content: enSystem },
            ...recentContext,
            { role: 'user', content: enQuestion },
          ],
          private: true,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = await res.json();
        const enReply = (data?.choices?.[0]?.message?.content || '').trim();
        if (enReply) {
          if (!needsTranslate) {
            onChunk?.(enReply);
            return enReply;
          }

          // Translate crisp English answer into fluent target language (bn / hi / ar)!
          const parsed = parseThinkingReply(enReply);
          const translatedAnswer = await translateTextFree(parsed.answer, 'en', targetShort, signal);
          if (translatedAnswer) {
            let finalText = translatedAnswer;
            if (thinkingMode && parsed.thinking) {
              const translatedThink = await translateTextFree(parsed.thinking, 'en', targetShort, signal);
              if (translatedThink) {
                finalText = `<thinking>\n${translatedThink}\n</thinking>\n\n${translatedAnswer}`;
              }
            }
            onChunk?.(finalText);
            return finalText;
          }
        }
      }
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener?.('abort', onExternalAbort);
    }
  } catch (err) {
    if (err?.name === 'AbortError' && signal?.aborted) {
      throw err;
    }
  }

  // STAGE 3: Free Wikipedia Factual Summary Fallback
  const wikiAnswer = await searchWikipediaSummary(lastUser, isBn, signal);
  if (wikiAnswer) {
    const out = thinkingMode
      ? `<thinking>\n${isBn ? 'বাংলা উইকিপিডিয়া থেকে নির্ভরযোগ্য তথ্য সংগ্রহ করে সারসংক্ষেপ দেওয়া হয়েছে।' : 'Retrieved factual summary from Wikipedia.'}\n</thinking>\n\n${wikiAnswer}`
      : wikiAnswer;
    onChunk?.(out);
    return out;
  }

  // STAGE 4: Rich Offline Advisor Fallback
  const fallback = localAdvisorFallback(lastUser, detected.code, thinkingMode);
  onChunk?.(fallback);
  return fallback;
}
