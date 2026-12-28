import React, { useState, useRef, useEffect } from 'react';
import {
  Shuffle,
  Download,
  UserCheck,
  BookmarkPlus,
  Trash2,
  Sparkles,
  Upload,
  X,
  Video,
  Wand2,
} from 'lucide-react';
import { t } from '../i18n/translations';
import { generateAvatar, IMAGE_MODELS } from '../services/apiManager';
import { buildPersonalizationContext } from '../services/studioStore';
import {
  triggerDownload,
  triggerBlobDownload,
  compressImageForStorage,
} from '../utils/download';
import PromptComposer from './PromptComposer';

const SKIN_TONES = ['#FDE2C8', '#F2C59B', '#D9A06C', '#B67B4B', '#8A5633', '#5A3620'];
const HAIR_COLORS = ['#111827', '#3B2314', '#7C4A21', '#D9A441', '#991B1B', '#4F46E5', '#E5E7EB'];
const OUTFIT_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#EC4899', '#F59E0B', '#1E293B'];
const BG_GRADIENTS = [
  { id: 'indigo', from: '#312E81', to: '#6366F1', label: 'Indigo' },
  { id: 'emerald', from: '#064E3B', to: '#10B981', label: 'Emerald' },
  { id: 'sunset', from: '#7C2D12', to: '#F43F5E', label: 'Sunset' },
  { id: 'cyber', from: '#3B0764', to: '#06B6D4', label: 'Cyber' },
  { id: 'gold', from: '#451A03', to: '#F59E0B', label: 'Gold' },
  { id: 'midnight', from: '#020617', to: '#334155', label: 'Midnight' },
];

const HAIR_STYLES = ['short', 'wavy', 'long', 'curly', 'hijab', 'cap', 'bald'];
const EYE_STYLES = ['normal', 'happy', 'glasses', 'sunglasses', 'wink'];
const MOUTH_STYLES = ['smile', 'grin', 'calm', 'confident'];
const FACIAL_HAIR = ['none', 'stubble', 'beard', 'mustache'];
const ACCESSORIES = ['none', 'headphones', 'earrings', 'crown', 'mic'];

const AI_AVATAR_STYLES = [
  '3D Stylized Pixar-like',
  'Modern Anime',
  'Photorealistic Studio Portrait',
  'Cyberpunk Neon',
  'Minimal Flat Vector',
  'Comic Book Hero',
  'Claymation 3D',
  'Watercolor Portrait',
];

const AI_MOODS = [
  'Confident & Friendly',
  'Tech Creator Vibe',
  'Calm & Cinematic',
  'Cheerful Smile',
  'Executive Professional',
  'Artistic & Creative',
];

const AI_BACKGROUNDS = [
  'Soft Indigo Studio Glow',
  'Minimalist Tech Desk Bokeh',
  'Neon Cyberpunk City',
  'Warm Sunset Golden Hour',
  'Clean Pastel Gradient',
  'Dark Dramatic Rim Light',
];

function escapeXml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildAvatarSvg(cfg) {
  const bg = BG_GRADIENTS.find((g) => g.id === cfg.bg) || BG_GRADIENTS[0];

  const hairBack =
    cfg.hairStyle === 'long'
      ? `<path d="M126 220 C120 320 132 395 168 420 L344 420 C380 395 392 320 386 220 C382 128 330 88 256 88 C182 88 130 128 126 220 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'hijab'
      ? `<path d="M120 245 C118 135 178 86 256 86 C334 86 394 135 392 245 L418 455 L94 455 Z" fill="${cfg.hairColor}"/>`
      : '';

  const hairFront =
    cfg.hairStyle === 'short'
      ? `<path d="M148 212 C146 135 196 96 256 96 C318 96 366 135 364 212 C345 162 315 144 256 144 C198 144 166 164 148 212 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'wavy'
      ? `<path d="M144 222 C138 132 192 90 256 90 C324 90 374 132 368 222 C350 176 322 152 282 154 C242 156 218 140 184 166 C164 182 154 202 144 222 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'long'
      ? `<path d="M146 210 C150 132 198 94 256 94 C314 94 362 132 366 210 C340 162 308 146 256 146 C204 146 172 162 146 210 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'curly'
      ? `<g fill="${cfg.hairColor}">
          <circle cx="172" cy="148" r="36"/><circle cx="212" cy="120" r="38"/><circle cx="256" cy="112" r="40"/>
          <circle cx="300" cy="120" r="38"/><circle cx="340" cy="148" r="36"/><circle cx="152" cy="188" r="28"/><circle cx="360" cy="188" r="28"/>
        </g>`
      : cfg.hairStyle === 'cap'
      ? `<g>
          <path d="M146 196 C148 122 196 92 256 92 C316 92 364 122 366 196 Z" fill="${cfg.hairColor}"/>
          <path d="M132 192 Q256 164 388 192 Q360 214 256 206 Q152 214 132 192 Z" fill="${cfg.hairColor}" opacity="0.85"/>
        </g>`
      : cfg.hairStyle === 'hijab'
      ? `<path d="M148 228 C154 148 198 118 256 118 C314 118 358 148 364 228 C344 176 310 156 256 156 C202 156 168 176 148 228 Z" fill="${cfg.hairColor}" opacity="0.92"/>`
      : '';

  const eyesSvg =
    cfg.eyes === 'happy'
      ? `<path d="M196 244 Q212 228 228 244" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
         <path d="M284 244 Q300 228 316 244" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>`
      : cfg.eyes === 'wink'
      ? `<circle cx="212" cy="242" r="10" fill="#1E293B"/><circle cx="215" cy="238" r="3" fill="#FFF"/>
         <path d="M284 244 Q300 230 316 244" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>`
      : `<circle cx="212" cy="242" r="10" fill="#1E293B"/><circle cx="215" cy="238" r="3" fill="#FFF"/>
         <circle cx="300" cy="242" r="10" fill="#1E293B"/><circle cx="303" cy="238" r="3" fill="#FFF"/>`;

  const eyewearSvg =
    cfg.eyes === 'glasses'
      ? `<g fill="none" stroke="#0F172A" stroke-width="6">
          <rect x="178" y="218" width="68" height="48" rx="16" fill="#FFFFFF" fill-opacity="0.16"/>
          <rect x="266" y="218" width="68" height="48" rx="16" fill="#FFFFFF" fill-opacity="0.16"/>
          <line x1="246" y1="240" x2="266" y2="240"/>
        </g>`
      : cfg.eyes === 'sunglasses'
      ? `<g>
          <rect x="176" y="218" width="72" height="48" rx="14" fill="#0F172A"/>
          <rect x="264" y="218" width="72" height="48" rx="14" fill="#0F172A"/>
          <line x1="248" y1="236" x2="264" y2="236" stroke="#0F172A" stroke-width="7"/>
          <line x1="188" y1="230" x2="212" y2="230" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
          <line x1="276" y1="230" x2="300" y2="230" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" opacity="0.6"/>
        </g>`
      : '';

  const facialHairSvg =
    cfg.facialHair === 'beard'
      ? `<path d="M168 272 C170 342 210 368 256 368 C302 368 342 342 344 272 C332 308 302 324 256 324 C210 324 180 308 168 272 Z" fill="${cfg.hairColor}" opacity="0.88"/>`
      : cfg.facialHair === 'stubble'
      ? `<path d="M174 282 C178 338 214 360 256 360 C298 360 334 338 338 282 C322 318 296 332 256 332 C216 332 190 318 174 282 Z" fill="${cfg.hairColor}" opacity="0.28"/>`
      : cfg.facialHair === 'mustache'
      ? `<path d="M222 292 Q239 280 256 290 Q273 280 290 292 Q273 300 256 296 Q239 300 222 292 Z" fill="${cfg.hairColor}"/>`
      : '';

  const mouthSvg =
    cfg.mouth === 'grin'
      ? `<path d="M222 302 Q256 336 290 302 Z" fill="#FFFFFF" stroke="#7C2D12" stroke-width="4"/>`
      : cfg.mouth === 'calm'
      ? `<line x1="232" y1="308" x2="280" y2="308" stroke="#7C2D12" stroke-width="6" stroke-linecap="round"/>`
      : cfg.mouth === 'confident'
      ? `<path d="M228 310 Q258 318 288 302" fill="none" stroke="#7C2D12" stroke-width="6" stroke-linecap="round"/>`
      : `<path d="M224 302 Q256 328 288 302" fill="none" stroke="#7C2D12" stroke-width="6" stroke-linecap="round"/>`;

  const accessorySvg =
    cfg.accessory === 'headphones'
      ? `<g>
          <path d="M140 245 C140 130 372 130 372 245" fill="none" stroke="#0F172A" stroke-width="16" stroke-linecap="round"/>
          <rect x="120" y="220" width="32" height="72" rx="14" fill="#6366F1" stroke="#0F172A" stroke-width="6"/>
          <rect x="360" y="220" width="32" height="72" rx="14" fill="#6366F1" stroke="#0F172A" stroke-width="6"/>
        </g>`
      : cfg.accessory === 'crown'
      ? `<path d="M188 122 L206 74 L236 104 L256 66 L276 104 L306 74 L324 122 Z" fill="#FBBF24" stroke="#B45309" stroke-width="5" stroke-linejoin="round"/>`
      : cfg.accessory === 'earrings'
      ? `<circle cx="152" cy="276" r="8" fill="#FBBF24"/><circle cx="360" cy="276" r="8" fill="#FBBF24"/>`
      : cfg.accessory === 'mic'
      ? `<g>
          <path d="M356 264 Q346 318 296 314" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
          <ellipse cx="290" cy="314" rx="12" ry="8" fill="#0F172A"/>
        </g>`
      : '';

  const badgeSvg = cfg.badgeText?.trim()
    ? `<g>
        <rect x="116" y="446" width="280" height="44" rx="22" fill="#0F172A" fill-opacity="0.82"/>
        <text x="256" y="474" text-anchor="middle" fill="#F8FAFC" font-family="Inter, sans-serif" font-size="22" font-weight="700">${escapeXml(
          cfg.badgeText.trim().slice(0, 18)
        )}</text>
      </g>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg.from}"/>
      <stop offset="100%" stop-color="${bg.to}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#bgGrad)"/>
  <circle cx="256" cy="256" r="210" fill="#FFFFFF" fill-opacity="0.06"/>
  ${hairBack}
  <!-- Shoulders & Outfit -->
  <path d="M96 512 C104 406 168 370 256 370 C344 370 408 406 416 512 Z" fill="${cfg.outfit}"/>
  <path d="M214 374 L256 422 L298 374 Z" fill="#FFFFFF" fill-opacity="0.18"/>
  <!-- Neck -->
  <rect x="224" y="330" width="64" height="62" rx="24" fill="${cfg.skinTone}"/>
  <!-- Ears -->
  <circle cx="154" cy="252" r="22" fill="${cfg.skinTone}"/>
  <circle cx="358" cy="252" r="22" fill="${cfg.skinTone}"/>
  <!-- Head -->
  <rect x="160" y="132" width="192" height="224" rx="92" fill="${cfg.skinTone}"/>
  <!-- Soft blush -->
  <ellipse cx="194" cy="274" rx="16" ry="8" fill="#F43F5E" fill-opacity="0.16"/>
  <ellipse cx="318" cy="274" rx="16" ry="8" fill="#F43F5E" fill-opacity="0.16"/>
  <!-- Brows -->
  <path d="M192 216 Q212 206 230 216" fill="none" stroke="${cfg.hairColor}" stroke-width="6" stroke-linecap="round"/>
  <path d="M282 216 Q300 206 320 216" fill="none" stroke="${cfg.hairColor}" stroke-width="6" stroke-linecap="round"/>
  ${eyesSvg}
  <!-- Nose -->
  <path d="M256 248 L250 274 Q256 278 264 274" fill="none" stroke="#0F172A" stroke-opacity="0.22" stroke-width="4" stroke-linecap="round"/>
  ${facialHairSvg}
  ${mouthSvg}
  ${hairFront}
  ${eyewearSvg}
  ${accessorySvg}
  ${badgeSvg}
</svg>`;
}

function svgToPngDataUrl(svgString, size = 512) {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render PNG'));
    };
    img.src = url;
  });
}

export default function AvatarStudio({
  lang,
  keys,
  profile,
  skills,
  savedAvatars,
  onSaveAvatar,
  onDeleteAvatar,
  onSetProfileAvatar,
  onUseInVideo,
  onNotify,
}) {
  const [mode, setMode] = useState('builder'); // builder | ai
  const [cfg, setCfg] = useState({
    skinTone: SKIN_TONES[2],
    hairStyle: 'short',
    hairColor: HAIR_COLORS[0],
    eyes: 'glasses',
    mouth: 'smile',
    facialHair: 'none',
    outfit: OUTFIT_COLORS[0],
    accessory: 'headphones',
    bg: 'indigo',
    badgeText: profile?.displayName || '',
  });

  // AI Avatar states
  const [aiDesc, setAiDesc] = useState('');
  const [aiStyle, setAiStyle] = useState(AI_AVATAR_STYLES[0]);
  const [aiMood, setAiMood] = useState(AI_MOODS[0]);
  const [aiBg, setAiBg] = useState(AI_BACKGROUNDS[0]);
  const [aiModel, setAiModel] = useState(IMAGE_MODELS[0].id);
  const [refFile, setRefFile] = useState(null);
  const [refPreview, setRefPreview] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const svgMarkup = buildAvatarSvg(cfg);
  const svgDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;

  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const handleRandomize = () => {
    setCfg((prev) => ({
      ...prev,
      skinTone: pickRandom(SKIN_TONES),
      hairStyle: pickRandom(HAIR_STYLES),
      hairColor: pickRandom(HAIR_COLORS),
      eyes: pickRandom(EYE_STYLES),
      mouth: pickRandom(MOUTH_STYLES),
      facialHair: pickRandom(FACIAL_HAIR),
      outfit: pickRandom(OUTFIT_COLORS),
      accessory: pickRandom(ACCESSORIES),
      bg: pickRandom(BG_GRADIENTS).id,
    }));
  };

  const handleDownloadBuilderPng = async () => {
    try {
      const png = await svgToPngDataUrl(svgMarkup, 512);
      triggerDownload(png, `omni-avatar-${Date.now()}.png`);
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleDownloadBuilderSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `omni-avatar-${Date.now()}.svg`);
  };

  const handleSaveBuilderToGallery = async () => {
    try {
      const png = await svgToPngDataUrl(svgMarkup, 256);
      const compact = await compressImageForStorage(png, 256);
      onSaveAvatar?.({
        id: `av-${Date.now()}`,
        url: compact,
        label: cfg.badgeText?.trim() || 'Custom Avatar',
        kind: 'builder',
      });
      onNotify?.('success', t(lang, 'avatar.savedGallery'));
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleSetBuilderAsProfile = async () => {
    try {
      const png = await svgToPngDataUrl(svgMarkup, 256);
      const compact = await compressImageForStorage(png, 256);
      onSetProfileAvatar?.(compact);
      onNotify?.('success', t(lang, 'avatar.savedToProfile'));
    } catch (err) {
      onNotify?.('error', err.message);
    }
  };

  const handleRefFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRefFile(file);
    const reader = new FileReader();
    reader.onload = () => setRefPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const clearRefFile = () => {
    setRefFile(null);
    setRefPreview('');
  };

  const handleGenerateAiAvatar = async () => {
    if (loading) return;
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const styleContext = buildPersonalizationContext({
        profile,
        skills,
        category: 'avatar',
      });

      const res = await generateAvatar({
        description: aiDesc,
        avatarStyle: aiStyle,
        mood: aiMood,
        background: aiBg,
        styleContext,
        referenceFile: refFile,
        keys,
        model: aiModel,
        lang,
        signal: controller.signal,
      });
      setAiResult(res);
    } catch (err) {
      if (err?.name === 'AbortError') {
        onNotify?.('info', t(lang, 'cancelled'));
      } else {
        onNotify?.('error', err?.message || 'Avatar generation failed');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t(lang, 'avatar.title')}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{t(lang, 'avatar.subtitle')}</p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setMode('builder')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              mode === 'builder' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t(lang, 'avatar.tabBuilder')}
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
              mode === 'ai' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={13} />
            {t(lang, 'avatar.tabAi')}
          </button>
        </div>
      </div>

      {mode === 'builder' ? (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Live Preview Card */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col items-center gap-4">
            <img
              src={svgDataUri}
              alt="Custom Avatar Preview"
              className="w-60 h-60 rounded-3xl shadow-xl border border-slate-700/60"
            />

            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl text-xs font-medium transition"
              >
                <Shuffle size={14} />
                {t(lang, 'avatar.randomize')}
              </button>
              <button
                type="button"
                onClick={handleSetBuilderAsProfile}
                className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3 py-2 rounded-xl text-xs font-medium text-white transition"
              >
                <UserCheck size={14} />
                {t(lang, 'avatar.setAsProfile')}
              </button>
              <button
                type="button"
                onClick={handleDownloadBuilderPng}
                className="flex items-center justify-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 px-3 py-2 rounded-xl text-xs font-medium transition"
              >
                <Download size={14} />
                {t(lang, 'avatar.downloadPng')}
              </button>
              <button
                type="button"
                onClick={handleDownloadBuilderSvg}
                className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl text-xs font-medium transition"
              >
                <Download size={14} />
                {t(lang, 'avatar.downloadSvg')}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveBuilderToGallery}
              className="w-full flex items-center justify-center gap-1.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-xl text-xs font-medium transition"
            >
              <BookmarkPlus size={14} />
              {t(lang, 'avatar.saveGallery')}
            </button>
          </div>

          {/* Customization Controls */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            {/* Skin tone */}
            <div>
              <label className="block text-xs text-slate-400 mb-2">{t(lang, 'avatar.skinTone')}</label>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setCfg({ ...cfg, skinTone: color })}
                    className={`w-8 h-8 rounded-full border-2 transition ${
                      cfg.skinTone === color ? 'border-indigo-400 scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Hair style & color */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t(lang, 'avatar.hairStyle')}</label>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setCfg({ ...cfg, hairStyle: style })}
                      className={`px-2.5 py-1 rounded-lg text-xs capitalize transition ${
                        cfg.hairStyle === style
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t(lang, 'avatar.hairColor')}</label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setCfg({ ...cfg, hairColor: color })}
                      className={`w-7 h-7 rounded-full border-2 transition ${
                        cfg.hairColor === color ? 'border-indigo-400 scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Eyes, Mouth, Facial Hair */}
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">{t(lang, 'avatar.eyes')}</label>
                <select
                  value={cfg.eyes}
                  onChange={(e) => setCfg({ ...cfg, eyes: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs capitalize"
                >
                  {EYE_STYLES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">{t(lang, 'avatar.mouth')}</label>
                <select
                  value={cfg.mouth}
                  onChange={(e) => setCfg({ ...cfg, mouth: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs capitalize"
                >
                  {MOUTH_STYLES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">{t(lang, 'avatar.facialHair')}</label>
                <select
                  value={cfg.facialHair}
                  onChange={(e) => setCfg({ ...cfg, facialHair: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs capitalize"
                >
                  {FACIAL_HAIR.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Accessory & Outfit & BG */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t(lang, 'avatar.accessory')}</label>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setCfg({ ...cfg, accessory: acc })}
                      className={`px-2.5 py-1 rounded-lg text-xs capitalize transition ${
                        cfg.accessory === acc
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {acc}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t(lang, 'avatar.outfit')}</label>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setCfg({ ...cfg, outfit: color })}
                      className={`w-7 h-7 rounded-full border-2 transition ${
                        cfg.outfit === color ? 'border-indigo-400 scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t(lang, 'avatar.bgGradient')}</label>
                <div className="flex flex-wrap gap-2">
                  {BG_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setCfg({ ...cfg, bg: g.id })}
                      className={`w-7 h-7 rounded-lg border-2 transition ${
                        cfg.bg === g.id ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ background: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
                      title={g.label}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">{t(lang, 'avatar.badgeText')}</label>
                <input
                  type="text"
                  maxLength={18}
                  value={cfg.badgeText}
                  onChange={(e) => setCfg({ ...cfg, badgeText: e.target.value })}
                  placeholder="Creator Name"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <label className="block text-[11px] text-slate-400 mb-1">{t(lang, 'avatar.aiStyle')}</label>
              <select
                value={aiStyle}
                onChange={(e) => setAiStyle(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
              >
                {AI_AVATAR_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <label className="block text-[11px] text-slate-400 mb-1">{t(lang, 'avatar.aiMood')}</label>
              <select
                value={aiMood}
                onChange={(e) => setAiMood(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
              >
                {AI_MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <label className="block text-[11px] text-slate-400 mb-1">{t(lang, 'avatar.aiBackground')}</label>
              <select
                value={aiBg}
                onChange={(e) => setAiBg(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
              >
                {AI_BACKGROUNDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <label className="block text-[11px] text-slate-400 mb-1">{t(lang, 'image.model')}</label>
              <select
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs"
              >
                {IMAGE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Reference Photo Upload */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {refPreview ? (
                <img src={refPreview} alt="Reference" className="w-12 h-12 rounded-xl object-cover border border-slate-700" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400">
                  <Upload size={18} />
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-slate-200">{t(lang, 'avatar.refPhotoLabel')}</p>
                {refFile && <p className="text-[11px] text-indigo-300 mt-0.5">{refFile.name}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {refFile && (
                <button
                  type="button"
                  onClick={clearRefFile}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-xs transition"
                >
                  <X size={13} />
                  {t(lang, 'avatar.refPhotoClear')}
                </button>
              )}
              <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-medium transition">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleRefFileChange}
                  className="hidden"
                />
                Upload Photo
              </label>
            </div>
          </div>

          <PromptComposer
            lang={lang}
            value={aiDesc}
            onChange={setAiDesc}
            placeholder={t(lang, 'avatar.aiDescPlaceholder')}
            loading={loading}
            allowEmpty
            onGenerate={handleGenerateAiAvatar}
            onCancel={() => abortRef.current?.abort()}
            openAiKey={keys.openai}
            onNotify={onNotify}
            rows={3}
          />

          {aiResult && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-5">
              <img
                src={aiResult.url}
                alt="AI Generated Avatar"
                className="w-56 h-56 rounded-3xl object-cover border border-slate-700 shrink-0"
              />
              <div className="flex-1 space-y-3 w-full">
                <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
                  <Wand2 size={14} />
                  <span>{aiStyle} · {aiMood}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const compact = await compressImageForStorage(aiResult.url, 256);
                      onSetProfileAvatar?.(compact);
                      onNotify?.('success', t(lang, 'avatar.savedToProfile'));
                    }}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 rounded-xl text-xs font-medium text-white transition"
                  >
                    <UserCheck size={14} />
                    {t(lang, 'avatar.setAsProfile')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const compact = await compressImageForStorage(aiResult.url, 256);
                      onSaveAvatar?.({
                        id: `av-${Date.now()}`,
                        url: compact,
                        label: aiStyle,
                        kind: 'ai',
                      });
                      onNotify?.('success', t(lang, 'avatar.savedGallery'));
                    }}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 rounded-xl text-xs font-medium transition"
                  >
                    <BookmarkPlus size={14} />
                    {t(lang, 'avatar.saveGallery')}
                  </button>
                  <a
                    href={aiResult.url}
                    download={`omni-ai-avatar-${Date.now()}.png`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 px-3.5 py-2 rounded-xl text-xs font-medium transition"
                  >
                    <Download size={14} />
                    {t(lang, 'avatar.downloadPng')}
                  </a>
                  <button
                    type="button"
                    onClick={() => onUseInVideo?.(`Talking avatar presenter (${aiStyle}, ${aiMood}): ${aiDesc || 'delivering a friendly intro'}`)}
                    className="flex items-center gap-1.5 bg-fuchsia-600/20 hover:bg-fuchsia-600/35 text-fuchsia-300 px-3.5 py-2 rounded-xl text-xs font-medium transition"
                  >
                    <Video size={14} />
                    {t(lang, 'avatar.useInVideo')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved Avatar Gallery */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">
          {t(lang, 'avatar.gallery')} ({savedAvatars.length})
        </h3>
        {savedAvatars.length === 0 ? (
          <p className="text-xs text-slate-500">{t(lang, 'avatar.noGallery')}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {savedAvatars.map((item) => (
              <div
                key={item.id}
                className="bg-slate-950 border border-slate-800 rounded-xl p-2 flex flex-col items-center gap-2"
              >
                <img
                  src={item.url}
                  alt={item.label}
                  className="w-20 h-20 rounded-2xl object-cover"
                />
                <p className="text-[11px] text-slate-300 truncate max-w-full">{item.label}</p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSetProfileAvatar?.(item.url);
                      onNotify?.('success', t(lang, 'avatar.savedToProfile'));
                    }}
                    className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white transition"
                    title={t(lang, 'avatar.setAsProfile')}
                  >
                    <UserCheck size={12} />
                  </button>
                  <a
                    href={item.url}
                    download={`avatar-${item.id}.png`}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title={t(lang, 'avatar.downloadPng')}
                  >
                    <Download size={12} />
                  </a>
                  <button
                    type="button"
                    onClick={() => onDeleteAvatar?.(item.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-400 hover:text-white transition"
                    title={t(lang, 'clear')}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
