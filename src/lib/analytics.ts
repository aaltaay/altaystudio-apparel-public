import { claritySetTag, clarityUpgrade, clarityEvent, isClarityLoaded, getOrderValueTier } from './clarity';
import { isProtectedRoute } from '../config/protectedRoutes';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
  }
}

const EVENT_ID_KEY = 'analytics_last_event_id';

export function generateEventId(): string {
  return crypto.randomUUID();
}

export function getStoredEventId(): string | null {
  try {
    return sessionStorage.getItem(EVENT_ID_KEY);
  } catch {
    return null;
  }
}

export function storeEventId(eventId: string): void {
  try {
    sessionStorage.setItem(EVENT_ID_KEY, eventId);
  } catch {
    // Ignore storage errors
  }
}

export function isProduction(): boolean {
  return window.location.hostname === 'demo-apparel.example.com';
}

export function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('analytics_debug_mode') === 'true';
}

export function shouldTrack(): boolean {
  if (isProtectedRoute(window.location.pathname)) {
    return false;
  }
  return isProduction() || isDebugMode();
}

function log(provider: string, eventName: string, params: Record<string, any>): void {
  if (!isDebugMode()) return;
  const colors: Record<string, string> = {
    GA4: '#4285F4',
    Meta: '#1877F2',
    'Meta Custom': '#FF9800',
    Clarity: '#00BCD4',
    Dev: '#4CAF50',
  };
  console.log(
    `%c[${provider}] ${eventName}`,
    `color: ${colors[provider] || '#666'}; font-weight: bold;`,
    params
  );
}

function trackGA4(eventName: string, params: Record<string, any>): void {
  if (typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, params);
  log('GA4', eventName, params);
}

function trackMetaStandard(eventName: string, params: Record<string, any>): void {
  if (typeof window.fbq !== 'function') return;
  window.fbq('track', eventName, params);
  log('Meta', eventName, params);
}

function trackMetaCustom(eventName: string, params: Record<string, any>): void {
  if (typeof window.fbq !== 'function') return;
  window.fbq('trackCustom', eventName, params);
  log('Meta Custom', eventName, params);
}

function trackClarity(eventName: string, params: Record<string, any>): void {
  if (!isClarityLoaded()) return;

  switch (eventName) {
    case 'start_customize':
      claritySetTag('started_customizing', 'true');
      clarityEvent('start_customize');
      break;
    case 'select_apparel':
      claritySetTag('apparel_type', String(params.apparel_type || ''));
      break;
    case 'select_color':
      claritySetTag('color', String(params.color_name || ''));
      break;
    case 'select_print_style':
      claritySetTag('print_type', String(params.print_type || ''));
      break;
    case 'upload_artwork':
      claritySetTag('has_artwork', 'true');
      clarityEvent('artwork_uploaded');
      break;
    case 'apply_coupon':
      claritySetTag('coupon_applied', String(params.coupon_code || ''));
      clarityEvent('coupon_applied');
      break;
    case 'add_to_cart':
      claritySetTag('added_to_cart', 'true');
      clarityEvent('add_to_cart');
      clarityUpgrade('add_to_cart');
      break;
    case 'initiate_checkout':
      claritySetTag('began_checkout', 'true');
      clarityEvent('initiate_checkout');
      clarityUpgrade('initiate_checkout');
      break;
    case 'lead':
      claritySetTag('submitted_lead', 'true');
      clarityEvent('lead');
      break;
    case 'promo_popup_submit':
      claritySetTag('promo_popup_converted', 'true');
      clarityEvent('promo_popup_submit');
      clarityUpgrade('promo_popup_submit');
      break;
    case 'page_view':
      claritySetTag('page_type', getPageType(String(params.page_path || '')));
      break;
  }
  log('Clarity', eventName, params);
}

function getPageType(path: string): string {
  if (path === '/') return 'home';
  if (path === '/order') return 'configurator';
  if (path.startsWith('/success')) return 'success';
  if (path.startsWith('/order/')) return 'order_tracker';
  if (path.includes('size-guide')) return 'size_guide';
  if (path === '/refund-policy' || path === '/refund-returns') return 'refund_policy';
  if (path === '/secure-payment') return 'secure_payment';
  if (path === '/privacy') return 'privacy';
  if (path === '/terms') return 'terms';
  if (path === '/contact') return 'contact';
  if (path === '/dashboard') return 'admin';
  return 'other';
}

export function trackEvent(eventName: string, params: Record<string, any> = {}): void {
  if (!shouldTrack()) {
    log('Dev', eventName, params);
    return;
  }
  trackGA4(eventName, params);
  trackClarity(eventName, params);
}

export function trackPageView(pagePath: string, pageTitle: string): void {
  const params = { page_path: pagePath, page_title: pageTitle, page_location: window.location.href };
  trackEvent('page_view', params);
  if (shouldTrack() && typeof window.fbq === 'function') {
    window.fbq('track', 'PageView');
    log('Meta', 'PageView', {});
  }
}

export function trackViewContent(contentName: string, contentType: string, contentId?: string): void {
  const params = { content_name: contentName, content_type: contentType, content_id: contentId };
  trackEvent('view_content', params);
}

export function trackStartCustomize(): void {
  trackEvent('start_customize', {});
  if (shouldTrack()) {
    trackMetaCustom('StartCustomize', {});
  }
}

export function trackSelectApparel(apparelType: string, size: string, quantity: number): void {
  const params = { apparel_type: apparelType, size, quantity };
  trackEvent('select_apparel', params);
  if (shouldTrack()) {
    trackMetaCustom('SelectApparel', params);
  }
}

export function trackSelectColor(colorName: string): void {
  const params = { color_name: colorName };
  trackEvent('select_color', params);
  if (shouldTrack()) {
    trackMetaCustom('SelectColor', params);
  }
}

export function trackSelectPrintStyle(printType: string, priceDelta: number): void {
  const params = { print_type: printType, price_delta: priceDelta };
  trackEvent('select_print_style', params);
  if (shouldTrack()) {
    trackMetaCustom('SelectPrintStyle', params);
  }
}

export function trackUploadArtwork(fileType: string, fileSizeMb: number): void {
  const params = { file_type: fileType, file_size_mb: fileSizeMb };
  trackEvent('upload_artwork', params);
  if (shouldTrack()) {
    trackMetaCustom('UploadArtwork', params);
  }
}

export function trackApplyCoupon(couponCode: string, discountType: string): void {
  const params = { coupon_code: couponCode, discount_type: discountType };
  trackEvent('apply_coupon', params);
  if (shouldTrack()) {
    trackMetaCustom('ApplyCoupon', params);
  }
}

export interface AddToCartParams {
  contentIds: string[];
  quantity: number;
  value: number;
  currency?: string;
  couponCode?: string | null;
}

export function trackAddToCart(params: AddToCartParams): string {
  const eventId = generateEventId();
  storeEventId(eventId);

  const gaParams = {
    event_id: eventId,
    content_ids: params.contentIds,
    quantity: params.quantity,
    value: params.value,
    currency: params.currency || 'USD',
    coupon_code: params.couponCode || undefined,
  };
  trackEvent('add_to_cart', gaParams);

  if (shouldTrack()) {
    const metaParams: Record<string, unknown> = {
      content_ids: params.contentIds,
      content_type: 'product',
      value: params.value,
      currency: params.currency || 'USD',
      num_items: params.quantity,
    };
    if (params.couponCode) {
      metaParams.coupon = params.couponCode;
    }
    trackMetaStandard('AddToCart', metaParams);
  }

  return eventId;
}

export interface InitiateCheckoutParams {
  value: number;
  currency?: string;
  couponCode?: string | null;
  numItems: number;
}

export function trackInitiateCheckout(params: InitiateCheckoutParams): string {
  const eventId = generateEventId();
  storeEventId(eventId);

  const gaParams = {
    event_id: eventId,
    value: params.value,
    currency: params.currency || 'USD',
    coupon_code: params.couponCode || undefined,
    num_items: params.numItems,
  };
  trackEvent('initiate_checkout', gaParams);

  if (shouldTrack()) {
    const metaParams: Record<string, unknown> = {
      value: params.value,
      currency: params.currency || 'USD',
      num_items: params.numItems,
    };
    if (params.couponCode) {
      metaParams.coupon = params.couponCode;
    }
    trackMetaStandard('InitiateCheckout', metaParams);
  }

  return eventId;
}

export function trackLead(formType: string): void {
  const params = { form_type: formType };
  trackEvent('lead', params);
  if (shouldTrack()) {
    trackMetaStandard('Lead', { content_name: formType });
  }
}

export function trackSocialClick(channel: string): void {
  const params = { channel };
  trackEvent('social_click', params);
  if (shouldTrack()) {
    trackMetaCustom('SocialClick', params);
  }
}

export function initializeAnalytics(): boolean {
  if (!shouldTrack()) {
    console.log(
      '%c[Analytics] Dev mode - tracking disabled. Enable: localStorage.setItem("analytics_debug_mode", "true")',
      'color: #4CAF50; font-weight: bold;'
    );
    return false;
  }

  const gaReady = typeof window.gtag === 'function';
  const metaReady = typeof window.fbq === 'function';
  const clarityReady = isClarityLoaded();

  if (isDebugMode()) {
    console.log('%c[Analytics] Initialized', 'color: #9C27B0; font-weight: bold;', {
      environment: isProduction() ? 'Production' : 'Debug',
      ga4: gaReady ? 'Ready' : 'Not loaded',
      meta: metaReady ? 'Ready' : 'Not loaded',
      clarity: clarityReady ? 'Ready' : 'Not loaded',
    });
  }

  return gaReady || metaReady || clarityReady;
}

export function markUserAsPurchaser(): void {
  localStorage.setItem('has_previous_purchase', 'true');
}

function hasSessionFired(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function markSessionFired(key: string): void {
  try {
    sessionStorage.setItem(key, 'true');
  } catch {
    // Ignore storage errors
  }
}

export interface ViewContentForGarmentParams {
  productId: string;
  productName: string;
  unitPrice: number;
  currency?: string;
  size?: string;
}

export function trackViewContentForGarment(params: ViewContentForGarmentParams): void {
  if (!params.unitPrice || isNaN(params.unitPrice) || params.unitPrice <= 0) {
    log('Dev', 'ViewContent skipped - invalid unitPrice', params);
    return;
  }

  const dedupeKey = `vc_fired_${params.productId}_${params.size || 'na'}`;
  if (hasSessionFired(dedupeKey)) {
    log('Dev', 'ViewContent skipped - already fired this session', { dedupeKey });
    return;
  }

  markSessionFired(dedupeKey);

  const gaParams = {
    content_id: params.productId,
    content_name: params.productName,
    value: params.unitPrice,
    currency: params.currency || 'USD',
    size: params.size,
  };
  trackEvent('view_content', gaParams);

  if (shouldTrack()) {
    const metaParams = {
      content_ids: [params.productId],
      content_type: 'product',
      content_name: params.productName,
      value: params.unitPrice,
      currency: params.currency || 'USD',
    };
    trackMetaStandard('ViewContent', metaParams);
  }
}

export function trackViewConfigurator(productCount: number): void {
  const dedupeKey = 'vc_configurator_fired';
  if (hasSessionFired(dedupeKey)) {
    log('Dev', 'ViewConfigurator skipped - already fired this session', {});
    return;
  }

  markSessionFired(dedupeKey);

  const params = { step: 'start', product_count: productCount };
  trackEvent('view_configurator', params);

  if (shouldTrack()) {
    trackMetaCustom('ViewConfigurator', params);
  }
}

export interface SelectGarmentParams {
  productId: string;
  productName: string;
  size: string;
  unitPrice: number;
  currency?: string;
}

export function trackSelectGarment(params: SelectGarmentParams): void {
  const gaParams = {
    product_id: params.productId,
    product_name: params.productName,
    size: params.size,
    unit_price: params.unitPrice,
    currency: params.currency || 'USD',
  };
  trackEvent('select_garment', gaParams);

  if (shouldTrack()) {
    trackMetaCustom('SelectGarment', gaParams);
  }
}

export interface ViewCartParams {
  item_count: number;
  cart_subtotal: number;
  has_printed_items: boolean;
  delivery_method: string | null;
  items_with_artwork?: number;
  currency: string;
}

export interface SelectApparelParams {
  product_type: string;
  base_price: number;
  fabric_spec: string;
}

export interface EnterSpecialInstructionsParams {
  character_count: number;
  has_notes: boolean;
  product_type: string;
  print_type: string;
}

export interface SelectDeliveryMethodParams {
  delivery_method: string | null;
  cart_subtotal: number;
  free_shipping_qualified: boolean;
}

export interface RemoveFromCartParams {
  product_type: string;
  print_type: string;
  color: string;
  size: string;
  quantity: number;
  price: number;
  cart_subtotal: number;
}

export interface UpdateQuantityParams {
  product_type: string;
  print_type: string;
  previous_quantity: number;
  new_quantity: number;
  cart_subtotal: number;
}

export function trackPromoPopupSubmit(discountPercentage: number): void {
  const params = {
    discount_percentage: discountPercentage,
    source: 'email_popup',
  };

  trackEvent('promo_popup_submit', params);

  if (shouldTrack()) {
    trackMetaStandard('Lead', {
      content_name: 'promo_popup',
      value: discountPercentage,
    });
    trackMetaCustom('PromoPopupSubmit', params);
  }
}
