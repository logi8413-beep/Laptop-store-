# Security Specification — Perfect Computer Store

## 1. Data Invariants
1. **Catalog Integrity**: Only verified store administrators (`isAdmin()`) may create, update, or delete `/products/{productId}` and `/competitors/{competitorId}` documents.
2. **PII Isolation**: `/orders/{orderId}` contains customer PII (`customerName`, `phone`, `address`, `pincode`). Only the authenticated order owner (`resource.data.userId == request.auth.uid`) or a verified admin (`isAdmin()`) can `get` or `list` order records.
3. **Price & Status Integrity**: Orders created by shoppers must start in `status == 'pending'`, match `userId == request.auth.uid`, enforce valid 6-digit Indian pincodes (`^[0-9]{6}$`), and pass server timestamp equality (`createdAt == request.time`).
4. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, non-admins cannot mutate it.
5. **Path Hardening**: Single-document operations validate `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. Dirty Dozen Malicious Payloads
1. Unverified email spoofing `logi8413@gmail.com` attempting to create `/products/p1` → **DENIED** (`email_verified == true` required).
2. Non-admin authenticated user attempting to update `/products/p1` price to `1` → **DENIED**.
3. Shadow update injecting `isFeaturedByHack: true` into `/products/p1` → **DENIED** (`hasOnly` enforced).
4. Oversized 2KB `productId` path string → **DENIED** (`isValidId` max 128 chars).
5. Authenticated shopper reading another user's `/orders/ord_other` → **DENIED** (`userId` ownership check).
6. Blanket `list` query on `/orders` by non-admin without owner filter → **DENIED** (`resource.data.userId == request.auth.uid`).
7. Customer creating an order with `status: 'delivered'` → **DENIED** (must be `'pending'`).
8. Customer creating an order with forged `userId: 'victim_uid'` → **DENIED** (`userId == request.auth.uid`).
9. Customer submitting invalid 4-digit `pincode: '4000'` → **DENIED** (`matches('^[0-9]{6}$')`).
10. Customer sending client-forged `createdAt` timestamp instead of `serverTimestamp()` → **DENIED** (`== request.time`).
11. Unbounded highlights array (> 6 items) on `/products/p1` → **DENIED** (`size() <= 6`).
12. Non-admin attempting to write `/admins/attacker` to escalate privileges → **DENIED** (admin collection completely locked against client writes).
