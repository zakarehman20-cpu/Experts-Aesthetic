import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCard } from '../components/ProductCard';
import { formatPkr } from '../lib/pakistan';

interface CatalogPageProps {
  categorySlug?: string;
}

const PAGE_SIZE = 12;

export function CatalogPage({ categorySlug }: CatalogPageProps) {
  const { products, categories, brands, currentPath, navigate, catalogLoading } = useMarketplace();

  const urlQuery = useMemo(() => {
    const idx = currentPath.indexOf('?');
    if (idx === -1) return '';
    const params = new URLSearchParams(currentPath.slice(idx));
    return params.get('q') || '';
  }, [currentPath]);

  const [searchTerm, setSearchTerm] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState(categorySlug || 'all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [availability, setAvailability] = useState<'all' | 'in_stock'>('all');
  const [maxPricePkr, setMaxPricePkr] = useState<number>(3000000);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'popular' | 'newest'>('featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedCategory(categorySlug || 'all');
    setPage(1);
  }, [categorySlug]);

  useEffect(() => {
    setSearchTerm(urlQuery);
    setPage(1);
  }, [urlQuery]);

  const activeCategory = categories.find((c) => c.slug === selectedCategory);

  useEffect(() => {
    const rawTitle = activeCategory?.seoTitle || `${activeCategory?.name || 'All Products'} | Experts Aesthetic and Services`;
    document.title = rawTitle.replace(/expertsaesthetic/gi, 'Experts Aesthetic and Services');
  }, [activeCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.active === false) return false;
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brandName !== selectedBrand) return false;
      if (availability === 'in_stock' && p.stock <= 0) return false;
      const effectivePrice =
        p.discountedPricePkr && p.discountedPricePkr < p.regularPricePkr
          ? p.discountedPricePkr
          : p.regularPricePkr;
      if (effectivePrice > maxPricePkr) return false;
      if (q) {
        const hay = `${p.name} ${p.brandName} ${p.categoryName} ${p.sku} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.discountedPricePkr && a.discountedPricePkr < a.regularPricePkr ? a.discountedPricePkr : a.regularPricePkr;
      const priceB = b.discountedPricePkr && b.discountedPricePkr < b.regularPricePkr ? b.discountedPricePkr : b.regularPricePkr;
      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'popular') return (b.reviewCount || 0) - (a.reviewCount || 0);
      if (sortBy === 'newest') return Number(b.isNewArrival) - Number(a.isNewArrival);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, searchTerm, selectedCategory, selectedBrand, availability, maxPricePkr, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="border-b border-slate-200 pb-6 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Marketplace / {activeCategory ? activeCategory.name : 'All Products'}
          </div>
          <h1 className="font-display text-4xl font-semibold text-[#0F2342]">
            {activeCategory ? activeCategory.name : 'All Products'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {activeCategory?.description ||
              'Explore our complete range of clinical skincare, luxury cosmetics, and dermatology equipment priced in PKR.'}
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {filteredProducts.length} products found
        </div>
      </div>

      {/* Category Quick Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 border-b border-slate-100">
        <button
          type="button"
          onClick={() => navigate('/products')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
            selectedCategory === 'all'
              ? 'bg-[#0F2342] text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Departments
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => navigate(`/category/${cat.slug}`)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat.slug
                ? 'bg-[#0F2342] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2342]">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter Catalog</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Search Keyword / SKU</label>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Vitamin C, SPF, Diode..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setPage(1);
                }}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
              >
                <option value="all">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Max Price: <span className="font-mono tabular-nums text-[#0F2342]">{formatPkr(maxPricePkr)}</span>
              </label>
              <input
                type="range"
                min={1000}
                max={3000000}
                step={500}
                value={maxPricePkr}
                onChange={(e) => {
                  setMaxPricePkr(Number(e.target.value));
                  setPage(1);
                }}
                className="w-full accent-[#0F2342]"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                <span>PKR 1,000</span>
                <span>PKR 3,000,000</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Availability</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAvailability('all')}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border ${
                    availability === 'all'
                      ? 'bg-[#0F2342] text-white border-[#0F2342]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  All Items
                </button>
                <button
                  type="button"
                  onClick={() => setAvailability('in_stock')}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border ${
                    availability === 'in_stock'
                      ? 'bg-[#0F2342] text-white border-[#0F2342]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  In Stock
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedBrand('all');
                setAvailability('all');
                setMaxPricePkr(3000000);
                setSortBy('featured');
                navigate('/products');
              }}
              className="w-full py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Reset All Filters
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between gap-4 mb-6">
            <span className="text-xs text-slate-500">
              Showing {paginated.length} of {filteredProducts.length} items
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-slate-500">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2342]"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Most Popular</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-80 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-12 text-center bg-slate-50">
              <h3 className="text-base font-semibold text-slate-900 mb-2">No matching products</h3>
              <p className="text-sm text-slate-600">
                Try clearing your search keyword or adjusting the price and brand filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginated.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-4 text-xs font-mono tabular-nums text-slate-600">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
