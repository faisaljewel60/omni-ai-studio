import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Volume2,
  Play,
  Pause,
  Square,
  Sparkles,
  User,
  Loader2,
  Sliders,
} from 'lucide-react';
import { t, getLanguageMeta } from '../i18n/translations';
import { ELEVENLABS_VOICES, generateVoiceover } from '../services/apiManager';
import {
  loadVoicesAsync,
  speakFreeText,
  stopFreeSpeech,
  pauseFreeSpeech,
  resumeFreeSpeech,
  unlockSpeechSynthesis,
  generateFreeMp3ViaProxy,
} from '../services/freeVoiceEngine';
import { learnFromInteraction, getSmartSuggestions } from '../services/memoryEngine';
import PromptComposer from './PromptComposer';

const VOICE_LANG_OPTIONS = [
  { code: 'bn-BD', label: 'বাংলা (বাংলাদেশ)' },
  { code: 'bn-IN', label: 'বাংলা (ভারত)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'ar-AE', label: 'العربية (Arabic)' },
];

export default function VoiceStudio({
  lang,
  keys,
  prompt,
  onPromptChange,
  onOpenSettings,
  onNotify,
  onAddHistory,
}) {
  const [engine, setEngine] = useState('free'); // 'free' | 'elevenlabs'
  const [voiceLang, setVoiceLang] = useState('bn-BD');
  const [gender, setGender] = useState('female'); // 'male' | 'female'
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [deviceVoices, setDeviceVoices] = useState([]);
  const [customVoiceURI, setCustomVoiceURI] = useState('');
  const [suggestions, setSuggestions] = useState(() => getSmartSuggestions('voice', lang));

  // Free playback state
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeChunk, setActiveChunk] = useState(null); // { index, total, text }
  const speechCtrlRef = useRef(null);

  // Free MP3 export state
  const [mp3Loading, setMp3Loading] = useState(false);
  const [mp3Progress, setMp3Progress] = useState(null);

  // ElevenLabs Pro state
  const [voiceId, setVoiceId] = useState(keys.elevenVoiceId || ELEVENLABS_VOICES[0].id);
  const [modelId, setModelId] = useState('eleven_multilingual_v2');
  const [stability, setStability] = useState(0.5);

  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const audioUrlRef = useRef('');

  useEffect(() => {
    setSuggestions(getSmartSuggestions('voice', lang));
  }, [lang]);

  useEffect(() => {
    let mounted = true;
    loadVoicesAsync().then((list) => {
      if (mounted) setDeviceVoices(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (keys.elevenVoiceId) {
      setVoiceId(keys.elevenVoiceId);
    }
  }, [keys.elevenVoiceId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      speechCtrlRef.current?.stop?.();
      stopFreeSpeech();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const langPrefix = voiceLang.split('-')[0].toLowerCase();
  const matchingDeviceVoices = deviceVoices.filter((v) =>
    (v.lang || '').toLowerCase().startsWith(langPrefix)
  );

  const setNewAudioUrl = (url) => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    audioUrlRef.current = url;
    setAudioUrl(url);
  };

  const handleStopFree = ({ preserveUnlock = false } = {}) => {
    speechCtrlRef.current?.stop?.();
    speechCtrlRef.current = null;
    stopFreeSpeech({ preserveUnlock });
    setSpeaking(false);
    setPaused(false);
    setActiveChunk(null);
  };

  const handlePlayFree = () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;

    unlockSpeechSynthesis();
    handleStopFree({ preserveUnlock: true });
    setSpeaking(true);
    setPaused(false);
    learnFromInteraction({ userText: trimmed, aiReply: '' });
    setSuggestions(getSmartSuggestions('voice', lang));

    speechCtrlRef.current = speakFreeText({
      text: trimmed,
      lang: voiceLang,
      gender,
      voiceURI: customVoiceURI,
      rate,
      pitch,
      onChunkChange: (info) => setActiveChunk(info),
      onEnd: () => {
        setSpeaking(false);
        setPaused(false);
        setActiveChunk(null);
        onAddHistory?.({
          type: 'voice',
          prompt: trimmed,
          output: `Free ${gender} (${voiceLang})`,
          meta: `Free Voice · ${gender}`,
        });
      },
      onError: (msg) => {
        setSpeaking(false);
        setPaused(false);
        setActiveChunk(null);
        onNotify?.('error', String(msg));
      },
    });
  };

  const handlePauseResume = () => {
    if (!speaking) return;
    if (paused) {
      resumeFreeSpeech();
      setPaused(false);
    } else {
      pauseFreeSpeech();
      setPaused(true);
    }
  };

  const handleFreeMp3Export = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || mp3Loading) return;
    if (!keys.proxyBase?.trim()) {
      onNotify?.('info', t(lang, 'voiceExtra.mp3ProxyNeeded'));
      return;
    }

    setMp3Loading(true);
    setMp3Progress(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { url } = await generateFreeMp3ViaProxy({
        text: trimmed,
        lang: voiceLang,
        keys,
        signal: controller.signal,
        onProgress: (p) => setMp3Progress(p),
      });
      setNewAudioUrl(url);
      onNotify?.('success', t(lang, 'voice.ready'));
      onAddHistory?.({
        type: 'voice',
        prompt: trimmed,
        output: 'Free MP3 Ready',
        meta: `Free MP3 · ${voiceLang}`,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Free MP3 generation failed');
      }
    } finally {
      abortRef.current = null;
      setMp3Loading(false);
      setMp3Progress(null);
    }
  };

  const handleGenerateElevenLabs = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { url } = await generateVoiceover({
        text: trimmed,
        keys,
        voiceId,
        modelId,
        stability,
        lang,
        signal: controller.signal,
      });
      setNewAudioUrl(url);
      onAddHistory?.({
        type: 'voice',
        prompt: trimmed,
        output: t(lang, 'voice.ready'),
        meta: modelId,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Voiceover generation failed');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t(lang, 'tabs.voice')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {engine === 'free' ? t(lang, 'voiceExtra.freeSubtitle') : t(lang, 'voiceExtra.proSubtitle')}
          </p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setEngine('free')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              engine === 'free' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={13} />
            {t(lang, 'voiceExtra.freeTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              handleStopFree();
              setEngine('elevenlabs');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              engine === 'elevenlabs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t(lang, 'voiceExtra.elevenTab')}
          </button>
        </div>
      </div>

      {engine === 'free' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 2 Simple Voice Buttons: Male & Female */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setGender('male');
                  setCustomVoiceURI('');
                }}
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
                onClick={() => {
                  setGender('female');
                  setCustomVoiceURI('');
                }}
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

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={voiceLang}
                onChange={(e) => {
                  setVoiceLang(e.target.value);
                  setCustomVoiceURI('');
                }}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs"
              >
                {VOICE_LANG_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {matchingDeviceVoices.length > 0 && (
                <select
                  value={customVoiceURI}
                  onChange={(e) => setCustomVoiceURI(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs max-w-[190px]"
                  title={t(lang, 'voiceExtra.deviceVoice')}
                >
                  <option value="">{t(lang, 'voiceExtra.autoVoice')}</option>
                  {matchingDeviceVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Speed & Pitch sliders */}
          <div className="grid sm:grid-cols-2 gap-4 pt-1 text-xs">
            <label className="flex items-center gap-3">
              <Sliders size={13} className="text-slate-400 shrink-0" />
              <span className="text-slate-400 whitespace-nowrap">
                {t(lang, 'voiceExtra.speed')}: <strong className="text-slate-200">{rate}x</strong>
              </span>
              <input
                type="range"
                min="0.7"
                max="1.4"
                step="0.05"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </label>

            <label className="flex items-center gap-3">
              <span className="text-slate-400 whitespace-nowrap">
                {t(lang, 'voiceExtra.pitch')}: <strong className="text-slate-200">{pitch}</strong>
              </span>
              <input
                type="range"
                min="0.7"
                max="1.3"
                step="0.05"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ELEVENLABS_VOICES.some((v) => v.id === voiceId) ? voiceId : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setVoiceId(e.target.value);
              }}
              aria-label={t(lang, 'voice.preset')}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
            >
              {ELEVENLABS_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
              {!ELEVENLABS_VOICES.some((v) => v.id === voiceId) && (
                <option value="custom">Custom ({voiceId.slice(0, 8)}...)</option>
              )}
            </select>

            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              aria-label={t(lang, 'voice.model')}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="eleven_multilingual_v2">Multilingual v2</option>
              <option value="eleven_flash_v2_5">Flash v2.5 (Fast)</option>
            </select>
          </div>

          <label className="flex items-center gap-3 text-xs">
            <span className="text-slate-400 whitespace-nowrap">
              {t(lang, 'voice.stability')}: <strong className="text-slate-200">{stability}</strong>
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={stability}
              onChange={(e) => setStability(Number(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </label>
        </div>
      )}

      {suggestions.length > 0 && !prompt.trim() && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="flex items-center gap-1 text-emerald-300 font-medium me-1">
            <Sparkles size={12} />
            {lang.startsWith('bn') ? 'স্মার্ট ভয়েস আইডিয়া:' : 'Smart Voice Ideas:'}
          </span>
          {suggestions.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPromptChange(item)}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-emerald-600/20 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-200 transition"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={t(lang, 'voicePlaceholder')}
        loading={engine === 'free' ? speaking : loading}
        onGenerate={engine === 'free' ? handlePlayFree : handleGenerateElevenLabs}
        onCancel={engine === 'free' ? () => handleStopFree() : () => abortRef.current?.abort()}
        openAiKey={keys.openai}
        onNotify={onNotify}
        rows={5}
        counterMode="chars"
      />

      {/* Free playback controls + Free MP3 Download */}
      {engine === 'free' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePlayFree}
                disabled={!prompt.trim()}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 rounded-xl text-xs font-semibold text-white transition"
              >
                <Play size={14} />
                {t(lang, 'voiceExtra.playFree')}
              </button>

              {speaking && (
                <>
                  <button
                    type="button"
                    onClick={handlePauseResume}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 transition"
                  >
                    {paused ? <Play size={14} /> : <Pause size={14} />}
                    {paused ? t(lang, 'voiceExtra.resume') : t(lang, 'voiceExtra.pause')}
                  </button>
                  <button
                    type="button"
                    onClick={handleStopFree}
                    className="flex items-center gap-1.5 bg-rose-600/25 hover:bg-rose-600/40 text-rose-300 px-3.5 py-2 rounded-xl text-xs font-medium transition"
                  >
                    <Square size={14} />
                    {t(lang, 'stop')}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleFreeMp3Export}
              disabled={!prompt.trim() || mp3Loading}
              className="flex items-center gap-1.5 bg-indigo-600/25 hover:bg-indigo-600/40 disabled:opacity-50 border border-indigo-500/40 text-indigo-200 px-3.5 py-2 rounded-xl text-xs font-medium transition"
            >
              {mp3Loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {mp3Loading && mp3Progress
                ? `${mp3Progress.current}/${mp3Progress.total}...`
                : t(lang, 'voiceExtra.exportFreeMp3')}
            </button>
          </div>

          {activeChunk && (
            <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Volume2 size={13} className="animate-pulse" />
                  {t(lang, 'voiceExtra.speakingNow')}
                </span>
                <span>
                  {activeChunk.index + 1} / {activeChunk.total}
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{activeChunk.text}</p>
            </div>
          )}

          {!keys.proxyBase?.trim() && (
            <p className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
              <span>{t(lang, 'voiceExtra.freeTip')}</span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-indigo-400 hover:text-indigo-300 underline"
              >
                {t(lang, 'openSettings')}
              </button>
            </p>
          )}
        </div>
      )}

      {audioUrl && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <Volume2 size={16} />
              <span>{t(lang, 'voice.ready')}</span>
            </div>
            <a
              href={audioUrl}
              download={`omni-voiceover-${Date.now()}.mp3`}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white transition"
            >
              <Download size={14} />
              {t(lang, 'download')} MP3
            </a>
          </div>
          <audio controls src={audioUrl} className="w-full" />
        </div>
      )}
    </div>
  );
}
