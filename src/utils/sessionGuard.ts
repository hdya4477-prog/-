export const ACTIVE_SESSION_STORAGE_KEY = 'ali_ghalib_active_session_v1';
export const SESSION_ID_MAX_LENGTH = 64;
const SESSION_ID_PATTERN = /^[a-zA-Z0-9_\-]{8,64}$/;

export function isValidSessionId(id: string | null | undefined): id is string {
  return typeof id === 'string' && SESSION_ID_PATTERN.test(id);
}

/**
 * Generates a unique, cryptographically random session identifier
 * matching Firestore's isValidId() pattern.
 */
export function generateSessionId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `sess_${hex}`;
}

export function loadLocalSessionId(): string | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    return isValidSessionId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveLocalSessionId(sessionId: string | null): void {
  try {
    if (!sessionId) {
      window.localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } else if (isValidSessionId(sessionId)) {
      window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, sessionId);
    }
  } catch {
    // ignore storage errors
  }
}

export type SessionDecision = 'keep' | 'claim' | 'evict';

export interface SessionEvaluationInput {
  remoteSessionId: string;
  localSessionId: string | null;
  isClaiming: boolean;
  fromCache: boolean;
}

/**
 * Determines whether the current device should keep its session,
 * claim an empty remote slot (e.g., legacy accounts), or sign out
 * because another device logged in with the same email.
 */
export function evaluateRemoteSession(input: SessionEvaluationInput): SessionDecision {
  if (input.isClaiming) return 'keep';
  if (input.fromCache) return 'keep';

  const remote = typeof input.remoteSessionId === 'string' ? input.remoteSessionId.trim() : '';
  if (!remote) return 'claim';

  if (input.localSessionId && input.localSessionId === remote) {
    return 'keep';
  }

  return 'evict';
}
