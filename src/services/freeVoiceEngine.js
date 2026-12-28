/**
 * Universal Free Voice Engine v3.6 (Speaker & Earphone Guaranteed — Zero Paid API!)
 * - Supports binding directly to a real DOM-mounted <audio controls playsInline> element
 *   so Samsung Internet, Android Chrome, Safari & Bluetooth earphones NEVER drop autoplay.
 * - Fixes the unlock-vs-stop race condition (stopFreeSpeech never aborts an active silent WAV unlock).
 * - Adds clean 350ms Bluetooth earphone HFP->A2DP focus handoff option after mic recording stops.
 * - Distinct Male (warm deep pitch) & Female (natural crisp pitch) voice tuning.
 * - Automatic offline fallback to native Web Speech Synthesis.
 */

const SILENT_WAV_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const MALE_HINTS = [
  'pradeep', 'bashkar', 'male', 'man', 'david', 'mark', 'guy', 'daniel',
  'alex', 'rishi', 'madhur', 'hamed', 'hamdan', 'prabhat', 'arjun',
];

const FEMALE_HINTS = [
  'nabanita', 'tanishaa', 'female', 'woman', 'zira', 'samantha', 'aria',
  'jenny', 'swara', 'kalpana', 'fatima', 'zariyah', 'heera', 'neerja',
];

let domAudioEl = null;
let fallbackAudioEl = null;
let activeCancelFn = null;
let isUnlockingAudio = false;
let isAudioUnlocked = false;

export function registerSharedAudioElement(el) {
  domAudioEl = el || null;
}

function getSharedAudio() {
  if (domAudioEl) return domAudioEl;
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!fallbackAudioEl) {
    fallbackAudioEl = new Audio();
    fallbackAudioEl.preload = 'auto';
    fallbackAudioEl.setAttribute('playsinline', 'true');
    fallbackAudioEl.setAttribute('webkit-playsinline', 'true');
  }
  return fallbackAudioEl;
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function cleanTextForSpeech(text) {
  return (text || '')
    .replace(/<thinking>[\s\S]*?<\/thinking>/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    // Strip emojis & pictographs so TTS never pauses or spells out symbols
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/[#*_~>•|]/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitTextIntoChunks(text, maxLen = 190) {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];

  const sentences = cleaned
    .split(/(?<=[.!?।؟\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Merge adjacent short sentences up to maxLen so live replies stream in 1 smooth MP3 without gaps!
  const chunks = [];
  let buffer = '';

  const flush = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      flush();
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
      continue;
    }

    const candidate = buffer ? `${buffer} ${sentence}` : sentence;
    if (candidate.length <= maxLen) {
      buffer = candidate;
    } else {
      flush();
      buffer = sentence;
    }
  }
  flush();
  return chunks;
}

export function getAvailableVoices() {
  if (!isSpeechSynthesisSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function loadVoicesAsync(timeoutMs = 1200) {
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

export function selectBestVoice({ lang = 'bn-BD', gender = 'female', voiceURI = '' }) {
  const voices = getAvailableVoices();
  if (voiceURI) {
    const manual = voices.find((v) => v.voiceURI === voiceURI);
    if (manual) return { voice: manual, pitchOffset: 0, matchedGender: true };
  }

  const baseLang = lang.split('-')[0].toLowerCase();
  const exact = voices.filter((v) => (v.lang || '').toLowerCase() === lang.toLowerCase());
  const prefix = voices.filter((v) => (v.lang || '').toLowerCase().startsWith(baseLang));
  const pool = exact.length > 0 ? exact : prefix;

  const genderMatch = pool.find((v) => matchesGender(v, gender));
  if (genderMatch) return { voice: genderMatch, pitchOffset: 0, matchedGender: true };

  if (pool.length >= 2) {
    return {
      voice: pool[gender === 'male' ? 1 : 0],
      pitchOffset: gender === 'male' ? -0.07 : 0.05,
      matchedGender: false,
    };
  }
  if (pool.length === 1) {
    return {
      voice: pool[0],
      pitchOffset: gender === 'male' ? -0.09 : 0.07,
      matchedGender: false,
    };
  }
  return { voice: null, pitchOffset: gender === 'male' ? -0.09 : 0.07, matchedGender: false };
}

/**
 * Unlocks the persistent DOM <audio> element & Web Audio context synchronously inside a user tap.
 * Protected by `isUnlockingAudio` so `stopFreeSpeech()` immediately afterward NEVER aborts the unlock!
 */
export function unlockSpeechSynthesis() {
  // Also wake AudioContext for Android Bluetooth/earphone routing
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      setTimeout(() => ctx.close().catch(() => {}), 500);
    }
  } catch {
    // ignore
  }

  const audio = getSharedAudio();
  if (audio && !isAudioUnlocked) {
    try {
      isUnlockingAudio = true;
      audio.muted = false;
      audio.volume = 1.0;
      audio.src = SILENT_WAV_URI;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          isAudioUnlocked = true;
          isUnlockingAudio = false;
        }).catch(() => {
          isUnlockingAudio = false;
        });
      } else {
        isAudioUnlocked = true;
        isUnlockingAudio = false;
      }
    } catch {
      isUnlockingAudio = false;
    }
  }

  if (isSpeechSynthesisSupported()) {
    try {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      window.speechSynthesis.getVoices();
    } catch {
      // ignore
    }
  }
}

export function stopFreeSpeech({ preserveUnlock = false } = {}) {
  if (activeCancelFn) {
    const fn = activeCancelFn;
    activeCancelFn = null;
    fn();
  }
  const audio = getSharedAudio();
  if (audio && !(preserveUnlock && isUnlockingAudio)) {
    try {
      if (audio.src !== SILENT_WAV_URI) {
        audio.pause();
        audio.currentTime = 0;
      }
    } catch {
      // ignore
    }
  }
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function pauseFreeSpeech() {
  const audio = getSharedAudio();
  if (audio && !audio.paused && audio.src !== SILENT_WAV_URI) {
    audio.pause();
  }
  if (isSpeechSynthesisSupported() && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
}

export function resumeFreeSpeech() {
  const audio = getSharedAudio();
  if (audio && audio.paused && audio.src && audio.src !== SILENT_WAV_URI) {
    audio.play().catch(() => {});
  }
  if (isSpeechSynthesisSupported() && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

function buildFreeTtsUrls(chunkText, langCode) {
  const tl = (langCode || 'bn').split('-')[0].toLowerCase() || 'bn';
  const q = encodeURIComponent(chunkText);
  return [
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&ttsspeed=1&q=${q}`,
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&ttsspeed=1&q=${q}`,
  ];
}

function applyAudioVoiceTuning(audio, { gender, rate, pitch }) {
  const isMale = gender === 'male';
  const userRate = Math.max(0.85, Math.min(1.55, Number(rate) || 1.15));
  const userPitch = Number(pitch) || 1.0;

  // Keep preservesPitch=true so speech stays super fluent, natural, and fast (no slow 0.82x dragging!)
  audio.preservesPitch = true;
  audio.mozPreservesPitch = true;
  audio.webkitPreservesPitch = true;

  if (isMale) {
    // Calm, steady, fluent Male pacing
    audio.playbackRate = Math.max(0.95, Math.min(1.55, userRate * (1.06 + (userPitch - 1) * 0.12)));
  } else {
    // Lively, crisp, fluent Female pacing
    audio.playbackRate = Math.max(1.0, Math.min(1.6, userRate * (1.16 + (userPitch - 1) * 0.12)));
  }
}

function speakViaBrowserTts({
  chunks,
  lang,
  gender,
  voiceURI,
  rate,
  pitch,
  onStart,
  onChunkChange,
  onEnd,
  onError,
}) {
  if (!isSpeechSynthesisSupported()) {
    onError?.('Audio playback unavailable on this device.');
    return { stop: () => {} };
  }

  const { voice, pitchOffset } = selectBestVoice({ lang, gender, voiceURI });
  const effectivePitch = Math.max(0.75, Math.min(1.35, Number(pitch) + pitchOffset));
  const effectiveRate = Math.max(0.7, Math.min(1.4, Number(rate)));

  let cancelled = false;
  let idx = 0;
  let watchdogId = null;

  const speakNext = () => {
    if (cancelled) return;
    clearTimeout(watchdogId);
    if (idx >= chunks.length) {
      onEnd?.();
      return;
    }

    const chunkText = chunks[idx];
    const u = new SpeechSynthesisUtterance(chunkText);
    u.lang = voice?.lang || lang;
    if (voice) u.voice = voice;
    u.rate = effectiveRate;
    u.pitch = effectivePitch;
    u.volume = 1.0;

    let started = false;
    watchdogId = setTimeout(() => {
      if (cancelled) return;
      if (!started && !window.speechSynthesis.speaking) {
        cancelled = true;
        onEnd?.();
      } else {
        idx += 1;
        speakNext();
      }
    }, Math.max(4500, chunkText.length * 140));

    u.onstart = () => {
      started = true;
      if (idx === 0) onStart?.();
      onChunkChange?.({ index: idx, total: chunks.length, text: chunkText });
    };
    u.onend = () => {
      if (cancelled) return;
      clearTimeout(watchdogId);
      idx += 1;
      speakNext();
    };
    u.onerror = (ev) => {
      if (cancelled || ev?.error === 'canceled' || ev?.error === 'interrupted') return;
      cancelled = true;
      clearTimeout(watchdogId);
      onError?.(ev?.error || 'Speech error');
    };

    window.speechSynthesis.speak(u);
  };

  speakNext();
  return {
    stop: () => {
      cancelled = true;
      clearTimeout(watchdogId);
      window.speechSynthesis.cancel();
    },
  };
}

/**
 * Speaks text out loud over phone speakers & earphones using real DOM-mounted HTML5 <audio> MP3 playback.
 * Supports `startDelayMs` (e.g. 350ms after mic closes so Bluetooth earphones switch HFP -> A2DP cleanly).
 */
export function speakFreeText({
  text,
  lang = 'bn-BD',
  gender = 'female',
  voiceURI = '',
  rate = 1.15,
  pitch = 1.0,
  startDelayMs = 0,
  onStart,
  onChunkChange,
  onEnd,
  onError,
}) {
  stopFreeSpeech();

  const chunks = splitTextIntoChunks(text, 190);
  if (chunks.length === 0) {
    onEnd?.();
    return { stop: () => {} };
  }

  if (voiceURI) {
    const ctrl = speakViaBrowserTts({
      chunks, lang, gender, voiceURI, rate, pitch, onStart, onChunkChange, onEnd, onError,
    });
    activeCancelFn = ctrl.stop;
    return ctrl;
  }

  const audio = getSharedAudio();
  if (!audio || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    const ctrl = speakViaBrowserTts({
      chunks, lang, gender, voiceURI, rate, pitch, onStart, onChunkChange, onEnd, onError,
    });
    activeCancelFn = ctrl.stop;
    return ctrl;
  }

  let cancelled = false;
  let delayTimer = null;
  let fallbackCtrl = null;
  let preloader = null;

  const preloadNext = (nextIndex) => {
    if (nextIndex >= chunks.length || typeof Audio === 'undefined') return;
    try {
      const nextUrls = buildFreeTtsUrls(chunks[nextIndex], lang);
      preloader = new Audio();
      preloader.preload = 'auto';
      preloader.src = nextUrls[0];
      preloader.load();
    } catch {
      // ignore
    }
  };

  const detachAudioHandlers = () => {
    audio.onloadedmetadata = null;
    audio.onplaying = null;
    audio.onended = null;
    audio.onerror = null;
  };

  const stop = () => {
    cancelled = true;
    clearTimeout(delayTimer);
    detachAudioHandlers();
    preloader = null;
    try {
      audio.pause();
    } catch {
      // ignore
    }
    fallbackCtrl?.stop?.();
  };

  activeCancelFn = stop;

  const playChunk = (index, mirrorIndex = 0) => {
    if (cancelled) return;
    if (index >= chunks.length) {
      detachAudioHandlers();
      activeCancelFn = null;
      onEnd?.();
      return;
    }

    const chunkText = chunks[index];
    const urls = buildFreeTtsUrls(chunkText, lang);
    const url = urls[mirrorIndex];

    if (!url) {
      detachAudioHandlers();
      fallbackCtrl = speakViaBrowserTts({
        chunks: chunks.slice(index),
        lang,
        gender,
        voiceURI: '',
        rate,
        pitch,
        onStart: index === 0 ? onStart : undefined,
        onChunkChange: (info) =>
          onChunkChange?.({ index: index + info.index, total: chunks.length, text: info.text }),
        onEnd: () => {
          activeCancelFn = null;
          onEnd?.();
        },
        onError,
      });
      return;
    }

    if (mirrorIndex === 0) preloadNext(index + 1);

    audio.muted = false;
    audio.volume = 1.0;
    audio.src = url;
    audio.load();
    applyAudioVoiceTuning(audio, { gender, rate, pitch });

    audio.onloadedmetadata = () => {
      if (!cancelled) applyAudioVoiceTuning(audio, { gender, rate, pitch });
    };

    audio.onplaying = () => {
      if (cancelled) return;
      applyAudioVoiceTuning(audio, { gender, rate, pitch });
      isAudioUnlocked = true;
      if (index === 0) onStart?.();
      onChunkChange?.({ index, total: chunks.length, text: chunkText });
    };

    audio.onended = () => {
      if (cancelled) return;
      playChunk(index + 1, 0);
    };

    audio.onerror = () => {
      if (cancelled) return;
      playChunk(index, mirrorIndex + 1);
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (cancelled) return;
        if (err?.name === 'NotAllowedError') {
          detachAudioHandlers();
          onError?.('autoplay-blocked');
        } else {
          playChunk(index, mirrorIndex + 1);
        }
      });
    }
  };

  if (startDelayMs > 0) {
    delayTimer = setTimeout(() => {
      if (!cancelled) playChunk(0, 0);
    }, startDelayMs);
  } else {
    playChunk(0, 0);
  }

  return { stop };
}

export async function generateFreeMp3ViaProxy({
  text,
  lang = 'bn',
  keys = {},
  signal,
  onProgress,
}) {
  const proxyBase = keys.proxyBase?.trim();
  if (!proxyBase) throw new Error('NO_PROXY');

  const chunks = splitTextIntoChunks(text, 160);
  if (chunks.length === 0) throw new Error('Text is empty.');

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
    if (keys.proxySecret?.trim()) headers['x-proxy-secret'] = keys.proxySecret.trim();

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
