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
  Image as ImageIcon,
  Brain,
  Check,
} from 'lucide-react';
import { t } from '../i18n/translations';
import {
  FAISAL_THUMBNAIL_SYSTEM_PROMPT,
  THUMBNAIL_RATIOS,
  CATEGORY_PRESETS,
  buildLocalThumbnailConcepts,
  generateSmartThumbnailConcepts,
  fetchTopicBackgroundImage,
  renderFaisalThumbnail,
} from '../services/thumbnailEngine';
import { removeBackgroundFree, removeBackgroundPro } from '../services/bgRemover';
import { generateScript, generateImage, SCRIPT_MODELS } from '../services/apiManager';
import { learnFromInteraction, getSmartSuggestions } from '../services/memoryEngine';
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
  const [provider, setProvider] = useState('free'); // Default Zero-API Free AI; switchable anytime
  const [ratioId, setRatioId] = useState('16:9');
  const [customW, setCustomW] = useState(1280);
  const [customH, setCustomH] = useState(720);
  const [exportFormat, setExportFormat] = useState('image/png');

  // 3 Distinct Viral AI Concept Cards
  const [concepts, setConcepts] = useState([]);
  const [activeConceptIdx, setActiveConceptIdx] = useState(0);
  const [suggestions, setSuggestions] = useState(() => getSmartSuggestions('thumbnail', lang));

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

  // Optional uploaded / auto-fetched photos
  const [bgImageSrc, setBgImageSrc] = useState('');
  const [userUploadedBg, setUserUploadedBg] = useState(false);
  const [fetchingBg, setFetchingBg] = useState(false);
  const [generatingAiBg, setGeneratingAiBg] = useState(false);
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
    setSuggestions(getSmartSuggestions('thumbnail', lang));
  }, [lang]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const applyConcept = (concept, idx = 0) => {
    if (!concept) return;
    setActiveConceptIdx(idx);
    if (concept.category && CATEGORY_PRESETS[concept.category]) {
      setCategory(concept.category);
    }
    if (concept.headline) setHeadline(concept.headline);
    if (concept.highlightWord !== undefined) setHighlightWord(concept.highlightWord);
    if (concept.subtext !== undefined) setSubtext(concept.subtext);
    if (concept.badge !== undefined) setBadge(concept.badge);
    if (concept.frameStyle === 'circle' || concept.frameStyle === 'cutout') {
      setFrameStyle(concept.frameStyle);
    }
  };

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
   * ONE INPUT -> 3 DISTINCT VIRAL CREATIVE CONCEPTS + TOPIC-MATCHED SCENE -> FINAL THUMBNAIL
   * Works 100% Free by default; user can optionally select Gemini/OpenAI/Claude in dropdown.
   */
  const handleAutoDesign = async (overrideTopic) => {
    const raw = (typeof overrideTopic === 'string' ? overrideTopic : topicInput).trim();
    if (!raw || analyzing) return;
    if (typeof overrideTopic === 'string') setTopicInput(raw);

    // 1. Instant 3 creative local concepts (<10ms) — never repeats raw filler prompt!
    const localConcepts = buildLocalThumbnailConcepts(raw);
    setConcepts(localConcepts);
    applyConcept(localConcepts[0], 0);

    // 2. Parallel: AI Creative Director 3 Concepts + Free Topic-Matched Background Scene
    setAnalyzing(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let activeProvider = provider;
    const hasByok =
      (activeProvider === 'gemini' && keys.gemini?.trim()) ||
      (activeProvider === 'openai' && keys.openai?.trim()) ||
      (activeProvider === 'claude' && keys.anthropic?.trim());
    if (activeProvider !== 'free' && !hasByok) {
      activeProvider = 'free';
    }

    const shouldFetchTopicBg = !userUploadedBg;
    if (shouldFetchTopicBg) setFetchingBg(true);

    try {
      const [aiConcepts, autoBgUrl] = await Promise.all([
        generateSmartThumbnailConcepts({
          rawInput: raw,
          systemPrompt,
          generateScriptFn: generateScript,
          provider: activeProvider,
          model: SCRIPT_MODELS[activeProvider]?.[0]?.id,
          keys,
          lang,
          signal: controller.signal,
        }),
        shouldFetchTopicBg
          ? fetchTopicBackgroundImage(raw, controller.signal)
          : Promise.resolve(''),
      ]);

      if (controller.signal.aborted) return;

      const finalConcepts = aiConcepts?.length ? aiConcepts : localConcepts;
      setConcepts(finalConcepts);
      applyConcept(finalConcepts[0], 0);

      if (shouldFetchTopicBg && autoBgUrl) {
        setBgImageSrc(autoBgUrl);
      }

      // Feed shared self-learning AI Memory
      learnFromInteraction({
        userText: raw,
        aiReply: finalConcepts[0]?.headline || headline,
      });
      setSuggestions(getSmartSuggestions('thumbnail', lang));

      onAddHistory?.({
        type: 'thumbnail',
        prompt: raw,
        output: finalConcepts[0]?.headline || headline,
        meta: `${targetW}×${targetH} · ${finalConcepts[0]?.category || category}`,
      });
    } catch {
      // Local 3 concepts already applied cleanly!
    } finally {
      abortRef.current = null;
      setAnalyzing(false);
      setFetchingBg(false);
    }
  };

  const handleFetchTopicScene = async () => {
    const query = (topicInput || headline).trim();
    if (!query || fetchingBg) return;
    setFetchingBg(true);
    try {
      const url = await fetchTopicBackgroundImage(query);
      if (url) {
        setBgImageSrc(url);
        setUserUploadedBg(false);
        onNotify?.(
          'success',
          lang.startsWith('bn')
            ? 'টপিক অনুযায়ী ব্যাকগ্রাউন্ড সিন যুক্ত করা হয়েছে!'
            : 'Topic-matched background scene applied!'
        );
      } else {
        onNotify?.(
          'info',
          lang.startsWith('bn')
            ? 'এই টপিকের সরাসরি ছবি পাওয়া যায়নি—প্রিমিয়াম স্টুডিও আর্ট ব্যাকগ্রাউন্ড চালু আছে!'
            : 'No exact stock photo found — rich procedural studio art is active!'
        );
      }
    } finally {
      setFetchingBg(false);
    }
  };

  const handleGenerateAiBgPro = async () => {
    if (!keys.openai?.trim() || generatingAiBg) return;
    const topic = (topicInput || headline).trim();
    if (!topic) return;
    setGeneratingAiBg(true);
    try {
      const img = await generateImage({
        prompt: `Dramatic cinematic YouTube thumbnail background scene for topic: "${topic}". Category: ${category}. Rich lighting, atmospheric depth, bokeh, NO text, NO letters, NO words, leave clean space for typography.`,
        styleContext: 'Ultra sharp editorial photography, dramatic contrast, cinematic color grade',
        keys,
        model: 'dall-e-3',
        aspectRatio: targetW >= targetH ? '16:9' : '9:16',
        quality: 'standard',
        lang,
      });
      if (img?.url) {
        setBgImageSrc(img.url);
        setUserUploadedBg(true);
        onNotify?.('success', 'OpenAI Pro AI Background Scene applied!');
      }
    } catch (err) {
      onNotify?.('error', err?.message || 'AI background generation failed');
    } finally {
      setGeneratingAiBg(false);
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
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            aria-label="Thumbnail AI Engine"
            className="bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="free">Free AI (Default)</option>
            <option value="gemini">Gemini (BYOK{keys.gemini?.trim() ? ' ✓' : ''})</option>
            <option value="openai">OpenAI (BYOK{keys.openai?.trim() ? ' ✓' : ''})</option>
            <option value="claude">Claude (BYOK{keys.anthropic?.trim() ? ' ✓' : ''})</option>
          </select>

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

      {/* Smart Memory Topic Suggestions (Auto-updated from user's recurring topics) */}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="flex items-center gap-1 text-violet-300 font-medium me-1">
            <Brain size={12} />
            {lang.startsWith('bn') ? 'স্মার্ট সাজেশন:' : 'Smart Ideas:'}
          </span>
          {suggestions.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleAutoDesign(item)}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-amber-600/20 border border-slate-800 hover:border-amber-500/40 text-slate-300 hover:text-amber-200 transition"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {/* ONE INPUT -> AUTOMATIC DESIGN */}
      <PromptComposer
        lang={lang}
        value={topicInput}
        onChange={setTopicInput}
        placeholder={t(lang, 'thumb.inputPlaceholder')}
        loading={analyzing}
        onGenerate={() => handleAutoDesign()}
        onCancel={() => abortRef.current?.abort()}
        openAiKey={keys.openai}
        onNotify={onNotify}
        rows={3}
      />

      {/* 3 CLICKABLE AI VIRAL CONCEPTS */}
      {concepts.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-2.5">
          {concepts.map((c, idx) => {
            const active = idx === activeConceptIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => applyConcept(c, idx)}
                className={`text-start rounded-2xl p-3 border transition space-y-1 ${
                  active
                    ? 'bg-amber-500/15 border-amber-400/70 shadow-lg shadow-amber-950/30'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={`font-semibold ${active ? 'text-amber-300' : 'text-slate-400'}`}>
                    {c.label || `Concept ${idx + 1}`}
                  </span>
                  {active && <Check size={13} className="text-amber-400 shrink-0" />}
                </div>
                <p className="text-xs font-bold text-slate-100 line-clamp-2">{c.headline}</p>
                <p className="text-[11px] text-slate-400 line-clamp-1">{c.subtext}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* LIVE FINAL THUMBNAIL PREVIEW */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
            <Wand2 size={14} />
            {CATEGORY_PRESETS[category]?.label} · {targetW}×{targetH} ({preview?.ext?.toUpperCase() || 'PNG'})
            {fetchingBg && (
              <span className="inline-flex items-center gap-1 text-[11px] text-sky-300 ms-1">
                <Loader2 size={11} className="animate-spin" />
                {lang.startsWith('bn') ? 'সিন খুঁজছে...' : 'Fetching scene...'}
              </span>
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFetchTopicScene}
              disabled={fetchingBg}
              className="flex items-center gap-1.5 bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 px-3 py-1.5 rounded-xl text-xs text-sky-200 transition"
            >
              {fetchingBg ? <Loader2 size={13} className="animate-spin" /> : <ImageIcon size={13} />}
              {lang.startsWith('bn') ? 'অটো টপিক সিন' : 'Auto Topic Scene'}
            </button>

            {keys.openai?.trim() && (
              <button
                type="button"
                onClick={handleGenerateAiBgPro}
                disabled={generatingAiBg}
                className="flex items-center gap-1.5 bg-fuchsia-600/20 hover:bg-fuchsia-600/35 border border-fuchsia-500/40 px-3 py-1.5 rounded-xl text-xs text-fuchsia-200 transition"
              >
                {generatingAiBg ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                AI Scene BG (Pro)
              </button>
            )}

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

          {/* Subject 2 (Comparison / VS) */}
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
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUserUploadedBg(true);
                  readFileAsDataUrl(f, setBgImageSrc);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            {bgImageSrc && (
              <button
                type="button"
                onClick={() => {
                  setBgImageSrc('');
                  setUserUploadedBg(false);
                }}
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
