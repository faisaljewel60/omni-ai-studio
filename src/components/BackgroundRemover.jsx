import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Scissors,
  RotateCcw,
  Sparkles,
  Loader2,
  MousePointerClick,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { removeBackgroundFree, removeBackgroundPro } from '../services/bgRemover';
import { triggerDownload } from '../utils/download';

const BACKDROPS = [
  { id: 'transparent', label: 'Transparent', style: 'repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%) 50% / 14px 14px' },
  { id: '#ffffff', label: 'White', style: '#ffffff' },
  { id: '#0f172a', label: 'Dark Slate', style: '#0f172a' },
  { id: '#0284c7', label: 'Passport Blue', style: '#0284c7' },
  { id: 'gradient-indigo', label: 'Indigo Glow', style: 'linear-gradient(135deg,#0F172A,#4F46E5)' },
  { id: 'gradient-sunset', label: 'Sunset', style: 'linear-gradient(135deg,#7C2D12,#F43F5E)' },
];

export default function BackgroundRemover({ lang, keys, onNotify }) {
  const [sourceFile, setSourceFile] = useState(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [engineUsed, setEngineUsed] = useState('');
  const [tolerance, setTolerance] = useState(38);
  const [feather, setFeather] = useState(2);
  const [backdrop, setBackdrop] = useState('transparent');
  const [extraPoints, setExtraPoints] = useState([]);
  const [processing, setProcessing] = useState(false);
  const abortRef = useRef(null);

  const hasProKey = Boolean(keys?.removebg?.trim());

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runRemoval = async ({
    imgSrc = sourceUrl,
    file = sourceFile,
    tol = tolerance,
    fth = feather,
    bg = backdrop,
    pts = extraPoints,
    forceFree = false,
  }) => {
    if (!imgSrc) return;
    setProcessing(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (!forceFree && hasProKey && file && bg === 'transparent' && pts.length === 0) {
        try {
          const pro = await removeBackgroundPro({
            file,
            apiKey: keys.removebg,
            signal: controller.signal,
          });
          setResultUrl(pro.url);
          setEngineUsed('Remove.bg Pro');
          return;
        } catch {
          // Graceful fallback to free local engine if Remove.bg quota is exceeded
        }
      }

      const res = await removeBackgroundFree({
        imageSrc: imgSrc,
        tolerance: tol,
        feather: fth,
        extraPoints: pts,
        backdrop: bg,
      });
      setResultUrl(res.url);
      setEngineUsed('Free Built-in Engine');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        onNotify?.('error', err?.message || 'Background removal failed');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSourceFile(file);
    setExtraPoints([]);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setSourceUrl(dataUrl);
      runRemoval({ imgSrc: dataUrl, file, pts: [] });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImageClickErase = (e) => {
    if (!sourceUrl || processing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const nextPts = [...extraPoints, { nx, ny }];
    setExtraPoints(nextPts);
    runRemoval({ pts: nextPts, forceFree: true });
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Scissors size={17} className="text-emerald-400" />
              {t(lang, 'bgRemove.title')}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'bgRemove.subtitle')}</p>
          </div>

          <span
            className={`text-[11px] px-2.5 py-1 rounded-full border ${
              hasProKey
                ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-300'
                : 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {hasProKey ? 'Auto-Upgraded: Remove.bg Pro + Free' : '100% Free Local Engine'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition">
            <Upload size={15} />
            {t(lang, 'bgRemove.uploadBtn')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          {resultUrl && (
            <>
              <button
                type="button"
                onClick={() => triggerDownload(resultUrl, `omni-nobg-${Date.now()}.png`)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Download size={14} />
                {t(lang, 'bgRemove.downloadPng')}
              </button>

              {extraPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExtraPoints([]);
                    runRemoval({ pts: [], forceFree: true });
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition"
                >
                  <RotateCcw size={13} />
                  {t(lang, 'bgRemove.resetClicks')}
                </button>
              )}
            </>
          )}
        </div>

        {sourceUrl && (
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800 text-xs">
            <label className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>{t(lang, 'bgRemove.sensitivity')}</span>
                <strong className="text-slate-200">{tolerance}</strong>
              </div>
              <input
                type="range"
                min="10"
                max="85"
                value={tolerance}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTolerance(val);
                  runRemoval({ tol: val, forceFree: true });
                }}
                className="w-full accent-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>{t(lang, 'bgRemove.edgeSmooth')}</span>
                <strong className="text-slate-200">{feather}px</strong>
              </div>
              <input
                type="range"
                min="0"
                max="4"
                step="1"
                value={feather}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFeather(val);
                  runRemoval({ fth: val, forceFree: true });
                }}
                className="w-full accent-emerald-500"
              />
            </label>

            <div className="sm:col-span-2 space-y-1.5">
              <span className="text-slate-400 block">{t(lang, 'bgRemove.backdrop')}</span>
              <div className="flex flex-wrap gap-2">
                {BACKDROPS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setBackdrop(b.id);
                      runRemoval({ bg: b.id, forceFree: true });
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] flex items-center gap-2 border transition ${
                      backdrop === b.id
                        ? 'border-indigo-400 bg-indigo-950/50 text-white'
                        : 'border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-md border border-white/20 shrink-0"
                      style={{ background: b.style }}
                    />
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {sourceUrl && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <p className="text-[11px] text-slate-400 font-medium">{t(lang, 'bgRemove.original')}</p>
            <img
              src={sourceUrl}
              alt="Original"
              className="rounded-xl w-full max-h-80 object-contain bg-slate-950"
            />
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-emerald-300 font-medium flex items-center gap-1.5">
                {processing ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                {engineUsed || t(lang, 'bgRemove.result')}
              </span>
              <span className="text-slate-400 flex items-center gap-1">
                <MousePointerClick size={12} />
                {t(lang, 'bgRemove.clickTip')}
              </span>
            </div>

            <div
              className="rounded-xl overflow-hidden flex items-center justify-center min-h-[200px]"
              style={{
                background:
                  backdrop === 'transparent'
                    ? 'repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%) 50% / 18px 18px'
                    : '#020617',
              }}
            >
              {resultUrl && (
                <img
                  src={resultUrl}
                  alt="Background Removed"
                  onClick={handleImageClickErase}
                  title={t(lang, 'bgRemove.clickTip')}
                  className="max-h-80 w-full object-contain cursor-crosshair"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
