declare global {
  interface Window {
    clarity?: (method: string, ...args: any[]) => void;
  }
}

export function isClarityLoaded(): boolean {
  return typeof window !== 'undefined' && typeof window.clarity === 'function';
}

export function claritySetTag(key: string, value: string | number | boolean): void {
  if (!isClarityLoaded()) return;

  try {
    window.clarity!('set', key, String(value));
  } catch (error) {
    console.error('[Clarity] Error setting tag:', error);
  }
}

export function clarityIdentify(userId: string, sessionId?: string, pageId?: string): void {
  if (!isClarityLoaded()) return;

  try {
    window.clarity!('identify', userId, sessionId, pageId);
  } catch (error) {
    console.error('[Clarity] Error identifying user:', error);
  }
}

export function clarityUpgrade(reason: string): void {
  if (!isClarityLoaded()) return;

  try {
    window.clarity!('upgrade', reason);
  } catch (error) {
    console.error('[Clarity] Error upgrading session:', error);
  }
}

export function clarityEvent(eventName: string): void {
  if (!isClarityLoaded()) return;

  try {
    window.clarity!('event', eventName);
  } catch (error) {
    console.error('[Clarity] Error tracking event:', error);
  }
}

export function clarityConsent(): void {
  if (!isClarityLoaded()) return;

  try {
    window.clarity!('consent');
  } catch (error) {
    console.error('[Clarity] Error setting consent:', error);
  }
}

export function getOrderValueTier(value: number): string {
  if (value < 50) return 'small';
  if (value < 150) return 'medium';
  return 'large';
}
