import React, { useMemo, useState } from 'react';
import { Copy, Download, Edit2, ImagePlus, Loader2, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { GENERATED_IMAGES } from '../../data/seedCatalog';
import { auth } from '../../lib/firebase';
import { formatPkr, isSafeUrl } from '../../lib/pakistan';
import {
  MAX_PRODUCT_IMAGES,
  mergeProductImageUrls,
  moveProductImageToFront,
  removeProductImageAt,
} from '../../lib/productMedia';
import { buildSafeProductSlug, PRODUCT_LIMITS } from '../../lib/productPayload';
import {
  adminBulkUpdatePrices,
  adminDeleteProduct,
  adminImportProductsBatch,
  adminSaveProduct,
} from '../../services/firestoreService';
import { uploadProductImage } from '../../services/mediaUploadService';
import type { Product } from '../../types/marketplace';

export function AdminProductsPanel() {
  const { products, categories, refreshCatalog, showToast } = useMarketplace();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPct, setBulkPct] = useState('10');
  const [editing, setEditing] = useState<Omit<Product, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [placeholderUntouched, setPlaceholderUntouched] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categorySlug !== catFilter) return false;
      if (q && !`${p.name} ${p.sku} ${p.brandName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, catFilter]);

  const startNewProduct = () => {
    const defaultCat = categories[0] || { slug: 'skincare', name: 'Skincare' };
    setIsNew(true);
    setPlaceholderUntouched(true);
    setEditing({
      id: `prod_${Date.now()}`,
      name: '',
      slug: '',
      sku: `DV-${Date.now().toString().slice(-5)}`,
      barcode: '',
      categorySlug: defaultCat.slug,
      categoryName: defaultCat.name,
      brandName: 'DermaVerve Clinical',
      description: '',
      specifications: [{ label: 'Origin', value: 'Pakistan / Imported' }],
      images: [GENERATED_IMAGES.serums],
      regularPricePkr: 3500,
      discountedPricePkr: undefined,
      wholesalePricePkr: 2500,
      stock: 25,
      lowStockThreshold: 5,
      variations: [],
      weightGrams: 250,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      ratingAvg: 5,
      reviewCount: 0,
      seoTitle: '',
      seoDescription: '',
      active: true,
    });
  };

  const handleDuplicate = async (product: Product) => {
    const copyId = `prod_${Date.now()}`;
    const { createdAt: _createdAt, updatedAt: _updatedAt, ...copyBase } = product;
    try {
      await adminSaveProduct(
        {
          ...copyBase,
          id: copyId,
          name: `${product.name} (Copy)`.slice(0, PRODUCT_LIMITS.NAME_MAX),
          slug: buildSafeProductSlug(`${product.slug}-copy-${Date.now().toString().slice(-4)}`, product.name, copyId),
          sku: `${product.sku}-COPY`.slice(0, PRODUCT_LIMITS.SKU_MAX),
        },
        true
      );
      await refreshCatalog();
      showToast('Product duplicated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to duplicate.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteProduct(id);
      await refreshCatalog();
      showToast('Product deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const slug = buildSafeProductSlug(editing.slug, editing.name, editing.id);
      const matchedCat = categories.find((c) => c.slug === editing.categorySlug);
      const safeImages = editing.images
        .map((url) => url.trim())
        .filter((url) => isSafeUrl(url))
        .slice(0, MAX_PRODUCT_IMAGES);
      await adminSaveProduct(
        {
          ...editing,
          slug,
          categoryName: matchedCat?.name || editing.categoryName,
          images: safeImages.length ? safeImages : [GENERATED_IMAGES.serums],
        },
        isNew
      );
      setEditing(null);
      setPlaceholderUntouched(false);
      await refreshCatalog();
      showToast('Product saved to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !editing) return;

    const currentValidCount = placeholderUntouched
      ? 0
      : editing.images.map((u) => u.trim()).filter(Boolean).length;
    const remainingSlots = MAX_PRODUCT_IMAGES - currentValidCount;
    if (remainingSlots <= 0) {
      showToast(`Maximum ${MAX_PRODUCT_IMAGES} images per product reached. Remove an image first.`, 'error');
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setUploadingImages(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of batch) {
        const res = await uploadProductImage(file, editing.id);
        uploadedUrls.push(res.url);
      }
      setEditing((prev) => {
        if (!prev) return prev;
        const merged = mergeProductImageUrls(prev.images, uploadedUrls, {
          maxCount: MAX_PRODUCT_IMAGES,
          replaceIfOnly: placeholderUntouched ? GENERATED_IMAGES.serums : undefined,
        });
        return { ...prev, images: merged };
      });
      setPlaceholderUntouched(false);
      showToast(
        `Uploaded ${uploadedUrls.length} ${uploadedUrls.length === 1 ? 'image' : 'images'}. Click Save Product to publish.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not upload image.', 'error');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleBulkPrice = async () => {
    const target = selectedIds.length > 0 ? selectedIds : filtered.map((p) => p.id);
    const pct = Number(bulkPct);
    if (!target.length || !Number.isFinite(pct) || pct === 0) return;
    try {
      await adminBulkUpdatePrices(target, pct);
      await refreshCatalog();
      setSelectedIds([]);
      showToast(`Updated prices by ${pct}% for ${target.length} products.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk update failed.', 'error');
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csvText = await file.text();
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/products/parse-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ csvText }),
      });
      const data = (await res.json()) as {
        products?: Array<Record<string, unknown>>;
        error?: string;
      };
      if (!res.ok || !data.products) {
        showToast(data.error || 'CSV parsing failed.', 'error');
        return;
      }
      const normalized = data.products.map((p) => ({
        id: String(p.id),
        name: String(p.name),
        slug: String(p.slug),
        sku: String(p.sku),
        barcode: p.barcode ? String(p.barcode) : undefined,
        categorySlug: String(p.categorySlug),
        categoryName: String(p.categoryName),
        brandName: String(p.brandName),
        description: String(p.description),
        images: [GENERATED_IMAGES.serums],
        regularPricePkr: Number(p.regularPricePkr),
        discountedPricePkr: p.discountedPricePkr ? Number(p.discountedPricePkr) : undefined,
        wholesalePricePkr: p.wholesalePricePkr ? Number(p.wholesalePricePkr) : undefined,
        stock: Number(p.stock),
        lowStockThreshold: Number(p.lowStockThreshold),
        weightGrams: Number(p.weightGrams || 250),
        isFeatured: Boolean(p.isFeatured),
        isNewArrival: Boolean(p.isNewArrival),
        isBestSeller: Boolean(p.isBestSeller),
        ratingAvg: 5,
        reviewCount: 0,
        active: true,
      }));
      await adminImportProductsBatch(normalized);
      await refreshCatalog();
      showToast(`Imported ${normalized.length} products from CSV.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'CSV import failed.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = await auth.currentUser?.getIdToken();
      const rows = filtered.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode || '',
        categorySlug: p.categorySlug,
        brandName: p.brandName,
        regularPricePkr: p.regularPricePkr,
        discountedPricePkr: p.discountedPricePkr || '',
        wholesalePricePkr: p.wholesalePricePkr || '',
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
      }));
      const res = await fetch('/api/reports/export-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ filename: 'experts_aesthetic_inventory', rows }),
      });
      if (!res.ok) throw new Error('Export unauthorized or failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'experts_aesthetic_inventory.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#0F2342]">Product Catalog ({filtered.length} SKUs)</h2>
          <p className="text-xs text-slate-500">Add, edit, duplicate, import CSV, or update prices in bulk.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 bg-white text-xs font-semibold text-slate-700 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={startNewProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2342] text-white text-xs font-semibold rounded-lg hover:bg-[#193561]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, or brand..."
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-64"
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Bulk Price %:</span>
          <input
            type="number"
            value={bulkPct}
            onChange={(e) => setBulkPct(e.target.value)}
            className="w-20 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-mono"
          />
          <button
            type="button"
            onClick={handleBulkPrice}
            className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg"
          >
            Apply ({selectedIds.length || filtered.length})
          </button>
        </div>
      </div>

      {/* Product Editor Drawer/Form */}
      {editing && (
        <form onSubmit={handleSave} className="border-2 border-[#0F2342] rounded-xl p-6 bg-white space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-semibold text-[#0F2342]">
              {isNew ? 'Add New Product' : `Edit ${editing.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Product Name</label>
              <input
                type="text"
                required
                minLength={PRODUCT_LIMITS.NAME_MIN}
                maxLength={PRODUCT_LIMITS.NAME_MAX}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">SKU</label>
              <input
                type="text"
                required
                minLength={PRODUCT_LIMITS.SKU_MIN}
                maxLength={PRODUCT_LIMITS.SKU_MAX}
                value={editing.sku}
                onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Barcode</label>
              <input
                type="text"
                maxLength={PRODUCT_LIMITS.BARCODE_MAX}
                value={editing.barcode || ''}
                onChange={(e) => setEditing({ ...editing, barcode: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={editing.categorySlug}
                onChange={(e) => setEditing({ ...editing, categorySlug: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Brand Name</label>
              <input
                type="text"
                required
                maxLength={PRODUCT_LIMITS.BRAND_NAME_MAX}
                value={editing.brandName}
                onChange={(e) => setEditing({ ...editing, brandName: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Weight (grams)</label>
              <input
                type="number"
                min={0}
                value={editing.weightGrams ?? 250}
                onChange={(e) => setEditing({ ...editing, weightGrams: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Regular Price (PKR)</label>
              <input
                type="number"
                required
                min={1}
                value={editing.regularPricePkr}
                onChange={(e) => setEditing({ ...editing, regularPricePkr: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Discounted Price (PKR)</label>
              <input
                type="number"
                min={0}
                value={editing.discountedPricePkr || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    discountedPricePkr: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Wholesale Price (PKR)</label>
              <input
                type="number"
                min={0}
                value={editing.wholesalePricePkr || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    wholesalePricePkr: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Available Stock</label>
              <input
                type="number"
                required
                min={0}
                value={editing.stock}
                onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Low-Stock Alert Threshold</label>
              <input
                type="number"
                required
                min={0}
                value={editing.lowStockThreshold}
                onChange={(e) => setEditing({ ...editing, lowStockThreshold: Number(e.target.value) })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="sm:col-span-3 space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800">
                    Product Pictures ({editing.images.map((u) => u.trim()).filter(Boolean).length}/{MAX_PRODUCT_IMAGES})
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Upload JPG, PNG, WebP, or GIF photos from your device or paste image URLs below. The first photo is used as the main thumbnail.
                  </p>
                </div>
                <label
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    uploadingImages
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#0F2342] text-white hover:bg-[#193561] cursor-pointer'
                  }`}
                >
                  {uploadingImages ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Image(s)</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    disabled={uploadingImages}
                    onChange={(e) => void handleImageFileUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>

              {editing.images.map((u) => u.trim()).filter(Boolean).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {editing.images
                    .map((u) => u.trim())
                    .filter(Boolean)
                    .map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="relative group rounded-lg border border-slate-200 bg-white overflow-hidden"
                      >
                        <div className="aspect-[4/3] bg-slate-100">
                          {isSafeUrl(imgUrl) ? (
                            <img
                              src={imgUrl}
                              alt={`Product preview ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[11px] text-red-600 px-2 text-center">
                              Invalid URL
                            </div>
                          )}
                        </div>
                        <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-slate-100">
                          {idx === 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F2342]">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              Main
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPlaceholderUntouched(false);
                                setEditing({
                                  ...editing,
                                  images: moveProductImageToFront(
                                    editing.images.map((u) => u.trim()).filter(Boolean),
                                    idx
                                  ),
                                });
                              }}
                              className="text-[10px] font-medium text-slate-600 hover:text-[#0F2342] hover:underline"
                            >
                              Set Main
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove image ${idx + 1}`}
                            onClick={() => {
                              setPlaceholderUntouched(false);
                              setEditing({
                                ...editing,
                                images: removeProductImageAt(
                                  editing.images.map((u) => u.trim()).filter(Boolean),
                                  idx
                                ),
                              });
                            }}
                            className="p-0.5 text-slate-400 hover:text-red-600 rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Image URLs (comma-separated)
                </label>
                <input
                  type="text"
                  value={editing.images.join(', ')}
                  onChange={(e) => {
                    setPlaceholderUntouched(false);
                    setEditing({
                      ...editing,
                      images: e.target.value.split(',').map((s) => s.trim()),
                    });
                  }}
                  placeholder="https://example.com/product.jpg"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Product Description</label>
            <textarea
              rows={3}
              required
              minLength={PRODUCT_LIMITS.DESCRIPTION_MIN}
              maxLength={PRODUCT_LIMITS.DESCRIPTION_MAX}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">SEO Title</label>
              <input
                type="text"
                maxLength={PRODUCT_LIMITS.SEO_TITLE_MAX}
                value={editing.seoTitle || ''}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">SEO Meta Description</label>
              <input
                type="text"
                maxLength={PRODUCT_LIMITS.SEO_DESCRIPTION_MAX}
                value={editing.seoDescription || ''}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isFeatured}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              Featured
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isNewArrival}
                onChange={(e) => setEditing({ ...editing, isNewArrival: e.target.checked })}
              />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isBestSeller}
                onChange={(e) => setEditing({ ...editing, isBestSeller: e.target.checked })}
              />
              Best Seller
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              Active / Visible
            </label>
          </div>

          <button
            type="submit"
            disabled={saving || uploadingImages}
            className="px-6 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg disabled:opacity-50"
          >
            {saving ? 'Saving...' : uploadingImages ? 'Uploading Images...' : 'Save Product'}
          </button>
        </form>
      )}

      {/* High-Density Product Table */}
      <div className="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="p-3 text-left w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.length > 0 && selectedIds.length === filtered.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((p) => p.id) : [])
                  }
                />
              </th>
              <th className="p-3 text-left">Product / SKU</th>
              <th className="p-3 text-left">Department</th>
              <th className="p-3 text-right">Regular (PKR)</th>
              <th className="p-3 text-right">Sale (PKR)</th>
              <th className="p-3 text-right">Stock</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.slice(0, 100).map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                      )
                    }
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    {isSafeUrl(p.images?.[0]) ? (
                      <img
                        src={p.images[0]}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-md object-cover border border-slate-200 bg-slate-50 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 shrink-0" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {p.sku} · {p.brandName}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-slate-600">{p.categoryName}</td>
                <td className="p-3 text-right font-mono tabular-nums">{formatPkr(p.regularPricePkr)}</td>
                <td className="p-3 text-right font-mono tabular-nums text-emerald-700">
                  {p.discountedPricePkr ? formatPkr(p.discountedPricePkr) : '—'}
                </td>
                <td className="p-3 text-right font-mono tabular-nums">
                  <span className={p.stock <= p.lowStockThreshold ? 'text-red-600 font-semibold' : ''}>
                    {p.stock}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      title="Edit"
                      onClick={() => {
                        const { createdAt: _createdAt, updatedAt: _updatedAt, ...editable } = p;
                        setIsNew(false);
                        setPlaceholderUntouched(false);
                        setEditing(editable);
                      }}
                      className="p-1.5 text-slate-500 hover:text-[#0F2342]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate"
                      onClick={() => void handleDuplicate(p)}
                      className="p-1.5 text-slate-500 hover:text-[#0F2342]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => void handleDelete(p.id)}
                      className="p-1.5 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
