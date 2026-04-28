# Security Specification - Soday Mymensingh

## Data Invariants
1. A member must have a unique `memberId`.
2. An installment cannot exist without a valid `memberId` corresponding to an existing member.
3. Only authenticated and verified admins can perform write operations.
4. Timestamps (`createdAt`, `date`) must be validated against `request.time`.

## The "Dirty Dozen" Payloads (Denial Expected)
1. Creating a member without being logged in.
2. Creating an installment for a non-existent member.
3. Updating a member's `createdAt` timestamp.
4. Setting an installment amount to a negative value.
5. Deleting a member record without admin privileges.
6. Spoofing `collectedBy` with another user's UID.
7. Injecting a 1MB string into the `address` field.
8. Bypassing `isValidId()` with special characters in `memberId`.
9. Changing the `ownerId` (if we had one) or critical identity fields.
10. Creating a member with an invalid status (e.g., "Pending" instead of "Active").
11. Reading PII (mobile numbers) without being an admin.
12. Bulk deleting installments via a single malicious query.

## Test Runner (Logic Check)
The `firestore.rules` will be tested against these invariants to ensure zero-trust security.
