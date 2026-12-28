import React, { useState, useRef, useEffect } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  Volume2,
  VolumeX,
  RotateCcw,
  User,
  Sparkles,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Square,
  Loader2,
  Send,
  Brain,
  Globe,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { generateScript, SCRIPT_MODELS } from '../services/apiManager';
import { detectSpokenLanguage } from '../services/freeLiveBrain';
import {
  learnFromInteraction,
  buildMemoryContext,
  loadMemory,
} from '../services/memoryEngine';
import {
  isSpeechRecognitionSupported,
  startUniversalVoiceInput,
  startWhisperRecorder,
  transcribeWithWhisper,
} from '../services/voiceInput';
import {
  registerSharedAudioElement,
  loadVoicesAsync,
  speakFreeText,
  stopFreeSpeech,
  unlockSpeechSynthesis,
} from '../services/freeVoiceEngine';
import { buildPersonalizationContext } from '../services/studioStore';

const LIVE_LANG_OPTIONS = [
  { code: 'auto', label: '🌐 Auto-Detect (বাংলা / EN / HI / AR)' },
  { code: 'bn-BD', label: 'বাংলা (বাংলাদেশ)' },
  { code: 'bn-IN', label: 'বাংলা (ভারত)' },
  { code: 'en-US', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'ar-AE', label: 'العربية (Arabic)' },
];

const LIVE_VOICE_SYSTEM_PROMPT = `You are in a LIVE real-time spoken voice conversation with the user.
Rules for spoken replies:
1. Reply naturally in the EXACT language the user spoke (if Bengali, respond in warm, natural Bangladeshi Bengali).
2. Use the user's Long-Term Memory whenever helpful so the conversation feels personal and continuous across days.
3. Listen closely to the user's problem or question, clearly explain the cause if there is a problem, and give a practical step-by-step solution like a helpful human friend speaking live.
4. Keep answers clear, direct, and pleasant to listen to (2 to 5 natural sentences unless the user asks for more detail).
5. NEVER use markdown formatting, asterisks, bullet symbols, hash headings, or URLs—output pure natural spoken sentences only.`;

export default function LiveVoiceChat({
  lang,
  keys,
  profile,
  skills,
  onOpenProfile,
  onMemoryUpdated,
  onNotify,
}) {
  const [gender, setGender] = useState('female'); // ONLY 2 voices: 'male' | 'female'
  const [speechRate, setSpeechRate] = useState(1.15); // Fluent fast conversational pace by default
  const [speechLang, setSpeechLang] = useState('auto');
  const [detectedLangLabel, setDetectedLangLabel] = useState('বাংলা');
  const [activeVoiceLang, setActiveVoiceLang] = useState('bn-BD');
  // Always default to Free Zero-API mode on load/refresh; user can manually switch to BYOK API anytime
  const [provider, setProvider] = useState('free');
  const [autoListen, setAutoListen] = useState(true);
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [memoryCount, setMemoryCount] = useState(() => loadMemory().facts.length);
  const [justLearned, setJustLearned] = useState(false);

  // Live session state: idle | listening | recording_whisper | thinking | speaking
  const [callActive, setCallActive] = useState(false);
  const [status, setStatus] = useState('idle');
  const [liveCaption, setLiveCaption] = useState('');
  const [lastAiReply, setLastAiReply] = useState('');
  const [history, setHistory] = useState([]);

  const audioElRef = useRef(null);
  const callActiveRef = useRef(false);
  const autoListenRef = useRef(true);
  const mutedRef = useRef(false);
  const genderRef = useRef(gender);
  const speechRateRef = useRef(speechRate);
  const speechLangRef = useRef(speechLang);
  const activeVoiceLangRef = useRef(activeVoiceLang);
  const providerRef = useRef(provider);
  const historyRef = useRef([]);

  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const speechCtrlRef = useRef(null);
  const abortRef = useRef(null);
  const sentTurnRef = useRef(false);

  // Bind the real DOM <audio> element to the Universal MP3 Voice Engine
  useEffect(() => {
    if (audioElRef.current) {
      registerSharedAudioElement(audioElRef.current);
    }
    loadVoicesAsync();
    return () => {
      registerSharedAudioElement(null);
    };
  }, []);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    genderRef.current = gender;
  }, [gender]);
  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);
  useEffect(() => {
    speechLangRef.current = speechLang;
    if (speechLang !== 'auto') {
      activeVoiceLangRef.current = speechLang;
      setActiveVoiceLang(speechLang);
    }
  }, [speechLang]);
  useEffect(() => {
    providerRef.current = provider;
  }, [provider]);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    return () => {
      callActiveRef.current = false;
      recognitionRef.current?.abort?.();
      recorderRef.current?.stop?.();
      speechCtrlRef.current?.stop?.();
      abortRef.current?.abort();
      stopFreeSpeech();
    };
  }, []);

  const stopAllActiveIO = ({ preserveUnlock = false } = {}) => {
    recognitionRef.current?.abort?.();
    recognitionRef.current = null;
    recorderRef.current?.stop?.();
    recorderRef.current = null;
    speechCtrlRef.current?.stop?.();
    speechCtrlRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    stopFreeSpeech({ preserveUnlock });
  };

  const endLiveCall = () => {
    callActiveRef.current = false;
    setCallActive(false);
    stopAllActiveIO();
    setStatus('idle');
    setLiveCaption('');
  };

  const speakResponse = (replyText, replyLangCode, continueListeningAfter = true, fromMic = false) => {
    setLastAiReply(replyText);

    if (mutedRef.current) {
      if (continueListeningAfter && callActiveRef.current && autoListenRef.current) {
        startListeningTurn();
      } else {
        setStatus('idle');
      }
      return;
    }

    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: replyText,
      lang: replyLangCode || activeVoiceLangRef.current || 'bn-BD',
      gender: genderRef.current,
      rate: speechRateRef.current,
      pitch: 1.0,
      // Give Bluetooth earphones ~240ms to switch back from Mic (HFP) to Media (A2DP)
      startDelayMs: fromMic ? 240 : 0,
      onEnd: () => {
        speechCtrlRef.current = null;
        if (continueListeningAfter && callActiveRef.current && autoListenRef.current) {
          startListeningTurn();
        } else {
          setStatus('idle');
        }
      },
      onError: (errCode) => {
        speechCtrlRef.current = null;
        if (errCode === 'autoplay-blocked') {
          onNotify?.(
            'info',
            'নিচের অডিও প্লেয়ার বা "শুনুন" বাটনে একবার ট্যাপ করলেই ইয়ারফোন/স্পিকারে ভয়েস বাজবে!'
          );
          setStatus('idle');
          return;
        }
        if (continueListeningAfter && callActiveRef.current && autoListenRef.current) {
          startListeningTurn();
        } else {
          setStatus('idle');
        }
      },
    });
  };

  const sendSpokenTextToAi = async (spokenText, keepCallLoop = true, fromMic = false) => {
    const cleaned = (spokenText || '').trim();
    if (!cleaned) {
      if (keepCallLoop && callActiveRef.current && autoListenRef.current) {
        setTimeout(() => {
          if (callActiveRef.current) startListeningTurn();
        }, 300);
      } else {
        setStatus('idle');
      }
      return;
    }

    // AUTO-DETECT SPOKEN LANGUAGE (Bangla / Banglish / English / Hindi / Arabic)
    let resolvedLangCode = speechLangRef.current;
    if (resolvedLangCode === 'auto') {
      const detected = detectSpokenLanguage(cleaned, activeVoiceLangRef.current || 'bn-BD');
      resolvedLangCode = detected.code;
      setDetectedLangLabel(detected.label);
      setActiveVoiceLang(detected.code);
      activeVoiceLangRef.current = detected.code;
    }

    setStatus('thinking');
    setLiveCaption(cleaned);

    const userTurn = { id: `u-${Date.now()}`, role: 'user', content: cleaned };
    const nextHistory = [...historyRef.current.slice(-12), userTurn];
    setHistory(nextHistory);
    historyRef.current = nextHistory;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const personalCtx = buildPersonalizationContext({
        profile,
        skills,
        category: 'script',
      });
      const memoryCtx = buildMemoryContext(cleaned);
      const langDirective = resolvedLangCode.startsWith('bn')
        ? 'Respond in natural spoken Bangladeshi Bengali (বাংলা).'
        : resolvedLangCode.startsWith('hi')
        ? 'Respond in natural spoken Hindi (हिन्दी).'
        : resolvedLangCode.startsWith('ar')
        ? 'Respond in natural spoken Arabic (العربية).'
        : 'Respond in natural spoken English.';

      const extraSystemContext = [
        LIVE_VOICE_SYSTEM_PROMPT,
        langDirective,
        memoryCtx,
        personalCtx,
      ]
        .filter(Boolean)
        .join('\n\n');

      let activeProvider = providerRef.current;
      const hasByok =
        (activeProvider === 'gemini' && keys.gemini?.trim()) ||
        (activeProvider === 'openai' && keys.openai?.trim()) ||
        (activeProvider === 'claude' && keys.anthropic?.trim());
      if (activeProvider !== 'free' && !hasByok) {
        activeProvider = 'free';
      }

      const model = SCRIPT_MODELS[activeProvider]?.[0]?.id;

      let reply;
      try {
        reply = await generateScript({
          provider: activeProvider,
          model,
          messages: nextHistory,
          tone: 'default',
          extraSystemContext,
          keys,
          lang: speechLangRef.current === 'auto' ? 'auto' : resolvedLangCode,
          signal: controller.signal,
        });
      } catch (apiErr) {
        if (apiErr?.name === 'AbortError' || activeProvider === 'free') {
          throw apiErr;
        }
        // Seamless auto-fallback to Free AI so Live Voice Chat never breaks if a BYOK key expires/fails
        onNotify?.(
          'info',
          `${activeProvider.toUpperCase()} API ব্যর্থ হওয়ায় অটোমেটিক ফ্রি AI থেকে উত্তর দেওয়া হচ্ছে।`
        );
        reply = await generateScript({
          provider: 'free',
          model: SCRIPT_MODELS.free[0].id,
          messages: nextHistory,
          tone: 'default',
          extraSystemContext,
          keys,
          lang: speechLangRef.current === 'auto' ? 'auto' : resolvedLangCode,
          signal: controller.signal,
        });
      }

      if (keepCallLoop && !callActiveRef.current) return;

      // SELF-LEARNING: Automatically analyze & save knowledge to Long-Term Memory!
      const learned = learnFromInteraction({ userText: cleaned, aiReply: reply });
      setMemoryCount(learned.memory.facts.length);
      onMemoryUpdated?.(learned.memory);
      if (learned.learnedCount > 0) {
        setJustLearned(true);
        setTimeout(() => setJustLearned(false), 3500);
      }

      // Re-detect language from reply too (in case Banglish produced Bangla reply)
      const replyLang =
        speechLangRef.current === 'auto'
          ? detectSpokenLanguage(reply, resolvedLangCode).code
          : resolvedLangCode;

      const aiTurn = { id: `a-${Date.now()}`, role: 'assistant', content: reply };
      const updated = [...nextHistory, aiTurn];
      setHistory(updated);
      historyRef.current = updated;

      speakResponse(reply, replyLang, keepCallLoop, fromMic);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      onNotify?.('error', err?.message || 'Live voice reply failed');
      endLiveCall();
    } finally {
      abortRef.current = null;
    }
  };

  const startWhisperTurn = async () => {
    if (!keys.openai?.trim()) {
      onNotify?.(
        'info',
        'এই ব্রাউজারে সরাসরি মাইক স্পিচ সাপোর্ট নেই। Chrome ব্যবহার করুন অথবা নিচের বক্সে লিখে পাঠান—উত্তর ইয়ারফোন/স্পিকারে শুনতে পাবেন!'
      );
      endLiveCall();
      return;
    }

    setStatus('recording_whisper');
    setLiveCaption('');
    const recorder = await startWhisperRecorder({
      onBlobReady: async (blob) => {
        if (!callActiveRef.current) return;
        setStatus('thinking');
        try {
          const hint = speechLangRef.current === 'auto' ? '' : speechLangRef.current;
          const text = await transcribeWithWhisper(blob, keys.openai, hint || 'bn-BD');
          await sendSpokenTextToAi(text, true, true);
        } catch (err) {
          onNotify?.('error', err?.message || 'Whisper error');
          endLiveCall();
        }
      },
      onError: () => {
        onNotify?.('error', t(lang, 'errors.micPermission'));
        endLiveCall();
      },
    });
    if (!recorder) {
      endLiveCall();
    } else {
      recorderRef.current = recorder;
    }
  };

  const startListeningTurn = ({ preserveUnlock = false } = {}) => {
    if (!callActiveRef.current) return;
    speechCtrlRef.current?.stop?.();
    stopFreeSpeech({ preserveUnlock });

    if (!isSpeechRecognitionSupported()) {
      startWhisperTurn();
      return;
    }

    sentTurnRef.current = false;
    setLiveCaption('');
    setStatus('listening');

    // In Auto mode, stay on a multilingual-capable regional ASR base (bn-BD captures BOTH Bengali & English!)
    // so switching between English and Bengali across turns always transcribes cleanly.
    const autoBaseAsr = lang === 'hi-IN' ? 'hi-IN' : lang === 'ar-AE' ? 'ar-AE' : 'bn-BD';
    const recLang = speechLangRef.current === 'auto' ? autoBaseAsr : speechLangRef.current;

    const rec = startUniversalVoiceInput({
      lang: recLang,
      onResult: ({ text }) => {
        if (text) setLiveCaption(text);
      },
      onError: (errCode) => {
        if (!callActiveRef.current) return;
        if (errCode === 'no-speech') {
          if (autoListenRef.current) {
            setTimeout(() => {
              if (callActiveRef.current) startListeningTurn();
            }, 350);
          } else {
            setStatus('idle');
          }
          return;
        }
        if (errCode === 'aborted') return;
        if (errCode === 'not-allowed' || errCode === 'audio-capture') {
          onNotify?.('error', t(lang, 'errors.micPermission'));
          endLiveCall();
          return;
        }
        if (errCode === 'unsupported' || errCode === 'service-not-allowed') {
          startWhisperTurn();
          return;
        }
        onNotify?.('error', `${t(lang, 'voiceInput')}: ${errCode}`);
        endLiveCall();
      },
      onEnd: (finalCapturedText) => {
        recognitionRef.current = null;
        if (!callActiveRef.current || sentTurnRef.current) return;
        const captured = (finalCapturedText || '').trim();
        if (captured) {
          sentTurnRef.current = true;
          sendSpokenTextToAi(captured, true, true);
        } else if (autoListenRef.current) {
          setTimeout(() => {
            if (callActiveRef.current) startListeningTurn();
          }, 400);
        } else {
          setStatus('idle');
        }
      },
    });

    if (!rec) {
      endLiveCall();
    } else {
      recognitionRef.current = rec;
    }
  };

  const handleStartOrOrbClick = () => {
    // Unlock persistent DOM <audio> element synchronously inside user tap!
    unlockSpeechSynthesis();

    if (!callActive) {
      callActiveRef.current = true;
      setCallActive(true);
      // preserveUnlock: true ensures we NEVER abort the silent unlock WAV!
      startListeningTurn({ preserveUnlock: true });
      return;
    }

    if (status === 'recording_whisper') {
      recorderRef.current?.stop?.();
      recorderRef.current = null;
      return;
    }

    if (status === 'speaking' || status === 'idle') {
      startListeningTurn();
      return;
    }

    if (status === 'listening') {
      recognitionRef.current?.stop?.();
    }
  };

  const handleQuickSend = (e) => {
    e.preventDefault();
    const text = quickInput.trim();
    if (!text || status === 'thinking') return;
    unlockSpeechSynthesis();
    setQuickInput('');
    stopAllActiveIO({ preserveUnlock: true });
    sendSpokenTextToAi(text, callActiveRef.current, false);
  };

  const handleTestVoice = () => {
    unlockSpeechSynthesis();
    const testLang = speechLang === 'auto' ? 'bn-BD' : speechLang;
    const sample = testLang.startsWith('bn')
      ? gender === 'male'
        ? 'হ্যালো! আমি আপনার পুরুষ এআই ভয়েস অ্যাসিস্ট্যান্ট। এখন কি আমার কথা স্পষ্ট শুনতে পাচ্ছেন?'
        : 'হ্যালো! আমি আপনার নারী এআই ভয়েস অ্যাসিস্ট্যান্ট। এখন কি আমার কথা স্পষ্ট শুনতে পাচ্ছেন?'
      : gender === 'male'
      ? 'Hello! I am your male live AI voice assistant. Can you hear me clearly in your earphones or speaker?'
      : 'Hello! I am your female live AI voice assistant. Can you hear me clearly in your earphones or speaker?';

    setLastAiReply(sample);
    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: sample,
      lang: testLang,
      gender,
      rate: speechRate,
      onEnd: () => setStatus('idle'),
      onError: () => setStatus('idle'),
    });
  };

  const handleReplayLast = () => {
    if (!lastAiReply) return;
    unlockSpeechSynthesis();
    const replayLang =
      speechLang === 'auto'
        ? detectSpokenLanguage(lastAiReply, activeVoiceLang).code
        : speechLang;
    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: lastAiReply,
      lang: replayLang,
      gender,
      rate: speechRate,
      onEnd: () => setStatus('idle'),
      onError: () => setStatus('idle'),
    });
  };

  const statusText =
    status === 'listening'
      ? t(lang, 'liveChat.statusListening')
      : status === 'recording_whisper'
      ? t(lang, 'liveChat.statusWhisper')
      : status === 'thinking'
      ? t(lang, 'liveChat.statusThinking')
      : status === 'speaking'
      ? t(lang, 'liveChat.statusSpeaking')
      : t(lang, 'liveChat.statusIdle');

  const orbRingStyle =
    status === 'listening' || status === 'recording_whisper'
      ? 'nex-live-orb-listening scale-105 animate-pulse'
      : status === 'thinking'
      ? 'nex-live-orb animate-pulse'
      : status === 'speaking'
      ? 'nex-live-orb scale-105 animate-pulse'
      : 'nex-live-orb hover:scale-105';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold flex items-center gap-2 nex-gradient-text">
            <Phone className="text-cyan-400 shrink-0" size={22} />
            {t(lang, 'liveChat.title')}
          </h2>
          <p className="text-xs text-slate-300/80 mt-0.5">{t(lang, 'liveChat.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            className="bg-slate-900/90 border border-cyan-400/30 rounded-xl px-2.5 py-1.5 text-xs font-medium"
          >
            {LIVE_LANG_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="bg-slate-900/90 border border-purple-400/30 rounded-xl px-2.5 py-1.5 text-xs"
          >
            <option value="free">Free AI (Default · No Key)</option>
            <option value="gemini">Gemini (BYOK{keys.gemini?.trim() ? ' ✓' : ''})</option>
            <option value="openai">OpenAI (BYOK{keys.openai?.trim() ? ' ✓' : ''})</option>
            <option value="claude">Claude (BYOK{keys.anthropic?.trim() ? ' ✓' : ''})</option>
          </select>
        </div>
      </div>

      {/* Live Status Badges: Auto-Detected Language + Self-Learning AI Memory */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {speechLang === 'auto' && (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
            <Globe size={12} />
            Auto: {detectedLangLabel}
          </span>
        )}
        <button
          type="button"
          onClick={onOpenProfile}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition ${
            justLearned
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 animate-pulse'
              : 'bg-purple-500/15 border-purple-400/40 text-purple-200 hover:bg-purple-500/25'
          }`}
        >
          <Brain size={12} />
          {justLearned
            ? 'মেমোরি আপডেট হয়েছে!'
            : `AI Memory: ${memoryCount} learned`}
        </button>
      </div>

      {/* 2-Voice Selector: ONLY Male & Female */}
      <div className="nex-glass border border-cyan-400/25 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-300 me-1">{t(lang, 'liveChat.chooseVoice')}:</span>
          <button
            type="button"
            onClick={() => setGender('male')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              gender === 'male'
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-sm shadow-cyan-500/25'
                : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <User size={14} />
            {t(lang, 'voiceExtra.maleVoice')}
          </button>
          <button
            type="button"
            onClick={() => setGender('female')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              gender === 'female'
                ? 'bg-pink-500/25 border-pink-400 text-pink-100 shadow-sm shadow-pink-500/25'
                : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <User size={14} />
            {t(lang, 'voiceExtra.femaleVoice')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            aria-label="Voice Speed"
            className="bg-slate-900/90 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-slate-100"
          >
            <option value={0.98}>Speed: Normal (1.0x)</option>
            <option value={1.15}>Speed: Fluent (1.2x)</option>
            <option value={1.32}>Speed: Fast (1.35x)</option>
          </select>

          <button
            type="button"
            onClick={handleTestVoice}
            className="flex items-center gap-1.5 bg-slate-900/90 hover:bg-white/10 border border-cyan-400/30 px-3 py-2 rounded-xl text-xs text-cyan-100 transition"
          >
            <Volume2 size={14} className="text-cyan-300" />
            {t(lang, 'liveChat.testVoice')}
          </button>
        </div>
      </div>

      {/* Main Live Voice Call Stage */}
      <div className="nex-glass nex-card-glow border rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5 relative overflow-hidden">
        <div className="h-[2.5px] nex-shimmer-bar absolute top-0 inset-x-0" aria-hidden="true" />
        <button
          type="button"
          onClick={handleStartOrOrbClick}
          className={`w-40 h-40 rounded-full ${orbRingStyle} flex flex-col items-center justify-center gap-2 text-white transition-all duration-300 focus:outline-none ring-4 ring-white/15`}
        >
          {status === 'thinking' ? (
            <Loader2 size={44} className="animate-spin" />
          ) : status === 'speaking' ? (
            <Volume2 size={46} />
          ) : status === 'listening' || status === 'recording_whisper' ? (
            <Mic size={46} />
          ) : (
            <Phone size={42} />
          )}
          <span className="text-xs font-semibold tracking-wide px-3">
            {!callActive
              ? t(lang, 'liveChat.startCall')
              : status === 'speaking'
              ? t(lang, 'liveChat.tapToInterrupt')
              : status === 'recording_whisper'
              ? t(lang, 'liveChat.tapToSend')
              : status === 'listening'
              ? t(lang, 'listening')
              : t(lang, 'liveChat.tapToTalk')}
          </span>
        </button>

        {/* Real DOM-mounted <audio> element bound to Universal MP3 Engine for guaranteed earphone/speaker playback */}
        <audio
          ref={audioElRef}
          controls
          playsInline
          className={`w-full max-w-md h-9 transition-opacity ${
            lastAiReply ? 'opacity-90' : 'opacity-0 h-0 pointer-events-none'
          }`}
        />

        <div className="space-y-2.5 max-w-lg w-full min-h-[48px]">
          <p className="text-sm font-semibold text-indigo-300">{statusText}</p>
          {liveCaption && (
            <p className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2">
              <span className="text-slate-500 font-medium me-1.5">{t(lang, 'script.you')}:</span>
              “{liveCaption}”
            </p>
          )}
          {lastAiReply && (
            <div className="text-sm text-slate-100 bg-indigo-950/40 border border-indigo-500/40 rounded-2xl px-4 py-3 text-start leading-relaxed space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-emerald-400">
                  {gender === 'male'
                    ? t(lang, 'voiceExtra.maleVoice')
                    : t(lang, 'voiceExtra.femaleVoice')}
                </span>
                <button
                  type="button"
                  onClick={handleReplayLast}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 text-[11px] font-semibold transition"
                >
                  <Volume2 size={13} />
                  {activeVoiceLang.startsWith('bn') ? 'শুনুন' : 'Listen'}
                </button>
              </div>
              <p>{lastAiReply}</p>
            </div>
          )}
        </div>

        {/* Call Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {callActive ? (
            <button
              type="button"
              onClick={endLiveCall}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition"
            >
              <PhoneOff size={15} />
              {t(lang, 'liveChat.endCall')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartOrOrbClick}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition"
            >
              <Phone size={15} />
              {t(lang, 'liveChat.startCall')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs text-slate-200 transition"
          >
            {muted ? <VolumeX size={15} className="text-rose-400" /> : <Volume2 size={15} />}
            {muted ? t(lang, 'liveChat.unmute') : t(lang, 'liveChat.mute')}
          </button>

          {lastAiReply && (
            <button
              type="button"
              onClick={handleReplayLast}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs text-slate-200 transition"
            >
              <Sparkles size={14} className="text-indigo-400" />
              {t(lang, 'liveChat.replay')}
            </button>
          )}

          {status === 'speaking' && (
            <button
              type="button"
              onClick={() => {
                speechCtrlRef.current?.stop?.();
                stopFreeSpeech();
                setStatus('idle');
              }}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs text-slate-200 transition"
            >
              <Square size={14} />
              {t(lang, 'stop')}
            </button>
          )}

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                endLiveCall();
                setHistory([]);
                setLastAiReply('');
              }}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs text-slate-300 transition"
            >
              <RotateCcw size={14} />
              {t(lang, 'clear')}
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoListen}
            onChange={(e) => setAutoListen(e.target.checked)}
            className="accent-emerald-500 w-4 h-4 rounded"
          />
          {t(lang, 'liveChat.handsFree')}
        </label>

        {/* Backup quick input bar */}
        <form onSubmit={handleQuickSend} className="w-full max-w-md flex items-center gap-2 pt-2">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder="যেকোনো ভাষায় বলুন বা লিখুন — অটো মেমোরিতে সেভ ও ভয়েসে উত্তর..."
            className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none"
          />
          <button
            type="submit"
            disabled={!quickInput.trim() || status === 'thinking'}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 p-2 rounded-xl text-white transition"
            aria-label="Send"
          >
            <Send size={15} />
          </button>
        </form>
      </div>

      {/* Optional Collapsible Transcript */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-slate-300 hover:bg-slate-800/60 transition"
        >
          <span className="flex items-center gap-2">
            <MessageSquare size={15} className="text-indigo-400" />
            {t(lang, 'liveChat.transcript')} ({history.length})
          </span>
          {showTranscript ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showTranscript && (
          <div className="border-t border-slate-800 p-4 space-y-2.5 max-h-72 overflow-y-auto">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">{t(lang, 'liveChat.noTranscript')}</p>
            ) : (
              history.map((turn) => (
                <div
                  key={turn.id}
                  className={`rounded-xl p-3 text-xs leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-indigo-950/35 border border-indigo-500/30 text-slate-200'
                      : 'bg-slate-950 border border-slate-800 text-slate-200'
                  }`}
                >
                  <span className="font-semibold text-[11px] text-indigo-300 block mb-1">
                    {turn.role === 'user'
                      ? t(lang, 'script.you')
                      : `${t(lang, 'script.assistant')} (${
                          gender === 'male'
                            ? t(lang, 'voiceExtra.maleVoice')
                            : t(lang, 'voiceExtra.femaleVoice')
                        })`}
                  </span>
                  {turn.content}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
