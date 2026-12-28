/**
 * 100% Free, Offline, Zero-API-Key Visual Graphic / Thumbnail / Poster Generator
 * Renders crisp high-resolution PNG graphics (1:1, 16:9 YouTube, 9:16 Reels)
 * with Bengali & English typography wrapping, gradients, glows, and creator branding.
 */

const THEMES = {
  indigo: { bg1: '#0F172A', bg2: '#312E81', glow: '#6366F1', accent: '#818CF8', text: '#F8FAFC' },
  sunset: { bg1: '#1C1917', bg2: '#7C2D12', glow: '#F43F5E', accent: '#FB7185', text: '#FFF7ED' },
  emerald: { bg1: '#022C22', bg2: '#065F46', glow: '#10B981', accent: '#34D399', text: '#ECFDF5' },
  cyber: { bg1: '#090D16', bg2: '#3B0764', glow: '#06B6D4', accent: '#22D3EE', text: '#F0FDFA' },
  gold: { bg1: '#18181B', bg2: '#451A03', glow: '#F59E0B', accent: '#FBBF24', text: '#FFFBEB' },
};

export const FREE_GRAPHIC_THEMES = Object.keys(THEMES);

function getDimensions(aspectRatio) {
  if (aspectRatio === '16:9') return { width: 1280, height: 720 };
  if (aspectRatio === '9:16') return { width: 1080, height: 1920 };
  return { width: 1080, height: 1080 };
}

function wrapLines(ctx, text, maxWidth, maxLines = 6) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export function generateFreeGraphicCard({
  prompt,
  aspectRatio = '16:9',
  themeId = 'indigo',
  creatorName = 'Omni AI Studio',
  styleLabel = '',
}) {
  const { width, height } = getDimensions(aspectRatio);
  const theme = THEMES[themeId] || THEMES.indigo;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Rich diagonal gradient background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(1, theme.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Ambient glow orbs
  const orb1 = ctx.createRadialGradient(
    width * 0.82,
    height * 0.22,
    20,
    width * 0.82,
    height * 0.22,
    Math.max(width, height) * 0.45
  );
  orb1.addColorStop(0, `${theme.glow}66`);
  orb1.addColorStop(1, 'transparent');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(
    width * 0.15,
    height * 0.85,
    20,
    width * 0.15,
    height * 0.85,
    Math.max(width, height) * 0.4
  );
  orb2.addColorStop(0, `${theme.accent}44`);
  orb2.addColorStop(1, 'transparent');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative grid frame
  const pad = Math.round(Math.min(width, height) * 0.07);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, 36);
  ctx.stroke();

  // Accent bar at top-left inside frame
  const innerX = pad + 56;
  const maxTextW = width - innerX * 2;
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(innerX, pad + 54, 110, 10, 5);
  ctx.fill();

  // Optional category/style badge
  if (styleLabel) {
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.028)}px "Hind Siliguri", "Inter", sans-serif`;
    ctx.fillStyle = theme.accent;
    ctx.fillText(styleLabel.toUpperCase().slice(0, 36), innerX, pad + 108);
  }

  // Main headline text (wrapped cleanly for Bengali & English)
  const cleanPrompt = (prompt || 'Omni AI Studio').trim();
  const baseFontSize =
    cleanPrompt.length > 90
      ? Math.round(Math.min(width, height) * 0.055)
      : cleanPrompt.length > 45
      ? Math.round(Math.min(width, height) * 0.07)
      : Math.round(Math.min(width, height) * 0.088);

  ctx.font = `700 ${baseFontSize}px "Hind Siliguri", "Inter", system-ui, sans-serif`;
  ctx.fillStyle = theme.text;
  ctx.textBaseline = 'middle';

  const lines = wrapLines(ctx, cleanPrompt, maxTextW, aspectRatio === '9:16' ? 8 : 5);
  const lineHeight = baseFontSize * 1.32;
  const totalHeight = lines.length * lineHeight;
  let startY = height * 0.5 - totalHeight / 2 + lineHeight / 2;

  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  for (const line of lines) {
    ctx.fillText(line, innerX, startY);
    startY += lineHeight;
  }
  ctx.shadowBlur = 0;

  // Footer creator brand tag
  const footerSize = Math.round(Math.min(width, height) * 0.03);
  ctx.font = `600 ${footerSize}px "Hind Siliguri", "Inter", sans-serif`;
  ctx.fillStyle = 'rgba(248,250,252,0.78)';
  ctx.fillText(`✦ ${creatorName || 'Omni AI Studio'}`, innerX, height - pad - 54);

  return {
    url: canvas.toDataURL('image/png'),
    revisedPrompt: `Free Graphic Card (${width}×${height} · ${themeId})`,
    isDataUrl: true,
  };
}
