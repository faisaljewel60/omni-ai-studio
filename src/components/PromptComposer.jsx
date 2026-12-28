import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Sparkles, XCircle, Trash2, Loader2, Wand2 } from 'lucide-react';
import { t, getLanguageMeta } from '../i18n/translations';
import {
  isSpeechRecognitionSupported,
  startUniversalVoiceInput,
  startWhisperRecorder,
  transcribeWithWhisper,
} from '../services/voiceInput';

export default function PromptComposer({
  lang,
  value,
  onChange,
  placeholder,
  loading,
  onGenerate,
  onCancel,
  onEnhancePrompt,
  allowEmpty = false,
  openAiKey,
  onNotify,
  rows = 4,
  counterMode = 'words',
}) {
  const [voiceMode, setVoiceMode] = useState('idle'); // idle | speech | whisper | transcribing
  const [micLang, setMicLang] = useState('auto');
  const speechRef = useRef(null);
  const recorderRef = useRef(null);
  const baseTextRef = useRef('');

  const resolveMicAsrLang = () => {
    if (micLang !== 'auto') return micLang;
    const meta = getLanguageMeta(lang);
    if (meta.code === 'hi-IN' || meta.code === 'ar-AE' || meta.code.startsWith('bn')) {
      return meta.speechLang;
    }
    return 'bn-BD';
  };

  useEffect(() => {
    return () => {
      speechRef.current?.abort?.();
      recorderRef.current?.stop?.();
    };
  }, []);

  const appendText = (base, spoken) => {
    if (!spoken) return base;
    if (!base.trim()) return spoken;
    return `${base.trimEnd()} ${spoken}`;
  };

  const stopActiveVoice = () => {
    if (voiceMode === 'speech') {
      speechRef.current?.stop?.();
      speechRef.current = null;
      setVoiceMode('idle');
    } else if (voiceMode === 'whisper') {
      recorderRef.current?.stop?.();
      recorderRef.current = null;
    }
  };

  const startWhisperFlow = async () => {
    if (!openAiKey?.trim()) {
      onNotify?.('error', t(lang, 'errors.speechUnsupported'));
      return;
    }
    baseTextRef.current = value;
    setVoiceMode('whisper');
    const recorder = await startWhisperRecorder({
      onBlobReady: async (blob) => {
        setVoiceMode('transcribing');
        try {
          const hint = micLang === 'auto' ? '' : micLang;
          const text = await transcribeWithWhisper(blob, openAiKey, hint);
          if (text) {
            onChange(appendText(baseTextRef.current, text));
          }
        } catch (err) {
          onNotify?.('error', err?.message || 'Whisper Error');
        } finally {
          setVoiceMode('idle');
        }
      },
      onError: () => {
        onNotify?.('error', t(lang, 'errors.micPermission'));
        setVoiceMode('idle');
      },
    });
    if (!recorder) {
      setVoiceMode('idle');
    } else {
      recorderRef.current = recorder;
    }
  };

  const handleVoiceToggle = async () => {
    if (voiceMode === 'transcribing') return;
    if (voiceMode !== 'idle') {
      stopActiveVoice();
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      await startWhisperFlow();
      return;
    }

    baseTextRef.current = value;
    setVoiceMode('speech');

    const recognition = startUniversalVoiceInput({
      lang: resolveMicAsrLang(),
      onResult: ({ text }) => {
        if (text) {
          onChange(appendText(baseTextRef.current, text));
        }
      },
      onError: (errCode) => {
        speechRef.current = null;
        if (errCode === 'unsupported' || errCode === 'service-not-allowed') {
          setVoiceMode('idle');
          startWhisperFlow();
          return;
        }
        if (errCode === 'not-allowed' || errCode === 'audio-capture') {
          onNotify?.('error', t(lang, 'errors.micPermission'));
        } else if (errCode !== 'aborted' && errCode !== 'no-speech') {
          onNotify?.('error', `${t(lang, 'voiceInput')}: ${errCode}`);
        }
        setVoiceMode('idle');
      },
      onEnd: (finalText) => {
        if (finalText) {
          onChange(appendText(baseTextRef.current, finalText));
        }
        speechRef.current = null;
        setVoiceMode((prev) => (prev === 'speech' ? 'idle' : prev));
      },
    });

    if (!recognition) {
      setVoiceMode('idle');
    } else {
      speechRef.current = recognition;
    }
  };

  const canGenerate = !loading && (allowEmpty || Boolean(value.trim()));

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canGenerate) {
      e.preventDefault();
      onGenerate();
    }
  };

  const count =
    counterMode === 'chars'
      ? value.length
      : value.trim()
      ? value.trim().split(/\s+/).length
      : 0;
  const countLabel =
    counterMode === 'chars' ? t(lang, 'voice.characters') : t(lang, 'script.words');

  const isRecording = voiceMode === 'speech' || voiceMode === 'whisper';
  const voiceLabel =
    voiceMode === 'speech'
      ? t(lang, 'listening')
      : voiceMode === 'whisper'
      ? t(lang, 'recordingWhisper')
      : voiceMode === 'transcribing'
      ? t(lang, 'transcribing')
      : t(lang, 'voiceInput');

  return (
    <div className="nex-glass border border-cyan-400/25 focus-within:border-cyan-400/70 rounded-2xl p-4 space-y-3 transition shadow-lg shadow-blue-950/30">
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder || t(lang, 'promptPlaceholder')}
        className="w-full bg-transparent outline-none resize-y text-sm leading-relaxed text-slate-100 placeholder:text-slate-400/80"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleVoiceToggle}
            disabled={voiceMode === 'transcribing'}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
              isRecording
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-slate-900/90 border border-cyan-400/30 text-cyan-100 hover:bg-cyan-500/20 disabled:opacity-60'
            }`}
          >
            {voiceMode === 'transcribing' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isRecording ? (
              <Square size={14} />
            ) : (
              <Mic size={14} className="text-cyan-300" />
            )}
            {voiceLabel}
          </button>

          <select
            value={micLang}
            onChange={(e) => setMicLang(e.target.value)}
            aria-label="Mic Language"
            className="bg-slate-900/90 border border-purple-400/30 rounded-xl px-2 py-2 text-[11px] text-slate-200"
          >
            <option value="auto">🌐 Auto</option>
            <option value="bn-BD">বাংলা (BD)</option>
            <option value="bn-IN">বাংলা (IN)</option>
            <option value="en-US">EN</option>
            <option value="hi-IN">हिन्दी</option>
            <option value="ar-AE">العربية</option>
          </select>

          {onEnhancePrompt && value.trim() && !loading && (
            <button
              type="button"
              onClick={onEnhancePrompt}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/35 text-purple-200 transition"
              title={t(lang, 'studioBadges.enhancePrompt')}
            >
              <Wand2 size={13} />
              <span className="hidden sm:inline">{t(lang, 'studioBadges.enhancePrompt')}</span>
            </button>
          )}

          {value && !loading && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-200 hover:bg-white/5 transition"
              title={t(lang, 'clear')}
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">{t(lang, 'clear')}</span>
            </button>
          )}

          <span className="text-[11px] text-slate-400 px-1">
            {count} {countLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {loading && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="bg-slate-800 hover:bg-rose-600/90 text-slate-200 hover:text-white px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition"
            >
              <XCircle size={15} />
              {t(lang, 'cancel')}
            </button>
          )}

          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate}
            className="nex-gradient-btn disabled:opacity-45 disabled:cursor-not-allowed px-5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {loading ? t(lang, 'generating') : t(lang, 'generate')}
          </button>
        </div>
      </div>
    </div>
  );
}
