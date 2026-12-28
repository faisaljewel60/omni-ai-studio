import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  Settings as SettingsIcon,
  ChevronDown,
  ChevronUp,
  Send,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { generateCustomMedia, pollCustomMedia, sendToConnector } from '../services/apiManager';
import { enhancePromptLocally } from '../services/studioStore';
import PromptComposer from './PromptComposer';

export default function MediaStudio({
  type, // 'video' | 'music'
  lang,
  keys,
  profile,
  skills,
  connectors,
  plugins,
  prompt,
  onPromptChange,
  onOpenSettings,
  onNotify,
  onAddHistory,
}) {
  const [style, setStyle] = useState('');
  const [duration, setDuration] = useState(type === 'video' ? 5 : 30);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [result, setResult] = useState(null);
  const [pollUrl, setPollUrl] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const abortRef = useRef(null);
  const blobUrlRef = useRef('');

  const enhancerOn = Boolean(plugins?.some((p) => p.id === 'plugin-prompt-enhancer' && p.enabled));
  const activeConnector = (connectors || []).find((c) => c.enabled && c.url?.trim());

  useEffect(() => {
    abortRef.current?.abort();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
    setLoading(false);
    setPolling(false);
    setDuration(type === 'video' ? 5 : 30);
    setResult(null);
    setPollUrl('');
    setShowRaw(false);
  }, [type]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  const endpoint = type === 'video' ? keys.videoEndpoint : keys.musicEndpoint;
  const isConfigured = Boolean(keys.proxyBase?.trim() && endpoint?.trim());

  const updateResult = (res) => {
    if (blobUrlRef.current && blobUrlRef.current !== res.mediaUrl) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
    if (res.isBlob && res.mediaUrl) {
      blobUrlRef.current = res.mediaUrl;
    }
    setResult(res);
    if (res.pollUrl) setPollUrl(res.pollUrl);
  };

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const effectiveStyle = style.trim() || (type === 'video' && profile?.applyToAll ? profile.visualStyle : '');
      const res = await generateCustomMedia({
        type,
        prompt: trimmed,
        style: effectiveStyle,
        duration,
        keys,
        lang,
        signal: controller.signal,
      });
      updateResult(res);

      if (!res.mediaUrl) {
        onNotify?.('info', t(lang, 'media.jobQueued'));
      }

      onAddHistory?.({
        type,
        prompt: trimmed,
        output: res.mediaUrl || res.status || 'Queued',
        meta: effectiveStyle || `${duration}s`,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Media generation failed');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleSendConnector = async () => {
    if (!activeConnector || !result?.mediaUrl) return;
    try {
      await sendToConnector({
        connector: activeConnector,
        title: `Generated ${type === 'video' ? 'Video' : 'Music'}`,
        content: prompt,
        mediaUrl: result.isBlob ? '' : result.mediaUrl,
        keys,
        lang,
      });
      onNotify?.('success', `${activeConnector.name}: ${t(lang, 'studioBadges.sentToConnector')}`);
    } catch (err) {
      onNotify?.('error', err?.message || 'Connector error');
    }
  };

  const handleEnhance = () => {
    const enhanced = enhancePromptLocally({
      prompt,
      profile,
      skills,
      category: type,
    });
    if (enhanced) onPromptChange(enhanced);
  };

  const handlePoll = async () => {
    if (!pollUrl.trim() || polling) return;
    setPolling(true);
    try {
      const res = await pollCustomMedia({
        pollUrl: pollUrl.trim(),
        type,
        keys,
        lang,
      });
      updateResult(res);
      if (res.mediaUrl) {
        onNotify?.('success', t(lang, 'settings.testOk'));
      }
    } catch (err) {
      onNotify?.('error', err?.message || 'Polling failed');
    } finally {
      setPolling(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold">{t(lang, `tabs.${type}`)}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {t(lang, type === 'video' ? 'media.videoHint' : 'media.musicHint')}
          </p>
        </div>
      </div>

      {!isConfigured && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <AlertTriangle size={18} className="text-amber-400 shrink-0" />
            <span>{t(lang, 'media.missingConfig')}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-xl text-xs transition"
          >
            <SettingsIcon size={14} />
            {t(lang, 'openSettings')}
          </button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5">
          <label className="block text-[11px] text-slate-400 mb-1">
            {t(lang, 'media.styleLabel')}
          </label>
          <input
            type="text"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            placeholder={type === 'video' ? 'Cinematic, 4K, drone shot...' : 'Lo-fi, synthwave, acoustic...'}
            className="w-full bg-transparent text-xs text-slate-100 outline-none placeholder:text-slate-600"
          />
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5">
          <label className="block text-[11px] text-slate-400 mb-1">
            {t(lang, 'media.durationLabel')}
          </label>
          <input
            type="number"
            min="2"
            max={type === 'video' ? 60 : 240}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full bg-transparent text-xs text-slate-100 outline-none"
          />
        </div>
      </div>

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={t(lang, type === 'video' ? 'videoPlaceholder' : 'musicPlaceholder')}
        loading={loading}
        onGenerate={handleGenerate}
        onCancel={() => abortRef.current?.abort()}
        onEnhancePrompt={enhancerOn ? handleEnhance : undefined}
        openAiKey={keys.openai}
        onNotify={onNotify}
      />

      {(result || pollUrl) && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          {result?.mediaUrl && (
            <div className="space-y-3">
              {type === 'video' ? (
                <video
                  controls
                  src={result.mediaUrl}
                  className="w-full rounded-xl max-h-[480px] bg-black"
                />
              ) : (
                <audio controls src={result.mediaUrl} className="w-full" />
              )}

              <div className="flex flex-wrap justify-end gap-2">
                {activeConnector && !result.isBlob && (
                  <button
                    type="button"
                    onClick={handleSendConnector}
                    className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 px-3 py-1.5 rounded-xl text-xs transition"
                  >
                    <Send size={13} />
                    {activeConnector.name}
                  </button>
                )}
                <a
                  href={result.mediaUrl}
                  download={`omni-${type}-${Date.now()}.${type === 'video' ? 'mp4' : 'mp3'}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white transition"
                >
                  <Download size={14} />
                  {t(lang, 'download')}
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
            <input
              type="url"
              value={pollUrl}
              onChange={(e) => setPollUrl(e.target.value)}
              placeholder={t(lang, 'media.pollUrlPlaceholder')}
              className="flex-1 min-w-[200px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={handlePoll}
              disabled={polling || !pollUrl.trim()}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-200 transition"
            >
              <RefreshCw size={13} className={polling ? 'animate-spin' : ''} />
              {polling ? t(lang, 'media.polling') : t(lang, 'media.pollBtn')}
            </button>
          </div>

          {result?.raw && (
            <div>
              <button
                type="button"
                onClick={() => setShowRaw((v) => !v)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
              >
                {showRaw ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {t(lang, 'media.rawOutput')}
                {result.status ? ` (${result.status})` : ''}
              </button>
              {showRaw && (
                <pre className="mt-2 bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-300 overflow-x-auto max-h-60">
                  {JSON.stringify(result.raw, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
