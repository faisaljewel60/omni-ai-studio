import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  Settings as SettingsIcon,
  ChevronDown,
  ChevronUp,
  Send,
  Sparkles,
  Upload,
  X,
  Film,
  Music as MusicIcon,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  DEFAULT_KEYS,
  generateCustomMedia,
  pollCustomMedia,
  sendToConnector,
  sanitizeExternalUrl,
} from '../services/apiManager';
import {
  FREE_MUSIC_PRESETS,
  generateFreeMusicWav,
  renderFreeReelVideo,
} from '../services/freeMediaEngine';
import { enhancePromptLocally } from '../services/studioStore';
import { triggerDownload } from '../utils/download';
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
  const isBn = lang.startsWith('bn');
  const [engineMode, setEngineMode] = useState('free'); // 'free' (Default) | 'pro'
  const [style, setStyle] = useState('');
  const [duration, setDuration] = useState(type === 'video' ? 4 : 15);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [result, setResult] = useState(null);
  const [pollUrl, setPollUrl] = useState('');
  const [showRaw, setShowRaw] = useState(false);

  // Free Video Reel Editor state
  const [slides, setSlides] = useState([]);
  const [reelRatio, setReelRatio] = useState('9:16');
  const [reelSubtitle, setReelSubtitle] = useState(profile?.displayName || 'Omni AI Studio');
  const [renderPct, setRenderPct] = useState(0);

  // Free Music Synth state
  const [musicPreset, setMusicPreset] = useState('lofi');

  const abortRef = useRef(null);
  const blobUrlRef = useRef('');

  const enhancerOn = Boolean(plugins?.some((p) => p.id === 'plugin-prompt-enhancer' && p.enabled));
  const activeConnector = (connectors || []).find((c) => c.enabled && c.url?.trim());
  const capcutHref = sanitizeExternalUrl(keys.capcutLink, DEFAULT_KEYS.capcutLink);

  useEffect(() => {
    abortRef.current?.abort();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
    setLoading(false);
    setPolling(false);
    setDuration(type === 'video' ? 4 : 15);
    setResult(null);
    setPollUrl('');
    setShowRaw(false);
    setRenderPct(0);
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

  const handleAddSlides = (fileList) => {
    const files = Array.from(fileList || []).slice(0, 8);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setSlides((prev) => [
          ...prev.slice(0, 9),
          { id: `sl-${Date.now()}-${Math.random()}`, src: String(reader.result || ''), caption: '' },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleGenerateFree = async () => {
    if (loading) return;
    setLoading(true);
    setRenderPct(0);

    try {
      if (type === 'video') {
        const res = await renderFreeReelVideo({
          slides,
          title: prompt.trim() || (isBn ? 'নতুন ভিডিও রিল' : 'New AI Video Reel'),
          subtitle: reelSubtitle,
          aspectRatio: reelRatio,
          secondsPerSlide: duration,
          onProgress: (p) => setRenderPct(p),
        });
        updateResult({
          mediaUrl: res.url,
          isBlob: true,
          ext: res.ext,
          status: `Free Video Ready (${res.duration}s)`,
        });
        onNotify?.(
          'success',
          isBn ? 'ফ্রি ভিডিও রিল তৈরি হয়ে গেছে!' : 'Free video reel rendered!'
        );
        onAddHistory?.({
          type: 'video',
          prompt: prompt.trim() || 'Free Photo Reel',
          output: `Free Video (${reelRatio})`,
          meta: `${slides.length || 1} slide(s) · ${res.duration}s`,
        });
      } else {
        const res = await generateFreeMusicWav({
          presetId: musicPreset,
          durationSec: duration,
          prompt: prompt.trim(),
        });
        updateResult({
          mediaUrl: res.url,
          isBlob: true,
          ext: 'wav',
          status: `Free Music Ready (${res.duration}s)`,
        });
        onNotify?.(
          'success',
          isBn ? 'ফ্রি ব্যাকগ্রাউন্ড মিউজিক তৈরি হয়ে গেছে!' : 'Free background music generated!'
        );
        onAddHistory?.({
          type: 'music',
          prompt: prompt.trim() || res.presetLabel,
          output: 'Free WAV Track',
          meta: `${res.presetLabel} · ${res.duration}s`,
        });
      }
    } catch (err) {
      onNotify?.('error', err?.message || 'Free media generation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePro = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const effectiveStyle =
        style.trim() || (type === 'video' && profile?.applyToAll ? profile.visualStyle : '');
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

  const handleDownloadOutput = () => {
    if (!result?.mediaUrl) return;
    const ext = result.ext || (type === 'video' ? 'webm' : 'wav');
    triggerDownload(result.mediaUrl, `omni-${type}-${Date.now()}.${ext}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            {type === 'video' ? (
              <Film className="text-rose-400" size={22} />
            ) : (
              <MusicIcon className="text-violet-400" size={22} />
            )}
            {t(lang, `tabs.${type}`)}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {engineMode === 'free'
              ? type === 'video'
                ? isBn
                  ? 'কোনো API ছাড়াই ছবি ও টাইটেল দিয়ে ফ্রি ভিডিও/রিলস বানান (অথবা Pro API ব্যবহার করুন)'
                  : '100% Free Built-In Photo/Text Video Reel Creator (Zero API Key) or switch to Pro API'
                : isBn
                ? 'কোনো API ছাড়াই ফ্রি ব্যাকগ্রাউন্ড মিউজিক/বিট (.WAV) তৈরি করুন'
                : '100% Free Built-In Background Music & Beat Generator (.WAV) or switch to Pro API'
              : t(lang, type === 'video' ? 'media.videoHint' : 'media.musicHint')}
          </p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setEngineMode('free')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              engineMode === 'free'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={13} />
            {isBn ? 'ফ্রি স্টুডিও (No Key)' : 'Free Studio (No Key)'}
          </button>
          <button
            type="button"
            onClick={() => setEngineMode('pro')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              engineMode === 'pro'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isBn ? 'Pro Video/Music API' : 'Pro Custom API'}
          </button>
        </div>
      </div>

      {engineMode === 'free' ? (
        type === 'video' ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={reelRatio}
                  onChange={(e) => setReelRatio(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2"
                >
                  <option value="9:16">Reels / Shorts (9:16)</option>
                  <option value="16:9">YouTube Video (16:9)</option>
                  <option value="1:1">Square Video (1:1)</option>
                </select>

                <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5">
                  <span className="text-slate-400">{isBn ? 'প্রতি স্লাইড (সে.):' : 'Sec/Slide:'}</span>
                  <input
                    type="number"
                    min="2"
                    max="8"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-12 bg-transparent text-slate-100 outline-none"
                  />
                </label>
              </div>

              <a
                href={capcutHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-200 px-3 py-1.5 rounded-xl text-xs font-medium transition"
              >
                <span>{isBn ? 'CapCut এডিটর ওপেন' : 'Open CapCut Editor'}</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* Slide Uploader */}
            <div className="space-y-2">
              <label className="cursor-pointer flex items-center justify-center gap-2 border border-dashed border-slate-700 hover:border-rose-400 rounded-2xl p-4 bg-slate-950/60 text-xs text-slate-300 transition">
                <Upload size={16} className="text-rose-400" />
                <span>
                  {isBn
                    ? `ছবি / থাম্বনেইল আপলোড করুন (ঐচ্ছিক · ${slides.length}টি যুক্ত আছে)`
                    : `Upload Photos / Thumbnails for Slideshow (optional · ${slides.length} added)`}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    handleAddSlides(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {slides.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {slides.map((sl, idx) => (
                    <div
                      key={sl.id}
                      className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-700 shrink-0"
                    >
                      <img src={sl.src} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setSlides((prev) => prev.filter((x) => x.id !== sl.id))}
                        className="absolute top-1 right-1 bg-slate-950/80 hover:bg-rose-600 text-white p-0.5 rounded-full"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2">
              <label className="block text-[11px] text-slate-400 mb-1">
                {isBn ? 'নিচের সাবটাইটেল / চ্যানেলের নাম' : 'Bottom Subtitle / Channel Tag'}
              </label>
              <input
                type="text"
                value={reelSubtitle}
                onChange={(e) => setReelSubtitle(e.target.value)}
                className="w-full bg-transparent text-xs text-slate-100 outline-none"
              />
            </div>

            {loading && (
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <Loader2 size={14} className="animate-spin" />
                <span>
                  {isBn ? `ভিডিও রেন্ডার হচ্ছে... ${renderPct}%` : `Rendering video... ${renderPct}%`}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FREE_MUSIC_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setMusicPreset(p.id)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium border transition text-start ${
                    musicPreset === p.id
                      ? 'bg-violet-600/25 border-violet-400 text-violet-100'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isBn ? p.labelBn : p.labelEn}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-xs">
              <span className="text-slate-400 whitespace-nowrap">
                {isBn ? 'দৈর্ঘ্য:' : 'Duration:'} <strong>{duration}s</strong>
              </span>
              <input
                type="range"
                min="6"
                max="35"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </label>
          </div>
        )
      ) : (
        <>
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
                placeholder={
                  type === 'video' ? 'Cinematic, 4K, drone shot...' : 'Lo-fi, synthwave, acoustic...'
                }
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
        </>
      )}

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={
          engineMode === 'free' && type === 'video'
            ? isBn
              ? 'ভিডিওর হেডলাইন বা টাইটেল লিখুন (যেমন: বাংলাদেশের নতুন AI বিপ্লব!)...'
              : 'Enter video title or headline text for your reel...'
            : t(lang, type === 'video' ? 'videoPlaceholder' : 'musicPlaceholder')
        }
        loading={loading}
        allowEmpty={engineMode === 'free'}
        onGenerate={engineMode === 'free' ? handleGenerateFree : handleGeneratePro}
        onCancel={() => abortRef.current?.abort()}
        onEnhancePrompt={enhancerOn && engineMode === 'pro' ? handleEnhance : undefined}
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
                  playsInline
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
                <button
                  type="button"
                  onClick={handleDownloadOutput}
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white transition"
                >
                  <Download size={14} />
                  {t(lang, 'download')} {(result.ext || (type === 'video' ? 'WEBM' : 'WAV')).toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {engineMode === 'pro' && (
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
          )}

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
