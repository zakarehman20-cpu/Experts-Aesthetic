import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeedProducts,
  DEFAULT_WEBSITE_SETTINGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_COUPONS,
} from './seedCatalog';

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

test('all seed categories satisfy Firestore rules schema limits', () => {
  assert.ok(SEED_CATEGORIES.length > 0);
  for (const cat of SEED_CATEGORIES) {
    assert.match(cat.id, ID_REGEX);
    assert.ok(cat.name.length >= 2 && cat.name.length <= 120);
    assert.ok(cat.slug.length >= 2 && cat.slug.length <= 120);
    if (cat.description !== undefined) assert.ok(cat.description.length <= 1000);
    if (cat.imageUrl !== undefined) assert.ok(cat.imageUrl.length <= 500);
    if (cat.seoTitle !== undefined) assert.ok(cat.seoTitle.length <= 160);
    if (cat.seoDescription !== undefined) assert.ok(cat.seoDescription.length <= 320);
  }
});

test('all seed brands and coupons satisfy Firestore rules schema limits', () => {
  for (const brand of SEED_BRANDS) {
    assert.match(brand.id, ID_REGEX);
    assert.ok(brand.name.length >= 1 && brand.name.length <= 120);
    assert.ok(brand.slug.length >= 1 && brand.slug.length <= 120);
  }
  for (const coupon of SEED_COUPONS) {
    assert.match(coupon.id, ID_REGEX);
    assert.ok(coupon.code.length >= 2 && coupon.code.length <= 40);
    assert.ok(coupon.value > 0);
    assert.ok(coupon.minOrderPkr >= 0);
    assert.ok(coupon.usageCount >= 0);
  }
});

test('all seed banners and default website settings satisfy Firestore rules limits', () => {
  for (const banner of SEED_BANNERS) {
    assert.match(banner.id, ID_REGEX);
    assert.ok(banner.title.length >= 2 && banner.title.length <= 160);
    if (banner.subtitle !== undefined) {
      assert.ok(banner.subtitle.length <= 1000, `Banner ${banner.id} subtitle too long: ${banner.subtitle.length}`);
    }
    if (banner.ctaLabel !== undefined) assert.ok(banner.ctaLabel.length <= 60);
    if (banner.ctaHref !== undefined) assert.ok(banner.ctaHref.length <= 200);
    if (banner.imageUrl !== undefined) assert.ok(banner.imageUrl.length <= 500);
  }

  assert.match(DEFAULT_WEBSITE_SETTINGS.id, ID_REGEX);
  assert.ok(DEFAULT_WEBSITE_SETTINGS.storeName.length >= 2 && DEFAULT_WEBSITE_SETTINGS.storeName.length <= 120);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.tagline ?? '').length <= 240);
  assert.ok(DEFAULT_WEBSITE_SETTINGS.whatsappNumber.length >= 7 && DEFAULT_WEBSITE_SETTINGS.whatsappNumber.length <= 32);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.supportEmail ?? '').length <= 160);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.supportPhone ?? '').length <= 40);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.headquartersAddress ?? '').length <= 300);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.aboutUsContent ?? '').length <= 8000);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.seoTitle ?? '').length <= 160);
  assert.ok((DEFAULT_WEBSITE_SETTINGS.seoDescription ?? '').length <= 320);
});

test('all 108 generated seed products satisfy Firestore rules schema limits', () => {
  const products = buildSeedProducts();
  assert.equal(products.length, 108);
  for (const p of products) {
    assert.match(p.id, ID_REGEX);
    assert.ok(p.name.length >= 2 && p.name.length <= 200);
    assert.ok(p.slug.length >= 2 && p.slug.length <= 200);
    assert.ok(p.sku.length >= 2 && p.sku.length <= 64);
    assert.ok((p.barcode ?? '').length <= 64);
    assert.ok(p.categorySlug.length >= 2 && p.categorySlug.length <= 100);
    assert.ok(p.categoryName.length >= 2 && p.categoryName.length <= 120);
    assert.ok(p.brandName.length >= 1 && p.brandName.length <= 120);
    assert.ok(p.description.length >= 5 && p.description.length <= 8000);
    assert.ok(Array.isArray(p.images) && p.images.length >= 1 && p.images.length <= 10);
    assert.ok(typeof p.images[0] === 'string' && p.images[0].length > 0);
    assert.ok(p.regularPricePkr > 0);
    assert.ok(p.stock >= 0);
    assert.ok(p.lowStockThreshold >= 0);
    assert.ok(p.ratingAvg >= 0 && p.ratingAvg <= 5);
    assert.ok(p.reviewCount >= 0);
    assert.ok((p.seoTitle ?? '').length <= 160);
    assert.ok((p.seoDescription ?? '').length <= 320);
  }
});
