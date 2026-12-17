# Experts Aesthetic and Services — Cosmetics, Skincare & Aesthetic Equipment Marketplace

Full-stack eCommerce marketplace tailored for Pakistan (PKR) with React, TypeScript, Tailwind CSS, Express backend (`server.ts`), Firebase Authentication, and Firestore with hardened security rules.

## 1. Installation & Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

The Express + Vite server listens on port `3000`.

## 2. Database & Security Setup

- **Schema Blueprint**: `firebase-blueprint.json` defines all 21 collections (`products`, `categories`, `brands`, `users`, `users/{userId}/addresses`, `carts`, `wishlists`, `orders`, `orderItems`, `orderTrackings`, `payments`, `shipments`, `coupons`, `reviews`, `inventoryLogs`, `banners`, `settings`, `notifications`, `admins`, `newsletterSubscribers`, `supportInquiries`).
- **Firestore Security Rules**: `firestore.rules` enforces strict owner/admin RBAC, schema validation, immutable timestamps, and non-PII tracking isolation.
- **Initial Catalog Seeding**: Sign in as the administrator account (`zaka.rehman20@gmail.com`) and click **Publish Starter Catalog (108 SKUs)** on the storefront banner or inside **Admin Dashboard -> Analytics**. Sample products can be edited, bulk-updated, imported via CSV, or replaced at any time.
- **Optional Email/Password Auth**: Google Sign-In works immediately. To enable Email/Password registration & password reset, enable the Email/Password provider in Firebase Console -> Authentication -> Sign-in method.

## 3. Payment Gateway Configuration (Pakistan)

All online gateways remain disabled until valid server-side merchant credentials are set in environment variables (`.env` / Secrets):

- **Cash on Delivery (COD)** & **Direct Bank Transfer (IBFT)**: Enabled natively. Bank transfers enter `awaiting_verification` and can be approved/rejected in **Admin -> Orders & Payments**.
- **JazzCash**: Set `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_INTEGRITY_SALT`, and `JAZZCASH_ENV` (`sandbox` or `live`).
- **Easypaisa**: Set `EASYPAISA_STORE_ID`, `EASYPAISA_HASH_KEY`, and `EASYPAISA_ENV`.
- **Raast**: Set `RAAST_IBAN` and `RAAST_ACCOUNT_TITLE`.
- **Debit / Credit Cards**: Set `PAYFAST_MERCHANT_ID` + `PAYFAST_SECURED_KEY` or `STRIPE_SECRET_KEY`.

## 4. Courier API Integration (Pakistan)

- **TCS**: Set `TCS_API_KEY`.
- **Leopards Courier**: Set `LEOPARDS_API_KEY` and `LEOPARDS_API_PASSWORD`.
- **M&P Express**: Set `MNP_USERNAME` and `MNP_PASSWORD`.

## 5. Production Build & Deployment

```bash
npm run build
npm run start
```
