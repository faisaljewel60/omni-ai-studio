import React, { useState, useRef, useEffect } from 'react';
import { Download, ExternalLink, Info, Send, Sparkles } from 'lucide-react';
import { t } from '../i18n/translations';
import {
  IMAGE_MODELS,
  IMAGE_ASPECT_RATIOS,
  generateImage,
  sendToConnector,
} from '../services/apiManager';
import { buildPersonalizationContext, enhancePromptLocally } from '../services/studioStore';
import { generateFreeGraphicCard, FREE_GRAPHIC_THEMES } from '../services/freeGraphicMaker';
import { triggerDownload, triggerBlobDownload } from '../utils/download';
import PromptComposer from './PromptComposer';

export default function ImageStudio({
  lang,
  keys,
  profile,
  skills,
  connectors,
  plugins,
  prompt,
  onPromptChange,
  onNotify,
  onAddHistory,
}) {
  const [model, setModel] = useState(() => (keys.openai?.trim() ? IMAGE_MODELS[0].id : 'free-card'));
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [quality, setQuality] = useState('standard');
  const [cardTheme, setCardTheme] = useState(FREE_GRAPHIC_THEMES[0]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const enhancerOn = Boolean(plugins?.some((p) => p.id === 'plugin-prompt-enhancer' && p.enabled));
  const activeConnector = (connectors || []).find((c) => c.enabled && c.url?.trim());

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (model === 'free-card') {
        const card = generateFreeGraphicCard({
          prompt: trimmed,
          aspectRatio,
          themeId: cardTheme,
          creatorName: profile?.displayName || 'Omni AI Studio',
          styleLabel: profile?.interests?.[0] || 'CREATOR STUDIO',
        });
        setResult(card);
        onAddHistory?.({
          type: 'image',
          prompt: trimmed,
          output: card.revisedPrompt,
          meta: `Free Graphic · ${aspectRatio}`,
        });
        return;
      }

      const styleContext = buildPersonalizationContext({
        profile,
        skills,
        category: 'image',
      });

      const img = await generateImage({
        prompt: trimmed,
        styleContext,
        keys,
        model,
        aspectRatio,
        quality,
        lang,
        signal: controller.signal,
      });
      setResult(img);
      onAddHistory?.({
        type: 'image',
        prompt: trimmed,
        output: img.revisedPrompt || trimmed,
        meta: `${model} · ${aspectRatio}`,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Image generation failed');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!result?.url) return;
    if (result.isDataUrl) {
      triggerDownload(result.url, `omni-image-${Date.now()}.png`);
      return;
    }

    try {
      const res = await fetch(result.url);
      const blob = await res.blob();
      triggerBlobDownload(blob, `omni-image-${Date.now()}.png`);
    } catch {
      window.open(result.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSendConnector = async () => {
    if (!activeConnector || !result) return;
    try {
      await sendToConnector({
        connector: activeConnector,
        title: `Generated Image (${model})`,
        content: result.revisedPrompt || prompt,
        mediaUrl: result.isDataUrl ? '' : result.url,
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
      category: 'image',
    });
    if (enhanced) onPromptChange(enhanced);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t(lang, 'tabs.image')}</h2>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label={t(lang, 'image.model')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="free-card">Free Thumbnail / Poster Maker (No Key)</option>
            {IMAGE_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} (OpenAI Key)
              </option>
            ))}
          </select>

          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
            aria-label={t(lang, 'image.size')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
          >
            {IMAGE_ASPECT_RATIOS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          {model === 'free-card' ? (
            <select
              value={cardTheme}
              onChange={(e) => setCardTheme(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs capitalize"
            >
              {FREE_GRAPHIC_THEMES.map((th) => (
                <option key={th} value={th}>
                  Theme: {th}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              aria-label={t(lang, 'image.quality')}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="standard">Standard</option>
              <option value="high">HD / High</option>
            </select>
          )}
        </div>
      </div>

      {model === 'free-card' && (
        <p className="text-xs text-emerald-300/90 flex items-center gap-1.5">
          <Sparkles size={13} />
          {lang.startsWith('bn')
            ? '১০০% ফ্রি মোড — কোনো API Key ছাড়াই বাংলা বা ইংরেজি টাইটেল লিখে ইউটিউব থাম্বনেইল, রিলস কভার ও পোস্টার তৈরি করে PNG ডাউনলোড করুন!'
            : '100% Free Mode — type any headline to instantly generate & download YouTube thumbnails, Reels covers, and social posters with zero API key!'}
        </p>
      )}

      <PromptComposer
        lang={lang}
        value={prompt}
        onChange={onPromptChange}
        placeholder={t(lang, 'imagePlaceholder')}
        loading={loading}
        onGenerate={handleGenerate}
        onCancel={() => abortRef.current?.abort()}
        onEnhancePrompt={enhancerOn && model !== 'free-card' ? handleEnhance : undefined}
        openAiKey={keys.openai}
        onNotify={onNotify}
      />

      {result && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
          <img
            src={result.url}
            alt="Generated visual"
            className="rounded-xl max-w-full max-h-[560px] mx-auto object-contain bg-slate-950"
          />

          {result.revisedPrompt && (
            <p className="text-xs text-slate-400 bg-slate-950/70 rounded-xl p-3">
              {result.revisedPrompt}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            {!result.isDataUrl ? (
              <span className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
                <Info size={13} />
                {t(lang, 'image.expireNote')}
              </span>
            ) : (
              <span />
            )}

            <div className="flex flex-wrap items-center gap-2">
              {activeConnector && !result.isDataUrl && (
                <button
                  type="button"
                  onClick={handleSendConnector}
                  className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 px-3 py-1.5 rounded-xl text-xs transition"
                >
                  <Send size={13} />
                  {activeConnector.name}
                </button>
              )}
              {!result.isDataUrl && (
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs text-slate-200 transition"
                >
                  <ExternalLink size={13} />
                  Open
                </a>
              )}
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white transition"
              >
                <Download size={14} />
                {t(lang, 'download')} PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
