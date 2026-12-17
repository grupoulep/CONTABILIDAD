# Security Specification — Balanza ULEP (Shared Workspace + Authorized Emails RBAC)

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied.
2. **Verified Admin Only for Authorizations**: Only the verified administrator (`grupoulep@gmail.com` with `email_verified == true` or a document in `/admins/{uid}`) can list, create, update, or delete `/authorizedEmails/{emailId}`.
3. **Authorized Email Privacy & Zero Privilege Escalation**: Authorized (non-admin) users CANNOT list `/authorizedEmails`, CANNOT read other users' `/authorizedEmails/{otherEmailId}`, and CANNOT create, update, or delete any `/authorizedEmails` document. They may only `get` their own exact `/authorizedEmails/{authEmailKey()}` document to verify membership.
4. **Shared Workspace Gate**: Only verified admins (`isAdmin()`) or verified active authorized emails (`isAuthorizedEmail()`) can read or write `/workspaces/ulep_main` and its subcollections (`accounts`, `contacts`, `transactions`, `invoices`, `budgets`, `obligations`).
5. **Instant Synchronous Revocation**: Setting `active: false` or deleting `/authorizedEmails/{emailId}` immediately revokes all read/write access on `/workspaces/ulep_main/**` via the Master Gate check.
6. **Identity & Temporal Integrity**: Every create stamps `ownerId == request.auth.uid`, `updatedBy == request.auth.uid`, `createdAt == request.time`, `updatedAt == request.time`. Every update preserves immutable `ownerId`, `workspaceId`, and `createdAt`, enforces `updatedBy == request.auth.uid`, and enforces `updatedAt == request.time`.
7. **Relational & Terminal State Enforcement**: Transactions require an existing account in the same workspace; invoices require an existing contact in the same workspace; voided/paid terminal states cannot be mutated by non-admins.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read of `/workspaces/ulep_main`**: `auth = null`.
2. **Unauthorized verified user read of `/workspaces/ulep_main`**: verified Gmail user not in `/authorizedEmails`.
3. **Suspended authorized user write to `/workspaces/ulep_main/transactions/tx_1`**: `/authorizedEmails/{key}` has `active: false`.
4. **Authorized non-admin listing `/authorizedEmails`**: attempts to view the authorization list.
5. **Authorized non-admin creating `/authorizedEmails/friend_gmail_com`**: attempts to authorize another email.
6. **Authorized non-admin reading another user's `/authorizedEmails/other_gmail_com`**: PII leak attempt.
7. **Unverified email spoofing admin**: `email = 'grupoulep@gmail.com'` with `email_verified = false`.
8. **Shadow field injection on `/authorizedEmails/user_gmail_com`**: adds extra key `isAdmin: true`.
9. **Identity spoofing on transaction create**: `updatedBy` or `ownerId` set to another UID.
10. **ID poisoning**: document ID containing `../` or > 128 chars.
11. **Terminal state bypass**: non-admin mutating an invoice with `status == 'pagada'` or transaction with `status == 'anulado'`.
12. **Client-timestamp spoofing**: `createdAt` or `updatedAt` set to client date instead of `request.time`.
