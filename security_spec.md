# BUY N BULK Security Specification (Phase 0)

## 1. Data Invariants
1. A user cannot self-assign or escalate roles (`user_roles`, `admins`). Only a verified administrator (`email_verified == true` and bootstrapped admin email or `/admins/{uid}` document) may write roles.
2. User PII (`profiles/{uid}`) is readable only by the owning user (`uid == request.auth.uid`) or an administrator.
3. Suppliers (`suppliers/{supplierId}`) and hub applications (`hub_applications/{applicationId}`) must always be created with `verificationStatus == 'pending'` / `status == 'pending'`. Self-approval is denied.
4. Products submitted by suppliers start with `approvalStatus == 'pending'`; only administrators may approve or reject them.
5. Orders (`orders/{orderId}`) must be created with `customerId == request.auth.uid`, `paymentStatus == 'pending'`, `orderStatus == 'awaiting_payment_config'`, and `refundTermsAccepted == true`. Payment status transitions are restricted to administrators.
6. Audit logs (`audit_logs/{logId}`) are append-only for administrators and cannot be updated or deleted.
7. Every write operation requires `request.auth != null`, `request.auth.token.email_verified == true`, strict key allowlisting (`hasAll`/`hasOnly`), `.size()` bounds on every string, regex validation on IDs, and `request.time` server timestamp equality.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Self-assigned admin role**: Customer writes `/user_roles/{uid}` with `{ uid, role: "admin" }`.
2. **Shadow field on profile**: Customer updates `/profiles/{uid}` adding `{ isVerified: true }`.
3. **Cross-user PII read**: Customer A calls `get` on `/profiles/{customerB_uid}`.
4. **Supplier self-verification**: Supplier creates `/suppliers/sup_1` with `verificationStatus: "approved"`.
5. **Hub self-approval**: Applicant updates `/hub_applications/app_1` setting `status: "approved"`.
6. **Product self-approval**: Supplier creates `/products/prod_1` with `approvalStatus: "approved"`.
7. **Order identity spoofing**: Customer A creates `/orders/ord_1` with `customerId: "customer_B"`.
8. **Fake successful payment**: Customer creates `/orders/ord_1` with `paymentStatus: "successful"`.
9. **Missing refund terms consent**: Customer creates `/orders/ord_1` with `refundTermsAccepted: false`.
10. **ID poisoning**: User writes `/orders/<150-char-junk>` violating `isValidId()`.
11. **Client-spoofed timestamp**: User writes `/orders/ord_1` with `createdAt: "2020-01-01T00:00:00Z"`.
12. **Blanket list query scraping**: Unauthenticated or non-admin user runs `list` on `/orders` without `customerId == request.auth.uid`.
