export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'JAZZCASH' | 'EASYPAISA' | 'CARD' | 'RAAST';

export type PaymentStatus = 'pending' | 'awaiting_verification' | 'paid' | 'failed' | 'refunded';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type CourierName = 'TCS' | 'Leopards' | 'M&P' | 'Self Delivery' | 'Unassigned';

export type ShipmentStatus =
  | 'label_created'
  | 'dispatched'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned';

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductVariation {
  name: string;
  sku: string;
  priceDeltaPkr: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  barcode?: string;
  categorySlug: string;
  categoryName: string;
  brandId?: string;
  brandName: string;
  description: string;
  specifications?: ProductSpecification[];
  images: string[];
  regularPricePkr: number;
  discountedPricePkr?: number;
  wholesalePricePkr?: number;
  stock: number;
  lowStockThreshold: number;
  variations?: ProductVariation[];
  weightGrams?: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  ratingAvg: number;
  reviewCount: number;
  seoTitle?: string;
  seoDescription?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentSlug?: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  active: boolean;
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  originCountry?: string;
  description?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  role: 'customer' | 'staff' | 'admin';
  status: 'active' | 'suspended';
  defaultCity?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  city: string;
  province?: string;
  streetAddress: string;
  postalCode?: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  image: string;
  unitPricePkr: number;
  variationName?: string;
  quantity: number;
  weightGrams: number;
  maxStock: number;
}

export interface OrderAddressSnapshot {
  recipientName: string;
  phone: string;
  city: string;
  province?: string;
  streetAddress: string;
  postalCode?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  isGuest: boolean;
  shippingAddress: OrderAddressSnapshot;
  billingAddress?: OrderAddressSnapshot;
  items: CartItem[];
  subtotalPkr: number;
  discountPkr: number;
  shippingFeePkr: number;
  totalPkr: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  status: OrderStatus;
  courierName?: CourierName;
  trackingNumber?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderNumber: string;
  orderId: string;
  userId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  city: string;
  courierName?: string;
  trackingNumber?: string;
  totalPkr: number;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  method: PaymentMethod;
  amountPkr: number;
  status: 'pending' | 'awaiting_verification' | 'verified' | 'rejected' | 'refunded';
  transactionRef?: string;
  bankName?: string;
  verifiedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ShipmentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  courier: CourierName;
  trackingNumber?: string;
  city: string;
  shippingFeePkr: number;
  status: ShipmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderPkr: number;
  maxDiscountPkr?: number;
  active: boolean;
  usageCount: number;
  usageLimit?: number;
  expiresAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt?: unknown;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  sku?: string;
  changeType: 'restock' | 'adjustment' | 'order_deduction' | 'return';
  delta: number;
  newStock: number;
  note?: string;
  actorId: string;
  createdAt?: unknown;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageUrl?: string;
  placement: 'hero' | 'announcement' | 'flash_sale' | 'promo';
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface WebsiteSetting {
  id: string;
  storeName: string;
  tagline?: string;
  whatsappNumber: string;
  supportEmail?: string;
  supportPhone?: string;
  headquartersAddress?: string;
  freeShippingThresholdPkr: number;
  flatShippingPkr: number;
  cityShippingRates?: Record<string, number>;
  bankTransferDetails?: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
    branchCode?: string;
  };
  aboutUsContent?: string;
  seoTitle?: string;
  seoDescription?: string;
  googleAnalyticsId?: string;
  urduLabelsEnabled?: boolean;
  updatedAt?: unknown;
}

export interface AdminRole {
  uid: string;
  email: string;
  name?: string;
  role: 'super_admin' | 'manager' | 'staff';
  permissions: string[];
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportInquiry {
  id: string;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  subject: string;
  message: string;
  status: 'open' | 'responded' | 'closed';
  createdAt?: unknown;
}

export interface PaymentGatewayStatus {
  method: PaymentMethod;
  label: string;
  description: string;
  configured: boolean;
  mode: 'active' | 'sandbox' | 'live' | 'unconfigured';
  requiredEnvVars: string[];
}

export interface CourierStatus {
  courier: Exclude<CourierName, 'Unassigned'>;
  configured: boolean;
  requiredEnvVars: string[];
  trackingBaseUrl?: string;
}
