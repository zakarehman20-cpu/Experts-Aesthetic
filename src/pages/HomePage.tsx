import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { GENERATED_IMAGES } from '../data/seedCatalog';
import { ProductCard } from '../components/ProductCard';
import { adminSeedMarketplaceCatalog } from '../services/firestoreService';

export function HomePage() {
  const {
    products,
    categories,
    banners,
    catalogLoading,
    catalogEmptyInDb,
    adminRole,
    user,
    loginWithGoogle,
    refreshCatalog,
    showToast,
    navigate,
  } = useMarketplace();

  const [seeding, setSeeding] = React.useState(false);

  const heroBanner = banners.find((b) => b.placement === 'hero' && b.active);
  const featuredSkincare = products
    .filter(
      (p) =>
        p.active !== false &&
        p.categorySlug !== 'aesthetic-equipment' &&
        p.categorySlug !== 'laser-machines' &&
        (p.isFeatured || p.isBestSeller)
    )
    .slice(0, 6);

  const equipmentSpotlights = products
    .filter(
      (p) =>
        p.active !== false &&
        (p.categorySlug === 'aesthetic-equipment' || p.categorySlug === 'laser-machines')
    )
    .slice(0, 3);

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const res = await adminSeedMarketplaceCatalog(false);
      await refreshCatalog();
      showToast(`Published ${res.productsCount} products and 11 categories to Firestore.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to seed catalog.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      {/* Admin Initial Database Setup Banner (only visible when Firestore catalog is empty) */}
      {!catalogLoading && catalogEmptyInDb && (
        <section className="bg-slate-50 border-b border-slate-200 py-5 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F2342]">
                Firestore Catalog Ready for Initialization
              </h2>
              <p className="text-sm text-slate-600">
                Your live Firestore database currently has 0 products. Sign in as administrator to publish the 108-SKU starter catalog or upload your own CSV inventory.
              </p>
            </div>
            {adminRole ? (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDatabase}
                className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {seeding ? 'Publishing 108 SKUs...' : 'Publish Starter Catalog (108 SKUs)'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => (user ? navigate('/account') : void loginWithGoogle())}
                className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561] whitespace-nowrap shrink-0"
              >
                Admin Sign In to Initialize
              </button>
            )}
          </div>
        </section>
      )}

      {/* Section 1: Editorial Hero Split */}
      <section className="bg-[#F4F6F9] border-b border-slate-200/80 py-8 sm:py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center rounded-2xl bg-[#13294B] border border-[#1E3B68] p-7 sm:p-9 lg:p-10 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-7 bg-[#D9A773] shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E6C697]">
                100% Authentic Products. Trusted Shopping. Fast Delivery Nationwide!
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-[44px] lg:text-[46px] font-semibold text-white leading-[1.06] tracking-tight mb-4">
              {heroBanner?.title && heroBanner.title !== 'Clinical Precision for Skin, Beauty & Practice'
                ? heroBanner.title
                : 'About Experts Group of Companies'}
            </h1>
            <div className="w-20 h-0.5 bg-gradient-to-r from-[#D9A773] via-[#63B3AB] to-transparent mb-5" aria-hidden="true" />
            <div className="space-y-3.5 text-[14.5px] text-slate-200 leading-[1.7]">
              {(heroBanner?.subtitle &&
              heroBanner.subtitle !==
                'Authentic dermatology-grade serums, mineral cosmetics, and medical aesthetic workstations delivered across Pakistan.' &&
              heroBanner.subtitle !==
                'Authentic dermatologist-formulated serums, mineral cosmetics, and ISO-certified aesthetic laser systems shipped nationwide across Pakistan.'
                ? heroBanner.subtitle
                : 'Established in 2007, Experts Group of Companies is a trusted importer and supplier of aesthetic and dermatological equipment, skincare products, and professional supplies.\nWe specialize in sourcing high-quality products from reputable manufacturers around the world, with a focus on products carrying recognized FDA (USA), CE, and ISO certifications, where applicable.\nWe continuously strive to bring advanced technologies and premium products to the Pakistani market.'
              )
                .split('\n')
                .filter(Boolean)
                .map((paragraph, index) => {
                  const accentBorders = [
                    'border-[#D9A773]',
                    'border-[#63B3AB]',
                    'border-[#D9938C]',
                  ];
                  return (
                    <p
                      key={index}
                      className={`rounded-lg bg-white/[0.05] px-4 py-3 border-l-2 ${accentBorders[index % accentBorders.length]}`}
                    >
                      {paragraph}
                    </p>
                  );
                })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[390px] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200 shadow-sm">
              <img
                src={heroBanner?.imageUrl || GENERATED_IMAGES.hero}
                alt="Experts Aesthetic and Services clinical skincare and aesthetic devices showcase"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

      </section>

      {/* Section 2: All 11 Departments Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="group text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-[#0F2342] hover:bg-slate-50 transition-colors"
            >
              <div className="text-xs sm:text-[13px] font-semibold text-slate-900 group-hover:text-[#0F2342] leading-snug">
                {cat.id === 'cat_cosmetics' && cat.name === 'Cosmetics'
                  ? 'GLUTATHIONE - WHITENING DRIPS AND SUPPLIES'
                  : cat.id === 'cat_skincare' && cat.name === 'Skincare'
                  ? 'EXOSOMES & SKIN BOOSTERS'
                  : cat.id === 'cat_facial_care' && cat.name === 'Facial Care'
                  ? 'LIPOLYTIC & SLIMMING INJECTIONS AND SUPPLIES'
                  : cat.id === 'cat_hair_care' && cat.name === 'Hair Care'
                  ? 'KOREAN GROUP PRODUCTS'
                  : cat.id === 'cat_serums' && cat.name === 'Serums'
                  ? 'MICRONEEDLING - MESOTHERAPY SERUMS'
                  : cat.id === 'cat_creams_lotions' && cat.name === 'Creams and Lotions'
                  ? 'ANESTHETIC - NUMBING SUPPLIES'
                  : cat.id === 'cat_acne_treatment' && cat.name === 'Acne Treatment'
                  ? 'BB GLOW & SERUMS'
                  : cat.id === 'cat_sunscreens' && cat.name === 'Sunscreens'
                  ? 'BOTOX INTRAMUSCULAR INJECTION'
                  : cat.id === 'cat_aesthetic_equipment' && cat.name === 'Aesthetic Equipment'
                  ? 'DERMAL FILLERS & AESTHETIC CANNULAS'
                  : cat.id === 'cat_laser_machines' && cat.name === 'Laser Machines'
                  ? 'THREAD LIFTING PROCEDURES'
                  : cat.id === 'cat_equipment_accessories' && cat.name === 'Beauty Equipment Accessories'
                  ? 'PEELS & SKIN RESURFACING • RENEWAL • REJUVENATION'
                  : cat.name}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {products.filter((p) => p.categorySlug === cat.slug).length} items
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Cosmetics & Skincare Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#0F2342]">
              Featured Skincare &amp; Cosmetics
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Best-selling clinical serums, barrier repair creams, SPF 50+ sunscreens, and mineral makeup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0F2342] hover:underline whitespace-nowrap shrink-0"
          >
            Browse Full Catalog
          </button>
        </div>

        {catalogLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-80 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : featuredSkincare.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredSkincare.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl p-10 text-center bg-slate-50">
            <p className="text-sm text-slate-600 mb-4">
              No products are published in Firestore yet. Publish the starter catalog or add products from the Admin Dashboard.
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-5 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
            >
              Open Admin Dashboard
            </button>
          </div>
        )}
      </section>

      {/* Section 4: Clinical Aesthetic & Laser Systems */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1">For Dermatology Clinics &amp; Med-Spas</div>
              <h2 className="font-display text-3xl font-semibold text-[#0F2342]">
                Aesthetic Equipment &amp; Laser Systems
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Diode 808nm lasers, PicoSecond platforms, HydraFacial workstations, and sterile consumables with engineer installation across Lahore, Karachi, and Islamabad.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/category/laser-machines')}
                className="px-4 py-2.5 bg-[#0F2342] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#193561] whitespace-nowrap"
              >
                Shop Laser Machines
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-4 py-2.5 border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                Request Clinic Quote
              </button>
            </div>
          </div>

          {equipmentSpotlights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {equipmentSpotlights.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
