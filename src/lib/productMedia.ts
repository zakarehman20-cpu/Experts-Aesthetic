export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_PAYLOAD_BYTES = 2.5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 10;

export interface ImageFormatInfo {
  ext: 'jpg' | 'png' | 'webp' | 'gif';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
}

export function validateImageFileMeta(
  mimeType: string,
  sizeBytes: number
): { valid: true } | { valid: false; error: string } {
  const normalizedType = mimeType.trim().toLowerCase();
  if (!normalizedType || !ALLOWED_IMAGE_MIME_TYPES.includes(normalizedType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Please choose a JPG, PNG, WebP, or GIF image file.',
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return {
      valid: false,
      error: 'Selected image file is empty.',
    };
  }
  if (sizeBytes > MAX_RAW_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image file must be 10 MB or smaller.',
    };
  }
  return { valid: true };
}

export function detectImageFormatFromBytes(bytes: Uint8Array): ImageFormatInfo | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }

  // GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { ext: 'gif', mimeType: 'image/gif' };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }

  return null;
}

export function mergeProductImageUrls(
  existing: string[],
  added: string[],
  options?: { maxCount?: number; replaceIfOnly?: string }
): string[] {
  const maxCount = options?.maxCount ?? MAX_PRODUCT_IMAGES;
  const cleanedExisting = existing.map((u) => u.trim()).filter(Boolean);
  const cleanedAdded = added.map((u) => u.trim()).filter(Boolean);

  const base =
    options?.replaceIfOnly &&
    cleanedExisting.length === 1 &&
    cleanedExisting[0] === options.replaceIfOnly &&
    cleanedAdded.length > 0
      ? []
      : cleanedExisting;

  const seen = new Set<string>();
  const merged: string[] = [];
  for (const url of [...base, ...cleanedAdded]) {
    if (!seen.has(url)) {
      seen.add(url);
      merged.push(url);
      if (merged.length >= maxCount) break;
    }
  }
  return merged;
}

export function moveProductImageToFront(images: string[], index: number): string[] {
  if (index <= 0 || index >= images.length) return [...images];
  const selected = images[index];
  return [selected, ...images.slice(0, index), ...images.slice(index + 1)];
}

export function removeProductImageAt(images: string[], index: number): string[] {
  if (index < 0 || index >= images.length) return [...images];
  return [...images.slice(0, index), ...images.slice(index + 1)];
}
