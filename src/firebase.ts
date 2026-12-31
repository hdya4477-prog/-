import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: { timeoutSeconds: 15 },
    ignoreUndefinedProperties: true,
  },
  firebaseConfig.firestoreDatabaseId,
);
export const auth = getAuth(app);
auth.languageCode = 'ar';

const googleProvider = new GoogleAuthProvider();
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
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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

export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  const probe = async (): Promise<'ok' | 'offline'> => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return 'ok';
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('the client is offline')
      ) {
        return 'offline';
      }
      // Permission denied on nonexistent test doc still proves the backend responded.
      return 'ok';
    }
  };

  if ((await probe()) === 'ok') return true;

  // Retry once after a short delay to avoid false alarms on slow initial handshakes.
  await new Promise((resolve) => window.setTimeout(resolve, 2500));
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  if ((await probe()) === 'ok') return true;

  console.warn(
    'Unable to reach Cloud Firestore backend right now. The app will operate offline until connectivity returns.',
  );
  return false;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/**
 * Normalizes Iraqi phone numbers (e.g. 07701234567, 7701234567, +9647701234567)
 * or international +E.164 strings. Returns null if invalid.
 */
export function normalizePhoneE164(raw: string): string | null {
  const digitsOnly = raw.replace(/[\s\-()]/g, '');
  if (!digitsOnly) return null;

  if (/^\+[1-9]\d{8,14}$/.test(digitsOnly)) {
    return digitsOnly;
  }
  if (/^00[1-9]\d{8,14}$/.test(digitsOnly)) {
    return `+${digitsOnly.slice(2)}`;
  }
  if (/^07\d{9}$/.test(digitsOnly)) {
    return `+964${digitsOnly.slice(1)}`;
  }
  if (/^7\d{9}$/.test(digitsOnly)) {
    return `+964${digitsOnly}`;
  }
  if (/^9647\d{9}$/.test(digitsOnly)) {
    return `+${digitsOnly}`;
  }
  return null;
}
