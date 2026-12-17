import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import Papa from 'papaparse';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { calculateShippingFeePkr, PAKISTAN_CITIES } from './src/lib/pakistan';
import { detectImageFormatFromBytes, MAX_UPLOAD_PAYLOAD_BYTES } from './src/lib/productMedia';
import type { CourierStatus, PaymentGatewayStatus } from './src/types/marketplace';

dotenv.config();

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  projectId: string;
  firestoreDatabaseId: string;
};

const ORDER_SIGNING_SECRET = process.env.ORDER_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');
const BOOTSTRAP_ADMIN_EMAIL = 'zaka.rehman20@gmail.com';
const GOOGLE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseBearer(req: Request): Promise<VerifiedCaller | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseConfig.projectId}`,
      audience: firebaseConfig.projectId,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = payload.email_verified === true;
    if (!uid) return null;
    return { uid, email, emailVerified };
  } catch {
    return null;
  }
}

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if (val.stringValue !== undefined) return val.stringValue;
  if (val.integerValue !== undefined) return Number(val.integerValue);
  if (val.doubleValue !== undefined) return val.doubleValue;
  if (val.booleanValue !== undefined) return val.booleanValue;
  if (val.arrayValue) return (val.arrayValue.values || []).map((v) => decodeFirestoreValue(v));
  if (val.mapValue) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc(doc: { name?: string; fields?: Record<string, FirestoreValue> }): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (doc.name) {
    const parts = doc.name.split('/');
    out.id = parts[parts.length - 1];
  }
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function fetchPublicCollection(collectionName: string, pageSize = 200): Promise<Record<string, unknown>[]> {
  const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/${encodeURIComponent(collectionName)}?pageSize=${pageSize}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = (await res.json()) as { documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }> };
    return (data.documents || []).map(decodeFirestoreDoc);
  } catch {
    return [];
  }
}

async function fetchPublicDoc(collectionName: string, docId: string): Promise<Record<string, unknown> | null> {
  if (!/^[a-zA-Z0-9_-]+$/.test(docId)) return null;
  const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as { name?: string; fields?: Record<string, FirestoreValue> };
    return decodeFirestoreDoc(data);
  } catch {
    return null;
  }
}

async function isCallerAdmin(caller: VerifiedCaller | null, bearerToken?: string): Promise<boolean> {
  if (!caller || !caller.emailVerified) return false;
  if (caller.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) return true;
  if (!bearerToken) return false;
  const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/admins/${encodeURIComponent(caller.uid)}`;
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${bearerToken}` } });
    if (!res.ok) return false;
    const doc = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    const decoded = decodeFirestoreDoc(doc);
    return decoded.active === true;
  } catch {
    return false;
  }
}

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function getPaymentGatewaysStatus(): PaymentGatewayStatus[] {
  const jazzcashOk = Boolean(
    process.env.JAZZCASH_MERCHANT_ID && process.env.JAZZCASH_PASSWORD && process.env.JAZZCASH_INTEGRITY_SALT
  );
  const easypaisaOk = Boolean(process.env.EASYPAISA_STORE_ID && process.env.EASYPAISA_HASH_KEY);
  const cardOk = Boolean(
    process.env.STRIPE_SECRET_KEY || (process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_SECURED_KEY)
  );
  const raastOk = Boolean(process.env.RAAST_IBAN && process.env.RAAST_ACCOUNT_TITLE);

  return [
    {
      method: 'COD',
      label: 'Cash on Delivery (COD)',
      description: 'Pay in PKR upon courier delivery across Pakistan.',
      configured: true,
      mode: 'active',
      requiredEnvVars: [],
    },
    {
      method: 'BANK_TRANSFER',
      label: 'Direct Bank Transfer (IBFT)',
      description: 'Transfer to our verified Pakistani bank account with admin verification.',
      configured: true,
      mode: 'active',
      requiredEnvVars: [],
    },
    {
      method: 'JAZZCASH',
      label: 'JazzCash Mobile Wallet / Voucher',
      description: 'Official JazzCash merchant checkout via HMAC-SHA256 secure hash.',
      configured: jazzcashOk,
      mode: jazzcashOk ? (process.env.JAZZCASH_ENV === 'live' ? 'live' : 'sandbox') : 'unconfigured',
      requiredEnvVars: ['JAZZCASH_MERCHANT_ID', 'JAZZCASH_PASSWORD', 'JAZZCASH_INTEGRITY_SALT'],
    },
    {
      method: 'EASYPAISA',
      label: 'Easypaisa Merchant Checkout',
      description: 'Official Easypaisa wallet & OTC merchant checkout.',
      configured: easypaisaOk,
      mode: easypaisaOk ? (process.env.EASYPAISA_ENV === 'live' ? 'live' : 'sandbox') : 'unconfigured',
      requiredEnvVars: ['EASYPAISA_STORE_ID', 'EASYPAISA_HASH_KEY'],
    },
    {
      method: 'CARD',
      label: 'Visa / Mastercard Debit & Credit Cards',
      description: 'Card checkout via PayFast Pakistan or Stripe.',
      configured: cardOk,
      mode: cardOk ? 'live' : 'unconfigured',
      requiredEnvVars: ['PAYFAST_MERCHANT_ID', 'PAYFAST_SECURED_KEY'],
    },
    {
      method: 'RAAST',
      label: 'Raast Instant Payment',
      description: 'Instant zero-fee PKR bank-to-bank payment via Raast IBAN.',
      configured: raastOk,
      mode: raastOk ? 'active' : 'unconfigured',
      requiredEnvVars: ['RAAST_IBAN', 'RAAST_ACCOUNT_TITLE'],
    },
  ];
}

function getCourierStatuses(): CourierStatus[] {
  return [
    {
      courier: 'TCS',
      configured: Boolean(process.env.TCS_API_KEY),
      requiredEnvVars: ['TCS_API_KEY'],
      trackingBaseUrl: 'https://www.tcsexpress.com/track/',
    },
    {
      courier: 'Leopards',
      configured: Boolean(process.env.LEOPARDS_API_KEY && process.env.LEOPARDS_API_PASSWORD),
      requiredEnvVars: ['LEOPARDS_API_KEY', 'LEOPARDS_API_PASSWORD'],
      trackingBaseUrl: 'https://www.leopardscourier.com/tracking?cn=',
    },
    {
      courier: 'M&P',
      configured: Boolean(process.env.MNP_USERNAME && process.env.MNP_PASSWORD),
      requiredEnvVars: ['MNP_USERNAME', 'MNP_PASSWORD'],
      trackingBaseUrl: 'https://www.mulphilog.com/tracking/',
    },
    {
      courier: 'Self Delivery',
      configured: true,
      requiredEnvVars: [],
    },
  ];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', marketplace: 'Experts Aesthetic and Services', currency: 'PKR' });
  });

  // Payment Gateway Config Status (never leaks secret values)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json({ gateways: getPaymentGatewaysStatus() });
  });

  // JazzCash Signed Checkout Session Builder
  app.post('/api/payments/jazzcash/create-session', (req: Request, res: Response) => {
    const schema = z.object({
      orderNumber: z.string().min(4).max(40),
      amountPkr: z.number().positive(),
      customerMobile: z.string().min(7).max(20).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid JazzCash session request.' });
      return;
    }

    const merchantId = process.env.JAZZCASH_MERCHANT_ID;
    const password = process.env.JAZZCASH_PASSWORD;
    const integritySalt = process.env.JAZZCASH_INTEGRITY_SALT;
    if (!merchantId || !password || !integritySalt) {
      res.status(503).json({
        configured: false,
        message: 'JazzCash merchant credentials are not configured on the server.',
        requiredEnvVars: ['JAZZCASH_MERCHANT_ID', 'JAZZCASH_PASSWORD', 'JAZZCASH_INTEGRITY_SALT'],
      });
      return;
    }

    const now = new Date();
    const txnDateTime = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const expiryDateTime = new Date(now.getTime() + 3600 * 1000).toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const returnUrl = `${process.env.APP_URL || ''}/checkout?gateway=jazzcash&order=${encodeURIComponent(parsed.data.orderNumber)}`;

    const params: Record<string, string> = {
      pp_Amount: String(Math.round(parsed.data.amountPkr * 100)),
      pp_BillReference: parsed.data.orderNumber,
      pp_Description: `Experts Aesthetic and Services Order ${parsed.data.orderNumber}`,
      pp_Language: 'EN',
      pp_MerchantID: merchantId,
      pp_Password: password,
      pp_ReturnURL: returnUrl,
      pp_TxnCurrency: 'PKR',
      pp_TxnDateTime: txnDateTime,
      pp_TxnExpiryDateTime: expiryDateTime,
      pp_TxnRefNo: `T${txnDateTime}`,
      pp_Version: '1.1',
    };

    const sortedKeys = Object.keys(params).sort();
    const hashString = [integritySalt, ...sortedKeys.map((k) => params[k]).filter(Boolean)].join('&');
    const pp_SecureHash = crypto.createHmac('sha256', integritySalt).update(hashString).digest('hex').toUpperCase();

    const endpoint =
      process.env.JAZZCASH_ENV === 'live'
        ? 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/'
        : 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';

    res.json({
      configured: true,
      endpoint,
      fields: { ...params, pp_SecureHash },
    });
  });

  // Easypaisa Signed Checkout Builder
  app.post('/api/payments/easypaisa/create-session', (req: Request, res: Response) => {
    const schema = z.object({
      orderNumber: z.string().min(4).max(40),
      amountPkr: z.number().positive(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Easypaisa session request.' });
      return;
    }

    const storeId = process.env.EASYPAISA_STORE_ID;
    const hashKey = process.env.EASYPAISA_HASH_KEY;
    if (!storeId || !hashKey) {
      res.status(503).json({
        configured: false,
        message: 'Easypaisa merchant credentials are not configured on the server.',
        requiredEnvVars: ['EASYPAISA_STORE_ID', 'EASYPAISA_HASH_KEY'],
      });
      return;
    }

    const amountStr = parsed.data.amountPkr.toFixed(1);
    const postBackUrl = `${process.env.APP_URL || ''}/checkout?gateway=easypaisa&order=${encodeURIComponent(parsed.data.orderNumber)}`;
    const payloadStr = `amount=${amountStr}&orderRefNum=${parsed.data.orderNumber}&postBackURL=${postBackUrl}&storeId=${storeId}`;
    const merchantHashedReq = crypto.createHmac('sha256', hashKey).update(payloadStr).digest('base64');

    const endpoint =
      process.env.EASYPAISA_ENV === 'live'
        ? 'https://easypay.easypaisa.com.pk/easypay/Index.jsf'
        : 'https://easypaystg.easypaisa.com.pk/easypay/Index.jsf';

    res.json({
      configured: true,
      endpoint,
      fields: {
        storeId,
        amount: amountStr,
        postBackURL: postBackUrl,
        orderRefNum: parsed.data.orderNumber,
        merchantHashedReq,
      },
    });
  });

  // Card Payment Gateway (PayFast Pakistan / Stripe)
  app.post('/api/payments/card/create-session', async (req: Request, res: Response) => {
    const schema = z.object({
      orderNumber: z.string().min(4).max(40),
      amountPkr: z.number().positive(),
      customerEmail: z.string().email(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid card session request.' });
      return;
    }

    const payfastMerchantId = process.env.PAYFAST_MERCHANT_ID;
    const payfastKey = process.env.PAYFAST_SECURED_KEY;
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeKey && (!payfastMerchantId || !payfastKey)) {
      res.status(503).json({
        configured: false,
        message: 'Card payment gateway credentials are not configured on the server.',
        requiredEnvVars: ['PAYFAST_MERCHANT_ID', 'PAYFAST_SECURED_KEY'],
      });
      return;
    }

    if (stripeKey) {
      try {
        const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
        const form = new URLSearchParams({
          mode: 'payment',
          success_url: `${origin}/track-order?order=${encodeURIComponent(parsed.data.orderNumber)}`,
          cancel_url: `${origin}/checkout`,
          customer_email: parsed.data.customerEmail,
          'line_items[0][price_data][currency]': 'pkr',
          'line_items[0][price_data][product_data][name]': `Experts Aesthetic and Services Order ${parsed.data.orderNumber}`,
          'line_items[0][price_data][unit_amount]': String(Math.round(parsed.data.amountPkr * 100)),
          'line_items[0][quantity]': '1',
        });
        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });
        const stripeData = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
        if (!stripeRes.ok || !stripeData.url) {
          res.status(502).json({ error: stripeData.error?.message || 'Unable to create card checkout session.' });
          return;
        }
        res.json({ configured: true, provider: 'stripe', redirectUrl: stripeData.url });
        return;
      } catch {
        res.status(502).json({ error: 'Failed to connect to card gateway.' });
        return;
      }
    }

    res.json({
      configured: true,
      provider: 'payfast',
      merchantId: payfastMerchantId,
      orderNumber: parsed.data.orderNumber,
      amountPkr: parsed.data.amountPkr,
    });
  });

  // Raast Instructions
  app.get('/api/payments/raast/instructions', (_req: Request, res: Response) => {
    const iban = process.env.RAAST_IBAN;
    const title = process.env.RAAST_ACCOUNT_TITLE;
    if (!iban || !title) {
      res.status(503).json({
        configured: false,
        requiredEnvVars: ['RAAST_IBAN', 'RAAST_ACCOUNT_TITLE'],
      });
      return;
    }
    res.json({ configured: true, iban, accountTitle: title });
  });

  // Shipping & Couriers
  app.get('/api/shipping/couriers', (_req: Request, res: Response) => {
    res.json({
      couriers: getCourierStatuses(),
      cities: PAKISTAN_CITIES,
    });
  });

  app.post('/api/shipping/calculate', async (req: Request, res: Response) => {
    const schema = z.object({
      city: z.string().min(2).max(100),
      subtotalPkr: z.number().nonnegative(),
      totalWeightGrams: z.number().nonnegative().default(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid shipping calculation request.' });
      return;
    }
    const settings = await fetchPublicDoc('settings', 'global');
    const result = calculateShippingFeePkr(
      parsed.data.city,
      parsed.data.subtotalPkr,
      parsed.data.totalWeightGrams,
      settings as Record<string, unknown> | null
    );
    res.json(result);
  });

  app.post('/api/shipping/track', async (req: Request, res: Response) => {
    const schema = z.object({
      courier: z.enum(['TCS', 'Leopards', 'M&P', 'Self Delivery', 'Unassigned']),
      trackingNumber: z.string().min(3).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tracking query.' });
      return;
    }

    const { courier, trackingNumber } = parsed.data;
    if (courier === 'TCS' && process.env.TCS_API_KEY) {
      try {
        const apiRes = await fetch(
          `https://api.tcsexpress.com/tracking/api/Tracking/GetDynamicTrackDetail?consignmentNo=${encodeURIComponent(trackingNumber)}`,
          { headers: { 'X-IBM-Client-Id': process.env.TCS_API_KEY } }
        );
        if (apiRes.ok) {
          const data = await apiRes.json();
          res.json({ configured: true, courier, trackingNumber, liveTracking: data });
          return;
        }
      } catch {
        // Fall through to manual link response
      }
    }

    res.json({
      configured: false,
      courier,
      trackingNumber,
      message: `${courier} live API credentials are not configured on the server; track directly on the courier portal.`,
    });
  });

  // Server-Side Order Price, Stock, Coupon & Shipping Verification
  app.post('/api/checkout/verify-order', async (req: Request, res: Response) => {
    const schema = z.object({
      city: z.string().min(2).max(100),
      couponCode: z.string().max(40).optional(),
      items: z
        .array(
          z.object({
            productId: z.string().regex(/^[a-zA-Z0-9_-]+$/),
            variationName: z.string().max(120).optional(),
            quantity: z.number().int().min(1).max(100),
          })
        )
        .min(1)
        .max(50),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order verification payload.' });
      return;
    }

    let subtotalPkr = 0;
    let totalWeightGrams = 0;
    const verifiedItems: Array<{
      productId: string;
      name: string;
      unitPricePkr: number;
      quantity: number;
      lineTotalPkr: number;
      availableStock: number;
    }> = [];

    for (const item of parsed.data.items) {
      const productDoc = await fetchPublicDoc('products', item.productId);
      if (!productDoc || productDoc.active !== true) {
        res.status(404).json({ error: `Product ${item.productId} is unavailable.` });
        return;
      }

      const stock = Number(productDoc.stock ?? 0);
      if (stock < item.quantity) {
        res.status(409).json({ error: `Insufficient stock for ${String(productDoc.name)}. Only ${stock} left.` });
        return;
      }

      const regularPrice = Number(productDoc.regularPricePkr ?? 0);
      const discountedPrice = Number(productDoc.discountedPricePkr ?? 0);
      let unitPricePkr = discountedPrice > 0 && discountedPrice < regularPrice ? discountedPrice : regularPrice;

      if (item.variationName && Array.isArray(productDoc.variations)) {
        const matched = (productDoc.variations as Array<{ name?: string; priceDeltaPkr?: number }>).find(
          (v) => v.name === item.variationName
        );
        if (matched && typeof matched.priceDeltaPkr === 'number') {
          unitPricePkr = Math.max(1, unitPricePkr + matched.priceDeltaPkr);
        }
      }

      const lineTotalPkr = unitPricePkr * item.quantity;
      subtotalPkr += lineTotalPkr;
      totalWeightGrams += Number(productDoc.weightGrams ?? 350) * item.quantity;

      verifiedItems.push({
        productId: item.productId,
        name: String(productDoc.name),
        unitPricePkr,
        quantity: item.quantity,
        lineTotalPkr,
        availableStock: stock,
      });
    }

    let discountPkr = 0;
    let appliedCoupon: string | undefined;
    if (parsed.data.couponCode && parsed.data.couponCode.trim()) {
      const code = parsed.data.couponCode.trim().toUpperCase();
      const coupons = await fetchPublicCollection('coupons', 100);
      const matchedCoupon = coupons.find((c) => String(c.code || '').toUpperCase() === code && c.active === true);
      if (!matchedCoupon) {
        res.status(400).json({ error: `Coupon code "${code}" is invalid or inactive.` });
        return;
      }
      const minOrder = Number(matchedCoupon.minOrderPkr ?? 0);
      if (subtotalPkr < minOrder) {
        res.status(400).json({ error: `Minimum order of PKR ${minOrder.toLocaleString()} required for ${code}.` });
        return;
      }
      const usageCount = Number(matchedCoupon.usageCount ?? 0);
      const usageLimit = matchedCoupon.usageLimit ? Number(matchedCoupon.usageLimit) : null;
      if (usageLimit !== null && usageCount >= usageLimit) {
        res.status(400).json({ error: `Coupon "${code}" has reached its redemption limit.` });
        return;
      }
      if (matchedCoupon.type === 'percentage') {
        discountPkr = Math.round((subtotalPkr * Number(matchedCoupon.value ?? 0)) / 100);
        const maxDisc = Number(matchedCoupon.maxDiscountPkr ?? 0);
        if (maxDisc > 0) discountPkr = Math.min(discountPkr, maxDisc);
      } else {
        discountPkr = Math.min(subtotalPkr, Number(matchedCoupon.value ?? 0));
      }
      appliedCoupon = code;
    }

    const settings = await fetchPublicDoc('settings', 'global');
    const shipping = calculateShippingFeePkr(
      parsed.data.city,
      Math.max(0, subtotalPkr - discountPkr),
      totalWeightGrams,
      settings as Record<string, unknown> | null
    );
    const totalPkr = Math.max(1, subtotalPkr - discountPkr + shipping.feePkr);
    const verifiedAt = new Date().toISOString();
    const signaturePayload = `${subtotalPkr}:${discountPkr}:${shipping.feePkr}:${totalPkr}:${verifiedAt}`;
    const integritySignature = crypto
      .createHmac('sha256', ORDER_SIGNING_SECRET)
      .update(signaturePayload)
      .digest('hex');

    res.json({
      verified: true,
      items: verifiedItems,
      subtotalPkr,
      discountPkr,
      appliedCoupon,
      shippingFeePkr: shipping.feePkr,
      isFreeShipping: shipping.isFreeShipping,
      estimatedDays: shipping.estimatedDays,
      totalPkr,
      verifiedAt,
      integritySignature,
    });
  });

  // Admin Authenticated CSV Product Parser
  app.post('/api/products/parse-csv', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseBearer(req);
    const token = req.headers.authorization?.slice(7).trim();
    if (!(await isCallerAdmin(caller, token))) {
      res.status(403).json({ error: 'Administrator authentication required.' });
      return;
    }

    const schema = z.object({ csvText: z.string().min(10).max(2_000_000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid CSV payload.' });
      return;
    }

    const result = Papa.parse<Record<string, string>>(parsed.data.csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });

    const products = result.data
      .filter((row) => row.name && row.regularPricePkr)
      .slice(0, 500)
      .map((row, idx) => {
        const cleanName = String(row.name).trim().slice(0, 200);
        const slug =
          String(row.slug || cleanName)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || `product-${idx + 1}`;
        return {
          id: String(row.id || `prod_csv_${Date.now()}_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
          name: cleanName,
          slug,
          sku: String(row.sku || `DV-CSV-${1000 + idx}`).trim().slice(0, 64),
          barcode: String(row.barcode || '').trim().slice(0, 64),
          categorySlug: String(row.categorySlug || 'skincare').trim(),
          categoryName: String(row.categoryName || 'Skincare').trim(),
          brandName: String(row.brandName || 'DermaVerve Clinical').trim(),
          description: String(row.description || `${cleanName} imported for Pakistan clinical marketplace.`).trim(),
          regularPricePkr: Math.max(1, Number(row.regularPricePkr) || 1500),
          discountedPricePkr: Number(row.discountedPricePkr) > 0 ? Number(row.discountedPricePkr) : undefined,
          wholesalePricePkr: Number(row.wholesalePricePkr) > 0 ? Number(row.wholesalePricePkr) : undefined,
          stock: Math.max(0, Math.floor(Number(row.stock) || 25)),
          lowStockThreshold: Math.max(1, Math.floor(Number(row.lowStockThreshold) || 5)),
          weightGrams: Math.max(50, Math.floor(Number(row.weightGrams) || 250)),
          isFeatured: String(row.isFeatured).toLowerCase() === 'true',
          isNewArrival: String(row.isNewArrival).toLowerCase() === 'true',
          isBestSeller: String(row.isBestSeller).toLowerCase() === 'true',
        };
      });

    res.json({ count: products.length, products });
  });

  // Admin Authenticated CSV Export (Products or Reports)
  app.post('/api/reports/export-csv', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseBearer(req);
    const token = req.headers.authorization?.slice(7).trim();
    if (!(await isCallerAdmin(caller, token))) {
      res.status(403).json({ error: 'Administrator authentication required.' });
      return;
    }

    const schema = z.object({
      filename: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(64),
      rows: z.array(z.record(z.string(), z.unknown())).max(5000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid export request.' });
      return;
    }

    const sanitizedRows = parsed.data.rows.map((row) => {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(row)) {
        clean[k] = sanitizeCsvCell(v);
      }
      return clean;
    });

    const csv = Papa.unparse(sanitizedRows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${parsed.data.filename}.csv"`);
    res.send(csv);
  });

  const productUploadsDir = path.resolve(process.cwd(), 'uploads', 'products');
  fs.mkdirSync(productUploadsDir, { recursive: true });

  // Admin Authenticated Product Image Upload
  app.post('/api/uploads/product-image', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseBearer(req);
    const token = req.headers.authorization?.slice(7).trim();
    if (!(await isCallerAdmin(caller, token))) {
      res.status(403).json({ error: 'Administrator authentication required.' });
      return;
    }

    const schema = z.object({
      dataBase64: z.string().min(16).max(4_000_000),
      productId: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid image upload payload.' });
      return;
    }

    const cleanBase64 = parsed.data.dataBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
    if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      res.status(400).json({ error: 'Malformed base64 image data.' });
      return;
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_PAYLOAD_BYTES) {
      res.status(400).json({ error: 'Uploaded image exceeds the 2.5 MB limit.' });
      return;
    }

    const detected = detectImageFormatFromBytes(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Unsupported or invalid image file. Use JPG, PNG, WebP, or GIF.' });
      return;
    }

    const safeFilename = `${crypto.randomUUID()}.${detected.ext}`;
    const targetPath = path.resolve(productUploadsDir, safeFilename);
    if (!targetPath.startsWith(productUploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    await fs.promises.writeFile(targetPath, buffer);
    res.status(201).json({
      url: `/uploads/products/${safeFilename}`,
      mimeType: detected.mimeType,
      sizeBytes: buffer.length,
    });
  });

  // Publicly serve uploaded product images safely
  app.get('/uploads/products/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp|gif)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const filePath = path.resolve(productUploadsDir, filename);
    if (!filePath.startsWith(productUploadsDir + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  // Dynamic SEO Sitemap XML
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticRoutes = [
      '/',
      '/products',
      '/category/cosmetics',
      '/category/skincare',
      '/category/facial-care',
      '/category/hair-care',
      '/category/serums',
      '/category/creams-and-lotions',
      '/category/acne-treatment',
      '/category/sunscreens',
      '/category/aesthetic-equipment',
      '/category/laser-machines',
      '/category/beauty-equipment-accessories',
      '/track-order',
      '/about',
      '/contact',
      '/faq',
      '/privacy-policy',
      '/terms-and-conditions',
      '/return-and-refund-policy',
    ];

    const products = await fetchPublicCollection('products', 500);
    const productUrls = products
      .filter((p) => p.active !== false && p.slug)
      .map((p) => `/product/${encodeURIComponent(String(p.slug))}`);

    const allUrls = [...staticRoutes, ...productUrls];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...allUrls.map(
        (route) =>
          `  <url><loc>${baseUrl.replace(/\/$/, '')}${route}</loc><changefreq>daily</changefreq><priority>${route === '/' ? '1.0' : '0.8'}</priority></url>`
      ),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  // Robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /checkout',
        'Disallow: /account',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  const httpServer = http.createServer(app);

  // Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Experts Aesthetic and Services marketplace running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
