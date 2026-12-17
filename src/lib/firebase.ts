import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId?: string;
}

function parseJsonEnvConfig(): Partial<FirebaseAppletConfig> | null {
  const raw = import.meta.env.VITE_FIREBASE_CONFIG;
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<FirebaseAppletConfig>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

const configModules = import.meta.glob<{ default: FirebaseAppletConfig }>(
  '../../firebase-applet-config.json',
  { eager: true }
);
const fileConfig = Object.values(configModules)[0]?.default;
const jsonEnvConfig = parseJsonEnvConfig();

const firebaseConfig: FirebaseAppletConfig = {
  projectId:
    fileConfig?.projectId ||
    jsonEnvConfig?.projectId ||
    import.meta.env.VITE_FIREBASE_PROJECT_ID ||
    '',
  appId:
    fileConfig?.appId ||
    jsonEnvConfig?.appId ||
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '',
  apiKey:
    fileConfig?.apiKey ||
    jsonEnvConfig?.apiKey ||
    import.meta.env.VITE_FIREBASE_API_KEY ||
    '',
  authDomain:
    fileConfig?.authDomain ||
    jsonEnvConfig?.authDomain ||
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    '',
  firestoreDatabaseId:
    fileConfig?.firestoreDatabaseId ||
    jsonEnvConfig?.firestoreDatabaseId ||
    import.meta.env.VITE_FIREBASE_DATABASE_ID ||
    '(default)',
  storageBucket:
    fileConfig?.storageBucket ||
    jsonEnvConfig?.storageBucket ||
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    '',
  messagingSenderId:
    fileConfig?.messagingSenderId ||
    jsonEnvConfig?.messagingSenderId ||
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    '',
  measurementId:
    fileConfig?.measurementId ||
    jsonEnvConfig?.measurementId ||
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
    '',
};

function purgeLegacyAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    if ('indexedDB' in window && typeof window.indexedDB?.deleteDatabase === 'function') {
      window.indexedDB.deleteDatabase('firebaseLocalStorageDb');
    }
  } catch {
    // Ignore storage cleanup restrictions
  }
  try {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (key && key.startsWith('firebase:')) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        storage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage cleanup restrictions
  }
}

purgeLegacyAuthStorage();

const hasRequiredFirebaseFields = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let initError: string | null = null;

if (hasRequiredFirebaseFields) {
  try {
    appInstance = initializeApp(firebaseConfig);
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
    authInstance = initializeAuth(appInstance, {
      persistence: inMemoryPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch (error) {
    initError =
      error instanceof Error
        ? error.message
        : 'No se pudo inicializar la conexión con Firebase.';
  }
} else {
  initError =
    'Falta configurar Firebase en GitHub (agrega el secreto VITE_FIREBASE_CONFIG o las variables VITE_FIREBASE_* en Settings → Secrets and variables → Actions y vuelve a desplegar).';
}

export const isFirebaseConfigured = Boolean(appInstance && dbInstance && authInstance);
export const firebaseInitError = initError;
export const db = dbInstance as Firestore;
export const auth = authInstance as Auth;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authInstance?.currentUser?.uid,
      email: authInstance?.currentUser?.email,
      emailVerified: authInstance?.currentUser?.emailVerified,
      isAnonymous: authInstance?.currentUser?.isAnonymous,
      tenantId: authInstance?.currentUser?.tenantId,
      providerInfo:
        authInstance?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
