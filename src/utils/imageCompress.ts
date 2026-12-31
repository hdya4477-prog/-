import type { AllowedImageMime } from './aiHelpers';

export interface CompressedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: AllowedImageMime;
  fileName: string;
}

/**
 * Compresses a photographed or uploaded image on-device so handwritten
 * Arabic exam sheets stay sharp for Gemini vision while remaining fast to upload.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1400,
  quality = 0.84,
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const targetW = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const targetH = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر تجهيز الصورة للمعالجة.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType: AllowedImageMime = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';

    return {
      dataUrl,
      base64,
      mimeType,
      fileName: (file.name || 'paper_answer.jpg').slice(0, 160),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
