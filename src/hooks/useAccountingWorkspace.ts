import { useCallback, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  firebaseInitError,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  BLUEPRINT_RULES,
  DEFAULT_ENTITY,
  emailToDocId,
  generateCleanId,
  normalizeEmail,
  SHARED_WORKSPACE_ID,
  todayIsoDate,
  type Account,
  type AccountType,
  type AuthorizedEmail,
  type Budget,
  type Contact,
  type ContactType,
  type CurrencyCode,
  type Invoice,
  type InvoiceItem,
  type InvoiceStatus,
  type ObligationCategory,
  type ObligationPriority,
  type ObligationStatus,
  type TaxObligation,
  type Transaction,
  type TransactionStatus,
  type TransactionType,
  type WorkspaceProfile,
} from '../types/accounting';

export interface AccountInput {
  code: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  active: boolean;
}

export interface ContactInput {
  name: string;
  type: ContactType;
  taxId: string;
  email: string;
  phone: string;
  paymentTermsDays: number;
}

export interface TransactionInput {
  date: string;
  type: TransactionType;
  description: string;
  category: string;
  accountId: string;
  contactId: string;
  amount: number;
  taxAmount: number;
  reference: string;
  status: TransactionStatus;
}

export interface InvoiceInput {
  invoiceNumber: string;
  contactId: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  taxRate: number;
  notes: string;
  items: InvoiceItem[];
}

export interface ProfileUpdateInput {
  companyName: string;
  taxId: string;
  currency: CurrencyCode;
  defaultTaxRate: number;
  fiscalYear: number;
}

export interface BudgetInput {
  category: string;
  monthlyLimit: number;
  notes: string;
  active: boolean;
}

export interface ObligationInput {
  title: string;
  dueDate: string;
  category: ObligationCategory;
  priority: ObligationPriority;
  status: ObligationStatus;
  notes: string;
}

export interface AuthorizedEmailInput {
  email: string;
  label: string;
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clampNumber(value: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((existing) => existing.id === item.id)
    ? list.map((existing) => (existing.id === item.id ? item : existing))
    : [...list, item];
}

const WORKSPACE_ROOT = `workspaces/${SHARED_WORKSPACE_ID}`;

export function useAccountingWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sessionUnlocked, setSessionUnlocked] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(
    isFirebaseConfigured ? null : firebaseInitError
  );

  const authCheckSeqRef = useRef(0);

  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [obligations, setObligations] = useState<TaxObligation[]>([]);
  const [authorizedEmails, setAuthorizedEmails] = useState<AuthorizedEmail[]>([]);

  const [dataLoading, setDataLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const clearWorkspaceState = useCallback(() => {
    setProfile(null);
    setAccounts([]);
    setContacts([]);
    setTransactions([]);
    setInvoices([]);
    setBudgets([]);
    setObligations([]);
    setAuthorizedEmails([]);
    setActionError(null);
  }, []);

  const lockSession = useCallback(
    (reason?: string) => {
      authCheckSeqRef.current += 1;
      setSessionUnlocked(false);
      setIsAdmin(false);
      setUser(null);
      clearWorkspaceState();
      if (reason) {
        setAuthError(reason);
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void signOut(auth);
      }
    },
    [clearWorkspaceState]
  );

  // Restore persisted session across reloads while strictly enforcing verified email & RBAC allowlist
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      const checkId = ++authCheckSeqRef.current;

      if (!firebaseUser) {
        setSessionUnlocked(false);
        setIsAdmin(false);
        setUser(null);
        clearWorkspaceState();
        setAuthReady(true);
        return;
      }

      if (!firebaseUser.emailVerified || !firebaseUser.email) {
        lockSession('Tu cuenta de Google debe tener el correo verificado para acceder.');
        setAuthReady(true);
        return;
      }

      const emailLower = normalizeEmail(firebaseUser.email);
      if (emailLower === ADMIN_EMAIL) {
        setIsAdmin(true);
        setUser(firebaseUser);
        setSessionUnlocked(true);
        setAuthError(null);
        setAuthReady(true);
        return;
      }

      void (async () => {
        const emailDocId = emailToDocId(emailLower);
        let authorized = false;
        try {
          const authSnap = await getDoc(doc(db, 'authorizedEmails', emailDocId));
          if (authSnap.exists()) {
            const data = authSnap.data() as Partial<AuthorizedEmail>;
            if (data.active === true && data.email === emailLower) {
              authorized = true;
            }
          }
        } catch {
          authorized = false;
        }

        if (checkId !== authCheckSeqRef.current) return;

        if (!authorized) {
          lockSession(
            'Este correo no está autorizado para acceder a FUNDACION ULEP. Solicita autorización al administrador.'
          );
          setAuthReady(true);
          return;
        }

        setIsAdmin(false);
        setUser(firebaseUser);
        setSessionUnlocked(true);
        setAuthError(null);
        setAuthReady(true);
      })();
    });

    return unsubscribe;
  }, [clearWorkspaceState, lockSession]);

  const migrateLegacyAdminWorkspace = useCallback(async (uid: string): Promise<WorkspaceProfile> => {
    const profileRef = doc(db, 'workspaces', SHARED_WORKSPACE_ID);
    let baseProfile: WorkspaceProfile = {
      ownerId: uid,
      companyName: DEFAULT_ENTITY.companyName,
      taxId: DEFAULT_ENTITY.taxId,
      currency: DEFAULT_ENTITY.currency,
      defaultTaxRate: DEFAULT_ENTITY.defaultTaxRate,
      fiscalYear: new Date().getFullYear(),
      seededDemo: false,
    };

    let hasLegacyData = false;
    try {
      const legacySnap = await getDoc(doc(db, 'users', uid));
      if (legacySnap.exists()) {
        hasLegacyData = true;
        const legacy = legacySnap.data() as Partial<WorkspaceProfile>;
        const legacyCompany =
          legacy.companyName &&
          legacy.companyName !== 'Mi Empresa Contable' &&
          !legacy.companyName.startsWith('Despacho ')
            ? clampString(legacy.companyName, BLUEPRINT_RULES.companyNameMax)
            : DEFAULT_ENTITY.companyName;
        baseProfile = {
          ownerId: uid,
          companyName: legacyCompany,
          taxId: legacy.taxId ? clampString(legacy.taxId, BLUEPRINT_RULES.taxIdMax) : DEFAULT_ENTITY.taxId,
          currency: DEFAULT_ENTITY.currency,
          defaultTaxRate:
            typeof legacy.defaultTaxRate === 'number' && legacy.defaultTaxRate !== 16
              ? clampNumber(legacy.defaultTaxRate, 0, 30)
              : DEFAULT_ENTITY.defaultTaxRate,
          fiscalYear:
            typeof legacy.fiscalYear === 'number'
              ? Math.round(clampNumber(legacy.fiscalYear, 2000, 2100))
              : new Date().getFullYear(),
          seededDemo: false,
        };
      }
    } catch {
      // Proceed cleanly with default Fundación ULEP profile
    }

    const nowTs = serverTimestamp();
    try {
      await setDoc(profileRef, {
        workspaceId: SHARED_WORKSPACE_ID,
        ...baseProfile,
        updatedBy: uid,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, WORKSPACE_ROOT);
    }

    if (hasLegacyData) {
      try {
        const [accSnap, conSnap, txSnap, invSnap, budSnap, oblSnap] = await Promise.all([
          getDocs(query(collection(db, `users/${uid}/accounts`), where('ownerId', '==', uid), limit(100))),
          getDocs(query(collection(db, `users/${uid}/contacts`), where('ownerId', '==', uid), limit(100))),
          getDocs(query(collection(db, `users/${uid}/transactions`), where('ownerId', '==', uid), limit(200))),
          getDocs(query(collection(db, `users/${uid}/invoices`), where('ownerId', '==', uid), limit(100))),
          getDocs(query(collection(db, `users/${uid}/budgets`), where('ownerId', '==', uid), limit(100))),
          getDocs(query(collection(db, `users/${uid}/obligations`), where('ownerId', '==', uid), limit(100))),
        ]);

        const migratedAccountIds = new Set<string>();
        const migratedContactIds = new Set<string>();

        if (!accSnap.empty || !conSnap.empty) {
          const batch1 = writeBatch(db);
          for (const d of accSnap.docs) {
            const raw = d.data() as Omit<Account, 'id'>;
            migratedAccountIds.add(d.id);
            batch1.set(doc(db, `${WORKSPACE_ROOT}/accounts`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              code: raw.code,
              name: raw.name,
              type: raw.type,
              openingBalance: raw.openingBalance,
              active: Boolean(raw.active),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const d of conSnap.docs) {
            const raw = d.data() as Omit<Contact, 'id'>;
            migratedContactIds.add(d.id);
            batch1.set(doc(db, `${WORKSPACE_ROOT}/contacts`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              name: raw.name,
              type: raw.type,
              taxId: raw.taxId ?? '',
              email: raw.email ?? '',
              phone: raw.phone ?? '',
              paymentTermsDays: raw.paymentTermsDays ?? 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch1.commit();
        }

        const dependentOps: Array<() => void> = [];
        const batch2 = writeBatch(db);

        for (const d of txSnap.docs) {
          const raw = d.data() as Omit<Transaction, 'id'>;
          if (!migratedAccountIds.has(raw.accountId)) continue;
          dependentOps.push(() => {
            batch2.set(doc(db, `${WORKSPACE_ROOT}/transactions`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              date: raw.date,
              type: raw.type,
              description: raw.description,
              category: raw.category,
              accountId: raw.accountId,
              accountName: raw.accountName,
              contactId: raw.contactId && migratedContactIds.has(raw.contactId) ? raw.contactId : '',
              contactName: raw.contactId && migratedContactIds.has(raw.contactId) ? raw.contactName ?? '' : '',
              amount: raw.amount,
              taxAmount: raw.taxAmount ?? 0,
              reference: raw.reference ?? '',
              status: raw.status,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        }

        for (const d of invSnap.docs) {
          const raw = d.data() as Omit<Invoice, 'id'>;
          if (!migratedContactIds.has(raw.contactId)) continue;
          dependentOps.push(() => {
            batch2.set(doc(db, `${WORKSPACE_ROOT}/invoices`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              invoiceNumber: raw.invoiceNumber,
              contactId: raw.contactId,
              contactName: raw.contactName,
              issueDate: raw.issueDate,
              dueDate: raw.dueDate,
              status: raw.status,
              subtotal: raw.subtotal,
              taxRate: raw.taxRate,
              taxAmount: raw.taxAmount,
              total: raw.total,
              notes: raw.notes ?? '',
              items: raw.items,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        }

        for (const d of budSnap.docs) {
          const raw = d.data() as Omit<Budget, 'id'>;
          dependentOps.push(() => {
            batch2.set(doc(db, `${WORKSPACE_ROOT}/budgets`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              category: raw.category,
              monthlyLimit: raw.monthlyLimit,
              notes: raw.notes ?? '',
              active: Boolean(raw.active),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        }

        for (const d of oblSnap.docs) {
          const raw = d.data() as Omit<TaxObligation, 'id'>;
          dependentOps.push(() => {
            batch2.set(doc(db, `${WORKSPACE_ROOT}/obligations`, d.id), {
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: uid,
              updatedBy: uid,
              title: raw.title,
              dueDate: raw.dueDate,
              category: raw.category,
              priority: raw.priority,
              status: raw.status,
              notes: raw.notes ?? '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        }

        if (dependentOps.length > 0) {
          for (const op of dependentOps.slice(0, 450)) {
            op();
          }
          await batch2.commit();
        }
      } catch {
        // Non-fatal if legacy migration partially skipped or empty
      }
    }

    return baseProfile;
  }, []);

  // Real-time Firestore synchronization across all connected users
  useEffect(() => {
    if (!isFirebaseConfigured || !authReady || !sessionUnlocked || !user || !user.emailVerified) {
      return;
    }

    const uid = user.uid;
    const userEmail = user.email ? normalizeEmail(user.email) : '';
    let cancelled = false;
    const unsubscribes: Unsubscribe[] = [];

    const startRealtimeSync = async () => {
      setDataLoading(true);
      setActionError(null);

      try {
        const profileRef = doc(db, 'workspaces', SHARED_WORKSPACE_ID);
        let profileSnap;
        try {
          profileSnap = await getDoc(profileRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, WORKSPACE_ROOT);
        }

        if (cancelled) return;

        if (!profileSnap.exists()) {
          if (!isAdmin) {
            setActionError(
              'El administrador aún no ha inicializado el espacio contable compartido de Fundación ULEP.'
            );
            setDataLoading(false);
            return;
          }
          const createdProfile = await migrateLegacyAdminWorkspace(uid);
          if (cancelled) return;
          setProfile(createdProfile);
        } else {
          setProfile(profileSnap.data() as WorkspaceProfile);
        }

        const handleRealtimeError = (error: unknown, path: string) => {
          if (cancelled || !auth.currentUser) return;
          const msg = error instanceof Error ? error.message : 'Error de sincronización en tiempo real.';
          setActionError(msg);
          try {
            handleFirestoreError(error, OperationType.LIST, path);
          } catch {
            // Logged structured context via handleFirestoreError without crashing active view
          }
        };

        const accountsPath = `${WORKSPACE_ROOT}/accounts`;
        const contactsPath = `${WORKSPACE_ROOT}/contacts`;
        const transactionsPath = `${WORKSPACE_ROOT}/transactions`;
        const invoicesPath = `${WORKSPACE_ROOT}/invoices`;
        const budgetsPath = `${WORKSPACE_ROOT}/budgets`;
        const obligationsPath = `${WORKSPACE_ROOT}/obligations`;

        // 1. Live workspace profile
        unsubscribes.push(
          onSnapshot(
            profileRef,
            (snap) => {
              if (snap.exists()) {
                setProfile(snap.data() as WorkspaceProfile);
              }
            },
            (error) => handleRealtimeError(error, WORKSPACE_ROOT)
          )
        );

        // 2. Live accounts
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, accountsPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(150)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<Account, 'id'>) }))
                .sort((a, b) => a.code.localeCompare(b.code));
              setAccounts(list);
            },
            (error) => handleRealtimeError(error, accountsPath)
          )
        );

        // 3. Live contacts
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, contactsPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(150)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<Contact, 'id'>) }))
                .sort((a, b) => a.name.localeCompare(b.name));
              setContacts(list);
            },
            (error) => handleRealtimeError(error, contactsPath)
          )
        );

        // 4. Live transactions (Ledger, Dashboard, Cuadro Contable, Budgets, Reports)
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, transactionsPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(300)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) }))
                .sort((a, b) => b.date.localeCompare(a.date));
              setTransactions(list);
              setDataLoading(false);
            },
            (error) => handleRealtimeError(error, transactionsPath)
          )
        );

        // 5. Live invoices
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, invoicesPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(150)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<Invoice, 'id'>) }))
                .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
              setInvoices(list);
            },
            (error) => handleRealtimeError(error, invoicesPath)
          )
        );

        // 6. Live budgets
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, budgetsPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(150)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<Budget, 'id'>) }))
                .sort((a, b) => a.category.localeCompare(b.category));
              setBudgets(list);
            },
            (error) => handleRealtimeError(error, budgetsPath)
          )
        );

        // 7. Live obligations
        unsubscribes.push(
          onSnapshot(
            query(
              collection(db, obligationsPath),
              where('workspaceId', '==', SHARED_WORKSPACE_ID),
              limit(150)
            ),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<TaxObligation, 'id'>) }))
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
              setObligations(list);
            },
            (error) => handleRealtimeError(error, obligationsPath)
          )
        );

        // 8. Admin live authorized emails OR non-admin live revocation watch
        if (isAdmin) {
          unsubscribes.push(
            onSnapshot(
              query(collection(db, 'authorizedEmails'), limit(200)),
              (snap) => {
                const list = snap.docs
                  .map((d) => ({ id: d.id, ...(d.data() as Omit<AuthorizedEmail, 'id'>) }))
                  .sort((a, b) => a.email.localeCompare(b.email));
                setAuthorizedEmails(list);
              },
              (error) => handleRealtimeError(error, 'authorizedEmails')
            )
          );
        } else if (userEmail) {
          const selfAuthRef = doc(db, 'authorizedEmails', emailToDocId(userEmail));
          unsubscribes.push(
            onSnapshot(
              selfAuthRef,
              (snap) => {
                const data = snap.exists() ? (snap.data() as Partial<AuthorizedEmail>) : null;
                if (!data || data.active !== true || data.email !== userEmail) {
                  lockSession('Tu acceso fue suspendido o retirado por el administrador.');
                }
              },
              () => {
                lockSession('Tu acceso fue suspendido o retirado por el administrador.');
              }
            )
          );
        }
      } catch (error) {
        if (!cancelled) {
          const msg =
            error instanceof Error ? error.message : 'Error al sincronizar los datos contables.';
          setActionError(msg);
          setDataLoading(false);
        }
      }
    };

    void startRealtimeSync();

    return () => {
      cancelled = true;
      for (const unsub of unsubscribes) {
        unsub();
      }
    };
  }, [authReady, sessionUnlocked, user?.uid, user?.email, user?.emailVerified, isAdmin, migrateLegacyAdminWorkspace, lockSession]);

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setAuthError(
        firebaseInitError ||
          'Falta configurar Firebase en el entorno de despliegue para iniciar sesión.'
      );
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await setPersistence(auth, browserLocalPersistence);
      const credential = await signInWithPopup(auth, googleProvider);
      if (!credential.user || !credential.user.emailVerified || !credential.user.email) {
        lockSession('Tu cuenta de Google debe tener el correo verificado para acceder.');
        return;
      }

      const emailLower = normalizeEmail(credential.user.email);
      const userIsAdmin = emailLower === ADMIN_EMAIL;

      if (!userIsAdmin) {
        const emailDocId = emailToDocId(emailLower);
        let authorized = false;
        try {
          const authSnap = await getDoc(doc(db, 'authorizedEmails', emailDocId));
          if (authSnap.exists()) {
            const data = authSnap.data() as Partial<AuthorizedEmail>;
            if (data.active === true && data.email === emailLower) {
              authorized = true;
            }
          }
        } catch {
          authorized = false;
        }

        if (!authorized) {
          lockSession(
            'Este correo no está autorizado para acceder a FUNDACION ULEP. Solicita autorización al administrador.'
          );
          return;
        }
      }

      setIsAdmin(userIsAdmin);
      setUser(credential.user);
      setSessionUnlocked(true);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'El navegador bloqueó la ventana emergente. Permite ventanas emergentes e intenta de nuevo.'
        );
      } else {
        setAuthError('No se pudo iniciar sesión con Google. Inténtalo nuevamente.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [lockSession]);

  const logout = useCallback(async () => {
    setAuthLoading(true);
    authCheckSeqRef.current += 1;
    setSessionUnlocked(false);
    setIsAdmin(false);
    setUser(null);
    clearWorkspaceState();
    try {
      if (isFirebaseConfigured) {
        await signOut(auth);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [clearWorkspaceState]);

  // --- Admin-Only Authorized Emails CRUD ---
  const addAuthorizedEmail = useCallback(
    async (input: AuthorizedEmailInput) => {
      if (!user || !isAdmin || !user.email) {
        throw new Error('Solo el administrador puede autorizar correos.');
      }
      const email = normalizeEmail(input.email);
      if (
        email.length < 5 ||
        email.length > BLUEPRINT_RULES.emailMax ||
        !BLUEPRINT_RULES.emailPattern.test(email)
      ) {
        throw new Error('Ingresa un correo electrónico válido.');
      }
      if (email === ADMIN_EMAIL) {
        throw new Error('El correo del administrador principal ya tiene acceso total.');
      }
      if (authorizedEmails.some((item) => item.email === email)) {
        throw new Error('Este correo ya se encuentra en la lista de autorizados.');
      }

      const label = clampString(input.label, BLUEPRINT_RULES.authorizedEmailLabelMax);
      const id = emailToDocId(email);
      const adminEmail = normalizeEmail(user.email);
      const path = `authorizedEmails/${id}`;
      setBusyAction('authorized-email');
      try {
        await setDoc(doc(db, 'authorizedEmails', id), {
          email,
          label,
          active: true,
          addedBy: user.uid,
          addedByEmail: adminEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAuthorizedEmails((prev) =>
          upsertById(prev, {
            id,
            email,
            label,
            active: true,
            addedBy: user.uid,
            addedByEmail: adminEmail,
          }).sort((a, b) => a.email.localeCompare(b.email))
        );
        showToast(`Correo ${email} autorizado.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, isAdmin, authorizedEmails, showToast]
  );

  const toggleAuthorizedEmail = useCallback(
    async (id: string, active: boolean) => {
      if (!user || !isAdmin) return;
      const path = `authorizedEmails/${id}`;
      setBusyAction('authorized-email');
      try {
        await updateDoc(doc(db, 'authorizedEmails', id), {
          active,
          updatedAt: serverTimestamp(),
        });
        setAuthorizedEmails((prev) =>
          prev.map((item) => (item.id === id ? { ...item, active } : item))
        );
        showToast(active ? 'Acceso reactivado.' : 'Acceso suspendido.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, isAdmin, showToast]
  );

  const removeAuthorizedEmail = useCallback(
    async (id: string) => {
      if (!user || !isAdmin) return;
      const path = `authorizedEmails/${id}`;
      setBusyAction('authorized-email');
      try {
        await deleteDoc(doc(db, 'authorizedEmails', id));
        setAuthorizedEmails((prev) => prev.filter((item) => item.id !== id));
        showToast('Correo retirado de los accesos autorizados.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, isAdmin, showToast]
  );

  const updateWorkspaceProfile = useCallback(
    async (input: ProfileUpdateInput) => {
      if (!user || !profile) return;
      const uid = user.uid;
      const companyName = clampString(input.companyName, BLUEPRINT_RULES.companyNameMax);
      if (companyName.length < 2) {
        throw new Error('La razón social debe tener al menos 2 caracteres.');
      }
      const taxId = clampString(input.taxId.toUpperCase(), BLUEPRINT_RULES.taxIdMax);
      const defaultTaxRate = clampNumber(input.defaultTaxRate, 0, 30);
      const fiscalYear = Math.round(clampNumber(input.fiscalYear, 2000, 2100));

      setBusyAction('profile');
      try {
        await updateDoc(doc(db, 'workspaces', SHARED_WORKSPACE_ID), {
          companyName,
          taxId,
          currency: input.currency,
          defaultTaxRate,
          fiscalYear,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                companyName,
                taxId,
                currency: input.currency,
                defaultTaxRate,
                fiscalYear,
              }
            : prev
        );
        showToast('Configuración fiscal actualizada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, WORKSPACE_ROOT);
      } finally {
        setBusyAction(null);
      }
    },
    [user, profile, showToast]
  );

  // --- Accounts CRUD ---
  const createAccount = useCallback(
    async (input: AccountInput) => {
      if (!user) return;
      const uid = user.uid;
      const code = clampString(input.code.toUpperCase(), BLUEPRINT_RULES.accountCodeMax);
      const name = clampString(input.name, BLUEPRINT_RULES.accountNameMax);
      if (!BLUEPRINT_RULES.accountCodePattern.test(code) || code.length < 2) {
        throw new Error(
          'El código contable debe tener entre 2 y 16 caracteres (números, letras mayúsculas, puntos o guiones).'
        );
      }
      if (name.length < 2) {
        throw new Error('El nombre de la cuenta debe tener al menos 2 caracteres.');
      }
      const openingBalance = clampNumber(
        input.openingBalance,
        -BLUEPRINT_RULES.maxAmount,
        BLUEPRINT_RULES.maxAmount
      );

      const id = generateCleanId('acc');
      const path = `${WORKSPACE_ROOT}/accounts/${id}`;
      setBusyAction('account');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/accounts`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          code,
          name,
          type: input.type,
          openingBalance,
          active: Boolean(input.active),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAccounts((prev) =>
          upsertById(prev, {
            id,
            ownerId: uid,
            code,
            name,
            type: input.type,
            openingBalance,
            active: Boolean(input.active),
          }).sort((a, b) => a.code.localeCompare(b.code))
        );
        showToast(`Cuenta ${code} registrada.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const updateAccount = useCallback(
    async (id: string, input: AccountInput) => {
      if (!user) return;
      const uid = user.uid;
      const code = clampString(input.code.toUpperCase(), BLUEPRINT_RULES.accountCodeMax);
      const name = clampString(input.name, BLUEPRINT_RULES.accountNameMax);
      if (!BLUEPRINT_RULES.accountCodePattern.test(code) || code.length < 2) {
        throw new Error('Código contable inválido.');
      }
      if (name.length < 2) {
        throw new Error('El nombre de la cuenta debe tener al menos 2 caracteres.');
      }
      const openingBalance = clampNumber(
        input.openingBalance,
        -BLUEPRINT_RULES.maxAmount,
        BLUEPRINT_RULES.maxAmount
      );

      const path = `${WORKSPACE_ROOT}/accounts/${id}`;
      setBusyAction('account');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/accounts`, id), {
          code,
          name,
          type: input.type,
          openingBalance,
          active: Boolean(input.active),
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setAccounts((prev) =>
          prev
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    code,
                    name,
                    type: input.type,
                    openingBalance,
                    active: Boolean(input.active),
                  }
                : item
            )
            .sort((a, b) => a.code.localeCompare(b.code))
        );
        showToast('Cuenta contable actualizada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const deleteAccount = useCallback(
    async (id: string) => {
      if (!user) return;
      const inUse = transactions.some((tx) => tx.accountId === id);
      if (inUse) {
        throw new Error(
          'Esta cuenta tiene asientos vinculados en el Libro Diario. Desactívala en lugar de eliminarla.'
        );
      }
      const path = `${WORKSPACE_ROOT}/accounts/${id}`;
      setBusyAction('account');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/accounts`, id));
        setAccounts((prev) => prev.filter((item) => item.id !== id));
        showToast('Cuenta eliminada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, transactions, showToast]
  );

  // --- Contacts CRUD ---
  const createContact = useCallback(
    async (input: ContactInput) => {
      if (!user) return;
      const uid = user.uid;
      const name = clampString(input.name, BLUEPRINT_RULES.contactNameMax);
      if (name.length < 2) {
        throw new Error('El nombre del cliente o proveedor debe tener al menos 2 caracteres.');
      }
      const taxId = clampString(input.taxId.toUpperCase(), BLUEPRINT_RULES.taxIdMax);
      const email = clampString(input.email, BLUEPRINT_RULES.emailMax);
      const phone = clampString(input.phone, BLUEPRINT_RULES.phoneMax);
      const paymentTermsDays = Math.round(clampNumber(input.paymentTermsDays, 0, 365));

      const id = generateCleanId('con');
      const path = `${WORKSPACE_ROOT}/contacts/${id}`;
      setBusyAction('contact');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/contacts`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          name,
          type: input.type,
          taxId,
          email,
          phone,
          paymentTermsDays,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setContacts((prev) =>
          upsertById(prev, {
            id,
            ownerId: uid,
            name,
            type: input.type,
            taxId,
            email,
            phone,
            paymentTermsDays,
          }).sort((a, b) => a.name.localeCompare(b.name))
        );
        showToast(`${input.type === 'cliente' ? 'Cliente' : 'Proveedor'} guardado.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const updateContact = useCallback(
    async (id: string, input: ContactInput) => {
      if (!user) return;
      const uid = user.uid;
      const name = clampString(input.name, BLUEPRINT_RULES.contactNameMax);
      if (name.length < 2) {
        throw new Error('El nombre debe tener al menos 2 caracteres.');
      }
      const taxId = clampString(input.taxId.toUpperCase(), BLUEPRINT_RULES.taxIdMax);
      const email = clampString(input.email, BLUEPRINT_RULES.emailMax);
      const phone = clampString(input.phone, BLUEPRINT_RULES.phoneMax);
      const paymentTermsDays = Math.round(clampNumber(input.paymentTermsDays, 0, 365));

      const path = `${WORKSPACE_ROOT}/contacts/${id}`;
      setBusyAction('contact');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/contacts`, id), {
          name,
          type: input.type,
          taxId,
          email,
          phone,
          paymentTermsDays,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setContacts((prev) =>
          prev
            .map((item) =>
              item.id === id
                ? { ...item, name, type: input.type, taxId, email, phone, paymentTermsDays }
                : item
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        );
        showToast('Contacto actualizado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const deleteContact = useCallback(
    async (id: string) => {
      if (!user) return;
      const usedInInvoice = invoices.some((inv) => inv.contactId === id);
      if (usedInInvoice) {
        throw new Error('Este contacto tiene facturas registradas y no puede eliminarse.');
      }
      const path = `${WORKSPACE_ROOT}/contacts/${id}`;
      setBusyAction('contact');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/contacts`, id));
        setContacts((prev) => prev.filter((item) => item.id !== id));
        showToast('Contacto eliminado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, invoices, showToast]
  );

  // --- Transactions CRUD ---
  const createTransaction = useCallback(
    async (input: TransactionInput) => {
      if (!user) return;
      const uid = user.uid;
      const account = accounts.find((a) => a.id === input.accountId);
      if (!account) {
        throw new Error('Selecciona una cuenta contable válida.');
      }
      const contact = contacts.find((c) => c.id === input.contactId);
      const description = clampString(input.description, BLUEPRINT_RULES.descriptionMax);
      const category = clampString(input.category, BLUEPRINT_RULES.categoryMax);
      const reference = clampString(input.reference, BLUEPRINT_RULES.referenceMax);
      if (description.length < 2) {
        throw new Error('La descripción debe tener al menos 2 caracteres.');
      }
      if (!BLUEPRINT_RULES.datePattern.test(input.date)) {
        throw new Error('La fecha debe tener formato AAAA-MM-DD.');
      }
      const amount = clampNumber(input.amount, 0.01, BLUEPRINT_RULES.maxAmount);
      const taxAmount = clampNumber(input.taxAmount, 0, BLUEPRINT_RULES.maxAmount);
      const accountName = clampString(
        `${account.code} · ${account.name}`,
        BLUEPRINT_RULES.accountNameMax
      );
      const contactId = contact ? contact.id : '';
      const contactName = contact
        ? clampString(contact.name, BLUEPRINT_RULES.contactNameMax)
        : '';

      const id = generateCleanId('tx');
      const path = `${WORKSPACE_ROOT}/transactions/${id}`;
      setBusyAction('transaction');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/transactions`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          date: input.date,
          type: input.type,
          description,
          category,
          accountId: account.id,
          accountName,
          contactId,
          contactName,
          amount,
          taxAmount,
          reference,
          status: input.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTransactions((prev) =>
          upsertById(prev, {
            id,
            ownerId: uid,
            date: input.date,
            type: input.type,
            description,
            category,
            accountId: account.id,
            accountName,
            contactId,
            contactName,
            amount,
            taxAmount,
            reference,
            status: input.status,
          }).sort((a, b) => b.date.localeCompare(a.date))
        );
        showToast('Asiento contable registrado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, accounts, contacts, showToast]
  );

  const updateTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      if (!user) return;
      const uid = user.uid;
      const account = accounts.find((a) => a.id === input.accountId);
      if (!account) {
        throw new Error('Selecciona una cuenta contable válida.');
      }
      const contact = contacts.find((c) => c.id === input.contactId);
      const description = clampString(input.description, BLUEPRINT_RULES.descriptionMax);
      const category = clampString(input.category, BLUEPRINT_RULES.categoryMax);
      const reference = clampString(input.reference, BLUEPRINT_RULES.referenceMax);
      const amount = clampNumber(input.amount, 0.01, BLUEPRINT_RULES.maxAmount);
      const taxAmount = clampNumber(input.taxAmount, 0, BLUEPRINT_RULES.maxAmount);
      const accountName = clampString(
        `${account.code} · ${account.name}`,
        BLUEPRINT_RULES.accountNameMax
      );
      const contactId = contact ? contact.id : '';
      const contactName = contact
        ? clampString(contact.name, BLUEPRINT_RULES.contactNameMax)
        : '';

      const path = `${WORKSPACE_ROOT}/transactions/${id}`;
      setBusyAction('transaction');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/transactions`, id), {
          date: input.date,
          type: input.type,
          description,
          category,
          accountId: account.id,
          accountName,
          contactId,
          contactName,
          amount,
          taxAmount,
          reference,
          status: input.status,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setTransactions((prev) =>
          prev
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    date: input.date,
                    type: input.type,
                    description,
                    category,
                    accountId: account.id,
                    accountName,
                    contactId,
                    contactName,
                    amount,
                    taxAmount,
                    reference,
                    status: input.status,
                  }
                : item
            )
            .sort((a, b) => b.date.localeCompare(a.date))
        );
        showToast('Asiento actualizado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, accounts, contacts, showToast]
  );

  const updateTransactionStatus = useCallback(
    async (id: string, status: 'conciliado' | 'anulado') => {
      if (!user) return;
      const uid = user.uid;
      const path = `${WORKSPACE_ROOT}/transactions/${id}`;
      setBusyAction('transaction');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/transactions`, id), {
          status,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setTransactions((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status } : item))
        );
        showToast(status === 'conciliado' ? 'Asiento conciliado.' : 'Asiento anulado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `${WORKSPACE_ROOT}/transactions/${id}`;
      setBusyAction('transaction');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/transactions`, id));
        setTransactions((prev) => prev.filter((item) => item.id !== id));
        showToast('Asiento eliminado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  // --- Invoices CRUD ---
  const sanitizeInvoicePayload = useCallback(
    (input: InvoiceInput) => {
      const contact = contacts.find((c) => c.id === input.contactId);
      if (!contact) {
        throw new Error('Selecciona un cliente válido para la factura.');
      }
      const invoiceNumber = clampString(
        input.invoiceNumber.toUpperCase(),
        BLUEPRINT_RULES.invoiceNumberMax
      );
      if (
        !BLUEPRINT_RULES.invoiceNumberPattern.test(invoiceNumber) ||
        invoiceNumber.length < 2
      ) {
        throw new Error(
          'El folio de factura debe usar solo letras mayúsculas, números y guiones (ej. FAC-2026-004).'
        );
      }
      if (
        !BLUEPRINT_RULES.datePattern.test(input.issueDate) ||
        !BLUEPRINT_RULES.datePattern.test(input.dueDate)
      ) {
        throw new Error('Las fechas de emisión y vencimiento deben ser válidas.');
      }
      const cleanedItems: InvoiceItem[] = input.items
        .slice(0, BLUEPRINT_RULES.maxInvoiceItems)
        .map((item) => {
          const quantity = clampNumber(item.quantity, 0.01, 100000);
          const unitPrice = clampNumber(item.unitPrice, 0, BLUEPRINT_RULES.maxAmount);
          const total = clampNumber(quantity * unitPrice, 0, BLUEPRINT_RULES.maxAmount);
          return {
            description: clampString(item.description, BLUEPRINT_RULES.itemDescriptionMax),
            quantity,
            unitPrice,
            total,
          };
        })
        .filter((item) => item.description.length > 0);

      if (cleanedItems.length === 0) {
        throw new Error('Agrega al menos un concepto válido a la factura.');
      }

      const subtotal = clampNumber(
        cleanedItems.reduce((sum, item) => sum + item.total, 0),
        0,
        BLUEPRINT_RULES.maxAmount
      );
      const taxRate = clampNumber(input.taxRate, 0, 100);
      const taxAmount = clampNumber((subtotal * taxRate) / 100, 0, BLUEPRINT_RULES.maxAmount);
      const total = clampNumber(subtotal + taxAmount, 0, BLUEPRINT_RULES.maxAmount);
      if (total <= 0) {
        throw new Error('El importe total de la factura debe ser mayor a cero.');
      }

      return {
        invoiceNumber,
        contactId: contact.id,
        contactName: clampString(contact.name, BLUEPRINT_RULES.contactNameMax),
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        status: input.status,
        subtotal,
        taxRate,
        taxAmount,
        total,
        notes: clampString(input.notes, BLUEPRINT_RULES.notesMax),
        items: cleanedItems,
      };
    },
    [contacts]
  );

  const createInvoice = useCallback(
    async (input: InvoiceInput) => {
      if (!user) return;
      const uid = user.uid;
      const payload = sanitizeInvoicePayload(input);
      const id = generateCleanId('inv');
      const path = `${WORKSPACE_ROOT}/invoices/${id}`;
      setBusyAction('invoice');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/invoices`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setInvoices((prev) =>
          upsertById(prev, { id, ownerId: uid, ...payload }).sort((a, b) =>
            b.issueDate.localeCompare(a.issueDate)
          )
        );
        showToast(`Factura ${payload.invoiceNumber} creada.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, sanitizeInvoicePayload, showToast]
  );

  const updateInvoice = useCallback(
    async (id: string, input: InvoiceInput) => {
      if (!user) return;
      const uid = user.uid;
      const payload = sanitizeInvoicePayload(input);
      const path = `${WORKSPACE_ROOT}/invoices/${id}`;
      setBusyAction('invoice');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/invoices`, id), {
          ...payload,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setInvoices((prev) =>
          prev
            .map((item) => (item.id === id ? { ...item, ...payload } : item))
            .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
        );
        showToast(`Factura ${payload.invoiceNumber} actualizada.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, sanitizeInvoicePayload, showToast]
  );

  const transitionInvoiceStatus = useCallback(
    async (
      invoice: Invoice,
      nextStatus: InvoiceStatus,
      options?: { recordLedgerIncome?: boolean; accountId?: string }
    ) => {
      if (!user) return;
      const uid = user.uid;
      const path = `${WORKSPACE_ROOT}/invoices/${invoice.id}`;
      setBusyAction('invoice');
      try {
        if (nextStatus === 'pagada' && options?.recordLedgerIncome && options.accountId) {
          const account = accounts.find((a) => a.id === options.accountId);
          if (!account) {
            throw new Error('Selecciona una cuenta de ingresos válida para registrar el cobro.');
          }
          const txId = generateCleanId('tx');
          const batch = writeBatch(db);
          const nowTs = serverTimestamp();

          batch.update(doc(db, `${WORKSPACE_ROOT}/invoices`, invoice.id), {
            status: 'pagada',
            updatedBy: uid,
            updatedAt: nowTs,
          });
          const txDoc = {
            ownerId: uid,
            date: todayIsoDate(),
            type: 'ingreso' as const,
            description: clampString(
              `Cobro factura ${invoice.invoiceNumber} — ${invoice.contactName}`,
              BLUEPRINT_RULES.descriptionMax
            ),
            category: 'Servicios Profesionales',
            accountId: account.id,
            accountName: clampString(
              `${account.code} · ${account.name}`,
              BLUEPRINT_RULES.accountNameMax
            ),
            contactId: invoice.contactId,
            contactName: invoice.contactName,
            amount: invoice.total,
            taxAmount: invoice.taxAmount,
            reference: invoice.invoiceNumber,
            status: 'conciliado' as const,
          };
          batch.set(doc(db, `${WORKSPACE_ROOT}/transactions`, txId), {
            workspaceId: SHARED_WORKSPACE_ID,
            updatedBy: uid,
            ...txDoc,
            createdAt: nowTs,
            updatedAt: nowTs,
          });
          await batch.commit();

          setInvoices((prev) =>
            prev.map((inv) => (inv.id === invoice.id ? { ...inv, status: 'pagada' } : inv))
          );
          setTransactions((prev) =>
            upsertById(prev, { id: txId, ...txDoc }).sort((a, b) => b.date.localeCompare(a.date))
          );
          showToast(`Factura ${invoice.invoiceNumber} cobrada y registrada en Libro Diario.`);
        } else {
          await updateDoc(doc(db, `${WORKSPACE_ROOT}/invoices`, invoice.id), {
            status: nextStatus,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
          setInvoices((prev) =>
            prev.map((inv) => (inv.id === invoice.id ? { ...inv, status: nextStatus } : inv))
          );
          showToast(`Estado de factura ${invoice.invoiceNumber} actualizado a ${nextStatus}.`);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, accounts, showToast]
  );

  const deleteInvoice = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `${WORKSPACE_ROOT}/invoices/${id}`;
      setBusyAction('invoice');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/invoices`, id));
        setInvoices((prev) => prev.filter((item) => item.id !== id));
        showToast('Borrador de factura eliminado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  // --- Budgets CRUD ---
  const createBudget = useCallback(
    async (input: BudgetInput) => {
      if (!user) return;
      const uid = user.uid;
      const category = clampString(input.category, BLUEPRINT_RULES.categoryMax);
      if (category.length < 2) {
        throw new Error('Selecciona una categoría válida.');
      }
      const monthlyLimit = clampNumber(input.monthlyLimit, 1, BLUEPRINT_RULES.maxAmount);
      const notes = clampString(input.notes, BLUEPRINT_RULES.budgetNotesMax);

      const id = generateCleanId('bud');
      const path = `${WORKSPACE_ROOT}/budgets/${id}`;
      setBusyAction('budget');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/budgets`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          category,
          monthlyLimit,
          notes,
          active: Boolean(input.active),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setBudgets((prev) =>
          upsertById(prev, {
            id,
            ownerId: uid,
            category,
            monthlyLimit,
            notes,
            active: Boolean(input.active),
          }).sort((a, b) => a.category.localeCompare(b.category))
        );
        showToast(`Presupuesto para ${category} creado.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const updateBudget = useCallback(
    async (id: string, input: BudgetInput) => {
      if (!user) return;
      const uid = user.uid;
      const category = clampString(input.category, BLUEPRINT_RULES.categoryMax);
      const monthlyLimit = clampNumber(input.monthlyLimit, 1, BLUEPRINT_RULES.maxAmount);
      const notes = clampString(input.notes, BLUEPRINT_RULES.budgetNotesMax);
      const path = `${WORKSPACE_ROOT}/budgets/${id}`;
      setBusyAction('budget');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/budgets`, id), {
          category,
          monthlyLimit,
          notes,
          active: Boolean(input.active),
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setBudgets((prev) =>
          prev
            .map((item) =>
              item.id === id
                ? { ...item, category, monthlyLimit, notes, active: Boolean(input.active) }
                : item
            )
            .sort((a, b) => a.category.localeCompare(b.category))
        );
        showToast('Presupuesto actualizado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `${WORKSPACE_ROOT}/budgets/${id}`;
      setBusyAction('budget');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/budgets`, id));
        setBudgets((prev) => prev.filter((item) => item.id !== id));
        showToast('Presupuesto eliminado.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  // --- Tax Obligations CRUD ---
  const createObligation = useCallback(
    async (input: ObligationInput) => {
      if (!user) return;
      const uid = user.uid;
      const title = clampString(input.title, BLUEPRINT_RULES.obligationTitleMax);
      if (title.length < 2) {
        throw new Error('El título de la obligación debe tener al menos 2 caracteres.');
      }
      if (!BLUEPRINT_RULES.datePattern.test(input.dueDate)) {
        throw new Error('Selecciona una fecha límite válida.');
      }
      const notes = clampString(input.notes, BLUEPRINT_RULES.obligationNotesMax);
      const id = generateCleanId('obl');
      const path = `${WORKSPACE_ROOT}/obligations/${id}`;
      setBusyAction('obligation');
      try {
        await setDoc(doc(db, `${WORKSPACE_ROOT}/obligations`, id), {
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: uid,
          updatedBy: uid,
          title,
          dueDate: input.dueDate,
          category: input.category,
          priority: input.priority,
          status: input.status,
          notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setObligations((prev) =>
          upsertById(prev, {
            id,
            ownerId: uid,
            title,
            dueDate: input.dueDate,
            category: input.category,
            priority: input.priority,
            status: input.status,
            notes,
          }).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        );
        showToast('Obligación fiscal programada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const updateObligation = useCallback(
    async (id: string, input: ObligationInput) => {
      if (!user) return;
      const uid = user.uid;
      const title = clampString(input.title, BLUEPRINT_RULES.obligationTitleMax);
      if (title.length < 2) {
        throw new Error('El título debe tener al menos 2 caracteres.');
      }
      if (!BLUEPRINT_RULES.datePattern.test(input.dueDate)) {
        throw new Error('Fecha límite inválida.');
      }
      const notes = clampString(input.notes, BLUEPRINT_RULES.obligationNotesMax);
      const path = `${WORKSPACE_ROOT}/obligations/${id}`;
      setBusyAction('obligation');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/obligations`, id), {
          title,
          dueDate: input.dueDate,
          category: input.category,
          priority: input.priority,
          status: input.status,
          notes,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setObligations((prev) =>
          prev
            .map((item) =>
              item.id === id
                ? {
                    ...item,
                    title,
                    dueDate: input.dueDate,
                    category: input.category,
                    priority: input.priority,
                    status: input.status,
                    notes,
                  }
                : item
            )
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        );
        showToast('Obligación actualizada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const updateObligationStatus = useCallback(
    async (id: string, status: ObligationStatus) => {
      if (!user) return;
      const uid = user.uid;
      const path = `${WORKSPACE_ROOT}/obligations/${id}`;
      setBusyAction('obligation');
      try {
        await updateDoc(doc(db, `${WORKSPACE_ROOT}/obligations`, id), {
          status,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setObligations((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status } : item))
        );
        showToast(
          status === 'completada'
            ? 'Obligación marcada como completada.'
            : 'Estado de obligación actualizado.'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const deleteObligation = useCallback(
    async (id: string) => {
      if (!user) return;
      const path = `${WORKSPACE_ROOT}/obligations/${id}`;
      setBusyAction('obligation');
      try {
        await deleteDoc(doc(db, `${WORKSPACE_ROOT}/obligations`, id));
        setObligations((prev) => prev.filter((item) => item.id !== id));
        showToast('Obligación eliminada.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      } finally {
        setBusyAction(null);
      }
    },
    [user, showToast]
  );

  const isAuthenticated = Boolean(authReady && sessionUnlocked && user && user.emailVerified);

  return {
    user,
    isAdmin,
    isAuthenticated,
    authReady,
    authLoading,
    authError,
    profile,
    accounts,
    contacts,
    transactions,
    invoices,
    budgets,
    obligations,
    authorizedEmails,
    dataLoading,
    busyAction,
    actionError,
    toastMessage,
    loginWithGoogle,
    logout,
    refreshData: () => Promise.resolve(),
    addAuthorizedEmail,
    toggleAuthorizedEmail,
    removeAuthorizedEmail,
    updateWorkspaceProfile,
    createAccount,
    updateAccount,
    deleteAccount,
    createContact,
    updateContact,
    deleteContact,
    createTransaction,
    updateTransaction,
    updateTransactionStatus,
    deleteTransaction,
    createInvoice,
    updateInvoice,
    transitionInvoiceStatus,
    deleteInvoice,
    createBudget,
    updateBudget,
    deleteBudget,
    createObligation,
    updateObligation,
    updateObligationStatus,
    deleteObligation,
  };
}
