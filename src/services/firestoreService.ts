import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  buildSuperAdminRole,
  isBootstrapAdminEmail,
  isVerifiedAdminRecord,
  normalizeEmail,
  shouldPromoteUserProfileToAdmin,
  SUPER_ADMIN_EMAIL,
} from '../lib/adminAccess';
import { sanitizeProductPayload } from '../lib/productPayload';
import {
  buildSeedProducts,
  DEFAULT_WEBSITE_SETTINGS,
  GENERATED_IMAGES,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_COUPONS,
} from '../data/seedCatalog';
import type {
  Address,
  AdminRole,
  Banner,
  Brand,
  CartItem,
  Category,
  Coupon,
  CourierName,
  InventoryLog,
  Order,
  OrderStatus,
  OrderTracking,
  PaymentRecord,
  PaymentStatus,
  Product,
  Review,
  ShipmentRecord,
  ShipmentStatus,
  SupportInquiry,
  UserProfile,
  WebsiteSetting,
} from '../types/marketplace';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && !(typeof v === 'number' && !Number.isFinite(v))) {
      out[k] = v;
    }
  }
  return out;
}

async function fetchExistingCreatedAtMap(collectionName: string): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>();
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(500)));
    snap.docs.forEach((d) => {
      const data = d.data();
      if (data.createdAt !== undefined) {
        map.set(d.id, data.createdAt);
      }
    });
  } catch {
    // ignore if collection is empty or unreadable
  }
  return map;
}

function mapDoc<T>(id: string, data: DocumentData): T {
  return { ...data, id } as T;
}

// ---------- Public Storefront Reads ----------

export async function fetchProducts(maxCount = 500): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Product>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  try {
    const q = query(collection(db, 'products'), where('slug', '==', slug), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapDoc<Product>(d.id, d.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Category>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function fetchBrands(): Promise<Brand[]> {
  try {
    const q = query(collection(db, 'brands'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Brand>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'brands');
  }
}

export async function fetchBanners(): Promise<Banner[]> {
  try {
    const q = query(collection(db, 'banners'), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Banner>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'banners');
  }
}

export async function fetchWebsiteSettings(): Promise<WebsiteSetting> {
  try {
    const ref = doc(db, 'settings', 'global');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const merged = { ...DEFAULT_WEBSITE_SETTINGS, ...snap.data(), id: snap.id } as WebsiteSetting;
      if (merged.storeName === 'expertsaesthetic') {
        merged.storeName = DEFAULT_WEBSITE_SETTINGS.storeName;
      }
      if (merged.seoTitle?.includes('expertsaesthetic')) {
        merged.seoTitle = merged.seoTitle.replace(/expertsaesthetic/gi, DEFAULT_WEBSITE_SETTINGS.storeName);
      }
      if (merged.aboutUsContent?.includes('expertsaesthetic')) {
        merged.aboutUsContent = merged.aboutUsContent.replace(/expertsaesthetic/gi, DEFAULT_WEBSITE_SETTINGS.storeName);
      }
      if (merged.bankTransferDetails?.accountTitle === 'expertsaesthetic Pvt Ltd') {
        merged.bankTransferDetails = {
          ...merged.bankTransferDetails,
          accountTitle: DEFAULT_WEBSITE_SETTINGS.bankTransferDetails!.accountTitle,
        };
      }
      if (merged.headquartersAddress === 'Suite 402, Clinical Plaza, Gulberg III, Lahore, Pakistan') {
        merged.headquartersAddress = DEFAULT_WEBSITE_SETTINGS.headquartersAddress;
      }
      if (merged.supportEmail === 'concierge@expertsaesthetic.pk') {
        merged.supportEmail = DEFAULT_WEBSITE_SETTINGS.supportEmail;
      }
      if (merged.supportPhone === '+92 42 3578 9012') {
        merged.supportPhone = DEFAULT_WEBSITE_SETTINGS.supportPhone;
      }
      if (merged.aboutUsContent?.startsWith('Founded in Lahore with regional fulfillment hubs in Karachi and Islamabad')) {
        merged.aboutUsContent = DEFAULT_WEBSITE_SETTINGS.aboutUsContent;
      }
      return merged;
    }
    return { ...DEFAULT_WEBSITE_SETTINGS, updatedAt: null };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/global');
  }
}

export async function fetchActiveCoupons(): Promise<Coupon[]> {
  try {
    const q = query(collection(db, 'coupons'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Coupon>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function fetchProductReviews(productId: string): Promise<Review[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('approved', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Review>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function lookupOrderTracking(orderNumber: string): Promise<OrderTracking | null> {
  const clean = orderNumber.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!clean) return null;
  try {
    const snap = await getDoc(doc(db, 'orderTrackings', clean));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `orderTrackings/${clean}`);
  }
}

// ---------- User Account, Addresses, Cart, Wishlist ----------

export async function ensureUserProfile(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified?: boolean;
}): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      if (shouldPromoteUserProfileToAdmin(existing.role, user.email, user.emailVerified)) {
        await updateDoc(ref, {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
        return { ...existing, role: 'admin' };
      }
      return existing;
    }
    const initialRole: UserProfile['role'] =
      user.emailVerified && isBootstrapAdminEmail(user.email) ? 'admin' : 'customer';
    const newProfile: Record<string, unknown> = {
      uid: user.uid,
      email: user.email || `${user.uid}@customer.local`,
      fullName: user.displayName || user.email?.split('@')[0] || 'Customer',
      role: initialRole,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return newProfile as unknown as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { fullName: string; phone?: string; defaultCity?: string }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...stripUndefined(updates),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20)));
    return snap.docs.map((d) => mapDoc<Address>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/addresses`);
  }
}

export async function saveUserAddress(uid: string, address: Omit<Address, 'createdAt' | 'updatedAt'>): Promise<void> {
  try {
    const ref = doc(db, 'users', uid, 'addresses', address.id);
    const existing = await getDoc(ref);
    await setDoc(ref, {
      ...stripUndefined(address),
      userId: uid,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/addresses/${address.id}`);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

export async function syncCartToFirestore(uid: string, items: CartItem[], couponCode?: string): Promise<void> {
  try {
    await setDoc(
      doc(db, 'carts', uid),
      stripUndefined({
        userId: uid,
        items: items.slice(0, 50),
        couponCode: couponCode || undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `carts/${uid}`);
  }
}

export async function fetchCartFromFirestore(uid: string): Promise<{ items: CartItem[]; couponCode?: string } | null> {
  try {
    const snap = await getDoc(doc(db, 'carts', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return { items: (data.items || []) as CartItem[], couponCode: data.couponCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `carts/${uid}`);
  }
}

export async function syncWishlistToFirestore(uid: string, productIds: string[]): Promise<void> {
  try {
    await setDoc(doc(db, 'wishlists', uid), {
      userId: uid,
      productIds: productIds.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `wishlists/${uid}`);
  }
}

export async function fetchWishlistFromFirestore(uid: string): Promise<string[]> {
  try {
    const snap = await getDoc(doc(db, 'wishlists', uid));
    if (!snap.exists()) return [];
    return (snap.data().productIds || []) as string[];
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `wishlists/${uid}`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDoc<Order>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function cancelCustomerOrder(orderId: string, orderNumber: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', orderNumber), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// ---------- Order Creation + Atomic Stock Deduction ----------

export async function createMarketplaceOrder(params: {
  orderId: string;
  orderNumber: string;
  userId: string;
  isGuest: boolean;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: Order['shippingAddress'];
  billingAddress?: Order['billingAddress'];
  items: CartItem[];
  subtotalPkr: number;
  discountPkr: number;
  shippingFeePkr: number;
  totalPkr: number;
  couponCode?: string;
  paymentMethod: Order['paymentMethod'];
  paymentReference?: string;
  bankName?: string;
  notes?: string;
  courierName?: CourierName;
}): Promise<void> {
  const paymentStatus: PaymentStatus =
    params.paymentMethod === 'BANK_TRANSFER' || params.paymentMethod === 'RAAST'
      ? 'awaiting_verification'
      : 'pending';

  try {
    await runTransaction(db, async (tx) => {
      const productSnaps = new Map<string, number>();

      // Signed-in checkouts read & deduct stock atomically in the transaction
      if (!params.isGuest) {
        for (const item of params.items) {
          const pRef = doc(db, 'products', item.productId);
          const pSnap = await tx.get(pRef);
          if (!pSnap.exists()) {
            throw new Error(`Product ${item.name} no longer exists.`);
          }
          const currentStock = Number(pSnap.data().stock ?? 0);
          if (currentStock < item.quantity) {
            throw new Error(`Insufficient stock for ${item.name}. Available: ${currentStock}`);
          }
          productSnaps.set(item.productId, currentStock);
        }
      }

      const orderRef = doc(db, 'orders', params.orderId);
      tx.set(
        orderRef,
        stripUndefined({
          id: params.orderId,
          orderNumber: params.orderNumber,
          userId: params.userId,
          customerEmail: params.customerEmail,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          isGuest: params.isGuest,
          shippingAddress: params.shippingAddress,
          billingAddress: params.billingAddress,
          items: params.items,
          subtotalPkr: params.subtotalPkr,
          discountPkr: params.discountPkr,
          shippingFeePkr: params.shippingFeePkr,
          totalPkr: params.totalPkr,
          couponCode: params.couponCode || undefined,
          paymentMethod: params.paymentMethod,
          paymentStatus,
          paymentReference: params.paymentReference || undefined,
          status: 'pending',
          courierName: params.courierName || 'Unassigned',
          notes: params.notes || undefined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Non-PII public tracking record
      tx.set(
        doc(db, 'orderTrackings', params.orderNumber),
        stripUndefined({
          orderNumber: params.orderNumber,
          orderId: params.orderId,
          userId: params.userId,
          status: 'pending',
          paymentStatus,
          city: params.shippingAddress.city,
          courierName: params.courierName || 'Unassigned',
          totalPkr: params.totalPkr,
          updatedAt: serverTimestamp(),
        })
      );

      // Payment record
      const paymentId = `pay_${params.orderId}`;
      tx.set(
        doc(db, 'payments', paymentId),
        stripUndefined({
          id: paymentId,
          orderId: params.orderId,
          orderNumber: params.orderNumber,
          userId: params.userId,
          method: params.paymentMethod,
          amountPkr: params.totalPkr,
          status: paymentStatus === 'awaiting_verification' ? 'awaiting_verification' : 'pending',
          transactionRef: params.paymentReference || undefined,
          bankName: params.bankName || undefined,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      // Shipment record
      const shipmentId = `ship_${params.orderId}`;
      tx.set(doc(db, 'shipments', shipmentId), {
        id: shipmentId,
        orderId: params.orderId,
        orderNumber: params.orderNumber,
        userId: params.userId,
        courier: params.courierName || 'Unassigned',
        city: params.shippingAddress.city,
        shippingFeePkr: params.shippingFeePkr,
        status: 'label_created',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Line items + Stock deduction + Inventory logs
      params.items.forEach((item, index) => {
        const itemId = `oi_${params.orderId}_${index}`;
        tx.set(
          doc(db, 'orderItems', itemId),
          stripUndefined({
            id: itemId,
            orderId: params.orderId,
            userId: params.userId,
            productId: item.productId,
            productName: item.name,
            sku: item.sku,
            categorySlug: item.categorySlug,
            variationName: item.variationName || undefined,
            quantity: item.quantity,
            unitPricePkr: item.unitPricePkr,
            lineTotalPkr: item.unitPricePkr * item.quantity,
            createdAt: serverTimestamp(),
          })
        );

        if (!params.isGuest) {
          const prevStock = productSnaps.get(item.productId) ?? 0;
          const nextStock = Math.max(0, prevStock - item.quantity);
          tx.update(doc(db, 'products', item.productId), {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });
          const logId = `inv_${params.orderId}_${index}`;
          tx.set(doc(db, 'inventoryLogs', logId), {
            id: logId,
            productId: item.productId,
            productName: item.name,
            sku: item.sku,
            changeType: 'order_deduction',
            delta: -item.quantity,
            newStock: nextStock,
            note: `Order ${params.orderNumber}`,
            actorId: params.userId,
            createdAt: serverTimestamp(),
          });
        }
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${params.orderId}`);
  }
}

// ---------- Reviews & Support Inquiries ----------

export async function submitProductReview(params: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<void> {
  const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      productId: params.productId,
      userId: params.userId,
      authorName: params.authorName,
      rating: params.rating,
      title: params.title,
      comment: params.comment,
      verifiedPurchase: true,
      approved: true,
      createdAt: serverTimestamp(),
    });
    const reviews = await fetchProductReviews(params.productId);
    const total = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = reviews.length > 0 ? Number((total / reviews.length).toFixed(1)) : params.rating;
    await updateDoc(doc(db, 'products', params.productId), {
      ratingAvg: avg,
      reviewCount: reviews.length,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reviews/${reviewId}`);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const id = `sub_${email.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 80)}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      id,
      email: email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `newsletterSubscribers/${id}`);
  }
}

export async function submitSupportInquiry(params: Omit<SupportInquiry, 'id' | 'status' | 'createdAt'>): Promise<void> {
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(
      doc(db, 'supportInquiries', id),
      stripUndefined({
        id,
        userId: params.userId || undefined,
        name: params.name,
        email: params.email,
        phone: params.phone || undefined,
        city: params.city || undefined,
        subject: params.subject,
        message: params.message,
        status: 'open',
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `supportInquiries/${id}`);
  }
}

// ---------- Admin Operations ----------

export async function checkIsAdminUser(
  uid: string,
  email?: string | null,
  emailVerified?: boolean,
  displayName?: string | null
): Promise<AdminRole | null> {
  if (emailVerified && isBootstrapAdminEmail(email)) {
    const fallbackRole = buildSuperAdminRole(uid, email, displayName);
    const adminRef = doc(db, 'admins', uid);
    try {
      const snap = await getDoc(adminRef);
      const existing = snap.exists() ? (snap.data() as Partial<AdminRole>) : null;
      const needsSync =
        !existing ||
        existing.role !== 'super_admin' ||
        existing.active !== true ||
        normalizeEmail(existing.email) !== SUPER_ADMIN_EMAIL ||
        !Array.isArray(existing.permissions) ||
        !existing.permissions.includes('all');

      if (needsSync) {
        await setDoc(adminRef, {
          uid,
          email: normalizeEmail(email) || SUPER_ADMIN_EMAIL,
          name: (displayName ?? '').trim() || existing?.name || 'Primary Administrator',
          role: 'super_admin',
          permissions: ['all'],
          active: true,
          createdAt: existing?.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const verifiedSnap = await getDoc(adminRef);
        if (verifiedSnap.exists()) {
          const verifiedData = verifiedSnap.data() as AdminRole;
          if (verifiedData.active === true) return verifiedData;
        }
      } else if (existing.active === true) {
        return existing as AdminRole;
      }
    } catch (err) {
      console.error('Failed to sync super_admin record in Firestore:', err);
    }
    return fallbackRole;
  }

  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (snap.exists()) {
      const record = snap.data() as AdminRole;
      if (isVerifiedAdminRecord(record, emailVerified)) {
        return record;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function adminSeedMarketplaceCatalog(replaceExisting = false): Promise<{ productsCount: number }> {
  let activePath = 'products';
  try {
    if (replaceExisting) {
      activePath = 'products';
      const existingProducts = await getDocs(query(collection(db, 'products'), limit(500)));
      const delChunks: Array<typeof existingProducts.docs> = [];
      for (let i = 0; i < existingProducts.docs.length; i += 400) {
        delChunks.push(existingProducts.docs.slice(i, i + 400));
      }
      for (const chunk of delChunks) {
        const batch = writeBatch(db);
        chunk.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }

    const [existingCats, existingBrands, existingCoupons, existingProductsMap, settingsSnap] = await Promise.all([
      fetchExistingCreatedAtMap('categories'),
      fetchExistingCreatedAtMap('brands'),
      fetchExistingCreatedAtMap('coupons'),
      replaceExisting ? Promise.resolve(new Map<string, unknown>()) : fetchExistingCreatedAtMap('products'),
      getDoc(doc(db, 'settings', 'global')).catch(() => null),
    ]);

    // Categories, Brands, Coupons, Banners, Settings
    activePath = 'categories/brands/banners/settings';
    const metaBatch = writeBatch(db);
    SEED_CATEGORIES.forEach((cat) => {
      metaBatch.set(doc(db, 'categories', cat.id), {
        ...stripUndefined(cat),
        createdAt: existingCats.get(cat.id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_BRANDS.forEach((b) => {
      metaBatch.set(doc(db, 'brands', b.id), {
        ...stripUndefined(b),
        createdAt: existingBrands.get(b.id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_COUPONS.forEach((c) => {
      metaBatch.set(doc(db, 'coupons', c.id), {
        ...stripUndefined(c),
        createdAt: existingCoupons.get(c.id) ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_BANNERS.forEach((bn) => {
      metaBatch.set(doc(db, 'banners', bn.id), {
        ...stripUndefined(bn),
        updatedAt: serverTimestamp(),
      });
    });
    if (!settingsSnap || !settingsSnap.exists() || replaceExisting) {
      metaBatch.set(doc(db, 'settings', 'global'), {
        ...stripUndefined(DEFAULT_WEBSITE_SETTINGS),
        updatedAt: serverTimestamp(),
      });
    }
    await metaBatch.commit();

    // Products in batches of 400
    activePath = 'products';
    const products = buildSeedProducts();
    for (let i = 0; i < products.length; i += 400) {
      const chunk = products.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((p) => {
        batch.set(doc(db, 'products', p.id), {
          ...stripUndefined(p),
          createdAt: existingProductsMap.get(p.id) ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return { productsCount: products.length };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, activePath);
  }
}

export async function adminSaveProduct(product: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const sanitized = sanitizeProductPayload(product, GENERATED_IMAGES.serums);
  try {
    const ref = doc(db, 'products', sanitized.id);
    if (isNew) {
      await setDoc(ref, {
        ...stripUndefined(sanitized),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const updatePayload: Record<string, unknown> = {
          ...stripUndefined(sanitized),
          updatedAt: serverTimestamp(),
        };
        const optionalKeys: Array<keyof typeof sanitized> = [
          'barcode',
          'brandId',
          'discountedPricePkr',
          'wholesalePricePkr',
          'weightGrams',
          'seoTitle',
          'seoDescription',
        ];
        for (const key of optionalKeys) {
          if (sanitized[key] === undefined) {
            updatePayload[key] = deleteField();
          }
        }
        await updateDoc(ref, updatePayload);
      } else {
        await setDoc(ref, {
          ...stripUndefined(sanitized),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${sanitized.id}`);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

export async function adminBulkUpdatePrices(productIds: string[], percentageChange: number): Promise<void> {
  try {
    const factor = 1 + percentageChange / 100;
    const batch = writeBatch(db);
    for (const id of productIds.slice(0, 400)) {
      const snap = await getDoc(doc(db, 'products', id));
      if (!snap.exists()) continue;
      const data = snap.data();
      const newReg = Math.max(10, Math.round(Number(data.regularPricePkr || 0) * factor));
      const newDisc = data.discountedPricePkr ? Math.max(10, Math.round(Number(data.discountedPricePkr) * factor)) : undefined;
      batch.update(doc(db, 'products', id), {
        regularPricePkr: newReg,
        ...(newDisc ? { discountedPricePkr: newDisc } : {}),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'products');
  }
}

export async function adminAdjustStock(params: {
  productId: string;
  productName: string;
  sku: string;
  delta: number;
  changeType: InventoryLog['changeType'];
  note: string;
  actorId: string;
}): Promise<number> {
  try {
    const ref = doc(db, 'products', params.productId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Product not found');
    const prevStock = Number(snap.data().stock ?? 0);
    const newStock = Math.max(0, prevStock + params.delta);

    const batch = writeBatch(db);
    batch.update(ref, { stock: newStock, updatedAt: serverTimestamp() });
    const logId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    batch.set(doc(db, 'inventoryLogs', logId), {
      id: logId,
      productId: params.productId,
      productName: params.productName,
      sku: params.sku,
      changeType: params.changeType,
      delta: params.delta,
      newStock,
      note: params.note,
      actorId: params.actorId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return newStock;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${params.productId}`);
  }
}

export async function adminFetchAllOrders(): Promise<Order[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(250)));
    return snap.docs.map((d) => mapDoc<Order>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function adminFetchAllCustomers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(250)));
    return snap.docs.map((d) => mapDoc<UserProfile>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function adminFetchPayments(): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(250)));
    return snap.docs.map((d) => mapDoc<PaymentRecord>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function adminFetchShipments(): Promise<ShipmentRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'shipments'), orderBy('createdAt', 'desc'), limit(250)));
    return snap.docs.map((d) => mapDoc<ShipmentRecord>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shipments');
  }
}

export async function adminFetchInventoryLogs(): Promise<InventoryLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'inventoryLogs'), orderBy('createdAt', 'desc'), limit(200)));
    return snap.docs.map((d) => mapDoc<InventoryLog>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'inventoryLogs');
  }
}

export async function adminFetchCoupons(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(100)));
    return snap.docs.map((d) => mapDoc<Coupon>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function adminFetchInquiries(): Promise<SupportInquiry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'supportInquiries'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => mapDoc<SupportInquiry>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportInquiries');
  }
}

export async function adminFetchAdmins(): Promise<AdminRole[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => mapDoc<AdminRole>(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function adminUpdateOrderStatus(params: {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  courierName?: CourierName;
  trackingNumber?: string;
  shipmentStatus?: ShipmentStatus;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(
      doc(db, 'orders', params.orderId),
      stripUndefined({
        status: params.status,
        paymentStatus: params.paymentStatus,
        courierName: params.courierName,
        trackingNumber: params.trackingNumber,
        updatedAt: serverTimestamp(),
      })
    );
    batch.update(
      doc(db, 'orderTrackings', params.orderNumber),
      stripUndefined({
        status: params.status,
        paymentStatus: params.paymentStatus,
        courierName: params.courierName,
        trackingNumber: params.trackingNumber,
        updatedAt: serverTimestamp(),
      })
    );
    if (params.courierName || params.trackingNumber || params.shipmentStatus) {
      batch.update(
        doc(db, 'shipments', `ship_${params.orderId}`),
        stripUndefined({
          courier: params.courierName,
          trackingNumber: params.trackingNumber,
          status: params.shipmentStatus,
          updatedAt: serverTimestamp(),
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${params.orderId}`);
  }
}

export async function adminVerifyBankPayment(params: {
  paymentId: string;
  orderId: string;
  orderNumber: string;
  approved: boolean;
  adminUid: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', params.paymentId), {
      status: params.approved ? 'verified' : 'rejected',
      verifiedBy: params.adminUid,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', params.orderId), {
      paymentStatus: params.approved ? 'paid' : 'failed',
      status: params.approved ? 'confirmed' : 'pending',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTrackings', params.orderNumber), {
      paymentStatus: params.approved ? 'paid' : 'failed',
      status: params.approved ? 'confirmed' : 'pending',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${params.paymentId}`);
  }
}

export async function adminSaveCoupon(coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>): Promise<void> {
  try {
    const ref = doc(db, 'coupons', coupon.id);
    const snap = await getDoc(ref);
    await setDoc(ref, {
      ...stripUndefined(coupon),
      createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `coupons/${coupon.id}`);
  }
}

export async function adminDeleteCoupon(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
  }
}

export async function adminSaveBanner(banner: Omit<Banner, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'banners', banner.id), {
      ...stripUndefined(banner),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `banners/${banner.id}`);
  }
}

export async function adminSaveCategory(category: Omit<Category, 'createdAt' | 'updatedAt'>): Promise<void> {
  try {
    const ref = doc(db, 'categories', category.id);
    const snap = await getDoc(ref);
    await setDoc(ref, {
      ...stripUndefined(category),
      createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `categories/${category.id}`);
  }
}

export async function adminSaveWebsiteSettings(settings: Omit<WebsiteSetting, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      ...stripUndefined(settings),
      id: 'global',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/global');
  }
}

export async function adminUpdateCustomerStatus(uid: string, status: 'active' | 'suspended'): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { status, updatedAt: serverTimestamp() });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminSaveAdminRole(role: Omit<AdminRole, 'createdAt' | 'updatedAt'>): Promise<void> {
  try {
    const ref = doc(db, 'admins', role.uid);
    const snap = await getDoc(ref);
    await setDoc(ref, {
      ...stripUndefined(role),
      createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${role.uid}`);
  }
}

export async function adminImportProductsBatch(products: Array<Omit<Product, 'createdAt' | 'updatedAt'>>): Promise<void> {
  try {
    const existingProductsMap = await fetchExistingCreatedAtMap('products');
    for (let i = 0; i < products.length; i += 400) {
      const chunk = products.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((p) => {
        const safeDescription =
          p.description && p.description.trim().length >= 5
            ? p.description.trim().slice(0, 8000)
            : `${p.name} clinical aesthetic formula.`;
        const normalized = stripUndefined({
          ...p,
          description: safeDescription,
          barcode: p.barcode?.trim() ? p.barcode.trim().slice(0, 64) : undefined,
          seoTitle: p.seoTitle?.trim() ? p.seoTitle.trim().slice(0, 160) : undefined,
          seoDescription: p.seoDescription?.trim() ? p.seoDescription.trim().slice(0, 320) : undefined,
        });
        batch.set(doc(db, 'products', p.id), {
          ...normalized,
          createdAt: existingProductsMap.get(p.id) ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}
