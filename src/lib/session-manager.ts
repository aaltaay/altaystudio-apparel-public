/**
 * Session Management Utility
 *
 * Handles guest session ID generation and persistence for cart tracking.
 * Session IDs are stored in localStorage and used to persist cart data
 * across page refreshes for anonymous users.
 */

const SESSION_KEY = 'altay_guest_session_id';
const SESSION_EXPIRY_KEY = 'altay_guest_session_expiry';
const SESSION_DURATION_DAYS = 30;

/**
 * Generates a cryptographically random session ID
 */
function generateSessionId(): string {
  // Use crypto.randomUUID if available (modern browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback: generate random string
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Gets the current session expiry date (30 days from now)
 */
function getExpiryDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + SESSION_DURATION_DAYS);
  return date.toISOString();
}

/**
 * Checks if a session has expired
 */
function isSessionExpired(expiryDate: string): boolean {
  return new Date(expiryDate) < new Date();
}

/**
 * Gets the current guest session ID, creating one if it doesn't exist
 * or if the existing one has expired
 */
export function getGuestSessionId(): string {
  try {
    const existingSessionId = localStorage.getItem(SESSION_KEY);
    const existingExpiry = localStorage.getItem(SESSION_EXPIRY_KEY);

    if (existingSessionId && existingExpiry && !isSessionExpired(existingExpiry)) {
      return existingSessionId;
    }

    const newSessionId = generateSessionId();
    const newExpiry = getExpiryDate();

    localStorage.setItem(SESSION_KEY, newSessionId);
    localStorage.setItem(SESSION_EXPIRY_KEY, newExpiry);

    return newSessionId;
  } catch (error) {
    console.error('Failed to access localStorage:', error);
    return generateSessionId();
  }
}

/**
 * Renews the session expiry date (extends it by another 30 days)
 * Call this when user interacts with their cart
 */
export function renewSession(): void {
  try {
    const sessionId = localStorage.getItem(SESSION_KEY);
    if (sessionId) {
      const newExpiry = getExpiryDate();
      localStorage.setItem(SESSION_EXPIRY_KEY, newExpiry);
    }
  } catch (error) {
    console.error('Failed to renew session:', error);
  }
}

/**
 * Clears the current session (useful for testing or when migrating to user account)
 */
export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_EXPIRY_KEY);
  } catch (error) {
    console.error('Failed to clear session:', error);
  }
}

/**
 * Gets the session expiry date
 */
export function getSessionExpiry(): Date | null {
  try {
    const expiry = localStorage.getItem(SESSION_EXPIRY_KEY);
    return expiry ? new Date(expiry) : null;
  } catch (error) {
    console.error('Failed to get session expiry:', error);
    return null;
  }
}
