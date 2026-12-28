/**
 * Universal Free Voice Engine (Speaker & Earphone Guaranteed — Zero Paid API!)
 * Primary Engine: Real HTML5 <audio> Bangla/Multilingual MP3 Stream
 *   - Works on EVERY phone speaker, wired earphone & Bluetooth earbud (Chrome, Samsung Internet,
 *     Safari, Firefox, Android APK) even when the device has NO Bangla TTS pack installed!
 *   - Unlocks a single persistent <audio> element synchronously on the user's first tap so
 *     async AI replies play out loud automatically on mobile browsers.
 *   - Supports distinct Male (deep warm pitch) & Female (natural clear pitch) voices.
 * Fallback Engine: Native Web Speech Synthesis (used automatically if offline).
 */

const SILENT_WAV_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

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
];

let sharedAudio = null;
let activeCancelFn = null;

function getSharedAudio() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
    sharedAudio.setAttribute('playsinline', 'true');
    sharedAudio.setAttribute('webkit-playsinline', 'true');
  }
  return sharedAudio;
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
    .replace(/[#*_~>•|]/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitTextIntoChunks(text, maxLen = 155) {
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
 * Unlocks the persistent HTML5 <audio> element synchronously inside a user tap gesture.
 * After this runs once, async AI responses play reliably over phone speakers & earphones!
 */
export function unlockSpeechSynthesis() {
  const audio = getSharedAudio();
  if (audio) {
    try {
      audio.muted = false;
      audio.volume = 1.0;
      if (audio.paused) {
        audio.src = SILENT_WAV_URI;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
    } catch {
      // ignore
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

export function stopFreeSpeech() {
  if (activeCancelFn) {
    const fn = activeCancelFn;
    activeCancelFn = null;
    fn();
  }
  const audio = getSharedAudio();
  if (audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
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
  if (audio && !audio.paused) {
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
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&q=${q}`,
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${q}`,
  ];
}

function applyAudioVoiceTuning(audio, { gender, rate, pitch }) {
  const isMale = gender === 'male';
  // Male voice uses gentle pitch-shift down (preservesPitch = false) for warm deep masculine timbre;
  // Female voice keeps crystal-clear natural timbre (preservesPitch = true).
  const userRate = Math.max(0.75, Math.min(1.35, Number(rate) || 1.0));
  const userPitch = Number(pitch) || 1.0;

  if (isMale) {
    const maleRate = Math.max(0.8, Math.min(1.12, userRate * 0.87 * (0.95 + (userPitch - 1) * 0.25)));
    audio.preservesPitch = false;
    audio.mozPreservesPitch = false;
    audio.webkitPreservesPitch = false;
    audio.playbackRate = maleRate;
  } else {
    const femaleRate = Math.max(0.8, Math.min(1.35, userRate * (1.02 + (userPitch - 1) * 0.15)));
    audio.preservesPitch = true;
    audio.mozPreservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.playbackRate = femaleRate;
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
 * Speaks text out loud over phone speakers & earphones using real HTML5 <audio> MP3 playback
 * (with automatic fallback to native Web Speech Synthesis if offline or if manual device voice is chosen).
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
  stopFreeSpeech();

  const chunks = splitTextIntoChunks(text, 155);
  if (chunks.length === 0) {
    onEnd?.();
    return { stop: () => {} };
  }

  // If user explicitly picked a specific installed device voice, use native SpeechSynthesis
  if (voiceURI) {
    const ctrl = speakViaBrowserTts({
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
    });
    activeCancelFn = ctrl.stop;
    return ctrl;
  }

  const audio = getSharedAudio();
  if (!audio || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    const ctrl = speakViaBrowserTts({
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
    });
    activeCancelFn = ctrl.stop;
    return ctrl;
  }

  let cancelled = false;
  let chunkIdx = 0;
  let fallbackCtrl = null;

  const detachAudioHandlers = () => {
    audio.onplaying = null;
    audio.onended = null;
    audio.onerror = null;
  };

  const stop = () => {
    cancelled = true;
    detachAudioHandlers();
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
      // Both MP3 mirrors failed (e.g. offline/firewall) -> seamless fallback to browser TTS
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
          onChunkChange?.({
            index: index + info.index,
            total: chunks.length,
            text: info.text,
          }),
        onEnd: () => {
          activeCancelFn = null;
          onEnd?.();
        },
        onError,
      });
      return;
    }

    audio.muted = false;
    audio.volume = 1.0;
    audio.src = url;
    applyAudioVoiceTuning(audio, { gender, rate, pitch });

    audio.onplaying = () => {
      if (cancelled) return;
      if (index === 0) onStart?.();
      onChunkChange?.({ index, total: chunks.length, text: chunkText });
    };

    audio.onended = () => {
      if (cancelled) return;
      chunkIdx = index + 1;
      playChunk(chunkIdx, 0);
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
          // Autoplay blocked -> try browser TTS or cleanly surface end so user can tap Play
          detachAudioHandlers();
          onError?.('autoplay-blocked');
        } else {
          playChunk(index, mirrorIndex + 1);
        }
      });
    }
  };

  playChunk(0, 0);
  return { stop };
}

/**
 * Generates a real downloadable MP3 file for free using the Cloudflare Worker /free-tts proxy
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
