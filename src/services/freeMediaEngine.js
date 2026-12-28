/**
 * Free Zero-API Video Slideshow / Reel Renderer & Background Music WAV Synth
 * Works 100% locally in browser & Android APK WebView without any paid API key!
 */

export const FREE_MUSIC_PRESETS = [
  { id: 'lofi', labelBn: '🎧 Lo-Fi চিল বিট', labelEn: '🎧 Lo-Fi Chill Beat', bpm: 78, root: 220, mode: 'minor' },
  { id: 'cinematic', labelBn: '🎬 সিনেম্যাটিক / নিউজ', labelEn: '🎬 Cinematic / News', bpm: 92, root: 146.83, mode: 'minor' },
  { id: 'upbeat', labelBn: '⚡ আপবিট ভ্লগ / রিলস', labelEn: '⚡ Upbeat Vlog / Reels', bpm: 112, root: 261.63, mode: 'major' },
  { id: 'ambient', labelBn: '🌌 শান্ত অ্যাম্বিয়েন্ট', labelEn: '🌌 Calm Ambient Pad', bpm: 64, root: 196, mode: 'major' },
];

function encodeWavFromAudioBuffer(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Generates a real downloadable multi-layer WAV background music track using OfflineAudioContext.
 */
export async function generateFreeMusicWav({ presetId = 'lofi', durationSec = 15, prompt = '' }) {
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) throw new Error('Audio synthesis is unavailable on this browser.');

  const preset = FREE_MUSIC_PRESETS.find((p) => p.id === presetId) || FREE_MUSIC_PRESETS[0];
  const dur = Math.max(6, Math.min(45, Number(durationSec) || 15));
  const sampleRate = 22050;
  const ctx = new OfflineCtx(2, sampleRate * dur, sampleRate);

  // Subtle deterministic variation from prompt text
  let seed = 0;
  for (let i = 0; i < prompt.length; i++) seed = (seed * 31 + prompt.charCodeAt(i)) % 997;

  const scale =
    preset.mode === 'major'
      ? [0, 2, 4, 7, 9, 12, 14, 16]
      : [0, 3, 5, 7, 10, 12, 15, 17];
  const chordRoots = preset.mode === 'major' ? [0, 5, 9, 7] : [0, 8, 3, 10];
  const beatDur = 60 / preset.bpm;
  const semiToHz = (root, semi) => root * Math.pow(2, semi / 12);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.01, 0);
  master.gain.linearRampToValueAtTime(0.55, 0.8);
  master.gain.setValueAtTime(0.55, Math.max(0.9, dur - 1.2));
  master.gain.linearRampToValueAtTime(0.001, dur);
  master.connect(ctx.destination);

  // 1. Warm Chord Pad
  const chordLen = beatDur * 4;
  for (let t = 0, bar = 0; t < dur; t += chordLen, bar++) {
    const baseSemi = chordRoots[(bar + seed) % chordRoots.length];
    const triad = preset.mode === 'major' ? [0, 4, 7] : [0, 3, 7];
    for (const iv of triad) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = presetId === 'cinematic' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(semiToHz(preset.root, baseSemi + iv), t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(presetId === 'ambient' ? 750 : 1200, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.35);
      gain.gain.linearRampToValueAtTime(0.001, Math.min(dur, t + chordLen));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(Math.min(dur, t + chordLen + 0.05));
    }
  }

  // 2. Melodic Arpeggio / Pluck
  const stepDur = beatDur / 2;
  for (let step = 0, t = 0; t < dur - 0.1; step++, t += stepDur) {
    if (presetId === 'ambient' && step % 3 !== 0) continue;
    if ((step + seed) % 5 === 4) continue;
    const noteSemi = scale[(step * 3 + seed) % scale.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = presetId === 'upbeat' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(semiToHz(preset.root * 2, noteSemi), t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, Math.min(dur, t + stepDur * 1.4));
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(Math.min(dur, t + stepDur * 1.5));
  }

  // 3. Soft Kick & Hi-Hat Groove (for non-ambient presets)
  if (presetId !== 'ambient') {
    for (let beat = 0, t = 0; t < dur - 0.05; beat++, t += beatDur) {
      if (beat % 2 === 0) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(125, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        kGain.gain.setValueAtTime(0.28, t);
        kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        kick.connect(kGain);
        kGain.connect(master);
        kick.start(t);
        kick.stop(t + 0.2);
      }
    }
  }

  const rendered = await ctx.startRendering();
  const blob = encodeWavFromAudioBuffer(rendered);
  return {
    blob,
    url: URL.createObjectURL(blob),
    duration: dur,
    presetLabel: preset.labelEn,
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function pickVideoMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
}

/**
 * Renders a smooth animated Ken-Burns photo/title video reel (.webm) right on the user's device!
 * Works with 0 uploaded photos (animated cinematic text reel) OR 1-10 uploaded photos/thumbnails.
 */
export async function renderFreeReelVideo({
  slides = [],
  title = '',
  subtitle = '',
  aspectRatio = '9:16',
  secondsPerSlide = 3,
  onProgress,
}) {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported on this browser.');
  }

  const width = aspectRatio === '16:9' ? 1280 : aspectRatio === '1:1' ? 720 : 720;
  const height = aspectRatio === '16:9' ? 720 : aspectRatio === '1:1' ? 720 : 1280;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const loadedImgs = [];
  for (const s of slides) {
    try {
      const img = await loadImage(s.src);
      loadedImgs.push({ img, caption: s.caption || '' });
    } catch {
      // skip invalid image
    }
  }

  const totalSlides = Math.max(1, loadedImgs.length);
  const slideSec = Math.max(2, Math.min(8, Number(secondsPerSlide) || 3));
  const totalMs = totalSlides * slideSec * 1000;
  const fps = 24;

  const stream = canvas.captureStream(fps);
  const mimeType = pickVideoMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000 })
    : new MediaRecorder(stream);

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise((resolve, reject) => {
    recorder.onerror = (e) => reject(e?.error || new Error('Video render failed'));
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      resolve({
        blob,
        url: URL.createObjectURL(blob),
        ext: (mimeType || '').includes('mp4') ? 'mp4' : 'webm',
        duration: totalMs / 1000,
      });
    };
  });

  recorder.start(250);
  const startTime = performance.now();

  const drawFrame = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / totalMs);
    onProgress?.(Math.round(progress * 100));

    const slideIdx = Math.min(totalSlides - 1, Math.floor(elapsed / (slideSec * 1000)));
    const slideLocal = (elapsed % (slideSec * 1000)) / (slideSec * 1000);

    // Rich animated dark gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#090D1F');
    grad.addColorStop(0.5, '#1E1B4B');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (loadedImgs.length > 0) {
      const item = loadedImgs[slideIdx];
      const zoom = 1.0 + slideLocal * 0.1;
      const scale = Math.max(width / item.img.width, height / item.img.height) * zoom;
      const dw = item.img.width * scale;
      const dh = item.img.height * scale;
      ctx.save();
      ctx.globalAlpha = Math.min(1, slideLocal * 5);
      ctx.drawImage(item.img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      // Animated ambient glow rings when creating a pure text-only video reel
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(elapsed / 450);
      const rg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        20,
        width * 0.5,
        height * 0.42,
        width * (0.45 + pulse * 0.1)
      );
      rg.addColorStop(0, 'rgba(99, 102, 241, 0.48)');
      rg.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // Bottom cinematic gradient for crisp readable Bangla/English caption
    const scrim = ctx.createLinearGradient(0, height * 0.48, 0, height);
    scrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
    scrim.addColorStop(0.55, 'rgba(2, 6, 23, 0.72)');
    scrim.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, height * 0.48, width, height * 0.52);

    const activeCaption = loadedImgs[slideIdx]?.caption || title.trim();
    if (activeCaption) {
      ctx.save();
      const fontSize = Math.round(Math.min(width, height) * 0.068);
      ctx.font = `800 ${fontSize}px "Hind Siliguri", "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 18;

      const words = activeCaption.split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > width * 0.84) {
          if (line) lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const baseY = loadedImgs.length > 0 ? height * 0.78 : height * 0.46;
      lines.slice(0, 3).forEach((ln, i) => {
        ctx.fillText(ln, width / 2, baseY + i * (fontSize * 1.22));
      });
      ctx.restore();
    }

    if (subtitle.trim()) {
      ctx.save();
      const subSize = Math.round(Math.min(width, height) * 0.036);
      ctx.font = `600 ${subSize}px "Hind Siliguri", "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FACC15';
      ctx.fillText(subtitle.trim().slice(0, 70), width / 2, height * 0.92);
      ctx.restore();
    }

    // Subtle progress bar at top
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, width, 6);
    ctx.fillStyle = '#6366F1';
    ctx.fillRect(0, 0, width * progress, 6);

    if (elapsed < totalMs) {
      requestAnimationFrame(drawFrame);
    } else {
      recorder.stop();
    }
  };

  requestAnimationFrame(drawFrame);
  return donePromise;
}
