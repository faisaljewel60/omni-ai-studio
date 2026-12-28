import React, { useState, useRef, useEffect } from 'react';
import { Download, Volume2 } from 'lucide-react';
import { t } from '../i18n/translations';
import { ELEVENLABS_VOICES, generateVoiceover } from '../services/apiManager';
import PromptComposer from './PromptComposer';

export default function VoiceStudio({
  lang,
  keys,
  prompt,
  onPromptChange,
  onNotify,
  onAddHistory,
}) {
  const [voiceId, setVoiceId] = useState(keys.elevenVoiceId || ELEVENLABS_VOICES[0].id);
  const [modelId, setModelId] = useState('eleven_multilingual_v2');
  const [stability, setStability] = useState(0.5);
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const audioUrlRef = useRef('');

  useEffect(() => {
    if (keys.elevenVoiceId) {
      setVoiceId(keys.elevenVoiceId);
    }
  }, [keys.elevenVoiceId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const handleGenerate = async () => {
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

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      audioUrlRef.current = url;
      setAudioUrl(url);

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
        <h2 className="text-2xl font-bold">{t(lang, 'tabs.voice')}</h2>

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
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <label className="flex items-center gap-3 flex-1 min-w-[200px]">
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

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={t(lang, 'voicePlaceholder')}
        loading={loading}
        onGenerate={handleGenerate}
        onCancel={() => abortRef.current?.abort()}
        openAiKey={keys.openai}
        onNotify={onNotify}
        rows={5}
        counterMode="chars"
      />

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
