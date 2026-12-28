/**
 * Zero-Key Free Live AI Brain
 * Uses free keyless CORS-enabled AI chat endpoint (Pollinations OpenAI-compatible API)
 * with a GET fallback and an offline local Bengali/English conversational helper
 * so Live Voice Chat and Script Studio ALWAYS answer immediately even without API keys.
 */

function localOfflineFallback(userText, lang = 'bn-BD') {
  const q = (userText || '').trim();
  const isBn = lang.startsWith('bn') || /[\u0980-\u09FF]/.test(q);
  const lower = q.toLowerCase();

  if (/(হ্যালো|হাই|সালাম|আসসালামু|hello|hi|hey|কেমন আছো)/i.test(q)) {
    return isBn
      ? 'হ্যালো! আমি ভালো আছি এবং আপনার কথা পরিষ্কার শুনতে পাচ্ছি। আপনার কী সমস্যা বা প্রশ্ন আছে আমাকে সরাসরি বলুন, আমি সমাধান বলছি।'
      : 'Hello! I can hear you clearly. Tell me what you need help with and I will walk you through the solution.';
  }

  if (/(সময়|কয়টা|তারিখ|time|date|today)/i.test(q)) {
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
    return isBn
      ? `এখন সময় ${timeStr} এবং আজকের তারিখ ${dateStr}। আর কোনো সাহায্য লাগলে বলুন।`
      : `The current time is ${timeStr} and today is ${dateStr}. Let me know how else I can help.`;
  }

  if (/(ইউটিউব|ভিডিও|স্ক্রিপ্ট|থাম্বনেইল|রিলস|youtube|video|script|reels)/i.test(q)) {
    return isBn
      ? 'ভালো ভিডিও বা রিলস বানানোর জন্য প্রথম ৩ সেকেন্ডে একটি আকর্ষণীয় প্রশ্ন বা হুক দিন, তারপর মূল সমস্যার সহজ সমাধান ৩টি ধাপে বলুন এবং শেষে দর্শককে কমেন্ট করতে বলুন। আপনি চাইলে আমাদের স্ক্রিপ্ট স্টুডিওতে গিয়ে পুরো স্ক্রিপ্ট বানিয়ে এক ক্লিকে ফ্রি বাংলা ভয়েস ওভার করতে পারবেন।'
      : 'For a strong video, open with a 3-second curiosity hook, deliver the solution in three crisp steps, and close with one clear call to action.';
  }

  if (/(অ্যাভাটার|avatar|ভয়েস|voice|ছবি|image)/i.test(lower)) {
    return isBn
      ? 'আপনি বাম পাশের মেনু থেকে অ্যাভাটার স্টুডিওতে গিয়ে একদম ফ্রিতে নিজের কাস্টম অ্যাভাটার বানিয়ে পিএনজি ডাউনলোড করতে পারবেন, আর ভয়েস ওভার ট্যাবে গিয়ে ফ্রিতে পুরুষ বা নারী কণ্ঠে বাংলা ভয়েস তৈরি করতে পারবেন।'
      : 'You can open Avatar Studio from the sidebar to create a free custom PNG avatar, or open Voiceover for free male and female voices.';
  }

  return isBn
    ? `আমি আপনার কথা শুনেছি: "${q}"। এই মুহূর্তে ফ্রি অনলাইন এআই সার্ভারে সংযোগ পেতে সামান্য সমস্যা হচ্ছে, তাই সরাসরি উত্তর দিতে পারছি না। একটু পর আবার চেষ্টা করুন অথবা সেটিংসে একটি ফ্রি গুগল জেমিনি এপিআই কী যুক্ত করলে তাৎক্ষণিক আরও উন্নত উত্তর পাবেন।`
    : `I heard you say "${q}". The free online AI server is temporarily busy right now. Please try again in a moment, or add a free Google Gemini API key in Settings for instant high-speed replies.`;
}

export async function generateFreeAiReply({
  messages = [],
  systemPrompt = '',
  lang = 'bn-BD',
  signal,
  onChunk,
}) {
  const apiMessages = [
    ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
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
      if (systemPrompt) params.set('system', systemPrompt.slice(0, 800));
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

  // Offline / Busy local smart fallback so Live Voice Chat NEVER fails silently
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const fallback = localOfflineFallback(lastUser, lang);
  onChunk?.(fallback);
  return fallback;
}
