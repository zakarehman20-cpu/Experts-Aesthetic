import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSafeProductSlug, PRODUCT_LIMITS, sanitizeProductPayload } from './productPayload';

const FALLBACK_IMG = '/src/assets/images/product_serum_collection_1797341394731.jpg';

test('sanitizeProductPayload strips stale timestamps, truncates overlong SEO fields, and preserves valid fields', () => {
  const dirty = {
    id: 'prod_002',
    name: 'Astra 10% Niacinamide + Zinc PCA Balancing Serum',
    slug: 'astra-10-niacinamide-zinc-pca-balancing-serum-2',
    sku: 'DV-SER-1002',
    barcode: '896400010002',
    categorySlug: 'serums',
    categoryName: 'MICRONEEDLING - MESOTHERAPY SERUMS',
    brandId: 'brand_astra',
    brandName: 'Astra Lab',
    description: 'Clinical niacinamide balancing serum for dermatology use across Pakistan.',
    images: ['/uploads/products/550e8400-e29b-41d4-a716-446655440000.webp'],
    regularPricePkr: 3800,
    discountedPricePkr: NaN,
    wholesalePricePkr: 2736,
    stock: 25,
    lowStockThreshold: 8,
    weightGrams: -10,
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    ratingAvg: 4.7,
    reviewCount: 6,
    seoTitle: 'A'.repeat(220),
    seoDescription: 'B'.repeat(400),
    active: true,
    createdAt: { seconds: 123 },
    updatedAt: { seconds: 456 },
  };

  const clean = sanitizeProductPayload(dirty, FALLBACK_IMG);
  assert.equal('createdAt' in clean, false);
  assert.equal('updatedAt' in clean, false);
  assert.equal('discountedPricePkr' in clean, false);
  assert.equal('weightGrams' in clean, false);
  assert.equal(clean.seoTitle?.length, PRODUCT_LIMITS.SEO_TITLE_MAX);
  assert.equal(clean.seoDescription?.length, PRODUCT_LIMITS.SEO_DESCRIPTION_MAX);
  assert.deepEqual(clean.images, ['/uploads/products/550e8400-e29b-41d4-a716-446655440000.webp']);
});

test('buildSafeProductSlug handles non-ASCII or empty slugs gracefully', () => {
  assert.equal(buildSafeProductSlug('', '!!!', 'prod_002'), 'prod-002');
  assert.equal(buildSafeProductSlug('My Serum 50ml', 'Other', 'prod_003'), 'my-serum-50ml');
});

test('sanitizeProductPayload rejects invalid prices and short names/descriptions', () => {
  assert.throws(() =>
    sanitizeProductPayload(
      {
        id: 'prod_bad',
        name: 'A',
        slug: 'bad',
        sku: 'SKU-1',
        categorySlug: 'serums',
        categoryName: 'Serums',
        brandName: 'Brand',
        description: 'Valid description',
        images: [FALLBACK_IMG],
        regularPricePkr: 1000,
        stock: 5,
        lowStockThreshold: 2,
        isFeatured: false,
        isNewArrival: false,
        isBestSeller: false,
        ratingAvg: 5,
        reviewCount: 0,
        active: true,
      },
      FALLBACK_IMG
    )
  );
});
