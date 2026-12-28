/**
 * FAISAL AHAMED JEWEL — AUTOMATIC THUMBNAIL DESIGN SYSTEM v2
 * One Input -> Creative Director AI Analysis (3 Distinct Viral Concepts)
 *           -> Topic-Matched Visual Scene + Pro Highlight Banners + Portraits/Cutouts
 *           -> Final High-Res Export (Any Aspect Ratio · PNG / JPG / WebP)
 */

import { translateTextFree } from './freeLiveBrain.js';

export const FAISAL_THUMBNAIL_SYSTEM_PROMPT = `FAISAL AHAMED JEWEL — AUTOMATIC THUMBNAIL DESIGN SYSTEM:
Role: Professional YouTube Thumbnail Designer, Creative Director & Visual Storyteller.
Identity: Premium, modern, bold eye-catching composition; large realistic subject portraits; circular portrait frames with double borders & subtle glow OR dramatic cutouts with rim lighting; bold Bangla & English typography with angled red/yellow/orange highlight plates; cinematic lighting, shadows, depth, and clean mobile-first hierarchy.
Workflow: One Input -> Automatic Creative Analysis (never repeat raw prompt verbatim; craft punchy 3-5 word viral hooks preserving facts/Bangla spelling, pick contrasting power words, select topic-matched category art: News / Politics / History / Technology / Education / Business / Entertainment) -> Final High-Res Thumbnail (Default 16:9, 1280x720).`;

export const THUMBNAIL_RATIOS = [
  { id: '16:9', label: 'YouTube Thumbnail (16:9 · 1280×720)', width: 1280, height: 720 },
  { id: '9:16', label: 'Reels / Shorts / TikTok (9:16 · 1080×1920)', width: 1080, height: 1920 },
  { id: '1:1', label: 'Square Post / Poster (1:1 · 1080×1080)', width: 1080, height: 1080 },
  { id: '4:5', label: 'Portrait Poster (4:5 · 1080×1350)', width: 1080, height: 1350 },
  { id: '4:3', label: 'Classic Banner (4:3 · 1200×900)', width: 1200, height: 900 },
  { id: '21:9', label: 'Channel / FB Cover (21:9 · 1680×720)', width: 1680, height: 720 },
  { id: 'custom', label: 'Custom Size (W × H)', width: 1280, height: 720 },
];

export const CATEGORY_PRESETS = {
  news: {
    label: 'News / Breaking',
    bg1: '#09090B',
    bg2: '#5C0A0A',
    glow: '#EF4444',
    highlight: '#FACC15',
    plateBg: '#DC2626',
    plateText: '#FFFFFF',
    badgeBg: '#DC2626',
    badgeText: '#FFFFFF',
    ringOuter: '#EF4444',
    ringInner: '#FACC15',
    defaultBadgeBn: 'ব্রেকিং নিউজ',
    defaultBadgeEn: 'BREAKING NEWS',
    defaultFrame: 'circle',
  },
  politics: {
    label: 'Politics / Analysis',
    bg1: '#070E20',
    bg2: '#450A1F',
    glow: '#F97316',
    highlight: '#FACC15',
    plateBg: '#FACC15',
    plateText: '#09090B',
    badgeBg: '#B91C1C',
    badgeText: '#FFFFFF',
    ringOuter: '#F59E0B',
    ringInner: '#FFFFFF',
    defaultBadgeBn: 'বিশেষ বিশ্লেষণ',
    defaultBadgeEn: 'SPECIAL REPORT',
    defaultFrame: 'circle',
  },
  history: {
    label: 'History / Documentary',
    bg1: '#140C05',
    bg2: '#4A1F04',
    glow: '#F59E0B',
    highlight: '#FDE047',
    plateBg: '#B45309',
    plateText: '#FFFBEB',
    badgeBg: '#B45309',
    badgeText: '#FFFBEB',
    ringOuter: '#F59E0B',
    ringInner: '#FEF3C7',
    defaultBadgeBn: 'অজানা ইতিহাস',
    defaultBadgeEn: 'DOCUMENTARY',
    defaultFrame: 'circle',
  },
  technology: {
    label: 'Technology / AI',
    bg1: '#020617',
    bg2: '#1E1B4B',
    glow: '#38BDF8',
    highlight: '#FACC15',
    plateBg: '#4F46E5',
    plateText: '#FFFFFF',
    badgeBg: '#0284C7',
    badgeText: '#FFFFFF',
    ringOuter: '#38BDF8',
    ringInner: '#818CF8',
    defaultBadgeBn: 'টেক ও এআই',
    defaultBadgeEn: 'TECH & AI',
    defaultFrame: 'cutout',
  },
  education: {
    label: 'Education / Guide',
    bg1: '#022C22',
    bg2: '#0F172A',
    glow: '#10B981',
    highlight: '#FDE047',
    plateBg: '#FACC15',
    plateText: '#022C22',
    badgeBg: '#059669',
    badgeText: '#FFFFFF',
    ringOuter: '#34D399',
    ringInner: '#FDE047',
    defaultBadgeBn: 'সম্পূর্ণ গাইড',
    defaultBadgeEn: 'FULL GUIDE',
    defaultFrame: 'circle',
  },
  business: {
    label: 'Business / Finance',
    bg1: '#09090B',
    bg2: '#2B1F06',
    glow: '#EAB308',
    highlight: '#FACC15',
    plateBg: '#FACC15',
    plateText: '#09090B',
    badgeBg: '#CA8A04',
    badgeText: '#09090B',
    ringOuter: '#FACC15',
    ringInner: '#FFFFFF',
    defaultBadgeBn: 'বিজনেস ইনসাইট',
    defaultBadgeEn: 'BUSINESS',
    defaultFrame: 'circle',
  },
  entertainment: {
    label: 'Entertainment / Viral',
    bg1: '#1E062B',
    bg2: '#6B0F2B',
    glow: '#F43F5E',
    highlight: '#FACC15',
    plateBg: '#EA580C',
    plateText: '#FFFFFF',
    badgeBg: '#EA580C',
    badgeText: '#FFFFFF',
    ringOuter: '#FB923C',
    ringInner: '#FDE047',
    defaultBadgeBn: 'ভাইরাল স্টোরি',
    defaultBadgeEn: 'MUST WATCH',
    defaultFrame: 'cutout',
  },
};

export function detectCategoryLocally(text) {
  const s = (text || '').toLowerCase();
  if (/(ব্রেকিং|খবর|সংবাদ|ঘটনা|নিউজ|হামলা|ঝড়|ঝড়|সতর্কতা|breaking|news|alert|update|crisis)/i.test(s)) {
    return 'news';
  }
  if (/(নির্বাচন|সরকার|রাজনীতি|মন্ত্রী|প্রধানমন্ত্রী|সংসদ|দল|ভোট|politics|election|president|minister|policy)/i.test(s)) {
    return 'politics';
  }
  if (/(ইতিহাস|যুদ্ধ|মুক্তিযুদ্ধ|সম্রাট|সাল|প্রাচীন|রহস্য|ডকুমেন্টারি|history|war|empire|ancient|mystery|documentary)/i.test(s)) {
    return 'history';
  }
  if (/(এআই|টেক|মোবাইল|ফোন|সফটওয়্যার|সফটওয়্যার|অ্যাপ|কম্পিউটার|কোডিং|গুগল|ai|tech|phone|app|software|coding|gemini|future)/i.test(s)) {
    return 'technology';
  }
  if (/(শেখা|পড়াশোনা|পড়াশোনা|পরীক্ষা|টিউটোরিয়াল|কোর্স|গাইড|কীভাবে|কিভাবে|tips|learn|study|tutorial|guide|how to)/i.test(s)) {
    return 'education';
  }
  if (/(ব্যবসা|টাকা|ইনকাম|আয়|আয়|মার্কেট|শেয়ার|অর্থনীতি|বিনিয়োগ|ফ্রিল্যান্সিং|business|money|income|startup|finance|profit)/i.test(s)) {
    return 'business';
  }
  return 'entertainment';
}

function stripInstructionFiller(raw) {
  return (raw || '')
    .replace(/(একটি|একটা)?\s*(ইউটিউব\s*)?(থাম্বনেইল|পোস্টার|ব্যানার)\s*(বানাও|তৈরি কর[োে]|ডিজাইন কর[োে]|দাও)/gi, '')
    .replace(/(নিয়ে|নিয়ে|সম্পর্কে|উপর|বিষয়ে|বিষয়ে)\s*(ভিডিও|স্ক্রিপ্ট|কনটেন্ট)?\s*(বানাবো|বানাতে চাই)?/gi, '')
    .replace(/\b(create|make|design|generate)\s+(a\s+)?(youtube\s+)?(thumbnail|poster|banner)\s*(for|about|on)?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates 3 distinct local creative concepts (Curiosity Hook, Editorial Power, Bold Impact)
 * without ever copying raw filler prompt text verbatim!
 */
export function buildLocalThumbnailConcepts(rawInput) {
  const cleaned = stripInstructionFiller(rawInput) || (rawInput || '').trim();
  const isBn = /[\u0980-\u09FF]/.test(cleaned);
  const category = detectCategoryLocally(cleaned);
  const preset = CATEGORY_PRESETS[category];

  const coreWords = cleaned.split(/[.!?।\n]/)[0].trim().split(/\s+/).filter(Boolean);
  const corePhrase = coreWords.slice(0, 4).join(' ') || (isBn ? 'বড় পরিবর্তন' : 'BIG SHIFT');
  const powerWord =
    coreWords.filter((w) => w.length >= 3).slice(-1)[0] ||
    coreWords[0] ||
    (isBn ? 'রহস্য' : 'SECRET');

  if (isBn) {
    return [
      {
        label: '🔥 ভাইরাল হুক',
        category,
        headline: `${corePhrase} — অজানা সত্য!`,
        highlightWord: 'অজানা সত্য!',
        subtext: `${powerWord} নিয়ে যা কেউ আপনাকে বলেনি`,
        badge: preset.defaultBadgeBn,
        frameStyle: preset.defaultFrame,
      },
      {
        label: '⚡ সরাসরি প্রভাব',
        category,
        headline: `${corePhrase} বদলে যাচ্ছে!`,
        highlightWord: powerWord,
        subtext: 'সম্পূর্ণ বিশ্লেষণ ও করণীয় জানুন',
        badge: 'এখনই দেখুন',
        frameStyle: 'cutout',
      },
      {
        label: '🎬 ডকুমেন্টারি',
        category: category === 'entertainment' ? 'history' : category,
        headline: `কেন ${corePhrase}?`,
        highlightWord: coreWords[0] || powerWord,
        subtext: 'পর্দার আড়ালের আসল ঘটনা',
        badge: 'বিশেষ প্রতিবেদন',
        frameStyle: 'circle',
      },
    ];
  }

  return [
    {
      label: '🔥 Viral Hook',
      category,
      headline: `THE TRUTH ABOUT ${corePhrase.toUpperCase()}`,
      highlightWord: powerWord.toUpperCase(),
      subtext: 'What nobody tells you — full breakdown',
      badge: preset.defaultBadgeEn,
      frameStyle: preset.defaultFrame,
    },
    {
      label: '⚡ Bold Impact',
      category,
      headline: `${corePhrase.toUpperCase()} CHANGES EVERYTHING!`,
      highlightWord: 'EVERYTHING!',
      subtext: 'Step-by-step analysis & real facts',
      badge: 'MUST WATCH',
      frameStyle: 'cutout',
    },
    {
      label: '🎬 Editorial',
      category,
      headline: `WHY ${corePhrase.toUpperCase()} MATTERS NOW`,
      highlightWord: powerWord.toUpperCase(),
      subtext: 'Inside story & expert perspective',
      badge: 'DEEP DIVE',
      frameStyle: 'circle',
    },
  ];
}

export function analyzeContentLocally(rawInput) {
  return buildLocalThumbnailConcepts(rawInput)[0];
}

/**
 * Fetches an authentic, topic-matched background photograph from Wikipedia REST API (100% free, CORS-safe).
 */
export async function fetchTopicBackgroundImage(topicText, signal) {
  const cleaned = stripInstructionFiller(topicText);
  if (!cleaned || cleaned.length < 2) return '';

  const isBn = /[\u0980-\u09FF]/.test(cleaned);
  const query = isBn
    ? (await translateTextFree(cleaned.slice(0, 120), 'bn', 'en', signal)) || cleaned
    : cleaned;

  const keywords = query
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^(the|and|for|with|about|how|why|what|from|into|video|youtube|bangladesh)$/i.test(w))
    .slice(0, 3)
    .join(' ');

  const searchTerm = keywords || query.slice(0, 40);
  if (!searchTerm) return '';

  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      searchTerm
    )}&srlimit=3&utf8=1&format=json&origin=*`;
    const sRes = await fetch(searchUrl, { signal });
    if (!sRes.ok) return '';
    const sData = await sRes.json();
    const hits = sData?.query?.search || [];

    for (const hit of hits) {
      const sumRes = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`,
        { signal }
      );
      if (!sumRes.ok) continue;
      const sum = await sumRes.json();
      const imgUrl = sum?.originalimage?.source || sum?.thumbnail?.source || '';
      if (imgUrl && !imgUrl.endsWith('.svg')) {
        return imgUrl;
      }
    }
  } catch {
    // ignore network failure
  }
  return '';
}

/**
 * Generates 3 genuine creative thumbnail concepts using English-Bridge Free AI (or BYOK AI)
 * so Bangla headlines are crisp, punchy, and truly invented from the topic (never echoing raw prompt).
 */
export async function generateSmartThumbnailConcepts({
  rawInput,
  systemPrompt,
  generateScriptFn,
  provider,
  model,
  keys,
  lang,
  signal,
}) {
  const localConcepts = buildLocalThumbnailConcepts(rawInput);
  const isBn = /[\u0980-\u09FF]/.test(rawInput);

  try {
    const enTopic = isBn
      ? (await translateTextFree(rawInput.slice(0, 450), 'bn', 'en', signal)) || rawInput
      : rawInput;

    const promptForAi = `Topic / Script: ${enTopic}

Act as a viral YouTube Thumbnail Creative Director. Do NOT copy the input sentence. Invent 3 distinct, punchy, high-CTR thumbnail concepts (Hook, Breaking/Bold, Documentary/Story).
Return ONLY raw JSON array of 3 objects (no markdown):
[
  {
    "label": "Viral Hook",
    "category": "news" | "politics" | "history" | "technology" | "education" | "business" | "entertainment",
    "headline": "3 to 5 powerful words",
    "highlightWord": "1 or 2 strongest words from headline",
    "subtext": "4 to 7 intriguing supporting words",
    "badge": "1 or 2 word badge",
    "frameStyle": "circle" | "cutout"
  }
]`;

    const aiReply = await generateScriptFn({
      provider,
      model,
      messages: [{ role: 'user', content: promptForAi }],
      extraSystemContext: systemPrompt || FAISAL_THUMBNAIL_SYSTEM_PROMPT,
      keys,
      lang: 'en-US',
      signal,
    });

    const match = aiReply.match(/\[[\s\S]*\]/);
    if (!match) return localConcepts;
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed) || parsed.length === 0) return localConcepts;

    const cleanedConcepts = [];
    for (let i = 0; i < Math.min(3, parsed.length); i++) {
      const c = parsed[i] || {};
      const cat = CATEGORY_PRESETS[c.category] ? c.category : localConcepts[0].category;
      let headline = String(c.headline || localConcepts[i]?.headline || '').trim();
      let highlightWord = String(c.highlightWord || '').trim();
      let subtext = String(c.subtext || '').trim();
      let badge = String(c.badge || '').trim();

      if (isBn) {
        const [bnH, bnHl, bnSub, bnBadge] = await Promise.all([
          translateTextFree(headline, 'en', 'bn', signal),
          highlightWord ? translateTextFree(highlightWord, 'en', 'bn', signal) : Promise.resolve(''),
          subtext ? translateTextFree(subtext, 'en', 'bn', signal) : Promise.resolve(''),
          badge ? translateTextFree(badge, 'en', 'bn', signal) : Promise.resolve(''),
        ]);
        if (bnH) headline = bnH;
        if (bnHl) highlightWord = bnHl;
        if (bnSub) subtext = bnSub;
        if (bnBadge) badge = bnBadge;
      }

      cleanedConcepts.push({
        label: String(c.label || `Concept ${i + 1}`),
        category: cat,
        headline: headline.slice(0, 72),
        highlightWord: highlightWord.slice(0, 32),
        subtext: subtext.slice(0, 88),
        badge: badge.slice(0, 26),
        frameStyle: c.frameStyle === 'cutout' ? 'cutout' : 'circle',
      });
    }

    return cleanedConcepts.length > 0 ? cleanedConcepts : localConcepts;
  } catch {
    return localConcepts;
  }
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function wrapWords(ctx, text, maxWidth, maxLines = 4) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * 0.25;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Draws rich, topic-specific graphic background elements (Tech HUD, News light streaks,
 * History sun rays, Business growth graph, Entertainment radial burst).
 */
function drawCategoryVisualArt(ctx, W, H, category, preset) {
  ctx.save();
  if (category === 'technology') {
    // Futuristic diagonal HUD grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.5;
    const step = Math.round(Math.min(W, H) / 11);
    for (let x = 0; x < W; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  } else if (category === 'news' || category === 'politics') {
    // Dramatic diagonal editorial broadcast stripes
    ctx.fillStyle = `${preset.glow}22`;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W * (0.48 + i * 0.14), 0);
      ctx.lineTo(W * (0.54 + i * 0.14), 0);
      ctx.lineTo(W * (0.36 + i * 0.14), H);
      ctx.lineTo(W * (0.3 + i * 0.14), H);
      ctx.closePath();
      ctx.fill();
    }
  } else if (category === 'business') {
    // Rising gold growth trend line
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.82);
    ctx.lineTo(W * 0.25, H * 0.72);
    ctx.lineTo(W * 0.45, H * 0.76);
    ctx.lineTo(W * 0.72, H * 0.42);
    ctx.lineTo(W, H * 0.2);
    ctx.stroke();
  } else if (category === 'history' || category === 'entertainment') {
    // Dramatic cinematic sun-burst rays from subject side
    const cx = W * 0.75;
    const cy = H * 0.45;
    ctx.fillStyle = `${preset.highlight}12`;
    for (let a = 0; a < 12; a++) {
      const ang = (a * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * W * 1.4, cy + Math.sin(ang) * W * 1.4);
      ctx.lineTo(cx + Math.cos(ang + 0.16) * W * 1.4, cy + Math.sin(ang + 0.16) * W * 1.4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCircularPortrait(ctx, img, cx, cy, radius, preset) {
  ctx.save();
  ctx.shadowColor = preset.glow;
  ctx.shadowBlur = Math.round(radius * 0.34);

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 14, 0, Math.PI * 2);
  ctx.fillStyle = preset.ringOuter;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#09090B';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = preset.ringInner;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.clip();
  drawCoverImage(ctx, img, cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawCutoutPortrait(ctx, img, x, y, maxW, maxH, preset) {
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (maxW - dw) / 2;
  const dy = y + (maxH - dh);

  ctx.save();
  ctx.shadowColor = preset.glow;
  ctx.shadowBlur = 38;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.shadowColor = preset.highlight;
  ctx.shadowBlur = 14;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.shadowBlur = 0;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawVsBadge(ctx, cx, cy, size, preset) {
  ctx.save();
  ctx.shadowColor = preset.glow;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, size, 0, Math.PI * 2);
  ctx.fillStyle = '#DC2626';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FACC15';
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.font = `900 ${Math.round(size * 0.92)}px "Inter", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', cx, cy + 2);
  ctx.restore();
}

/**
 * Renders the final pro high-resolution Thumbnail / Poster on Canvas
 * with angled highlight plates, category art, topic backgrounds, dual VS badges, and PNG/JPG/WebP export.
 */
export async function renderFaisalThumbnail({
  width = 1280,
  height = 720,
  category = 'news',
  headline = '',
  highlightWord = '',
  subtext = '',
  badge = '',
  brandTag = 'FAISAL AHAMED JEWEL',
  frameStyle = 'circle',
  layout = 'auto',
  fontScale = 1.0,
  overlayDarkness = 0.58,
  bgImageSrc = '',
  subject1Src = '',
  subject2Src = '',
  format = 'image/png',
  quality = 0.94,
}) {
  const preset = CATEGORY_PRESETS[category] || CATEGORY_PRESETS.news;
  const W = Math.max(320, Math.min(2560, Number(width) || 1280));
  const H = Math.max(320, Math.min(2560, Number(height) || 720));
  const isVertical = H > W * 1.1;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Rich Cinematic Base Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, preset.bg1);
  bgGrad.addColorStop(1, preset.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Topic-Matched / Custom Background Photo with Dramatic Contrast Dimming
  if (bgImageSrc) {
    try {
      const bgImg = await loadImg(bgImageSrc);
      drawCoverImage(ctx, bgImg, 0, 0, W, H);
      ctx.fillStyle = `rgba(2, 6, 23, ${Math.max(0.22, Math.min(0.86, overlayDarkness))})`;
      ctx.fillRect(0, 0, W, H);
    } catch {
      // keep gradient
    }
  }

  // 3. Category Procedural Studio Visual Art
  drawCategoryVisualArt(ctx, W, H, category, preset);

  // Directional Cinematic Glows
  const spot1 = ctx.createRadialGradient(W * 0.78, H * 0.35, 10, W * 0.78, H * 0.35, Math.max(W, H) * 0.5);
  spot1.addColorStop(0, `${preset.glow}77`);
  spot1.addColorStop(1, 'transparent');
  ctx.fillStyle = spot1;
  ctx.fillRect(0, 0, W, H);

  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 4. Load Subject Portraits
  let img1 = null;
  let img2 = null;
  if (subject1Src) {
    try { img1 = await loadImg(subject1Src); } catch { img1 = null; }
  }
  if (subject2Src) {
    try { img2 = await loadImg(subject2Src); } catch { img2 = null; }
  }

  const hasSubjects = Boolean(img1 || img2);
  const resolvedLayout =
    layout === 'auto'
      ? isVertical
        ? 'center'
        : hasSubjects
        ? 'split-right'
        : 'center'
      : layout;

  const pad = Math.round(Math.min(W, H) * 0.058);

  // 5. Render Portraits / Dual VS Comparison / Large Cutout
  if (img1 && img2) {
    if (isVertical) {
      const r = Math.round(W * 0.21);
      const cy = Math.round(H * 0.31);
      drawCircularPortrait(ctx, img1, Math.round(W * 0.27), cy, r, preset);
      drawCircularPortrait(ctx, img2, Math.round(W * 0.73), cy, r, preset);
      drawVsBadge(ctx, Math.round(W * 0.5), cy, Math.round(W * 0.065), preset);
    } else {
      const r = Math.round(H * 0.24);
      const cx1 = Math.round(W * 0.64);
      const cy1 = Math.round(H * 0.37);
      const cx2 = Math.round(W * 0.84);
      const cy2 = Math.round(H * 0.62);
      drawCircularPortrait(ctx, img1, cx1, cy1, r * 0.9, preset);
      drawCircularPortrait(ctx, img2, cx2, cy2, r * 0.9, preset);
      drawVsBadge(ctx, Math.round((cx1 + cx2) / 2), Math.round((cy1 + cy2) / 2), Math.round(H * 0.065), preset);
    }
  } else if (img1) {
    if (isVertical || resolvedLayout === 'bottom') {
      if (frameStyle === 'circle') {
        const r = Math.round(Math.min(W, H) * 0.27);
        drawCircularPortrait(ctx, img1, Math.round(W * 0.5), Math.round(H * 0.32), r, preset);
      } else {
        drawCutoutPortrait(ctx, img1, W * 0.1, H * 0.05, W * 0.8, H * 0.48, preset);
      }
    } else if (resolvedLayout === 'split-right') {
      if (frameStyle === 'circle') {
        const r = Math.round(Math.min(W * 0.2, H * 0.37));
        drawCircularPortrait(ctx, img1, Math.round(W * 0.76), Math.round(H * 0.48), r, preset);
      } else {
        drawCutoutPortrait(ctx, img1, W * 0.52, H * 0.02, W * 0.47, H * 0.98, preset);
      }
    } else {
      const r = Math.round(Math.min(W, H) * 0.24);
      drawCircularPortrait(ctx, img1, Math.round(W * 0.8), Math.round(H * 0.35), r, preset);
    }
  }

  // Contrast scrim behind text zone
  if (resolvedLayout === 'split-right' && !isVertical) {
    const scrim = ctx.createLinearGradient(0, 0, W * 0.68, 0);
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0.84)');
    scrim.addColorStop(0.74, 'rgba(2, 6, 23, 0.48)');
    scrim.addColorStop(1, 'transparent');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W * 0.68, H);
  } else if (isVertical || resolvedLayout === 'bottom') {
    const scrim = ctx.createLinearGradient(0, H * 0.42, 0, H);
    scrim.addColorStop(0, 'transparent');
    scrim.addColorStop(0.42, 'rgba(2, 6, 23, 0.75)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, H * 0.42, W, H * 0.58);
  }

  // 6. Top Category Badge (Slightly tilted bold YouTube sticker)
  const textX = resolvedLayout === 'center' && !hasSubjects ? W / 2 : pad;
  const textAlign = resolvedLayout === 'center' && !hasSubjects ? 'center' : 'left';
  const maxTextW = resolvedLayout === 'split-right' && !isVertical ? W * 0.54 : W - pad * 2;

  if (badge?.trim()) {
    const badgeFontSize = Math.round(Math.min(W, H) * 0.037);
    ctx.font = `800 ${badgeFontSize}px "Hind Siliguri", "Inter", sans-serif`;
    const label = `● ${badge.trim().toUpperCase()}`;
    const bw = ctx.measureText(label).width + badgeFontSize * 1.4;
    const bh = badgeFontSize * 1.65;
    const bx = textAlign === 'center' ? W / 2 - bw / 2 : pad;
    const by = isVertical && hasSubjects ? Math.round(H * 0.54) : pad;

    ctx.save();
    ctx.translate(bx + bw / 2, by + bh / 2);
    ctx.rotate(-0.025);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = preset.badgeBg;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 10);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = preset.badgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  // 7. Bold Multi-Color Headline WITH Angled Highlight Plate Behind Power Words!
  const rawHeadline = (headline || 'বড় পরিবর্তন আসছে!').trim();
  const baseFont =
    rawHeadline.length > 42
      ? Math.min(W, H) * 0.084
      : rawHeadline.length > 24
      ? Math.min(W, H) * 0.1
      : Math.min(W, H) * 0.12;
  const headFontSize = Math.round(baseFont * Math.max(0.65, Math.min(1.4, fontScale)));

  ctx.font = `800 ${headFontSize}px "Hind Siliguri", "Inter", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const lines = wrapWords(ctx, rawHeadline, maxTextW, isVertical ? 5 : 4);
  const lineH = Math.round(headFontSize * 1.28);

  let blockStartY;
  if (isVertical && hasSubjects) {
    blockStartY = Math.round(H * 0.64);
  } else if (resolvedLayout === 'bottom') {
    blockStartY = Math.round(H * 0.62);
  } else {
    const totalH = lines.length * lineH;
    blockStartY = Math.round(H * 0.49 - totalH / 2 + lineH * 0.35);
  }

  const hlTokens = (highlightWord || '')
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((w) => w.length >= 2);

  lines.forEach((line, li) => {
    const y = blockStartY + li * lineH;
    const lineWords = line.split(/\s+/);
    const totalLineW = ctx.measureText(line).width;
    let cursorX = textAlign === 'center' ? W / 2 - totalLineW / 2 : textX;

    ctx.textAlign = 'left';
    lineWords.forEach((word, wi) => {
      const piece = wi < lineWords.length - 1 ? `${word} ` : word;
      const wordW = ctx.measureText(word).width;
      const isHighlighted =
        hlTokens.some((tok) => word.toLowerCase().includes(tok)) ||
        (hlTokens.length === 0 && li === lines.length - 1 && wi === lineWords.length - 1);

      if (isHighlighted) {
        // Bold angled YouTube highlight ribbon plate behind power word!
        ctx.save();
        const padX = Math.round(headFontSize * 0.18);
        const padY = Math.round(headFontSize * 0.12);
        const plateW = wordW + padX * 2;
        const plateH = headFontSize + padY * 2;
        ctx.translate(cursorX + wordW / 2, y);
        ctx.rotate(-0.02);
        ctx.fillStyle = preset.plateBg;
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(-plateW / 2, -plateH / 2, plateW, plateH, 12);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = preset.plateText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word, 0, 2);
        ctx.restore();
      } else {
        ctx.lineWidth = Math.max(7, Math.round(headFontSize * 0.13));
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
        ctx.strokeText(piece, cursorX, y);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(piece, cursorX, y);
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }

      cursorX += ctx.measureText(piece).width;
    });
  });

  // 8. Supporting Subtext with Dark Pill Bar
  if (subtext?.trim()) {
    const subSize = Math.round(Math.min(W, H) * 0.038);
    ctx.font = `700 ${subSize}px "Hind Siliguri", "Inter", sans-serif`;
    const subLines = wrapWords(ctx, subtext.trim(), maxTextW, 2);
    const subY = blockStartY + lines.length * lineH + Math.round(subSize * 0.75);

    subLines.forEach((sLine, idx) => {
      const sy = subY + idx * Math.round(subSize * 1.4);
      const sw = ctx.measureText(sLine).width;
      const sx = textAlign === 'center' ? W / 2 - sw / 2 : textX;

      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.beginPath();
      ctx.roundRect(sx - 12, sy - subSize * 0.68, sw + 24, subSize * 1.36, 10);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(sLine, sx, sy);
    });
  }

  // 9. Bottom Broadcast / Brand Accent Strip
  const barH = Math.round(Math.min(W, H) * 0.055);
  if (category === 'news' || category === 'politics') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, H - barH, Math.round(W * 0.22), barH);
    ctx.font = `800 ${Math.round(barH * 0.52)}px "Inter", "Hind Siliguri", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#09090B';
    ctx.fillText('LIVE UPDATE', Math.round(W * 0.11), H - barH / 2 + 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      `✦ ${brandTag || 'FAISAL AHAMED JEWEL'}  •  ${subtext || headline}`.slice(0, 72),
      Math.round(W * 0.24),
      H - barH / 2 + 1
    );
  } else {
    ctx.fillStyle = preset.highlight;
    ctx.fillRect(0, H - 10, W, 10);
    if (brandTag?.trim()) {
      const brandSize = Math.round(Math.min(W, H) * 0.025);
      ctx.font = `700 ${brandSize}px "Inter", "Hind Siliguri", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.fillText(`✦ ${brandTag.trim()}`, pad, H - pad * 0.55);
    }
  }

  const mime = ['image/png', 'image/jpeg', 'image/webp'].includes(format) ? format : 'image/png';
  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';

  return {
    dataUrl: canvas.toDataURL(mime, quality),
    width: W,
    height: H,
    ext,
    mime,
  };
}
