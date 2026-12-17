import { isSafeUrl } from './pakistan';
import { MAX_PRODUCT_IMAGES } from './productMedia';
import type { Product } from '../types/marketplace';

export const PRODUCT_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 200,
  SLUG_MIN: 2,
  SLUG_MAX: 200,
  SKU_MIN: 2,
  SKU_MAX: 64,
  BARCODE_MAX: 64,
  CATEGORY_SLUG_MAX: 100,
  CATEGORY_NAME_MAX: 120,
  BRAND_ID_MAX: 128,
  BRAND_NAME_MAX: 120,
  DESCRIPTION_MIN: 5,
  DESCRIPTION_MAX: 8000,
  SEO_TITLE_MAX: 160,
  SEO_DESCRIPTION_MAX: 320,
  SPECIFICATIONS_MAX: 30,
  VARIATIONS_MAX: 20,
} as const;

export function buildSafeProductSlug(rawSlug: string | undefined, name: string, fallbackId: string): string {
  const fromRaw = (rawSlug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (fromRaw.length >= PRODUCT_LIMITS.SLUG_MIN) {
    return fromRaw.slice(0, PRODUCT_LIMITS.SLUG_MAX);
  }
  const fromName = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (fromName.length >= PRODUCT_LIMITS.SLUG_MIN) {
    return fromName.slice(0, PRODUCT_LIMITS.SLUG_MAX);
  }
  const fromId = fallbackId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return (fromId.length >= PRODUCT_LIMITS.SLUG_MIN ? fromId : 'product-item').slice(0, PRODUCT_LIMITS.SLUG_MAX);
}

export function sanitizeProductPayload(
  input: Omit<Product, 'createdAt' | 'updatedAt'> & { createdAt?: unknown; updatedAt?: unknown },
  fallbackImageUrl: string
): Omit<Product, 'createdAt' | 'updatedAt'> {
  const id = String(input.id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    throw new Error('Invalid product ID.');
  }

  const name = String(input.name || '').trim().slice(0, PRODUCT_LIMITS.NAME_MAX);
  if (name.length < PRODUCT_LIMITS.NAME_MIN) {
    throw new Error('Product name must be at least 2 characters.');
  }

  const sku = String(input.sku || '').trim().slice(0, PRODUCT_LIMITS.SKU_MAX);
  if (sku.length < PRODUCT_LIMITS.SKU_MIN) {
    throw new Error('SKU must be at least 2 characters.');
  }

  const slug = buildSafeProductSlug(input.slug, name, id);

  const categorySlug = String(input.categorySlug || '').trim().slice(0, PRODUCT_LIMITS.CATEGORY_SLUG_MAX);
  if (categorySlug.length < 2) {
    throw new Error('Please choose a valid product category.');
  }

  const categoryName = String(input.categoryName || '').trim().slice(0, PRODUCT_LIMITS.CATEGORY_NAME_MAX);
  if (categoryName.length < 2) {
    throw new Error('Category name must be at least 2 characters.');
  }

  const brandName = String(input.brandName || '').trim().slice(0, PRODUCT_LIMITS.BRAND_NAME_MAX);
  if (brandName.length < 1) {
    throw new Error('Brand name is required.');
  }

  const description = String(input.description || '').trim().slice(0, PRODUCT_LIMITS.DESCRIPTION_MAX);
  if (description.length < PRODUCT_LIMITS.DESCRIPTION_MIN) {
    throw new Error('Product description must be at least 5 characters.');
  }

  const regularPricePkr = Number(input.regularPricePkr);
  if (!Number.isFinite(regularPricePkr) || regularPricePkr <= 0) {
    throw new Error('Regular price must be greater than 0 PKR.');
  }

  const stock = Number.isFinite(Number(input.stock)) ? Math.max(0, Math.floor(Number(input.stock))) : 0;
  const lowStockThreshold = Number.isFinite(Number(input.lowStockThreshold))
    ? Math.max(0, Math.floor(Number(input.lowStockThreshold)))
    : 5;

  const discountedPricePkr =
    typeof input.discountedPricePkr === 'number' &&
    Number.isFinite(input.discountedPricePkr) &&
    input.discountedPricePkr > 0
      ? Math.round(input.discountedPricePkr)
      : undefined;

  const wholesalePricePkr =
    typeof input.wholesalePricePkr === 'number' &&
    Number.isFinite(input.wholesalePricePkr) &&
    input.wholesalePricePkr > 0
      ? Math.round(input.wholesalePricePkr)
      : undefined;

  const weightGrams =
    typeof input.weightGrams === 'number' &&
    Number.isFinite(input.weightGrams) &&
    input.weightGrams >= 0
      ? Math.round(input.weightGrams)
      : undefined;

  const ratingAvg = Number.isFinite(Number(input.ratingAvg))
    ? Math.min(5, Math.max(0, Number(input.ratingAvg)))
    : 5;
  const reviewCount = Number.isFinite(Number(input.reviewCount))
    ? Math.max(0, Math.floor(Number(input.reviewCount)))
    : 0;

  const safeImages = (Array.isArray(input.images) ? input.images : [])
    .map((u) => String(u || '').trim())
    .filter((u) => isSafeUrl(u))
    .slice(0, MAX_PRODUCT_IMAGES);
  const images = safeImages.length > 0 ? safeImages : [fallbackImageUrl];

  const barcode = input.barcode?.trim() ? input.barcode.trim().slice(0, PRODUCT_LIMITS.BARCODE_MAX) : undefined;
  const brandId = input.brandId?.trim() ? input.brandId.trim().slice(0, PRODUCT_LIMITS.BRAND_ID_MAX) : undefined;
  const seoTitle = input.seoTitle?.trim() ? input.seoTitle.trim().slice(0, PRODUCT_LIMITS.SEO_TITLE_MAX) : undefined;
  const seoDescription = input.seoDescription?.trim()
    ? input.seoDescription.trim().slice(0, PRODUCT_LIMITS.SEO_DESCRIPTION_MAX)
    : undefined;

  const specifications = Array.isArray(input.specifications)
    ? input.specifications.slice(0, PRODUCT_LIMITS.SPECIFICATIONS_MAX)
    : undefined;
  const variations = Array.isArray(input.variations)
    ? input.variations.slice(0, PRODUCT_LIMITS.VARIATIONS_MAX)
    : undefined;

  return {
    id,
    name,
    slug,
    sku,
    ...(barcode ? { barcode } : {}),
    categorySlug,
    categoryName,
    ...(brandId ? { brandId } : {}),
    brandName,
    description,
    ...(specifications ? { specifications } : {}),
    images,
    regularPricePkr: Math.round(regularPricePkr),
    ...(discountedPricePkr !== undefined ? { discountedPricePkr } : {}),
    ...(wholesalePricePkr !== undefined ? { wholesalePricePkr } : {}),
    stock,
    lowStockThreshold,
    ...(variations ? { variations } : {}),
    ...(weightGrams !== undefined ? { weightGrams } : {}),
    isFeatured: Boolean(input.isFeatured),
    isNewArrival: Boolean(input.isNewArrival),
    isBestSeller: Boolean(input.isBestSeller),
    ratingAvg,
    reviewCount,
    ...(seoTitle ? { seoTitle } : {}),
    ...(seoDescription ? { seoDescription } : {}),
    active: input.active !== false,
  };
}
