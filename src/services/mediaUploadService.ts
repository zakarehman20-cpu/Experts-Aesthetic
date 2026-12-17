import { auth } from '../lib/firebase';
import { MAX_UPLOAD_PAYLOAD_BYTES, validateImageFileMeta } from '../lib/productMedia';

const MAX_DIMENSION_PX = 1200;

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(blob);
  });
}

async function loadImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode selected image.'));
    el.src = objectUrl;
  });
  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

export async function optimizeImageForUpload(file: File): Promise<Blob> {
  const check = validateImageFileMeta(file.type, file.size);
  if (!check.valid) {
    throw new Error(check.error);
  }

  // Keep GIFs intact if already within upload limits
  if (file.type.toLowerCase() === 'image/gif') {
    if (file.size > MAX_UPLOAD_PAYLOAD_BYTES) {
      throw new Error('Animated GIF files must be 2.5 MB or smaller.');
    }
    return file;
  }

  const source = await loadImageSource(file);
  try {
    const longestSide = Math.max(source.width, source.height);
    const scale = longestSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(source.width * scale));
    const targetHeight = Math.max(1, Math.round(source.height * scale));

    // Skip re-encoding if file is already compact and within dimensions
    if (scale === 1 && file.size <= 350 * 1024) {
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (file.size <= MAX_UPLOAD_PAYLOAD_BYTES) return file;
      throw new Error('Image processing is not supported in this browser.');
    }

    source.draw(ctx, targetWidth, targetHeight);

    const preferPng = file.type.toLowerCase() === 'image/png';
    const targetMime = preferPng ? 'image/webp' : 'image/jpeg';

    const encoded = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, 0.86)
    );

    if (!encoded) {
      if (file.size <= MAX_UPLOAD_PAYLOAD_BYTES) return file;
      throw new Error('Could not optimize the selected image.');
    }

    // If re-encoded file somehow grew larger and original fits comfortably, keep original
    const chosen = encoded.size > file.size && scale === 1 && file.size <= MAX_UPLOAD_PAYLOAD_BYTES ? file : encoded;
    if (chosen.size > MAX_UPLOAD_PAYLOAD_BYTES) {
      const tighter = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.72)
      );
      if (!tighter || tighter.size > MAX_UPLOAD_PAYLOAD_BYTES) {
        throw new Error('Image is still too large after compression. Please use a smaller photo.');
      }
      return tighter;
    }
    return chosen;
  } finally {
    source.cleanup();
  }
}

export async function uploadProductImage(
  file: File,
  productId?: string
): Promise<{ url: string; sizeBytes: number }> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Please sign in as an administrator before uploading product images.');
  }

  const preparedBlob = await optimizeImageForUpload(file);
  const dataBase64 = await blobToBase64(preparedBlob);

  const res = await fetch('/api/uploads/product-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      dataBase64,
      productId: productId && /^[a-zA-Z0-9_-]{1,64}$/.test(productId) ? productId : undefined,
    }),
  });

  const data = (await res.json()) as { url?: string; sizeBytes?: number; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Product image upload failed.');
  }

  return { url: data.url, sizeBytes: data.sizeBytes ?? preparedBlob.size };
}
