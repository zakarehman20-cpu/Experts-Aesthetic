import React, { useEffect, useState } from 'react';
import { Heart, MessageCircle, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { buildWhatsAppLink, formatPkr, isSafeUrl } from '../lib/pakistan';
import { fetchProductBySlug, fetchProductReviews, submitProductReview } from '../services/firestoreService';
import { ProductCard } from '../components/ProductCard';
import type { Product, Review } from '../types/marketplace';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    addToCart,
    wishlistIds,
    toggleWishlist,
    navigate,
    user,
    userProfile,
    settings,
    showToast,
  } = useMarketplace();

  const [product, setProduct] = useState<Product | null>(() => products.find((p) => p.slug === slug) || null);
  const [loading, setLoading] = useState(!product);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariation, setSelectedVariation] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const localMatch = products.find((p) => p.slug === slug);
    if (localMatch) {
      setProduct(localMatch);
      setSelectedVariation(localMatch.variations?.[0]?.name);
      setLoading(false);
    } else {
      setLoading(true);
      void fetchProductBySlug(slug).then((fetched) => {
        setProduct(fetched);
        setSelectedVariation(fetched?.variations?.[0]?.name);
        setLoading(false);
      });
    }
  }, [slug, products]);

  useEffect(() => {
    if (!product) return;
    const rawTitle = product.seoTitle || `${product.name} | Experts Aesthetic and Services`;
    document.title = rawTitle.replace(/expertsaesthetic/gi, 'Experts Aesthetic and Services');
    void fetchProductReviews(product.id).then(setReviews).catch(() => undefined);
  }, [product]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="h-96 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#0F2342] mb-3">Product Not Found</h1>
        <p className="text-sm text-slate-600 mb-6">
          The product you requested may have been updated or moved.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
        >
          Browse All Products
        </button>
      </div>
    );
  }

  const hasDiscount =
    typeof product.discountedPricePkr === 'number' &&
    product.discountedPricePkr > 0 &&
    product.discountedPricePkr < product.regularPricePkr;
  const basePrice = hasDiscount ? product.discountedPricePkr! : product.regularPricePkr;
  const activeVar = product.variations?.find((v) => v.name === selectedVariation);
  const unitPrice = Math.max(1, basePrice + (activeVar?.priceDeltaPkr ?? 0));
  const availableStock = activeVar?.stock ?? product.stock;
  const isWishlisted = wishlistIds.includes(product.id);

  const related = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug && p.active !== false)
    .slice(0, 3);

  const whatsappUrl = buildWhatsAppLink(
    settings.whatsappNumber || '+923443023399',
    `Assalam-o-Alaikum, I have a question / quotation inquiry regarding ${product.name} (SKU: ${product.sku}).`
  );

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!reviewForm.title.trim() || !reviewForm.comment.trim()) return;
    setSubmittingReview(true);
    try {
      await submitProductReview({
        productId: product.id,
        userId: user.uid,
        authorName: userProfile?.fullName || user.displayName || 'Verified Customer',
        rating: reviewForm.rating,
        title: reviewForm.title.trim(),
        comment: reviewForm.comment.trim(),
      });
      const refreshed = await fetchProductReviews(product.id);
      setReviews(refreshed);
      setReviewForm({ rating: 5, title: '', comment: '' });
      showToast('Review submitted. Thank you!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brandName },
    description: product.description,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'PKR',
      price: unitPrice,
      availability: availableStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div className="text-xs text-slate-500 mb-6 flex items-center gap-2">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#0F2342]">
          Home
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate(`/category/${product.categorySlug}`)}
          className="hover:text-[#0F2342]"
        >
          {product.categoryName}
        </button>
        <span>/</span>
        <span className="text-slate-900 truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
            {isSafeUrl(product.images?.[selectedImage]) ? (
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                Image unavailable
              </div>
            )}
          </div>
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                    selectedImage === i ? 'border-[#0F2342]' : 'border-slate-200'
                  }`}
                >
                  <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 border border-slate-200 rounded-2xl p-6 sm:p-7 bg-white space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {product.brandName} · SKU {activeVar?.sku || product.sku}
            </span>
            <span className={availableStock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
              {availableStock > 0 ? `${availableStock} in stock` : 'Out of Stock'}
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold text-[#0F2342] leading-tight">
            {product.name}
          </h1>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span className="font-semibold tabular-nums">{product.ratingAvg.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.reviewCount} verified reviews</span>
          </div>

          <div className="border-t border-b border-slate-100 py-4">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-[#0F2342] font-mono tabular-nums">
                {formatPkr(unitPrice)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-slate-400 line-through font-mono tabular-nums">
                  {formatPkr(product.regularPricePkr + (activeVar?.priceDeltaPkr ?? 0))}
                </span>
              )}
            </div>
            {product.wholesalePricePkr && (
              <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                Clinic / Wholesale Tier (10+ units): {formatPkr(product.wholesalePricePkr)} per unit
              </div>
            )}
          </div>

          {product.variations && product.variations.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Configuration / Pack</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.variations.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => setSelectedVariation(v.name)}
                    className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-left transition-colors ${
                      selectedVariation === v.name
                        ? 'border-[#0F2342] bg-[#0F2342] text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="truncate">{v.name}</div>
                    {v.priceDeltaPkr !== 0 && (
                      <div className="text-[11px] opacity-80 font-mono tabular-nums">
                        +{formatPkr(v.priceDeltaPkr)}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-slate-300 rounded-lg">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-slate-600 hover:text-slate-900"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-mono tabular-nums font-semibold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(availableStock || 1, q + 1))}
                className="p-3 text-slate-600 hover:text-slate-900"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => addToCart(product, quantity, selectedVariation)}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561] disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{availableStock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
            </button>

            <button
              type="button"
              aria-label="Save to wishlist"
              onClick={() => toggleWishlist(product.id)}
              className={`p-3 rounded-lg border ${
                isWishlisted ? 'border-red-200 bg-red-50 text-red-600' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-emerald-700 text-emerald-800 text-xs font-semibold rounded-lg hover:bg-emerald-50 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ask Specialist / Request Quote on WhatsApp</span>
          </a>

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#0F2342]" />
              <span>Nationwide delivery via TCS, Leopards &amp; M&amp;P across Pakistan</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F2342]" />
              <span>Cash on Delivery, Bank IBFT, Raast, JazzCash &amp; Easypaisa supported</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specifications */}
      <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 border-t border-slate-200 pt-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0F2342]">Clinical Overview</h2>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.description}</p>
        </div>
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-semibold text-[#0F2342] mb-4">Specifications</h2>
          <dl className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
            <div className="px-4 py-3 flex justify-between text-xs">
              <dt className="text-slate-500">SKU / Barcode</dt>
              <dd className="font-mono text-slate-900">
                {product.sku} {product.barcode ? `/ ${product.barcode}` : ''}
              </dd>
            </div>
            <div className="px-4 py-3 flex justify-between text-xs">
              <dt className="text-slate-500">Shipping Weight</dt>
              <dd className="font-mono text-slate-900 tabular-nums">{product.weightGrams || 250} g</dd>
            </div>
            {(product.specifications || []).map((spec, idx) => (
              <div key={idx} className="px-4 py-3 flex justify-between gap-4 text-xs">
                <dt className="text-slate-500">{spec.label}</dt>
                <dd className="font-medium text-slate-900 text-right">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-14 border-t border-slate-200 pt-10">
        <h2 className="font-display text-2xl font-semibold text-[#0F2342] mb-6">Customer &amp; Clinic Reviews</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 text-sm text-slate-600">
                No written reviews yet for this product. Be the first verified buyer to share feedback.
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="border border-slate-200 rounded-xl p-5 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-semibold text-slate-900">{rev.title}</span>
                    <span className="text-xs font-mono text-amber-600">{rev.rating}/5 ★</span>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">{rev.comment}</p>
                  <div className="text-xs text-slate-400">
                    {rev.authorName} · Verified Buyer
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-4">
              <h3 className="text-base font-semibold text-[#0F2342]">Write a Review</h3>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Rating</label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Review Title</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Summary of your experience"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Detailed Feedback</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={2000}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  placeholder="Share results, packaging quality, or clinic performance..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
              >
                {user ? (submittingReview ? 'Submitting...' : 'Submit Review') : 'Sign In to Review'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="font-display text-2xl font-semibold text-[#0F2342] mb-6">Related in {product.categoryName}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
