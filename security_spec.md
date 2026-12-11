# Kisan Dost Security Specification

## 1. Data Invariants
1. **Farmer Profiles (`/users/{userId}`):** Only the authenticated, email-verified owner (`request.auth.uid == userId`) or an admin can read or write a farmer's profile. `uid` is immutable and must equal `userId`.
2. **Admin Allowlist (`/admins/{userId}`):** Users can never self-assign admin status. Only existing admins or the verified bootstrapped project owner (`nawazishali.cs@gmail.com` with `email_verified == true`) can manage `/admins/{userId}`.
3. **Market Prices (`/market_prices/{rateId}`):** Publicly readable wholesale mandi rates (`cropId` validated); only admins can create, update, or delete rates. `minPrice >= 50`, `maxPrice >= minPrice`, `maxPrice <= 500000`, `unit` strictly `"40 kg"` or `"100 kg"`.
4. **Pest Alerts (`/pest_alerts/{reportId}`):**
   - Never contains email, phone, name, or exact GPS coordinates.
   - Any signed-in, email-verified farmer can create a report, which MUST start with `status: "unverified"` and `isDemo: false` and `reporterUid == request.auth.uid`.
   - Only admins can transition a report to `status: "verified"` or delete it.
5. **Disease Reference (`/disease_reference/{entryId}`):**
   - Restricted to `wheat`, `maize`, `rice`, `tomato`, and `potato`.
   - Only admins can add, edit, confirm, or delete entries.
   - New and edited entries MUST enter `status: "needs_review"`; only an explicit Confirm action transitions `needs_review -> confirmed`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/users/userA`.
2. Authenticated user `userB` attempting to read or overwrite `/users/userA`.
3. Authenticated user adding `{ isAdmin: true }` shadow field to `/users/userA` or writing to `/admins/userB`.
4. Spoofed token claiming admin email `nawazishali.cs@gmail.com` with `email_verified: false`.
5. Non-admin creating or deleting a document in `/market_prices/{rateId}`.
6. Admin creating a market rate with `minPrice > maxPrice` or invalid `unit: "1 kg"`.
7. Farmer submitting a pest alert with `status: "verified"` directly on create (state shortcutting).
8. Farmer submitting a pest alert with `reporterUid` set to another user's UID (identity spoofing).
9. Farmer submitting a pest alert containing an extra `phone` or `email` ghost field (shadow field / PII leak).
10. Farmer updating someone else's pest alert or editing `approxLat` after creation.
11. Non-admin adding or confirming an entry in `/disease_reference/{entryId}`.
12. Admin creating a `/disease_reference` entry directly with `status: "confirmed"` or invalid crop `"cotton"` or injecting a >1 KB document ID.
