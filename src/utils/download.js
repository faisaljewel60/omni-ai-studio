async function tryNativeShareFile(blobOrDataUrl, filename) {
  try {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
    const isNativeApp = Boolean(window?.Capacitor?.isNativePlatform?.());
    if (!isNativeApp) return false;

    const blob =
      blobOrDataUrl instanceof Blob
        ? blobOrDataUrl
        : await (await fetch(blobOrDataUrl)).blob();
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (!navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], title: filename });
    return true;
  } catch {
    return false;
  }
}

export async function triggerDownload(href, filename, revokeAfter = false) {
  if (href.startsWith('data:') || href.startsWith('blob:')) {
    const shared = await tryNativeShareFile(href, filename);
    if (shared) {
      if (revokeAfter && href.startsWith('blob:')) {
        setTimeout(() => URL.revokeObjectURL(href), 1500);
      }
      return;
    }
  }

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

export async function triggerBlobDownload(blob, filename) {
  const shared = await tryNativeShareFile(blob, filename);
  if (shared) return;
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
