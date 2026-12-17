import React, { useState } from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatPkr, isSafeUrl } from '../lib/pakistan';
import type { Product } from '../types/marketplace';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useMarketplace();
  const [imgError, setImgError] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const hasDiscount =
    typeof product.discountedPricePkr === 'number' &&
    product.discountedPricePkr > 0 &&
    product.discountedPricePkr < product.regularPricePkr;
  const activePrice = hasDiscount ? product.discountedPricePkr! : product.regularPricePkr;

  const statusTag =
    product.stock <= 0
      ? 'Out of Stock'
      : product.stock <= product.lowStockThreshold
      ? 'Low Stock'
      : product.isBestSeller
      ? 'Best Seller'
      : product.isNewArrival
      ? 'New Arrival'
      : null;

  const primaryImage = isSafeUrl(product.images?.[0]) ? product.images[0] : '';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div
        onClick={() => navigate(`/product/${product.slug}`)}
        className="relative aspect-[4/3] bg-slate-50 overflow-hidden cursor-pointer"
      >
        {primaryImage && !imgError ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-slate-200">
            <span className="text-xs font-medium text-slate-500">{product.brandName}</span>
            <span className="text-sm font-semibold text-[#0F2342] mt-1 line-clamp-2">{product.name}</span>
          </div>
        )}

        <button
          type="button"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-3 right-3 p-2 rounded-lg bg-white/90 border border-slate-200 transition-colors ${
            isWishlisted ? 'text-red-600' : 'text-slate-600 hover:text-[#0F2342]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <span className="truncate">
            {product.brandName} · {product.categoryName}
          </span>
          {statusTag && (
            <span
              className={`shrink-0 font-medium ${
                statusTag === 'Out of Stock'
                  ? 'text-red-600'
                  : statusTag === 'Low Stock'
                  ? 'text-amber-700'
                  : 'text-[#0F2342]'
              }`}
            >
              {statusTag}
            </span>
          )}
        </div>

        <h3 className="text-[15px] font-semibold text-slate-900 leading-snug mb-2 line-clamp-2">
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/product/${product.slug}`);
            }}
            className="hover:text-[#0F2342]"
          >
            {product.name}
          </a>
        </h3>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            <div className="text-[15px] font-bold text-[#0F2342] font-mono tabular-nums">
              {formatPkr(activePrice)}
            </div>
            {hasDiscount ? (
              <div className="text-xs text-slate-400 line-through font-mono tabular-nums">
                {formatPkr(product.regularPricePkr)}
              </div>
            ) : (
              <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span className="tabular-nums">{product.ratingAvg.toFixed(1)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.reviewCount} reviews</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#0F2342] text-white hover:bg-[#193561] disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock <= 0 ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
