import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getGuestSessionId, renewSession, clearSession, getSessionExpiry } from './session-manager';

describe('session-manager', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('getGuestSessionId', () => {
    it('generates a new session ID when none exists', () => {
      const sessionId = getGuestSessionId();
      expect(sessionId).toBeTruthy();
      expect(typeof sessionId).toBe('string');
    });

    it('returns existing session ID if valid', () => {
      const firstId = getGuestSessionId();
      const secondId = getGuestSessionId();
      expect(secondId).toBe(firstId);
    });

    it('stores session ID in localStorage', () => {
      getGuestSessionId();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'altay_guest_session_id',
        expect.any(String)
      );
    });

    it('stores expiry in localStorage', () => {
      getGuestSessionId();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'altay_guest_session_expiry',
        expect.any(String)
      );
    });
  });

  describe('renewSession', () => {
    it('does nothing when no session exists', () => {
      renewSession();
      expect(localStorage.getItem).toHaveBeenCalledWith('altay_guest_session_id');
    });

    it('updates expiry when session exists', () => {
      getGuestSessionId();
      vi.clearAllMocks();

      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue('test-session-id');

      renewSession();
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'altay_guest_session_expiry',
        expect.any(String)
      );
    });
  });

  describe('clearSession', () => {
    it('removes session from localStorage', () => {
      getGuestSessionId();
      clearSession();
      expect(localStorage.removeItem).toHaveBeenCalledWith('altay_guest_session_id');
      expect(localStorage.removeItem).toHaveBeenCalledWith('altay_guest_session_expiry');
    });
  });

  describe('getSessionExpiry', () => {
    it('returns null when no expiry exists', () => {
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(null);

      const expiry = getSessionExpiry();
      expect(expiry).toBeNull();
    });

    it('returns Date object when expiry exists', () => {
      getGuestSessionId();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(futureDate.toISOString());

      const expiry = getSessionExpiry();
      expect(expiry).toBeInstanceOf(Date);
    });
  });
});
