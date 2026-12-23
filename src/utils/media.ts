export function resolveAssetPath(
  path: string,
  baseUrl: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './'
): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }

  const cleanPath = path.replace(/^\.?\//, '');
  if (!baseUrl || baseUrl === './' || baseUrl === '.') {
    return `./${cleanPath}`;
  }
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}${cleanPath}`;
}

export function downloadImageUrl(src: string, filename = 'رسالة_اليوم.jpg'): void {
  const link = document.createElement('a');
  link.href = resolveAssetPath(src);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function shareImageSource(
  src: string,
  title = 'رسالة اليوم',
  text = 'حبيت أشاركك هذه الرسالة اللطيفة من تطبيق رسالة اليوم'
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const resolvedSrc = resolveAssetPath(src);
  try {
    const response = await fetch(resolvedSrc);
    const blob = await response.blob();
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const file = new File([blob], `رسالة_اليوم.${ext}`, { type: blob.type || 'image/jpeg' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title, text, files: [file] });
      return 'shared';
    }

    if (navigator.share) {
      await navigator.share({
        title,
        text,
        url: window.location.href,
      });
      return 'shared';
    }

    downloadImageUrl(src, `رسالة_اليوم.${ext}`);
    return 'downloaded';
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'cancelled';
    }
    downloadImageUrl(src);
    return 'downloaded';
  }
}

export async function copyShareLink(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function buildWhatsAppHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function formatQuoteShareText(text: string, sourceRef?: string, author?: string): string {
  const attribution = [author, sourceRef].filter(Boolean).join(' — ');
  return attribution ? `«${text}»\n\n— ${attribution}\n\nمن تطبيق رسالة` : `«${text}»\n\nمن تطبيق رسالة`;
}

/**
 * Compress uploaded image on-device to keep IndexedDB storage fast and light.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

