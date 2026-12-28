/**
 * Hybrid Background Remover
 * - Default (100% Free, Offline, Zero API Key):
 *   Edge-seeded multi-cluster flood-fill + color-distance segmentation + alpha edge feathering
 *   + optional user click-point seed + custom backdrop replacement (Transparent / Solid / Gradient).
 * - Auto-Upgrade (BYOK):
 *   If the user configures a Remove.bg API Key in Settings, automatically uses Remove.bg Pro API
 *   for studio hair-level cutouts!
 */

function rgbDist(r1, g1, b1, r2, g2, b2) {
  // Perceptual weighted Euclidean RGB distance
  const rm = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db
  );
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

function sampleBorderSeeds(data, w, h) {
  const seeds = [];
  const stepX = Math.max(1, Math.floor(w / 16));
  const stepY = Math.max(1, Math.floor(h / 16));

  const pushPixel = (x, y) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    seeds.push([x, y, data[idx], data[idx + 1], data[idx + 2]]);
  };

  for (let x = 0; x < w; x += stepX) {
    pushPixel(x, 0);
    pushPixel(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushPixel(0, y);
    pushPixel(w - 1, y);
  }
  return seeds;
}

/**
 * Removes background locally on HTML5 Canvas using border-connected flood fill
 * with smooth alpha feathering so inner subject details stay intact.
 */
export async function removeBackgroundFree({
  imageSrc,
  tolerance = 36,
  feather = 2,
  extraPoints = [], // optional [{ nx, ny }] normalized 0..1 click points to erase additional patches
  backdrop = 'transparent', // 'transparent' | '#ffffff' | '#0f172a' | 'gradient-indigo' | 'gradient-sunset'
  maxDimension = 1280,
}) {
  const img = await loadImageElement(imageSrc);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Compute perceptual distance threshold (tolerance 1..100 -> dist ~15..220)
  const threshold = Math.max(12, Number(tolerance) * 2.4);
  const softBand = Math.max(10, threshold * 0.32);

  // Build seed points from image edges + user clicked points
  const borderSeeds = sampleBorderSeeds(data, w, h);
  const userSeeds = (extraPoints || []).map(({ nx, ny }) => {
    const x = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
    const y = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
    const idx = (y * w + x) * 4;
    return [x, y, data[idx], data[idx + 1], data[idx + 2]];
  });

  // Representative background palette (cluster border colors to avoid noise)
  const palette = [];
  for (const [, , r, g, b] of [...borderSeeds, ...userSeeds]) {
    if (!palette.some(([pr, pg, pb]) => rgbDist(r, g, b, pr, pg, pb) < 28)) {
      palette.push([r, g, b]);
      if (palette.length >= 16) break;
    }
  }

  // BFS Flood-fill starting from all border pixels & user-clicked points
  const visited = new Uint8Array(w * h);
  const alphaMask = new Float32Array(w * h);
  alphaMask.fill(1.0);

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (x, y) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    let minDist = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const [pr, pg, pb] = palette[i];
      const d = rgbDist(r, g, b, pr, pg, pb);
      if (d < minDist) minDist = d;
    }

    if (minDist <= threshold) {
      visited[pos] = 1;
      alphaMask[pos] = 0.0;
      queue[tail++] = pos;
    } else if (minDist <= threshold + softBand) {
      // Soft transition pixel along subject edge
      const ratio = (minDist - threshold) / softBand;
      if (ratio < alphaMask[pos]) alphaMask[pos] = ratio;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfBg(0, y);
    enqueueIfBg(w - 1, y);
  }
  for (const [ux, uy] of userSeeds) {
    const pos = uy * w + ux;
    if (!visited[pos]) {
      visited[pos] = 1;
      alphaMask[pos] = 0.0;
      queue[tail++] = pos;
    }
  }

  const dirs = [-1, 1, -w, w];
  while (head < tail) {
    const pos = queue[head++];
    const cx = pos % w;
    const cy = (pos - cx) / w;
    const cIdx = pos * 4;
    const cr = data[cIdx];
    const cg = data[cIdx + 1];
    const cb = data[cIdx + 2];

    for (let d = 0; d < 4; d++) {
      const nx = d === 0 ? cx - 1 : d === 1 ? cx + 1 : cx;
      const ny = d === 2 ? cy - 1 : d === 3 ? cy + 1 : cy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nPos = ny * w + nx;
      if (visited[nPos]) continue;

      const nIdx = nPos * 4;
      const nr = data[nIdx];
      const ng = data[nIdx + 1];
      const nb = data[nIdx + 2];

      // Compare against both neighbor (handles smooth gradients) and border palette
      const localDiff = rgbDist(cr, cg, cb, nr, ng, nb);
      let paletteDiff = Infinity;
      for (let i = 0; i < palette.length; i++) {
        const [pr, pg, pb] = palette[i];
        const dist = rgbDist(nr, ng, nb, pr, pg, pb);
        if (dist < paletteDiff) paletteDiff = dist;
      }

      const best = Math.min(paletteDiff, localDiff * 1.15);
      if (best <= threshold) {
        visited[nPos] = 1;
        alphaMask[nPos] = 0.0;
        queue[tail++] = nPos;
      } else if (best <= threshold + softBand) {
        const ratio = (best - threshold) / softBand;
        if (ratio < alphaMask[nPos]) alphaMask[nPos] = ratio;
      }
    }
  }

  // Optional box feathering on alpha mask for smooth edges
  const radius = Math.max(0, Math.min(4, Math.round(Number(feather))));
  let finalMask = alphaMask;
  if (radius > 0) {
    finalMask = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const pos = y * w + x;
        const cur = alphaMask[pos];
        // Only smooth near edges (where neighbors differ)
        if (cur > 0.02 && cur < 0.98) {
          let sum = 0;
          let count = 0;
          for (let dy = -radius; dy <= radius; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            for (let dx = -radius; dx <= radius; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= w) continue;
              sum += alphaMask[ny * w + nx];
              count++;
            }
          }
          finalMask[pos] = sum / count;
        } else {
          finalMask[pos] = cur;
        }
      }
    }
  }

  // Apply alpha mask
  for (let i = 0; i < w * h; i++) {
    data[i * 4 + 3] = Math.round(data[i * 4 + 3] * finalMask[i]);
  }
  ctx.putImageData(imgData, 0, 0);

  // Compose onto requested backdrop
  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');

  if (backdrop === 'gradient-indigo') {
    const g = outCtx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0F172A');
    g.addColorStop(1, '#4F46E5');
    outCtx.fillStyle = g;
    outCtx.fillRect(0, 0, w, h);
  } else if (backdrop === 'gradient-sunset') {
    const g = outCtx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#7C2D12');
    g.addColorStop(1, '#F43F5E');
    outCtx.fillStyle = g;
    outCtx.fillRect(0, 0, w, h);
  } else if (backdrop && backdrop !== 'transparent') {
    outCtx.fillStyle = backdrop;
    outCtx.fillRect(0, 0, w, h);
  }

  outCtx.drawImage(workCanvas, 0, 0);
  return {
    url: outCanvas.toDataURL('image/png'),
    width: w,
    height: h,
    engine: 'free-local',
  };
}

/**
 * Pro Auto-Upgrade: Calls Remove.bg API when user has added a Remove.bg API Key in Settings.
 */
export async function removeBackgroundPro({ file, apiKey, signal }) {
  if (!apiKey?.trim()) {
    throw new Error('Remove.bg API Key is required for Pro mode.');
  }
  const formData = new FormData();
  formData.append('image_file', file);
  formData.append('size', 'auto');

  const res = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: { 'X-Api-Key': apiKey.trim() },
    body: formData,
    signal,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Remove.bg Error (${res.status}): ${errText.slice(0, 140)}`);
  }

  const blob = await res.blob();
  const url = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });

  return { url, engine: 'removebg-pro' };
}
