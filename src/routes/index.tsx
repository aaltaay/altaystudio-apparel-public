import { lazy, Suspense, ComponentType } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { isDevToolsEnabled } from '../lib/devTools';
import { RootLayout } from '../layouts/RootLayout';
import { MinimalLayout } from '../layouts/MinimalLayout';

const CheckoutSuccess = lazy(() => import('../pages/CheckoutSuccess').then(m => ({ default: m.CheckoutSuccess })));
const CheckoutPage = lazy(() => import('../pages/Checkout').then(m => ({ default: m.CheckoutPage })));
const RefundReturns = lazy(() => import('../pages/RefundReturns').then(m => ({ default: m.RefundReturns })));
const SecurePayment = lazy(() => import('../pages/SecurePayment').then(m => ({ default: m.SecurePayment })));
const PrivacyPolicy = lazy(() => import('../pages/PrivacyPolicy').then(m => ({ default: m.PrivacyPolicy })));
const Terms = lazy(() => import('../pages/Terms').then(m => ({ default: m.Terms })));
const Contact = lazy(() => import('../pages/Contact').then(m => ({ default: m.Contact })));
const NotFound = lazy(() => import('../pages/NotFound').then(m => ({ default: m.NotFound })));
const EmailTest = lazy(() => import('../pages/EmailTest').then(m => ({ default: m.EmailTest })));
const OrderTracker = lazy(() => import('../pages/OrderTracker').then(m => ({ default: m.OrderTracker })));
const OrderLookup = lazy(() => import('../pages/OrderLookup').then(m => ({ default: m.OrderLookup })));
const AdminDashboard = lazy(() => import('../admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const SizeGuide = lazy(() => import('../pages/SizeGuide').then(m => ({ default: m.SizeGuide })));
const ShortSleeve = lazy(() => import('../pages/size-guide/ShortSleeve').then(m => ({ default: m.ShortSleeve })));
const LongSleeve = lazy(() => import('../pages/size-guide/LongSleeve').then(m => ({ default: m.LongSleeve })));
const Hoodie = lazy(() => import('../pages/size-guide/Hoodie').then(m => ({ default: m.Hoodie })));
const CustomerConfidence = lazy(() => import('../pages/CustomerConfidence').then(m => ({ default: m.CustomerConfidence })));
const OurCustomers = lazy(() => import('../pages/OurCustomers').then(m => ({ default: m.OurCustomers })));
const OrderAssistantPage = lazy(() => import('../pages/OrderAssistantPage').then(m => ({ default: m.OrderAssistantPage })));
const OrderPage = lazy(() => import('../pages/OrderPage').then(m => ({ default: m.OrderPage })));
const ShopPage = lazy(() => import('../pages/shop/ShopPage').then(m => ({ default: m.ShopPage })));
const StoreProductPage = lazy(() => import('../pages/shop/StoreProductPage').then(m => ({ default: m.StoreProductPage })));
const PartnerStorePage = lazy(() => import('../pages/partner-store').then(m => ({ default: m.PartnerStorePage })));
const PartnerStoreProductPage = lazy(() => import('../pages/partner-store').then(m => ({ default: m.PartnerStoreProductPage })));
const CityOfOaksClassic = lazy(() => import('../pages/campaigns/CityOfOaksClassic'));
const ValentinesLanding = lazy(() => import('../pages/campaigns/ValentinesLanding'));
const PetsLanding = lazy(() => import('../pages/campaigns/PetsLanding'));
const HolidayLanding = lazy(() => import('../pages/campaigns/HolidayLanding'));
const GiftPage = lazy(() => import('../pages/GiftPage').then(m => ({ default: m.GiftPage })));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
      <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function withSuspense<P extends object>(Component: ComponentType<P>) {
  return function SuspenseWrapper(props: P) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Component {...props} />
      </Suspense>
    );
  };
}

export const routeConfig = {
  home: { path: '/', title: 'Altay Studio | Custom Shirt Printing in Demo City, ST' },
  startOrder: { path: '/order', title: 'Start Your Order | Altay Studio' },
  gift: { path: '/gift', title: 'Send a Custom Gift | Altay Studio' },
  store: { path: '/store', title: 'Store | Altay Studio' },
  storeProduct: { path: '/store/:slug', title: 'Store | Altay Studio' },
  checkout: { path: '/checkout', title: 'Checkout | Altay Studio' },
  checkoutSuccess: { path: '/checkout/success', title: 'Processing Order | Altay Studio' },
  orderTracker: { path: '/order/:orderRef', title: 'Track Your Order | Altay Studio' },
  orderLookup: { path: '/track', title: 'Track Your Order | Altay Studio' },
  sizeGuide: { path: '/size-guide', title: 'Size Guide | Altay Studio' },
  sizeGuideShortSleeve: { path: '/size-guide/short-sleeve', title: 'Short Sleeve T-Shirt Size Guide | Altay Studio' },
  sizeGuideLongSleeve: { path: '/size-guide/long-sleeve', title: 'Long Sleeve T-Shirt Size Guide | Altay Studio' },
  sizeGuideHoodie: { path: '/size-guide/hoodie', title: 'Hoodie Size Guide | Altay Studio' },
  returns: { path: '/returns', title: 'Refund & Return Policy | Altay Studio' },
  securePayment: { path: '/secure-payment', title: 'Secure Payment | Altay Studio' },
  privacy: { path: '/privacy', title: 'Privacy Policy | Altay Studio' },
  terms: { path: '/terms', title: 'Terms of Service | Altay Studio' },
  contact: { path: '/contact', title: 'Contact Us | Altay Studio' },
  customerConfidence: { path: '/customer-confidence', title: 'Customer Confidence | Altay Studio' },
  ourCustomers: { path: '/our-customers', title: 'Our Customers | Altay Studio' },
  admin: { path: '/admin', title: 'Admin Dashboard | Altay Studio' },
  adminDashboard: { path: '/admin/dashboard', title: 'Admin Dashboard | Altay Studio' },
  adminEmailTest: { path: '/admin/email-test', title: 'Email Test | Altay Studio' },
  orderAssistant: { path: '/order_assistant', title: 'Order Assistant | Altay Studio' },
  cityOfOaksClassic: { path: '/city-of-oaks-classic', title: 'City of Oaks Classic | Altay Studio' },
  valentines: { path: '/valentines', title: "Valentine's Photo Gifts | Altay Studio" },
  pets: { path: '/pets', title: 'Custom Pet Shirts | Altay Studio' },
  holiday: { path: '/holiday', title: 'Holiday Photo Gifts | Altay Studio' },
} as const;

export function getPageTitle(path: string): string {
  if (path.startsWith('/checkout/success')) return routeConfig.checkoutSuccess.title;
  if (path === '/order') return routeConfig.startOrder.title;
  if (path === '/gift') return routeConfig.gift.title;
  if (path.startsWith('/order/')) return routeConfig.orderTracker.title;

  const route = Object.values(routeConfig).find(r => r.path === path);
  return route?.title || routeConfig.home.title;
}

function ShopProductRedirect() {
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={`/store/${slug}`} replace />;
}

interface AppRoutesProps {
  onCheckout: () => void;
  isCheckoutLoading: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
}

export function AppRoutes({ onCheckout, isCheckoutLoading, onPayLater, isPayLaterLoading }: AppRoutesProps) {
  const SuspenseCheckoutSuccess = withSuspense(CheckoutSuccess);
  const SuspenseCheckoutPage = withSuspense(CheckoutPage);
  const SuspenseOrderTracker = withSuspense(OrderTracker);
  const SuspenseOrderLookup = withSuspense(OrderLookup);
  const SuspenseAdminDashboard = withSuspense(AdminDashboard);
  const SuspenseEmailTest = withSuspense(EmailTest);
  const SuspenseSizeGuide = withSuspense(SizeGuide);
  const SuspenseShortSleeve = withSuspense(ShortSleeve);
  const SuspenseLongSleeve = withSuspense(LongSleeve);
  const SuspenseHoodie = withSuspense(Hoodie);
  const SuspenseRefundReturns = withSuspense(RefundReturns);
  const SuspenseSecurePayment = withSuspense(SecurePayment);
  const SuspensePrivacyPolicy = withSuspense(PrivacyPolicy);
  const SuspenseTerms = withSuspense(Terms);
  const SuspenseContact = withSuspense(Contact);
  const SuspenseCustomerConfidence = withSuspense(CustomerConfidence);
  const SuspenseOurCustomers = withSuspense(OurCustomers);
  const SuspenseOrderAssistantPage = withSuspense(OrderAssistantPage);
  const SuspenseOrderPage = withSuspense(OrderPage);
  const SuspenseGiftPage = withSuspense(GiftPage);
  const SuspenseShopPage = withSuspense(ShopPage);
  const SuspenseStoreProductPage = withSuspense(StoreProductPage);
  const SuspensePartnerStorePage = withSuspense(PartnerStorePage);
  const SuspensePartnerStoreProductPage = withSuspense(PartnerStoreProductPage);
  const SuspenseCityOfOaksClassic = withSuspense(CityOfOaksClassic);
  const SuspenseValentinesLanding = withSuspense(ValentinesLanding);
  const SuspensePetsLanding = withSuspense(PetsLanding);
  const SuspenseHolidayLanding = withSuspense(HolidayLanding);
  const SuspenseNotFound = withSuspense(NotFound);

  return (
    <Routes>
      <Route element={<MinimalLayout />}>
        <Route path="/checkout/success" element={<SuspenseCheckoutSuccess />} />
        <Route path="/order/:orderRef" element={<SuspenseOrderTracker />} />
        <Route path="/track" element={<SuspenseOrderLookup />} />
        <Route path="/order_assistant" element={<SuspenseOrderAssistantPage />} />
        <Route path="/city-of-oaks-classic" element={<SuspenseCityOfOaksClassic />} />
        <Route path="/admin/dashboard" element={<SuspenseAdminDashboard />} />
        {isDevToolsEnabled() && (
          <Route path="/admin/email-test" element={<SuspenseEmailTest />} />
        )}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>

      <Route element={<RootLayout onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />}>
        <Route index element={null} />
        <Route path="/order" element={<SuspenseOrderPage />} />
        <Route path="/gift" element={<SuspenseGiftPage />} />
        <Route path="/valentines" element={<SuspenseValentinesLanding />} />
        <Route path="/pets" element={<SuspensePetsLanding />} />
        <Route path="/holiday" element={<SuspenseHolidayLanding />} />
        <Route path="/store" element={<SuspenseShopPage />} />
        <Route path="/store/:slug" element={<SuspenseStoreProductPage />} />
        <Route path="/checkout" element={<SuspenseCheckoutPage onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />} />
        <Route path="/size-guide" element={<SuspenseSizeGuide />} />
        <Route path="/size-guide/short-sleeve" element={<SuspenseShortSleeve />} />
        <Route path="/size-guide/long-sleeve" element={<SuspenseLongSleeve />} />
        <Route path="/size-guide/hoodie" element={<SuspenseHoodie />} />
        <Route path="/returns" element={<SuspenseRefundReturns />} />
        <Route path="/secure-payment" element={<SuspenseSecurePayment />} />
        <Route path="/privacy" element={<SuspensePrivacyPolicy />} />
        <Route path="/terms" element={<SuspenseTerms />} />
        <Route path="/contact" element={<SuspenseContact />} />
        <Route path="/customer-confidence" element={<SuspenseCustomerConfidence />} />
        <Route path="/our-customers" element={<SuspenseOurCustomers />} />
      </Route>

      <Route element={<MinimalLayout />}>
        <Route path="/:storeSlug" element={<SuspensePartnerStorePage />} />
        <Route path="/:storeSlug/:productSlug" element={<SuspensePartnerStoreProductPage />} />
      </Route>

      <Route element={<RootLayout onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />}>
        <Route path="*" element={<SuspenseNotFound />} />
      </Route>

      <Route path="/checkout-success" element={<Navigate to="/checkout/success" replace />} />
      <Route path="/refund-returns" element={<Navigate to="/returns" replace />} />
      <Route path="/refund-policy" element={<Navigate to="/returns" replace />} />
      <Route path="/dashboard" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/email-test" element={isDevToolsEnabled() ? <Navigate to="/admin/email-test" replace /> : <Navigate to="/admin/dashboard" replace />} />
      <Route path="/shop" element={<Navigate to="/store" replace />} />
      <Route path="/shop/:slug" element={<ShopProductRedirect />} />
    </Routes>
  );
}
