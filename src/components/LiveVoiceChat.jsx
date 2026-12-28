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
  ExternalLink,
  Settings as SettingsIcon,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Square,
  Loader2,
} from 'lucide-react';
import { t, getLanguageMeta } from '../i18n/translations';
import { generateScript, SCRIPT_MODELS } from '../services/apiManager';
import {
  isSpeechRecognitionSupported,
  startUniversalVoiceInput,
  startWhisperRecorder,
  transcribeWithWhisper,
} from '../services/voiceInput';
import {
  loadVoicesAsync,
  speakFreeText,
  stopFreeSpeech,
} from '../services/freeVoiceEngine';
import { buildPersonalizationContext } from '../services/studioStore';

const LIVE_LANG_OPTIONS = [
  { code: 'bn-BD', label: 'বাংলা (বাংলাদেশ)' },
  { code: 'bn-IN', label: 'বাংলা (ভারত)' },
  { code: 'en-US', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'ar-AE', label: 'العربية (Arabic)' },
];

const LIVE_VOICE_SYSTEM_PROMPT = `You are in a LIVE real-time voice conversation with the user.
Rules for spoken replies:
1. Reply naturally in the exact language the user spoke (if Bengali, respond in warm, clear, everyday Bangladeshi/Bengali).
2. Listen closely to the user's problem or question, clearly explain what the issue is, and give practical, step-by-step solutions like a helpful human expert speaking face-to-face.
3. Keep answers concise, smooth, and pleasant to listen to (typically 2 to 5 clear sentences unless the user asks for deep detail).
4. NEVER use markdown formatting, asterisks, bullet symbols, hash headings, or URLs—write pure natural spoken prose only.`;

export default function LiveVoiceChat({
  lang,
  keys,
  profile,
  skills,
  onOpenSettings,
  onNotify,
}) {
  const [gender, setGender] = useState('female'); // ONLY 2 voices: 'male' | 'female'
  const [speechLang, setSpeechLang] = useState(() => {
    const meta = getLanguageMeta(lang);
    return meta.speechLang || 'bn-BD';
  });
  const [provider, setProvider] = useState(() => {
    if (keys.gemini) return 'gemini';
    if (keys.openai) return 'openai';
    if (keys.anthropic) return 'claude';
    return 'gemini';
  });
  const [autoListen, setAutoListen] = useState(true);
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Live session state: idle | listening | recording_whisper | thinking | speaking
  const [callActive, setCallActive] = useState(false);
  const [status, setStatus] = useState('idle');
  const [liveCaption, setLiveCaption] = useState('');
  const [lastAiReply, setLastAiReply] = useState('');
  const [history, setHistory] = useState([]);

  const callActiveRef = useRef(false);
  const autoListenRef = useRef(true);
  const mutedRef = useRef(false);
  const genderRef = useRef(gender);
  const speechLangRef = useRef(speechLang);
  const providerRef = useRef(provider);
  const historyRef = useRef([]);

  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const speechCtrlRef = useRef(null);
  const abortRef = useRef(null);
  const heardTextRef = useRef('');

  useEffect(() => {
    loadVoicesAsync();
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
    speechLangRef.current = speechLang;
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
      recognitionRef.current?.stop?.();
      recorderRef.current?.stop?.();
      speechCtrlRef.current?.stop?.();
      abortRef.current?.abort();
      stopFreeSpeech();
    };
  }, []);

  const hasAiKey = Boolean(
    (provider === 'gemini' && keys.gemini?.trim()) ||
      (provider === 'openai' && keys.openai?.trim()) ||
      (provider === 'claude' && keys.anthropic?.trim())
  );

  const stopAllActiveIO = () => {
    recognitionRef.current?.stop?.();
    recognitionRef.current = null;
    recorderRef.current?.stop?.();
    recorderRef.current = null;
    speechCtrlRef.current?.stop?.();
    speechCtrlRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    stopFreeSpeech();
  };

  const endLiveCall = () => {
    callActiveRef.current = false;
    setCallActive(false);
    stopAllActiveIO();
    setStatus('idle');
    setLiveCaption('');
  };

  const speakResponse = (replyText) => {
    setLastAiReply(replyText);

    if (mutedRef.current) {
      if (callActiveRef.current && autoListenRef.current) {
        startListeningTurn();
      } else {
        setStatus('idle');
      }
      return;
    }

    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: replyText,
      lang: speechLangRef.current,
      gender: genderRef.current,
      rate: 1.0,
      pitch: 1.0,
      onEnd: () => {
        speechCtrlRef.current = null;
        if (callActiveRef.current && autoListenRef.current) {
          startListeningTurn();
        } else {
          setStatus('idle');
        }
      },
      onError: () => {
        speechCtrlRef.current = null;
        if (callActiveRef.current && autoListenRef.current) {
          startListeningTurn();
        } else {
          setStatus('idle');
        }
      },
    });
  };

  const sendSpokenTextToAi = async (spokenText) => {
    const cleaned = (spokenText || '').trim();
    if (!cleaned) {
      if (callActiveRef.current && autoListenRef.current) {
        startListeningTurn();
      } else {
        setStatus('idle');
      }
      return;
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
      const extraSystemContext = [LIVE_VOICE_SYSTEM_PROMPT, personalCtx]
        .filter(Boolean)
        .join('\n\n');

      const activeProvider = providerRef.current;
      const model = SCRIPT_MODELS[activeProvider]?.[0]?.id;

      const reply = await generateScript({
        provider: activeProvider,
        model,
        messages: nextHistory,
        tone: 'default',
        extraSystemContext,
        keys,
        lang,
        signal: controller.signal,
      });

      if (!callActiveRef.current) return;

      const aiTurn = { id: `a-${Date.now()}`, role: 'assistant', content: reply };
      const updated = [...nextHistory, aiTurn];
      setHistory(updated);
      historyRef.current = updated;

      speakResponse(reply);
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
      onNotify?.('error', t(lang, 'errors.speechUnsupported'));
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
          const text = await transcribeWithWhisper(blob, keys.openai, speechLangRef.current);
          await sendSpokenTextToAi(text);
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

  const startListeningTurn = () => {
    if (!callActiveRef.current) return;
    speechCtrlRef.current?.stop?.();
    stopFreeSpeech();

    if (!isSpeechRecognitionSupported()) {
      startWhisperTurn();
      return;
    }

    heardTextRef.current = '';
    setLiveCaption('');
    setStatus('listening');

    const rec = startUniversalVoiceInput({
      lang: speechLangRef.current,
      onResult: ({ text }) => {
        heardTextRef.current = text;
        setLiveCaption(text);
      },
      onError: (errCode) => {
        recognitionRef.current = null;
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
        if (errCode === 'unsupported' || errCode === 'service-not-allowed') {
          startWhisperTurn();
          return;
        }
        onNotify?.('error', `${t(lang, 'voiceInput')}: ${errCode}`);
        endLiveCall();
      },
      onEnd: () => {
        recognitionRef.current = null;
        if (!callActiveRef.current) return;
        const captured = heardTextRef.current.trim();
        if (captured) {
          heardTextRef.current = '';
          sendSpokenTextToAi(captured);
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
    if (!hasAiKey) {
      onNotify?.('error', t(lang, 'liveChat.needAiKey'));
      return;
    }

    if (!callActive) {
      callActiveRef.current = true;
      setCallActive(true);
      startListeningTurn();
      return;
    }

    // If Whisper recording is active, tapping the orb stops recording & sends
    if (status === 'recording_whisper') {
      recorderRef.current?.stop?.();
      recorderRef.current = null;
      return;
    }

    // If AI is currently speaking, tapping orb interrupts AI and listens immediately (barge-in)
    if (status === 'speaking' || status === 'idle') {
      startListeningTurn();
      return;
    }

    // If listening, stop current listening to process captured speech immediately
    if (status === 'listening') {
      recognitionRef.current?.stop?.();
    }
  };

  const handleTestVoice = () => {
    stopFreeSpeech();
    const sample = speechLang.startsWith('bn')
      ? gender === 'male'
        ? 'হ্যালো! আমি আপনার পুরুষ এআই ভয়েস অ্যাসিস্ট্যান্ট। আপনার যেকোনো সমস্যা বলুন, আমি সরাসরি কথা বলে সমাধান দেবো।'
        : 'হ্যালো! আমি আপনার নারী এআই ভয়েস অ্যাসিস্ট্যান্ট। আপনার যেকোনো প্রশ্ন বা সমস্যা বলুন, আমি সাথে সাথে উত্তর দেবো।'
      : gender === 'male'
      ? 'Hello! I am your male live AI voice assistant. Ask me anything and I will answer you directly.'
      : 'Hello! I am your female live AI voice assistant. Tell me your problem and I will help you solve it.';

    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: sample,
      lang: speechLang,
      gender,
      onEnd: () => setStatus('idle'),
      onError: () => setStatus('idle'),
    });
  };

  const handleReplayLast = () => {
    if (!lastAiReply) return;
    stopFreeSpeech();
    setStatus('speaking');
    speechCtrlRef.current = speakFreeText({
      text: lastAiReply,
      lang: speechLang,
      gender,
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
      ? 'from-emerald-500 to-teal-400 shadow-emerald-500/40 scale-105 animate-pulse'
      : status === 'thinking'
      ? 'from-violet-500 to-fuchsia-500 shadow-violet-500/40 animate-pulse'
      : status === 'speaking'
      ? 'from-indigo-500 to-sky-400 shadow-indigo-500/50 scale-105 animate-pulse'
      : 'from-slate-800 to-slate-700 shadow-indigo-950/40 hover:from-indigo-600 hover:to-violet-600';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Phone className="text-emerald-400" size={22} />
            {t(lang, 'liveChat.title')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'liveChat.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs"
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
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs"
          >
            <option value="gemini">Gemini (Free Tier)</option>
            <option value="openai">OpenAI ChatGPT</option>
            <option value="claude">Anthropic Claude</option>
          </select>
        </div>
      </div>

      {/* Free Gemini Key Setup Guide if missing */}
      {!hasAiKey && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 text-xs text-amber-200 max-w-xl">
            <p className="font-semibold">{t(lang, 'liveChat.freeKeyTitle')}</p>
            <p className="text-amber-200/80 leading-relaxed">{t(lang, 'liveChat.freeKeyDesc')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs text-slate-100 transition"
            >
              Google AI Studio (Free)
              <ExternalLink size={12} />
            </a>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-xl text-xs transition"
            >
              <SettingsIcon size={14} />
              {t(lang, 'openSettings')}
            </button>
          </div>
        </div>
      )}

      {/* 2-Voice Selector: ONLY Male & Female */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 me-1">{t(lang, 'liveChat.chooseVoice')}:</span>
          <button
            type="button"
            onClick={() => setGender('male')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              gender === 'male'
                ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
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
                ? 'bg-fuchsia-600/25 border-fuchsia-500 text-fuchsia-200'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <User size={14} />
            {t(lang, 'voiceExtra.femaleVoice')}
          </button>
        </div>

        <button
          type="button"
          onClick={handleTestVoice}
          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-xl text-xs text-slate-200 transition"
        >
          <Volume2 size={14} className="text-emerald-400" />
          {t(lang, 'liveChat.testVoice')}
        </button>
      </div>

      {/* Main Live Voice Call Stage */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-6">
        <button
          type="button"
          onClick={handleStartOrOrbClick}
          className={`w-40 h-40 rounded-full bg-gradient-to-br ${orbRingStyle} shadow-2xl flex flex-col items-center justify-center gap-2 text-white transition-all duration-300 focus:outline-none ring-4 ring-white/10`}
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

        <div className="space-y-2 max-w-lg min-h-[52px]">
          <p className="text-sm font-semibold text-indigo-300">{statusText}</p>
          {liveCaption && (
            <p className="text-xs text-slate-300 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2">
              “{liveCaption}”
            </p>
          )}
        </div>

        {/* Call Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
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

        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            checked={autoListen}
            onChange={(e) => setAutoListen(e.target.checked)}
            className="accent-emerald-500 w-4 h-4 rounded"
          />
          {t(lang, 'liveChat.handsFree')}
        </label>
      </div>

      {/* Optional Collapsible Transcript (Voice-first by default) */}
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
