import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageFormatFromBytes,
  mergeProductImageUrls,
  moveProductImageToFront,
  removeProductImageAt,
  validateImageFileMeta,
} from './productMedia';
import { isSafeUrl } from './pakistan';

test('validateImageFileMeta allows supported raster images within size limit and blocks SVG/oversized files', () => {
  assert.deepEqual(validateImageFileMeta('image/jpeg', 250_000), { valid: true });
  assert.deepEqual(validateImageFileMeta('image/png', 1_000_000), { valid: true });
  assert.deepEqual(validateImageFileMeta('image/webp', 500_000), { valid: true });

  const svgCheck = validateImageFileMeta('image/svg+xml', 1024);
  assert.equal(svgCheck.valid, false);

  const emptyCheck = validateImageFileMeta('image/png', 0);
  assert.equal(emptyCheck.valid, false);

  const hugeCheck = validateImageFileMeta('image/jpeg', 15 * 1024 * 1024);
  assert.equal(hugeCheck.valid, false);
});

test('detectImageFormatFromBytes verifies magic bytes and rejects non-image payloads', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(detectImageFormatFromBytes(jpeg), { ext: 'jpg', mimeType: 'image/jpeg' });

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.deepEqual(detectImageFormatFromBytes(png), { ext: 'png', mimeType: 'image/png' });

  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.deepEqual(detectImageFormatFromBytes(webp), { ext: 'webp', mimeType: 'image/webp' });

  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(detectImageFormatFromBytes(gif), { ext: 'gif', mimeType: 'image/gif' });

  const htmlPayload = new TextEncoder().encode('<svg onload=alert(1)>');
  assert.equal(detectImageFormatFromBytes(htmlPayload), null);
});

test('mergeProductImageUrls replaces untouched placeholder, deduplicates, and caps at 10 images', () => {
  const placeholder = '/src/assets/images/product_serum_collection_1797341394731.jpg';
  assert.deepEqual(
    mergeProductImageUrls([placeholder], ['/uploads/products/a.webp'], { replaceIfOnly: placeholder }),
    ['/uploads/products/a.webp']
  );

  const added = Array.from({ length: 12 }, (_, idx) => `/uploads/products/img-${idx}.webp`);
  const merged = mergeProductImageUrls(['/uploads/products/img-0.webp'], added);
  assert.equal(merged.length, 10);
  assert.equal(merged[0], '/uploads/products/img-0.webp');
});

test('moveProductImageToFront and removeProductImageAt update image ordering cleanly', () => {
  const list = ['a.jpg', 'b.jpg', 'c.jpg'];
  assert.deepEqual(moveProductImageToFront(list, 2), ['c.jpg', 'a.jpg', 'b.jpg']);
  assert.deepEqual(removeProductImageAt(list, 1), ['a.jpg', 'c.jpg']);
});

test('isSafeUrl allows relative app paths and https/http while blocking protocol-relative and javascript URLs', () => {
  assert.equal(isSafeUrl('/uploads/products/123.webp'), true);
  assert.equal(isSafeUrl('https://firebasestorage.googleapis.com/v0/b/test/o/img.webp'), true);
  assert.equal(isSafeUrl('//evil.example/payload.png'), false);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:image/svg+xml,<svg/>'), false);
});
