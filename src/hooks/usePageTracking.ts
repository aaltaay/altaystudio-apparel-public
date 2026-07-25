import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { isProtectedRoute } from '../config/protectedRoutes';

const SESSION_KEY = 'altay_session_id';
const UTM_STORAGE_KEY = 'altay_utm_params';
const TRACKED_PAGES_KEY = 'altay_tracked_pages';

export interface UTMParams {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
}

function getOrCreateSessionId(): string {
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

function extractUTMParams(): UTMParams {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source'),
    utm_medium: params.get('utm_medium'),
    utm_campaign: params.get('utm_campaign'),
    utm_term: params.get('utm_term'),
    utm_content: params.get('utm_content'),
  };
}

function hasAnyUTMParam(params: UTMParams): boolean {
  return Object.values(params).some(v => v !== null);
}

export function storeUTMParams(params: UTMParams): void {
  if (hasAnyUTMParam(params)) {
    sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(params));
  }
}

export function getStoredUTMParams(): UTMParams | null {
  try {
    const stored = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

function getTrackedPages(): Set<string> {
  try {
    const stored = sessionStorage.getItem(TRACKED_PAGES_KEY);
    if (stored) {
      return new Set(JSON.parse(stored));
    }
  } catch {
    // Ignore parse errors
  }
  return new Set();
}

function markPageTracked(pageUrl: string): void {
  const tracked = getTrackedPages();
  tracked.add(pageUrl);
  sessionStorage.setItem(TRACKED_PAGES_KEY, JSON.stringify([...tracked]));
}

async function fetchCountryCode(): Promise<string | null> {
  try {
    const cached = sessionStorage.getItem('altay_user_country');
    if (cached) return cached;

    const res = await fetch('https://get.geojs.io/v1/ip/country.json');
    if (!res.ok) return null;
    const data = await res.json();
    const country3 = data.country_3; // e.g., 'USA'
    if (country3) {
      sessionStorage.setItem('altay_user_country', country3);
      return country3;
    }
  } catch {
    // Ignore fetch errors (e.g. adblocker)
  }
  return null;
}

async function logPageView(sessionId: string, utmParams: UTMParams, hasNewUTM: boolean): Promise<void> {
  const pageUrl = window.location.pathname;
  const trackingKey = hasNewUTM ? `${pageUrl}:${JSON.stringify(utmParams)}` : pageUrl;

  const tracked = getTrackedPages();
  if (tracked.has(trackingKey)) {
    return;
  }

  const country = await fetchCountryCode();

  const { error } = await supabase.from('page_views').insert({
    session_id: sessionId,
    page_url: pageUrl,
    referrer: document.referrer || null,
    user_agent: navigator.userAgent,
    country,
    ...utmParams,
  });

  if (error) {
    console.warn('[PageTracking] Failed to log page view:', error.message);
    return;
  }

  markPageTracked(trackingKey);
}

export function usePageTracking(): void {
  useEffect(() => {
    if (isProtectedRoute(window.location.pathname)) {
      return;
    }

    const sessionId = getOrCreateSessionId();
    const currentUTM = extractUTMParams();
    const hasNewUTM = hasAnyUTMParam(currentUTM);

    if (hasNewUTM) {
      storeUTMParams(currentUTM);
    }

    const storedUTM = getStoredUTMParams();
    const utmToLog = hasNewUTM ? currentUTM : (storedUTM || currentUTM);

    logPageView(sessionId, utmToLog, hasNewUTM);
  }, []);
}
