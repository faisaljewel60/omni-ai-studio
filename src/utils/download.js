export function triggerDownload(href, filename, revokeAfter = false) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  if (revokeAfter && href.startsWith('blob:')) {
    setTimeout(() => URL.revokeObjectURL(href), 1500);
  }
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename, true);
}

/**
 * Downscales large data-URL or CORS-enabled images into compact JPEG thumbnails
 * before saving to localStorage to prevent QuotaExceededError.
 */
export function compressImageForStorage(srcUrl, maxSize = 256, quality = 0.82) {
  return new Promise((resolve) => {
    if (!srcUrl || srcUrl.length < 45000) {
      resolve(srcUrl);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize));
        const w = Math.max(1, Math.round((img.width || maxSize) * scale));
        const h = Math.max(1, Math.round((img.height || maxSize) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(srcUrl);
      }
    };
    img.onerror = () => resolve(srcUrl);
    img.src = srcUrl;
  });
}
