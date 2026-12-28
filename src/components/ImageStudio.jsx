import React, { useState, useRef, useEffect } from 'react';
import { Download, ExternalLink, Info, Send, Sparkles, Scissors, Image as ImageIcon } from 'lucide-react';
import { t } from '../i18n/translations';
import {
  IMAGE_MODELS,
  IMAGE_ASPECT_RATIOS,
  generateImage,
  sendToConnector,
} from '../services/apiManager';
import { buildPersonalizationContext, enhancePromptLocally } from '../services/studioStore';
import { generateFreeGraphicCard, FREE_GRAPHIC_THEMES } from '../services/freeGraphicMaker';
import { learnFromInteraction, getSmartSuggestions } from '../services/memoryEngine';
import { triggerDownload, triggerBlobDownload } from '../utils/download';
import PromptComposer from './PromptComposer';
import BackgroundRemover from './BackgroundRemover';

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
  const [subMode, setSubMode] = useState('generate'); // 'generate' | 'bgremove'
  // Always default to Free Zero-API Image on load/refresh; user can manually switch to OpenAI Pro anytime
  const [model, setModel] = useState('free-ai-image');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [quality, setQuality] = useState('standard');
  const [cardTheme, setCardTheme] = useState(FREE_GRAPHIC_THEMES[0]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(() => getSmartSuggestions('image', lang));
  const abortRef = useRef(null);

  useEffect(() => {
    setSuggestions(getSmartSuggestions('image', lang));
  }, [lang]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const enhancerOn = Boolean(plugins?.some((p) => p.id === 'plugin-prompt-enhancer' && p.enabled));
  const activeConnector = (connectors || []).find((c) => c.enabled && c.url?.trim());

  const loadFreePollinationsImage = (fullPrompt, ratio) => {
    return new Promise((resolve, reject) => {
      const dims =
        ratio === '16:9'
          ? { w: 1024, h: 576 }
          : ratio === '9:16'
          ? { w: 576, h: 1024 }
          : { w: 768, h: 768 };
      const seed = Math.floor(Math.random() * 100000);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
        fullPrompt.slice(0, 600)
      )}?width=${dims.w}&height=${dims.h}&nologo=true&seed=${seed}`;

      const img = new Image();
      const timeout = setTimeout(() => {
        img.src = '';
        reject(new Error('Free AI image server busy'));
      }, 16000);

      img.onload = () => {
        clearTimeout(timeout);
        resolve({ url, revisedPrompt: `Free AI Image (${dims.w}×${dims.h})`, isDataUrl: false });
      };
      img.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('Free AI image server temporarily unavailable'));
      };
      img.src = url;
    });
  };

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    learnFromInteraction({ userText: trimmed, aiReply: '' });
    setSuggestions(getSmartSuggestions('image', lang));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const styleContext = buildPersonalizationContext({
        profile,
        skills,
        category: 'image',
      });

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

      if (model === 'free-ai-image') {
        try {
          const combined = styleContext
            ? `${trimmed}, ${styleContext.replace(/\n+/g, ', ')}`
            : trimmed;
          const freeImg = await loadFreePollinationsImage(combined, aspectRatio);
          setResult(freeImg);
          onAddHistory?.({
            type: 'image',
            prompt: trimmed,
            output: freeImg.revisedPrompt,
            meta: `Free AI Image · ${aspectRatio}`,
          });
          return;
        } catch {
          // Automatic seamless fallback to instant offline visual card so user ALWAYS gets a result
          const fallbackCard = generateFreeGraphicCard({
            prompt: trimmed,
            aspectRatio,
            themeId: cardTheme,
            creatorName: profile?.displayName || 'Omni AI Studio',
            styleLabel: 'FREE VISUAL STUDIO',
          });
          setResult(fallbackCard);
          onNotify?.(
            'info',
            lang.startsWith('bn')
              ? 'ফ্রি অনলাইন AI ইমেজ সার্ভার এখন ব্যস্ত থাকায় অটো ফ্রি ভিজ্যুয়াল কার্ড তৈরি করে দেওয়া হয়েছে!'
              : 'Free online AI image server is busy right now — generated an instant free visual card instead!'
          );
          return;
        }
      }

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

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setSubMode('generate')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              subMode === 'generate' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon size={13} />
            {t(lang, 'bgRemove.tabGenerate')}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('bgremove')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              subMode === 'bgremove' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scissors size={13} />
            {t(lang, 'bgRemove.tabRemove')}
          </button>
        </div>
      </div>

      {subMode === 'bgremove' ? (
        <BackgroundRemover lang={lang} keys={keys} onNotify={onNotify} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              aria-label={t(lang, 'image.model')}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="free-ai-image">Free AI Image (Default · No Key)</option>
              <option value="free-card">Free Instant Visual Card (100% Offline)</option>
              {IMAGE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} (OpenAI Pro{keys.openai?.trim() ? ' ✓' : ''})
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
            ) : model !== 'free-ai-image' ? (
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                aria-label={t(lang, 'image.quality')}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="standard">Standard</option>
                <option value="high">HD / High</option>
              </select>
            ) : null}
          </div>

          {suggestions.length > 0 && !prompt.trim() && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="flex items-center gap-1 text-indigo-300 font-medium me-1">
                <Sparkles size={12} />
                {lang.startsWith('bn') ? 'স্মার্ট আইডিয়া:' : 'Smart Ideas:'}
              </span>
              {suggestions.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPromptChange(item)}
                  className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500/40 text-slate-300 hover:text-indigo-200 transition"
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
                <p className="text-xs text-slate-400 bg-slate-950/70 rounded-xl p-3 flex items-center gap-2">
                  <Sparkles size={13} className="text-indigo-400 shrink-0" />
                  <span>{result.revisedPrompt}</span>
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
        </>
      )}
    </div>
  );
}
