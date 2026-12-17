# Security Specification — DermaVerve Pakistan Marketplace

## 1. Data Invariants
1. **Owner & Role Isolation**: Customer profiles (`/users/{userId}`), addresses (`/users/{userId}/addresses/{addressId}`), carts (`/carts/{userId}`), wishlists (`/wishlists/{userId}`), and orders (`/orders/{orderId}`) are accessible only to the owning user (`request.auth.uid == userId`) or an administrator (`isAdmin()`).
2. **Prevent Self-Assigned Roles**: On `/users/{userId}` creation, `role` MUST be `'customer'` and `status` MUST be `'active'`. Non-admins cannot mutate `role` or `status`. Only admins can write `/admins/{adminId}`.
3. **Catalog & Settings Integrity**: Only verified admins (`isAdmin()`) may create, update, or delete `products`, `categories`, `brands`, `coupons`, `banners`, and `settings`.
4. **Controlled Stock Deduction**: Customers placing an order may only decrement `products/{productId}.stock` cleanly (`affectedKeys().hasOnly(['stock', 'updatedAt'])`, `incoming().stock >= 0`, `incoming().stock < existing().stock`) alongside `request.time` timestamp validation.
5. **Immutable Audit & Terminal State Locks**: Once an order reaches `delivered`, `cancelled`, or `refunded`, non-admin clients cannot update it. Customers can only cancel their own order if its current status is `pending`.
6. **PII Isolation**: Public order tracking uses `/orderTrackings/{orderNumber}` containing zero PII (only `orderNumber`, `status`, `paymentStatus`, `city`, `courierName`, `trackingNumber`, `totalPkr`, `updatedAt`).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Privilege Escalation on User Signup**: `PUT /users/attacker` with `{ "uid": "attacker", "role": "admin", "status": "active", ... }` -> `PERMISSION_DENIED`.
2. **Self-Addition to Admins Collection**: `PUT /admins/attacker` with `{ "uid": "attacker", "role": "super_admin", "active": true, ... }` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed-in user with `email: "zaka.rehman20@gmail.com"` and `email_verified: false` attempting `POST /products/p1` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Order**: Authenticated user creates `/orders/o1` with extra key `{ "isVerifiedAdminOverride": true }` -> `PERMISSION_DENIED`.
5. **Cross-User Order Read (PII Leak)**: User B attempting `GET /orders/orderOwnedByUserA` -> `PERMISSION_DENIED`.
6. **Blanket List Scraping on Users/Orders**: Non-admin running `LIST /users` or `LIST /orders` without matching `userId == request.auth.uid` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Writing to `/products/` with a 200-character ID or illegal characters `../etc/passwd` -> `PERMISSION_DENIED`.
8. **Negative / Inflated Stock Manipulation**: Non-admin updating `/products/p1` with `{ "stock": 999999 }` -> `PERMISSION_DENIED`.
9. **Price Tampering by Non-Admin**: Non-admin updating `/products/p1` with `{ "regularPricePkr": 1 }` -> `PERMISSION_DENIED`.
10. **Terminal Order Resurrect**: Customer updating a `delivered` order back to `pending` -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Creating a review or order with `createdAt` set to a fake past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Unbounded Array Exhaustion**: Creating a cart or order with `items.size() > 50` -> `PERMISSION_DENIED`.
