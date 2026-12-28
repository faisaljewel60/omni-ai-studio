import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Download,
  Upload,
  Scissors,
  Sliders,
  X,
  Loader2,
  Wand2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  FAISAL_THUMBNAIL_SYSTEM_PROMPT,
  THUMBNAIL_RATIOS,
  CATEGORY_PRESETS,
  analyzeContentLocally,
  renderFaisalThumbnail,
} from '../services/thumbnailEngine';
import { removeBackgroundFree, removeBackgroundPro } from '../services/bgRemover';
import { generateScript, SCRIPT_MODELS } from '../services/apiManager';
import { triggerDownload } from '../utils/download';
import PromptComposer from './PromptComposer';

const SYSTEM_PROMPT_KEY = 'omni_thumbnail_system_prompt_v1';

export default function ThumbnailStudio({
  lang,
  keys,
  profile,
  onNotify,
  onAddHistory,
}) {
  const [topicInput, setTopicInput] = useState('');
  const [ratioId, setRatioId] = useState('16:9');
  const [customW, setCustomW] = useState(1280);
  const [customH, setCustomH] = useState(720);
  const [exportFormat, setExportFormat] = useState('image/png');

  // Auto-analyzed & editable design properties
  const [category, setCategory] = useState('news');
  const [headline, setHeadline] = useState('বড় পরিবর্তন আসছে!');
  const [highlightWord, setHighlightWord] = useState('পরিবর্তন');
  const [subtext, setSubtext] = useState('সম্পূর্ণ সত্য ও বিস্তারিত বিশ্লেষণ');
  const [badge, setBadge] = useState('ব্রেকিং নিউজ');
  const [brandTag, setBrandTag] = useState(profile?.displayName || 'FAISAL AHAMED JEWEL');
  const [frameStyle, setFrameStyle] = useState('circle');
  const [layout, setLayout] = useState('auto');
  const [fontScale, setFontScale] = useState(1.0);
  const [overlayDarkness, setOverlayDarkness] = useState(0.62);

  // Optional uploaded photos
  const [bgImageSrc, setBgImageSrc] = useState('');
  const [subject1Src, setSubject1Src] = useState('');
  const [subject1File, setSubject1File] = useState(null);
  const [subject2Src, setSubject2Src] = useState('');
  const [removingBg, setRemovingBg] = useState(false);

  // Editable Faisal Jewel Design System Instruction
  const [systemPrompt, setSystemPrompt] = useState(
    () => localStorage.getItem(SYSTEM_PROMPT_KEY) || FAISAL_THUMBNAIL_SYSTEM_PROMPT
  );
  const [showSystemBox, setShowSystemBox] = useState(false);
  const [showFineTune, setShowFineTune] = useState(false);

  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const abortRef = useRef(null);

  const ratioObj = THUMBNAIL_RATIOS.find((r) => r.id === ratioId) || THUMBNAIL_RATIOS[0];
  const targetW = ratioId === 'custom' ? Number(customW) || 1280 : ratioObj.width;
  const targetH = ratioId === 'custom' ? Number(customH) || 720 : ratioObj.height;

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Re-render live preview automatically whenever any visual property changes
  useEffect(() => {
    let active = true;
    renderFaisalThumbnail({
      width: targetW,
      height: targetH,
      category,
      headline,
      highlightWord,
      subtext,
      badge,
      brandTag,
      frameStyle,
      layout,
      fontScale,
      overlayDarkness,
      bgImageSrc,
      subject1Src,
      subject2Src,
      format: exportFormat,
    })
      .then((res) => {
        if (active) setPreview(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    targetW,
    targetH,
    category,
    headline,
    highlightWord,
    subtext,
    badge,
    brandTag,
    frameStyle,
    layout,
    fontScale,
    overlayDarkness,
    bgImageSrc,
    subject1Src,
    subject2Src,
    exportFormat,
  ]);

  const readFileAsDataUrl = (file, cb) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  /**
   * ONE INPUT -> AUTOMATIC CREATIVE ANALYSIS -> FINAL THUMBNAIL
   * Instantly analyzes locally AND enriches via Free AI / Connected Pro AI when available!
   */
  const handleAutoDesign = async () => {
    const raw = topicInput.trim();
    if (!raw || analyzing) return;

    // 1. Instant local creative analysis so thumbnail updates immediately (<10ms)
    const localPlan = analyzeContentLocally(raw);
    setCategory(localPlan.category);
    setHeadline(localPlan.headline);
    setHighlightWord(localPlan.highlightWord);
    setSubtext(localPlan.subtext);
    setBadge(localPlan.badge);
    setFrameStyle(localPlan.frameStyle);

    // 2. Smart AI Creative Director enhancement (uses Gemini/OpenAI/Claude if set, else Free AI)
    setAnalyzing(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const provider = keys.gemini?.trim()
        ? 'gemini'
        : keys.openai?.trim()
        ? 'openai'
        : keys.anthropic?.trim()
        ? 'claude'
        : 'free';

      const jsonInstruction = `${systemPrompt}

Respond ONLY with valid raw JSON (no markdown fences) matching this schema:
{
  "category": "news" | "politics" | "history" | "technology" | "education" | "business" | "entertainment",
  "headline": "short punchy 3-6 word headline in Bangla if input is Bangla else English",
  "highlightWord": "1 or 2 strongest words from headline to highlight",
  "subtext": "concise 4-8 word supporting line",
  "badge": "1-2 word top badge",
  "frameStyle": "circle" | "cutout"
}`;

      const aiText = await generateScript({
        provider,
        model: SCRIPT_MODELS[provider]?.[0]?.id,
        messages: [{ role: 'user', content: `Create thumbnail plan for:\n${raw}` }],
        extraSystemContext: jsonInstruction,
        keys,
        lang,
        signal: controller.signal,
      });

      const jsonMatch = aiText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.category && CATEGORY_PRESETS[parsed.category]) {
          setCategory(parsed.category);
        }
        if (parsed.headline) setHeadline(String(parsed.headline).slice(0, 75));
        if (parsed.highlightWord) setHighlightWord(String(parsed.highlightWord).slice(0, 35));
        if (parsed.subtext) setSubtext(String(parsed.subtext).slice(0, 90));
        if (parsed.badge) setBadge(String(parsed.badge).slice(0, 28));
        if (parsed.frameStyle === 'circle' || parsed.frameStyle === 'cutout') {
          setFrameStyle(parsed.frameStyle);
        }
      }

      onAddHistory?.({
        type: 'thumbnail',
        prompt: raw,
        output: headline,
        meta: `${targetW}×${targetH} · ${category}`,
      });
    } catch {
      // Local analysis already rendered the thumbnail cleanly!
    } finally {
      abortRef.current = null;
      setAnalyzing(false);
    }
  };

  const handleAutoRemoveSubjectBg = async () => {
    if (!subject1Src || removingBg) return;
    setRemovingBg(true);
    try {
      if (keys?.removebg?.trim() && subject1File) {
        try {
          const pro = await removeBackgroundPro({
            file: subject1File,
            apiKey: keys.removebg,
          });
          setSubject1Src(pro.url);
          setFrameStyle('cutout');
          onNotify?.('success', 'Subject background removed (Remove.bg Pro)!');
          return;
        } catch {
          // fallback to free local remover
        }
      }

      const res = await removeBackgroundFree({
        imageSrc: subject1Src,
        tolerance: 38,
        feather: 2,
        backdrop: 'transparent',
      });
      setSubject1Src(res.url);
      setFrameStyle('cutout');
      onNotify?.('success', t(lang, 'thumb.bgRemoved'));
    } catch (err) {
      onNotify?.('error', err?.message || 'Background removal failed');
    } finally {
      setRemovingBg(false);
    }
  };

  const handleDownloadFinal = () => {
    if (!preview?.dataUrl) return;
    triggerDownload(
      preview.dataUrl,
      `omni-thumbnail-${targetW}x${targetH}-${Date.now()}.${preview.ext}`
    );
  };

  const handleSaveSystemPrompt = (val) => {
    setSystemPrompt(val);
    localStorage.setItem(SYSTEM_PROMPT_KEY, val);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="text-amber-400" size={22} />
            {t(lang, 'thumb.title')}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'thumb.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ratioId}
            onChange={(e) => setRatioId(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium"
          >
            {THUMBNAIL_RATIOS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="image/png">PNG (High-Res)</option>
            <option value="image/jpeg">JPG (YouTube &lt;2MB)</option>
            <option value="image/webp">WebP (Ultra Light)</option>
          </select>
        </div>
      </div>

      {ratioId === 'custom' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-slate-400">Width:</span>
            <input
              type="number"
              min="320"
              max="2560"
              value={customW}
              onChange={(e) => setCustomW(Number(e.target.value))}
              className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-400">Height:</span>
            <input
              type="number"
              min="320"
              max="2560"
              value={customH}
              onChange={(e) => setCustomH(Number(e.target.value))}
              className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1"
            />
          </label>
        </div>
      )}

      {/* ONE INPUT -> AUTOMATIC DESIGN */}
      <PromptComposer
        lang={lang}
        value={topicInput}
        onChange={setTopicInput}
        placeholder={t(lang, 'thumb.inputPlaceholder')}
        loading={analyzing}
        onGenerate={handleAutoDesign}
        onCancel={() => abortRef.current?.abort()}
        openAiKey={keys.openai}
        onNotify={onNotify}
        rows={3}
      />

      {/* LIVE FINAL THUMBNAIL PREVIEW */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
            <Wand2 size={14} />
            {CATEGORY_PRESETS[category]?.label} · {targetW}×{targetH} ({preview?.ext?.toUpperCase() || 'PNG'})
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFineTune((v) => !v)}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs text-slate-200 transition"
            >
              <Sliders size={13} />
              {t(lang, 'thumb.customize')}
            </button>
            <button
              type="button"
              onClick={handleDownloadFinal}
              disabled={!preview?.dataUrl}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-1.5 rounded-xl text-xs font-semibold text-white transition"
            >
              <Download size={14} />
              {t(lang, 'download')} {preview?.ext?.toUpperCase() || 'PNG'}
            </button>
          </div>
        </div>

        {preview?.dataUrl && (
          <div className="bg-slate-950 rounded-xl p-2 flex items-center justify-center">
            <img
              src={preview.dataUrl}
              alt="Generated Thumbnail Preview"
              className="rounded-lg max-w-full max-h-[440px] object-contain shadow-2xl"
            />
          </div>
        )}

        {/* Quick Photo Upload Row (Primary Subject + Optional 2nd Subject + Background) */}
        <div className="grid sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800 text-xs">
          {/* Subject 1 */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <label className="cursor-pointer flex items-center gap-2 text-slate-200 hover:text-indigo-300 truncate">
              <Upload size={14} className="shrink-0 text-indigo-400" />
              <span className="truncate">{subject1Src ? t(lang, 'thumb.changePhoto1') : t(lang, 'thumb.uploadPhoto1')}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setSubject1File(f);
                  readFileAsDataUrl(f, setSubject1Src);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {subject1Src && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleAutoRemoveSubjectBg}
                  disabled={removingBg}
                  title={t(lang, 'thumb.autoRemoveBg')}
                  className="p-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 transition"
                >
                  {removingBg ? <Loader2 size={12} className="animate-spin" /> : <Scissors size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubject1Src('');
                    setSubject1File(null);
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                >
                  <X size={12} />
                </button>
              </div>
            )}
          </div>

          {/* Subject 2 (Comparison) */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <label className="cursor-pointer flex items-center gap-2 text-slate-200 hover:text-indigo-300 truncate">
              <Upload size={14} className="shrink-0 text-amber-400" />
              <span className="truncate">{subject2Src ? t(lang, 'thumb.changePhoto2') : t(lang, 'thumb.uploadPhoto2')}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  readFileAsDataUrl(e.target.files?.[0], setSubject2Src);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {subject2Src && (
              <button
                type="button"
                onClick={() => setSubject2Src('')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition shrink-0"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Custom Background */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <label className="cursor-pointer flex items-center gap-2 text-slate-200 hover:text-indigo-300 truncate">
              <Upload size={14} className="shrink-0 text-emerald-400" />
              <span className="truncate">{bgImageSrc ? t(lang, 'thumb.changeBg') : t(lang, 'thumb.uploadBg')}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  readFileAsDataUrl(e.target.files?.[0], setBgImageSrc);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {bgImageSrc && (
              <button
                type="button"
                onClick={() => setBgImageSrc('')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition shrink-0"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Optional Manual Fine-Tune Controls */}
      {showFineTune && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.category')}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2"
              >
                {Object.entries(CATEGORY_PRESETS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.frameStyle')}</label>
              <select
                value={frameStyle}
                onChange={(e) => setFrameStyle(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2"
              >
                <option value="circle">Circular Double-Ring Portrait</option>
                <option value="cutout">Large Cutout Subject</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.layout')}</label>
              <select
                value={layout}
                onChange={(e) => setLayout(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2"
              >
                <option value="auto">Auto Smart Layout</option>
                <option value="split-right">Left Text / Right Portrait</option>
                <option value="center">Centered Bold Poster</option>
                <option value="bottom">Bottom-Third Cinematic</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.headline')}</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.highlightWord')}</label>
              <input
                type="text"
                value={highlightWord}
                onChange={(e) => setHighlightWord(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.subtext')}</label>
              <input
                type="text"
                value={subtext}
                onChange={(e) => setSubtext(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.badge')}</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">{t(lang, 'thumb.brandTag')}</label>
              <input
                type="text"
                value={brandTag}
                onChange={(e) => setBrandTag(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            <label className="flex items-center gap-3">
              <span className="text-slate-400 whitespace-nowrap">
                {t(lang, 'thumb.fontSize')}: <strong>{Math.round(fontScale * 100)}%</strong>
              </span>
              <input
                type="range"
                min="0.7"
                max="1.35"
                step="0.05"
                value={fontScale}
                onChange={(e) => setFontScale(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </label>

            <label className="flex items-center gap-3">
              <span className="text-slate-400 whitespace-nowrap">
                {t(lang, 'thumb.bgDarkness')}: <strong>{Math.round(overlayDarkness * 100)}%</strong>
              </span>
              <input
                type="range"
                min="0.2"
                max="0.88"
                step="0.04"
                value={overlayDarkness}
                onChange={(e) => setOverlayDarkness(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </label>
          </div>
        </div>
      )}

      {/* Collapsible Faisal Jewel Default Design System Instruction */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSystemBox((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-slate-300 hover:bg-slate-800/60 transition"
        >
          <span className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-400" />
            {t(lang, 'thumb.systemPromptTitle')}
          </span>
          {showSystemBox ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showSystemBox && (
          <div className="border-t border-slate-800 p-4 space-y-2.5">
            <textarea
              rows={5}
              value={systemPrompt}
              onChange={(e) => handleSaveSystemPrompt(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 outline-none focus:border-amber-500 leading-relaxed"
            />
            <button
              type="button"
              onClick={() => handleSaveSystemPrompt(FAISAL_THUMBNAIL_SYSTEM_PROMPT)}
              className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-300"
            >
              <RotateCcw size={12} />
              {t(lang, 'thumb.resetSystem')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
