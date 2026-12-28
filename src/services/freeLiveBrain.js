/**
 * Zero-Key Free Live AI Brain & Default Advisor
 * - Works out-of-the-box with ZERO API Key using free keyless CORS AI API
 * - Supports Deep Thinking & Advice mode (structured <thinking> analysis + actionable advice)
 * - Includes rich local Bengali & English advisor fallback when offline or rate-limited
 */

export const THINKING_ADVISOR_PROMPT = `You are a thoughtful, practical AI Advisor & Problem Solver.
When answering:
1. First think step-by-step inside <thinking>...</thinking> tags (briefly analyze the user's goal, root cause, key trade-offs, and best approach in the user's language).
2. After </thinking>, give clear, honest, empathetic, actionable advice with numbered steps and practical next moves.
3. Reply in the exact language the user used (if Bengali, write crisp, natural Bangladeshi Bengali).`;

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

function localAdvisorFallback(userText, lang = 'bn-BD', withThinking = false) {
  const q = (userText || '').trim();
  const isBn = lang.startsWith('bn') || /[\u0980-\u09FF]/.test(q);
  const lower = q.toLowerCase();

  let thinking = '';
  let answer = '';

  if (/(হ্যালো|হাই|সালাম|আসসালামু|hello|hi|hey|কেমন আছো)/i.test(q)) {
    thinking = isBn
      ? 'ইউজার শুভেচ্ছা জানিয়েছেন—উষ্ণ অভ্যর্থনা জানিয়ে তাঁর প্রয়োজন জানতে চাওয়া উচিত।'
      : 'User greeted warmly—welcome them and invite their question.';
    answer = isBn
      ? 'হ্যালো! আমি ভালো আছি এবং আপনাকে সাহায্য করার জন্য প্রস্তুত। কোনো সমস্যা, আইডিয়া, পড়াশোনা, ব্যবসা বা কনটেন্ট তৈরি নিয়ে পরামর্শ চাইলে নির্দ্বিধায় বলুন!'
      : 'Hello! I am ready to help. Share any problem, idea, study topic, or creative goal and I will think through practical advice with you.';
  } else if (/(ব্যবসা|ইনকাম|আয়|ক্যারিয়ার|চাকরি|ফ্রিল্যান্সিং|business|career|income|job|freelance)/i.test(q)) {
    thinking = isBn
      ? 'ক্যারিয়ার বা আয়ের পরামর্শ: ১) বর্তমান স্কিল চিহ্নিত করা, ২) ছোট পরীক্ষামূলক শুরু, ৩) ধারাবাহিক পোর্টফোলিও তৈরি।'
      : 'Career/business advice: identify core skill, validate small, build visible proof of work.';
    answer = isBn
      ? 'আপনার লক্ষ্য অর্জনের জন্য ৩টি বাস্তব পরামর্শ:\n১. যেকোনো একটি হাই-ডিমান্ড স্কিল (যেমন ভিডিও এডিটিং, ডিজাইন, কনটেন্ট ক্রিয়েশন বা কোডিং) বেছে নিয়ে প্রতিদিন অন্তত ১ ঘণ্টা অনুশীলন করুন।\n২. বড় বিনিয়োগের আগে ছোট পোর্টফোলিও বা ৩-৫টি স্যাম্পল কাজ তৈরি করে সোশ্যাল মিডিয়া/ক্লায়েন্টদের দেখান।\n৩. প্রতি সপ্তাহে নিজের অগ্রগতি রিভিউ করুন এবং যেটা কাজ করছে সেটাতে বেশি সময় দিন।'
      : 'Three practical steps for steady growth:\n1. Pick one high-leverage skill and practice 60 minutes daily.\n2. Build 3-5 visible sample projects before investing heavy money.\n3. Review progress weekly and double down on what brings real feedback.';
  } else if (/(পড়াশোনা|পরীক্ষা|ফোকাস|সময়|অলসতা|study|exam|focus|productivity|habit)/i.test(q)) {
    thinking = isBn
      ? 'পড়াশোনা ও ফোকাস সমস্যা: বড় কাজ ছোট অংশে ভাগ করা (Pomodoro) এবং মোবাইল ডিস্ট্র্যাকশন কমানো সবচেয়ে কার্যকর।'
      : 'Focus & study optimization: chunk tasks via Pomodoro and remove phone friction.';
    answer = isBn
      ? 'ফোকাস ও পড়াশোনা বাড়ানোর কার্যকর পরামর্শ:\n১. ২৫ মিনিট মনোযোগ দিয়ে পড়ে ৫ মিনিট বিরতি নিন (Pomodoro পদ্ধতি)।\n২. পড়ার সময় ফোন সাইলেন্ট করে চোখের আড়ালে রাখুন।\n৩. কঠিন বিষয়গুলো দিনের প্রথম ভাগে শেষ করুন এবং রাতে ১০ মিনিটে সারাদিনের পড়া রিভিশন দিন।'
      : 'Practical study & focus plan:\n1. Work in 25-minute deep sprints followed by 5-minute breaks.\n2. Keep your phone out of reach during study blocks.\n3. Tackle the hardest topic first thing in the day and do a 10-minute nightly recap.';
  } else if (/(ইউটিউব|ভিডিও|স্ক্রিপ্ট|থাম্বনেইল|রিলস|কনটেন্ট|youtube|video|script|reels|content)/i.test(q)) {
    thinking = isBn
      ? 'কনটেন্ট গ্রোথ বিশ্লেষণ: ক্লিকেবল থাম্বনেইল + ৩ সেকেন্ডের হুক + পরিষ্কার ভ্যালু ডেলিভারি।'
      : 'Content growth formula: compelling thumbnail + 3s hook + tight pacing.';
    answer = isBn
      ? 'দ্রুত কনটেন্ট গ্রো করার পরামর্শ:\n১. প্রথম ৩ সেকেন্ডে দর্শকের মূল সমস্যা বা কৌতূহল তুলে ধরুন।\n২. স্ক্রিপ্ট ছোট ও সহজ রাখুন, আর আমাদের Voice Studio থেকে ফ্রি বাংলা ভয়েস ওভার ও Image Studio থেকে হাই-কনট্রাস্ট থাম্বনেইল বানিয়ে নিন।\n৩. ভিডিওর শেষে দর্শককে একটি নির্দিষ্ট প্রশ্ন করে কমেন্ট করতে উৎসাহিত করুন।'
      : 'Creator growth blueprint:\n1. Open with a sharp 3-second hook addressing a real viewer pain point.\n2. Keep pacing tight—use Voiceover + Thumbnail Maker right inside this studio.\n3. Close with one specific question to spark comments.';
  } else if (/(সময়|কয়টা|তারিখ|time|date|today)/i.test(q)) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString(isBn ? 'bn-BD' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const dateStr = now.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    thinking = isBn ? 'বর্তমান স্থানীয় সময় ও তারিখ রিড করা হয়েছে।' : 'Reading current local date and time.';
    answer = isBn
      ? `এখন সময় ${timeStr} এবং আজকের তারিখ ${dateStr}।`
      : `The current time is ${timeStr} and today is ${dateStr}.`;
  } else if (/(ব্যাকগ্রাউন্ড|অ্যাভাটার|avatar|background|ভয়েস|voice|ছবি|image)/i.test(lower)) {
    thinking = isBn
      ? 'ইউজার অ্যাপের বিল্ট-ইন ফ্রি টুল সম্পর্কে জানতে চাইছেন।'
      : 'User is asking about built-in free studio tools.';
    answer = isBn
      ? 'আপনি কোনো API Key ছাড়াই এই অ্যাপে নিজের কাজগুলো করতে পারবেন: Image Gen ট্যাবে গিয়ে ফ্রি থাম্বনেইল/পোস্টার ও ব্যাকগ্রাউন্ড রিমুভ, Avatar Studio-তে কাস্টম অ্যাভাটার (PNG/SVG), Voiceover-এ ফ্রি পুরুষ/নারী বাংলা ভয়েস এবং Live Voice Chat-এ সরাসরি কথা বলে পরামর্শ নিতে পারবেন!'
      : 'You can use all core tools with zero API keys: Free Thumbnail/Poster & Background Remover in Image Gen, Free Custom Avatar Builder in Avatar Studio, Free Male/Female Voiceover, and Live Voice Chat!';
  } else {
    thinking = isBn
      ? `ইউজারের বিষয় "${q.slice(0, 60)}" বিশ্লেষণ করা হচ্ছে। অনলাইন ফ্রি AI সাময়িকভাবে ব্যস্ত থাকায় একটি কাঠামোগত সমাধান-ফ্রেমওয়ার্ক দেওয়া হচ্ছে।`
      : `Analyzing "${q.slice(0, 60)}". Online free AI is momentarily busy, providing a structured problem-solving framework.`;
    answer = isBn
      ? `আপনার বিষয়টি ("${q}") সমাধানে আমার পরামর্শ:\n১. সমস্যা বা লক্ষ্যটিকে এক লাইনে পরিষ্কারভাবে লিখে ফেলুন এবং ঠিক কী ফলাফল চান তা নির্ধারণ করুন।\n২. সবচেয়ে বড় বাধাটি চিহ্নিত করে আজকের মধ্যে করা যায় এমন একটি ছোট প্রথম পদক্ষেপ নিন।\n৩. ফ্রি অনলাইন AI সার্ভারটি এই মুহূর্তে কিছুটা ব্যস্ত আছে—কয়েক সেকেন্ড পর আবার চেষ্টা করুন অথবা Settings-এ ফ্রি Gemini API Key যুক্ত করলে আরও গভীর ও বিস্তারিত বিশ্লেষণ পাবেন।`
      : `Structured advice for "${q}":\n1. Define the exact outcome you want in one clear sentence.\n2. Identify the single biggest bottleneck and take one small action today.\n3. The free online AI server is briefly busy—retry in a moment, or add a free Gemini API key in Settings for deep reasoning.`;
  }

  return withThinking ? `<thinking>\n${thinking}\n</thinking>\n\n${answer}` : answer;
}

export async function generateFreeAiReply({
  messages = [],
  systemPrompt = '',
  lang = 'bn-BD',
  thinkingMode = false,
  signal,
  onChunk,
}) {
  const combinedSystem = [
    thinkingMode ? THINKING_ADVISOR_PROMPT : '',
    systemPrompt,
  ]
    .filter(Boolean)
    .join('\n\n');

  const apiMessages = [
    ...(combinedSystem ? [{ role: 'system', content: combinedSystem }] : []),
    ...messages.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
  ];

  // Primary: Pollinations OpenAI-compatible free CORS endpoint
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener?.('abort', onExternalAbort, { once: true });

    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: apiMessages,
          private: true,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const data = await res.json();
        const text = (data?.choices?.[0]?.message?.content || '').trim();
        if (text) {
          onChunk?.(text);
          return text;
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

  // Secondary: Pollinations direct GET endpoint fallback
  try {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    if (lastUser) {
      const params = new URLSearchParams();
      if (combinedSystem) params.set('system', combinedSystem.slice(0, 800));
      params.set('model', 'openai');
      const url = `https://text.pollinations.ai/${encodeURIComponent(lastUser.slice(0, 800))}?${params.toString()}`;
      const res = await fetch(url, { signal });
      if (res.ok) {
        const text = (await res.text()).trim();
        if (text && !text.startsWith('<!doctype')) {
          onChunk?.(text);
          return text;
        }
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError' && signal?.aborted) {
      throw err;
    }
  }

  // Offline / Busy local smart advisor fallback
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const fallback = localAdvisorFallback(lastUser, lang, thinkingMode);
  onChunk?.(fallback);
  return fallback;
}
