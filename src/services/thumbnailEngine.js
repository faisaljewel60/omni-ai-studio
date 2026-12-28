/**
 * FAISAL AHAMED JEWEL — AUTOMATIC THUMBNAIL DESIGN SYSTEM
 * One Input -> Automatic Creative Analysis -> Final High-Res Thumbnail / Poster
 * Supports ANY aspect ratio (default YouTube 16:9 1280x720) & ANY format (PNG / JPG / WebP).
 */

export const FAISAL_THUMBNAIL_SYSTEM_PROMPT = `FAISAL AHAMED JEWEL — AUTOMATIC THUMBNAIL DESIGN SYSTEM:
Role: Professional YouTube Thumbnail Designer, Creative Director & Visual Storyteller.
Identity: Premium, modern, bold eye-catching composition; large realistic subject portraits; circular portrait frames with double borders & subtle glow when appropriate; bold Bangla & English typography; red, yellow, orange, white & black highlights; cinematic lighting, shadows, depth, and clean mobile-first hierarchy.
Workflow: One Input -> Automatic Content Analysis (central message, primary subject, punchy short headline preserving Bangla spelling/facts, supporting text, emotional tone, category style: News / Politics / History / Technology / Education / Business / Entertainment) -> Final High-Res Thumbnail (Default 16:9, 1280x720, Bangla prioritized for Bangla content).`;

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
    bg2: '#450A0A',
    glow: '#DC2626',
    highlight: '#FACC15',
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
    bg1: '#0B1120',
    bg2: '#3B0A1A',
    glow: '#F97316',
    highlight: '#FACC15',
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
    bg1: '#120C06',
    bg2: '#451A03',
    glow: '#D97706',
    highlight: '#FDE047',
    badgeBg: '#B45309',
    badgeText: '#FFFBEB',
    ringOuter: '#F59E0B',
    ringInner: '#FEF3C7',
    defaultBadgeBn: 'ইতিহাসের পাতা',
    defaultBadgeEn: 'DOCUMENTARY',
    defaultFrame: 'circle',
  },
  technology: {
    label: 'Technology / AI',
    bg1: '#020617',
    bg2: '#1E1B4B',
    glow: '#38BDF8',
    highlight: '#FACC15',
    badgeBg: '#4F46E5',
    badgeText: '#FFFFFF',
    ringOuter: '#38BDF8',
    ringInner: '#818CF8',
    defaultBadgeBn: 'টেক ও এআই',
    defaultBadgeEn: 'TECH & AI',
    defaultFrame: 'cutout',
  },
  education: {
    label: 'Education / Guide',
    bg1: '#042F2E',
    bg2: '#0F172A',
    glow: '#10B981',
    highlight: '#FDE047',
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
    bg2: '#27200A',
    glow: '#EAB308',
    highlight: '#F97316',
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
    bg1: '#1E0829',
    bg2: '#6B0F2B',
    glow: '#F43F5E',
    highlight: '#FACC15',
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
  if (/(ব্রেকিং|খবর|সংবাদ|ঘটনা|নিউজ|হামলা|ঝড়|নিহত|breaking|news|alert|update|crisis)/i.test(s)) {
    return 'news';
  }
  if (/(নির্বাচন|সরকার|রাজনীতি|মন্ত্রী|প্রধানমন্ত্রী|সংসদ|দল|ভোট|politics|election|president|minister|policy|diplomacy)/i.test(s)) {
    return 'politics';
  }
  if (/(ইতিহাস|যুদ্ধ|মুক্তিযুদ্ধ|সম্রাট|সাল|প্রাচীন|রহস্য|ডকুমেন্টারি|history|war|empire|ancient|century|mystery|documentary)/i.test(s)) {
    return 'history';
  }
  if (/(এআই|টেক|মোবাইল|ফোন|সফটওয়্যার|অ্যাপ|কম্পিউটার|কোডিং|গুগল|ai|tech|phone|app|software|coding|chatgpt|gemini|future)/i.test(s)) {
    return 'technology';
  }
  if (/(শেখা|পড়াশোনা|পরীক্ষা|টিউটোরিয়াল|কোর্স|গাইড|কীভাবে|কিভাবে|tips|learn|study|tutorial|guide|how to|course)/i.test(s)) {
    return 'education';
  }
  if (/(ব্যবসা|টাকা|ইনকাম|আয়|মার্কেট|শেয়ার|অর্থনীতি|বিনিয়োগ|business|money|income|startup|finance|profit|market)/i.test(s)) {
    return 'business';
  }
  return 'entertainment';
}

/**
 * Automatically extracts punchy headline, highlight words, supporting text, badge & category
 * directly from ANY raw topic, headline, or video script — 100% locally with zero API key!
 */
export function analyzeContentLocally(rawInput) {
  const cleaned = (rawInput || '').replace(/\s+/g, ' ').trim();
  const isBn = /[\u0980-\u09FF]/.test(cleaned);
  const category = detectCategoryLocally(cleaned);
  const preset = CATEGORY_PRESETS[category];

  if (!cleaned) {
    return {
      category,
      headline: isBn ? 'বড় পরিবর্তন আসছে!' : 'BIG SHIFT AHEAD!',
      highlightWord: isBn ? 'পরিবর্তন' : 'SHIFT',
      subtext: isBn ? 'সম্পূর্ণ বিশ্লেষণ দেখুন' : 'Watch the full breakdown',
      badge: isBn ? preset.defaultBadgeBn : preset.defaultBadgeEn,
      frameStyle: preset.defaultFrame,
    };
  }

  const firstSentence = cleaned.split(/[.!?।\n]/)[0].trim() || cleaned;
  const words = firstSentence.split(/\s+/).filter(Boolean);
  const headline = words.slice(0, Math.min(7, words.length)).join(' ');

  // Pick the most impactful word (longest meaningful word in second half) to highlight
  const meaningful = words.slice(0, 7).filter((w) => w.length >= 3);
  const highlightWord =
    meaningful.length > 1
      ? meaningful[meaningful.length - 1]
      : meaningful[0] || '';

  const rest = cleaned.slice(firstSentence.length).replace(/^[.!?\s।]+/, '').trim();
  const subtext = rest
    ? rest.split(/\s+/).slice(0, 9).join(' ')
    : words.length > 7
    ? words.slice(7, 15).join(' ')
    : isBn
    ? 'সম্পূর্ণ সত্য ও বিস্তারিত বিশ্লেষণ'
    : 'Full Story & Deep Breakdown';

  return {
    category,
    headline,
    highlightWord,
    subtext,
    badge: isBn ? preset.defaultBadgeBn : preset.defaultBadgeEn,
    frameStyle: preset.defaultFrame,
  };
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
    sy = (img.height - sh) * 0.25; // favor upper face framing
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawCircularPortrait(ctx, img, cx, cy, radius, preset) {
  ctx.save();
  // Ambient cinematic rim glow
  ctx.shadowColor = preset.glow;
  ctx.shadowBlur = Math.round(radius * 0.28);

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 12, 0, Math.PI * 2);
  ctx.fillStyle = preset.ringOuter;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Inner dark gap
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#09090B';
  ctx.fill();

  // Inner accent border
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = preset.ringInner;
  ctx.fill();

  // Clip portrait preserving identity (center-top crop)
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
  // Rim glow behind subject cutout
  ctx.shadowColor = preset.glow;
  ctx.shadowBlur = 32;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.shadowBlur = 0;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Renders the final high-resolution Thumbnail / Poster on Canvas
 * in ANY requested dimensions and export format ('image/png' | 'image/jpeg' | 'image/webp').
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
  frameStyle = 'circle', // 'circle' | 'cutout'
  layout = 'auto', // 'auto' | 'split-right' | 'center' | 'bottom'
  fontScale = 1.0,
  overlayDarkness = 0.62,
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

  // 1. Cinematic Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, preset.bg1);
  bgGrad.addColorStop(1, preset.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (bgImageSrc) {
    try {
      const bgImg = await loadImg(bgImageSrc);
      drawCoverImage(ctx, bgImg, 0, 0, W, H);
      ctx.fillStyle = `rgba(2, 6, 23, ${Math.max(0.2, Math.min(0.88, overlayDarkness))})`;
      ctx.fillRect(0, 0, W, H);
    } catch {
      // keep gradient if bg load fails
    }
  }

  // Directional cinematic spotlight & depth glows
  const spot1 = ctx.createRadialGradient(W * 0.78, H * 0.32, 10, W * 0.78, H * 0.32, Math.max(W, H) * 0.52);
  spot1.addColorStop(0, `${preset.glow}66`);
  spot1.addColorStop(1, 'transparent');
  ctx.fillStyle = spot1;
  ctx.fillRect(0, 0, W, H);

  const spot2 = ctx.createRadialGradient(W * 0.14, H * 0.85, 10, W * 0.14, H * 0.85, Math.max(W, H) * 0.45);
  spot2.addColorStop(0, `${preset.highlight}30`);
  spot2.addColorStop(1, 'transparent');
  ctx.fillStyle = spot2;
  ctx.fillRect(0, 0, W, H);

  // Subtle dark vignette for focus & contrast
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // 2. Load Subject Portraits (if provided)
  let img1 = null;
  let img2 = null;
  if (subject1Src) {
    try {
      img1 = await loadImg(subject1Src);
    } catch {
      img1 = null;
    }
  }
  if (subject2Src) {
    try {
      img2 = await loadImg(subject2Src);
    } catch {
      img2 = null;
    }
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

  const pad = Math.round(Math.min(W, H) * 0.06);

  // 3. Render Subject Portraits (Circular Double-Ring or Cutout)
  if (img1 && img2) {
    // Dual personality balanced comparison composition
    if (isVertical) {
      const r = Math.round(W * 0.21);
      const cy = Math.round(H * 0.33);
      drawCircularPortrait(ctx, img1, Math.round(W * 0.28), cy, r, preset);
      drawCircularPortrait(ctx, img2, Math.round(W * 0.72), cy, r, preset);
    } else {
      const r = Math.round(H * 0.25);
      const cy = Math.round(H * 0.46);
      drawCircularPortrait(ctx, img1, Math.round(W * 0.63), cy - Math.round(r * 0.22), r * 0.88, preset);
      drawCircularPortrait(ctx, img2, Math.round(W * 0.83), cy + Math.round(r * 0.28), r * 0.88, preset);
    }
  } else if (img1) {
    if (isVertical || resolvedLayout === 'bottom') {
      if (frameStyle === 'circle') {
        const r = Math.round(Math.min(W, H) * 0.27);
        drawCircularPortrait(ctx, img1, Math.round(W * 0.5), Math.round(H * 0.34), r, preset);
      } else {
        drawCutoutPortrait(ctx, img1, W * 0.12, H * 0.08, W * 0.76, H * 0.46, preset);
      }
    } else if (resolvedLayout === 'split-right') {
      if (frameStyle === 'circle') {
        const r = Math.round(Math.min(W * 0.2, H * 0.36));
        drawCircularPortrait(ctx, img1, Math.round(W * 0.76), Math.round(H * 0.5), r, preset);
      } else {
        drawCutoutPortrait(ctx, img1, W * 0.54, H * 0.04, W * 0.44, H * 0.96, preset);
      }
    } else {
      // Centered layout with subject slightly right-back
      const r = Math.round(Math.min(W, H) * 0.24);
      drawCircularPortrait(ctx, img1, Math.round(W * 0.8), Math.round(H * 0.36), r, preset);
    }
  }

  // Dark gradient behind text area for guaranteed mobile readability
  if (resolvedLayout === 'split-right' && !isVertical) {
    const textScrim = ctx.createLinearGradient(0, 0, W * 0.68, 0);
    textScrim.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
    textScrim.addColorStop(0.75, 'rgba(2, 6, 23, 0.45)');
    textScrim.addColorStop(1, 'transparent');
    ctx.fillStyle = textScrim;
    ctx.fillRect(0, 0, W * 0.68, H);
  } else if (isVertical || resolvedLayout === 'bottom') {
    const bottomScrim = ctx.createLinearGradient(0, H * 0.42, 0, H);
    bottomScrim.addColorStop(0, 'transparent');
    bottomScrim.addColorStop(0.45, 'rgba(2, 6, 23, 0.72)');
    bottomScrim.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, H * 0.42, W, H * 0.58);
  }

  // 4. Top Category Badge
  const textX = resolvedLayout === 'center' && !hasSubjects ? W / 2 : pad;
  const textAlign = resolvedLayout === 'center' && !hasSubjects ? 'center' : 'left';
  const maxTextW =
    resolvedLayout === 'split-right' && !isVertical
      ? W * 0.54
      : W - pad * 2;

  if (badge?.trim()) {
    const badgeFontSize = Math.round(Math.min(W, H) * 0.036);
    ctx.font = `700 ${badgeFontSize}px "Hind Siliguri", "Inter", sans-serif`;
    const label = badge.trim().toUpperCase();
    const bw = ctx.measureText(label).width + badgeFontSize * 1.4;
    const bh = badgeFontSize * 1.65;
    const bx = textAlign === 'center' ? W / 2 - bw / 2 : pad;
    const by = isVertical && hasSubjects ? Math.round(H * 0.56) : pad;

    ctx.fillStyle = preset.badgeBg;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();

    ctx.fillStyle = preset.badgeText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + badgeFontSize * 0.7, by + bh / 2 + 1);
  }

  // 5. Bold Multi-Color Highlighted Headline (Bangla + English)
  const rawHeadline = (headline || 'OMNI AI STUDIO').trim();
  const baseFont =
    rawHeadline.length > 42
      ? Math.min(W, H) * 0.082
      : rawHeadline.length > 24
      ? Math.min(W, H) * 0.098
      : Math.min(W, H) * 0.118;
  const headFontSize = Math.round(baseFont * Math.max(0.65, Math.min(1.4, fontScale)));

  ctx.font = `800 ${headFontSize}px "Hind Siliguri", "Inter", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const lines = wrapWords(ctx, rawHeadline, maxTextW, isVertical ? 5 : 4);
  const lineH = Math.round(headFontSize * 1.24);

  let blockStartY;
  if (isVertical && hasSubjects) {
    blockStartY = Math.round(H * 0.65);
  } else if (resolvedLayout === 'bottom') {
    blockStartY = Math.round(H * 0.62);
  } else {
    const totalH = lines.length * lineH;
    blockStartY = Math.round(H * 0.5 - totalH / 2 + lineH * 0.35);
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
      const isHighlighted =
        hlTokens.some((tok) => word.toLowerCase().includes(tok)) ||
        (hlTokens.length === 0 && li === lines.length - 1 && wi === lineWords.length - 1);

      ctx.lineWidth = Math.max(6, Math.round(headFontSize * 0.12));
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;

      ctx.strokeText(piece, cursorX, y);
      ctx.fillStyle = isHighlighted ? preset.highlight : '#FFFFFF';
      ctx.fillText(piece, cursorX, y);

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      cursorX += ctx.measureText(piece).width;
    });
  });

  // 6. Supporting Text (Sub-headline pill bar)
  if (subtext?.trim()) {
    const subSize = Math.round(Math.min(W, H) * 0.038);
    ctx.font = `600 ${subSize}px "Hind Siliguri", "Inter", sans-serif`;
    const subLines = wrapWords(ctx, subtext.trim(), maxTextW, 2);
    const subY = blockStartY + lines.length * lineH + Math.round(subSize * 0.7);

    subLines.forEach((sLine, idx) => {
      const sy = subY + idx * Math.round(subSize * 1.35);
      ctx.textAlign = textAlign;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText(sLine, textX, sy);
      ctx.shadowBlur = 0;
    });
  }

  // 7. Signature Accent Bar + Brand Footer
  ctx.fillStyle = preset.highlight;
  ctx.fillRect(0, H - 10, W, 10);

  if (brandTag?.trim()) {
    const brandSize = Math.round(Math.min(W, H) * 0.025);
    ctx.font = `700 ${brandSize}px "Inter", "Hind Siliguri", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.fillText(`✦ ${brandTag.trim()}`, pad, H - pad * 0.62);
  }

  const mime = ['image/png', 'image/jpeg', 'image/webp'].includes(format)
    ? format
    : 'image/png';
  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';

  return {
    dataUrl: canvas.toDataURL(mime, quality),
    width: W,
    height: H,
    ext,
    mime,
  };
}
