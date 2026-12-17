/**
 * Security Rules Verification Suite — Dirty Dozen Payloads
 * Documents expected PERMISSION_DENIED outcomes for adversarial operations
 * against firestore.rules for Balanza Plataforma Contable.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  actorUid: string;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  mitigatingRule: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Workspace Create',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA',
    payload: { ownerId: 'userB', companyName: 'Empresa Falsa' },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isValidWorkspaceProfile enforces data.ownerId == request.auth.uid && data.ownerId == userId',
  },
  {
    id: 2,
    name: 'Cross-Tenant PII Read',
    actorUid: 'userB',
    emailVerified: true,
    operation: 'get',
    path: '/users/userA/contacts/c1',
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isOwner(userId) && existing().ownerId == request.auth.uid',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    actorUid: 'userA',
    emailVerified: false,
    operation: 'create',
    path: '/users/userA/accounts/acc1',
    payload: { ownerId: 'userA', code: '1101', name: 'Bancos', type: 'activo', openingBalance: 0, active: true },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/accounts/acc1',
    payload: { ownerId: 'userA', code: '1101', name: 'Bancos', type: 'activo', openingBalance: 0, active: true, isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isValidAccount enforces data.keys().hasOnly([...]) rejecting ghost fields',
  },
  {
    id: 5,
    name: 'Path ID Poisoning',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/accounts/bad$id!space',
    payload: { ownerId: 'userA', code: '1101', name: 'Bancos', type: 'activo', openingBalance: 0, active: true },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isValidId(accountId) enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128',
  },
  {
    id: 6,
    name: 'Orphaned Transaction Write',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/transactions/tx1',
    payload: { ownerId: 'userA', accountId: 'nonexistent-account', amount: 500 },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'existsAfter(/databases/$(database)/documents/users/$(userId)/accounts/$(incoming().accountId))',
  },
  {
    id: 7,
    name: 'Orphaned Invoice Write',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/invoices/inv1',
    payload: { ownerId: 'userA', contactId: 'nonexistent-contact', total: 1160 },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'existsAfter(/databases/$(database)/documents/users/$(userId)/contacts/$(incoming().contactId))',
  },
  {
    id: 8,
    name: 'Terminal State Violation on Paid Invoice',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/invoices/inv-paid',
    payload: { status: 'borrador' },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: "!(existing().status in ['pagada', 'anulada']) locks terminal invoice states",
  },
  {
    id: 9,
    name: 'Terminal State Violation on Void Transaction',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/transactions/tx-void',
    payload: { status: 'registrado' },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: "existing().status != 'anulado' locks voided transactions",
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/contacts/c2',
    payload: { ownerId: 'userA', name: 'Cliente', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 11,
    name: 'Value Poisoning on Whitelisted Status Field',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'update',
    path: '/users/userA/invoices/inv-sent',
    payload: { status: 'invalid-status-value' },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isValidInvoice runs before action gates and enforces status enum',
  },
  {
    id: 12,
    name: 'Unbounded Array / Denial-of-Wallet Payload',
    actorUid: 'userA',
    emailVerified: true,
    operation: 'create',
    path: '/users/userA/invoices/inv-huge',
    payload: { ownerId: 'userA', items: new Array(11).fill({ description: 'Item', quantity: 1, unitPrice: 10, total: 10 }) },
    expectedResult: 'PERMISSION_DENIED',
    mitigatingRule: 'isValidInvoice enforces data.items.size() >= 1 && data.items.size() <= 10',
  },
];
