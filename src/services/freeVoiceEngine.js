/**
 * Free Voice Engine (Zero Paid API Required)
 * - Uses native Web Speech Synthesis API with smart Male/Female voice selection
 *   for Bangla (bn-BD / bn-IN), English, Hindi, and Arabic.
 * - Cleans markdown symbols so AI responses sound natural when spoken aloud.
 * - Supports chunking long scripts into smooth sentences so browsers never cut off audio.
 * - Supports optional Free MP3 Download via Cloudflare Worker /free-tts endpoint.
 */

const MALE_HINTS = [
  'pradeep',
  'bashkar',
  'male',
  'man',
  'david',
  'mark',
  'guy',
  'daniel',
  'alex',
  'rishi',
  'madhur',
  'hamed',
  'hamdan',
  'prabhat',
  'arjun',
  'google uk english male',
  'microsoft hemant',
];

const FEMALE_HINTS = [
  'nabanita',
  'tanishaa',
  'female',
  'woman',
  'zira',
  'samantha',
  'aria',
  'jenny',
  'swara',
  'kalpana',
  'fatima',
  'zariyah',
  'heera',
  'neerja',
  'google uk english female',
  'google हिन्दी',
  'google বাংলা',
];

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function cleanTextForSpeech(text) {
  return (text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#*_~>|]/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitTextIntoChunks(text, maxLen = 175) {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?।؟\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }
    const words = sentence.split(/\s+/);
    let current = '';
    for (const word of words) {
      if ((current + ' ' + word).trim().length > maxLen) {
        if (current) chunks.push(current.trim());
        current = word;
      } else {
        current = (current + ' ' + word).trim();
      }
    }
    if (current) chunks.push(current.trim());
  }
  return chunks;
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function loadVoicesAsync(timeoutMs = 1500) {
  return new Promise((resolve) => {
    if (!isSpeechSynthesisSupported()) {
      resolve([]);
      return;
    }
    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length > 0) {
      resolve(existing);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      resolve(window.speechSynthesis.getVoices() || []);
    };
    const onChanged = () => finish();

    window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
    setTimeout(finish, timeoutMs);
  });
}

function matchesGender(voice, gender) {
  const name = `${voice.name || ''} ${voice.voiceURI || ''}`.toLowerCase();
  const hints = gender === 'male' ? MALE_HINTS : FEMALE_HINTS;
  return hints.some((h) => name.includes(h));
}

/**
 * Selects the best matching native/neural voice for the requested language & gender ('male' | 'female').
 * Also returns tuned pitch/rate adjustments so Male & Female ALWAYS sound distinctly different
 * even on devices that only install a single Bangla voice.
 */
export function selectBestVoice({ lang = 'bn-BD', gender = 'female', voiceURI = '' }) {
  const voices = getAvailableVoices();
  if (voiceURI) {
    const manual = voices.find((v) => v.voiceURI === voiceURI);
    if (manual) {
      return { voice: manual, pitchOffset: 0, matchedGender: true };
    }
  }

  const baseLang = lang.split('-')[0].toLowerCase();
  const exactLangMatches = voices.filter((v) => (v.lang || '').toLowerCase() === lang.toLowerCase());
  const prefixMatches = voices.filter((v) => (v.lang || '').toLowerCase().startsWith(baseLang));

  // Prefer natural/neural voices first inside each pool
  const rankPool = (pool) =>
    [...pool].sort((a, b) => {
      const score = (v) => {
        const n = (v.name || '').toLowerCase();
        let s = 0;
        if (n.includes('neural') || n.includes('natural')) s += 4;
        if (n.includes('google') || n.includes('microsoft')) s += 2;
        if (!v.localService) s += 1;
        return s;
      };
      return score(b) - score(a);
    });

  const candidates = rankPool(exactLangMatches.length > 0 ? exactLangMatches : prefixMatches);

  const genderMatch = candidates.find((v) => matchesGender(v, gender));
  if (genderMatch) {
    return { voice: genderMatch, pitchOffset: 0, matchedGender: true };
  }

  // If 2+ voices exist for the language without explicit gender keywords, map index 0 vs 1
  if (candidates.length >= 2) {
    const idx = gender === 'male' ? 1 : 0;
    return {
      voice: candidates[idx],
      pitchOffset: gender === 'male' ? -0.07 : 0.05,
      matchedGender: false,
    };
  }

  // Only 1 voice installed for this language: apply gentle clear pitch shaping so Bengali stays crisp
  if (candidates.length === 1) {
    return {
      voice: candidates[0],
      pitchOffset: gender === 'male' ? -0.09 : 0.07,
      matchedGender: false,
    };
  }

  return {
    voice: null,
    pitchOffset: gender === 'male' ? -0.09 : 0.07,
    matchedGender: false,
  };
}

export function unlockSpeechSynthesis() {
  if (!isSpeechSynthesisSupported()) return;
  try {
    // Only resume without cancel() — immediate cancel() breaks Android WebView/Chrome TTS queues
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.getVoices();
  } catch {
    // ignore
  }
}

export function stopFreeSpeech() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function pauseFreeSpeech() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.pause();
  }
}

export function resumeFreeSpeech() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.resume();
  }
}

/**
 * Speaks text cleanly in sentence chunks using the free Web Speech Synthesis engine.
 * Includes a Chrome keep-alive timer AND an Android silent-hang watchdog so Live Chat
 * never freezes on "Answering you live..." if a mobile browser drops onend.
 * Returns a cancel controller `{ stop }`.
 */
export function speakFreeText({
  text,
  lang = 'bn-BD',
  gender = 'female',
  voiceURI = '',
  rate = 1.0,
  pitch = 1.0,
  onStart,
  onChunkChange,
  onEnd,
  onError,
}) {
  if (!isSpeechSynthesisSupported()) {
    onError?.('Browser speech synthesis is not supported on this device.');
    return { stop: () => {} };
  }

  const chunks = splitTextIntoChunks(text, 165);
  if (chunks.length === 0) {
    onEnd?.();
    return { stop: () => {} };
  }

  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }

  const { voice, pitchOffset } = selectBestVoice({ lang, gender, voiceURI });
  const effectivePitch = Math.max(0.75, Math.min(1.35, Number(pitch) + pitchOffset));
  const effectiveRate = Math.max(0.7, Math.min(1.4, Number(rate)));

  let cancelled = false;
  let currentIdx = 0;
  let keepAliveId = null;
  let watchdogId = null;

  const clearTimers = () => {
    if (keepAliveId) {
      clearInterval(keepAliveId);
      keepAliveId = null;
    }
    if (watchdogId) {
      clearTimeout(watchdogId);
      watchdogId = null;
    }
  };

  const speakNext = () => {
    if (cancelled) return;
    if (watchdogId) {
      clearTimeout(watchdogId);
      watchdogId = null;
    }
    if (currentIdx >= chunks.length) {
      clearTimers();
      onEnd?.();
      return;
    }

    const chunkText = chunks[currentIdx];
    const utterance = new SpeechSynthesisUtterance(chunkText);
    utterance.lang = voice?.lang || lang;
    if (voice) utterance.voice = voice;
    utterance.rate = effectiveRate;
    utterance.pitch = effectivePitch;
    utterance.volume = 1.0;

    let started = false;
    const expectedMs = Math.max(4500, Math.min(22000, chunkText.length * 140));

    // Watchdog: if Android browser silently refuses or drops onend, advance cleanly instead of freezing
    watchdogId = setTimeout(() => {
      if (cancelled) return;
      if (!started && !window.speechSynthesis.speaking) {
        cancelled = true;
        clearTimers();
        onEnd?.();
      } else {
        currentIdx += 1;
        speakNext();
      }
    }, expectedMs);

    utterance.onstart = () => {
      started = true;
      if (currentIdx === 0) onStart?.();
      onChunkChange?.({ index: currentIdx, total: chunks.length, text: chunkText });
    };

    utterance.onend = () => {
      if (cancelled) return;
      if (watchdogId) {
        clearTimeout(watchdogId);
        watchdogId = null;
      }
      currentIdx += 1;
      speakNext();
    };

    utterance.onerror = (event) => {
      if (cancelled || event?.error === 'canceled' || event?.error === 'interrupted') {
        return;
      }
      cancelled = true;
      clearTimers();
      onError?.(event?.error || 'Speech playback failed');
    };

    window.speechSynthesis.speak(utterance);
  };

  // Prevent Chromium from freezing speechSynthesis after ~14 seconds
  keepAliveId = setInterval(() => {
    if (!cancelled && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }, 10000);

  const timer = setTimeout(() => {
    if (!cancelled) speakNext();
  }, 60);

  return {
    stop: () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimers();
      window.speechSynthesis.cancel();
    },
  };
}

/**
 * Generates a real downloadable MP3 file for free using the Cloudflare Worker /free-tts proxy
 * (splits long Bangla/multilingual scripts into clean chunks and merges MP3 audio buffers).
 */
export async function generateFreeMp3ViaProxy({
  text,
  lang = 'bn',
  keys = {},
  signal,
  onProgress,
}) {
  const proxyBase = keys.proxyBase?.trim();
  if (!proxyBase) {
    throw new Error('NO_PROXY');
  }

  const chunks = splitTextIntoChunks(text, 160);
  if (chunks.length === 0) {
    throw new Error('Text is empty.');
  }

  const ttsLang = lang.split('-')[0].toLowerCase() || 'bn';
  const buffers = [];

  for (let i = 0; i < chunks.length; i++) {
    if (signal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    onProgress?.({ current: i + 1, total: chunks.length });

    const headers = { 'Content-Type': 'application/json' };
    if (keys.proxySecret?.trim()) {
      headers['x-proxy-secret'] = keys.proxySecret.trim();
    }

    const res = await fetch(`${proxyBase.replace(/\/$/, '')}/free-tts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: chunks[i], lang: ttsLang }),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Free MP3 TTS Error (${res.status}): ${errText.slice(0, 120)}`);
    }

    const ab = await res.arrayBuffer();
    buffers.push(new Uint8Array(ab));
  }

  const blob = new Blob(buffers, { type: 'audio/mpeg' });
  return { blob, url: URL.createObjectURL(blob) };
}
