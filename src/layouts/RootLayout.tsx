import { Outlet, useLocation } from 'react-router-dom';
import { Hero } from '../components/Hero';
import { Header } from '../components/Header';
import { CartDrawer } from '../components/CartDrawer';

import { Footer } from '../components/Footer';
import { TopBar } from '../components/TopBar';
import { PromoPopup } from '../components/PromoPopup';
import { useCart } from '../context/CartContext';


interface RootLayoutProps {
  onCheckout: () => void;
  isCheckoutLoading: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
}

export function RootLayout({ onCheckout, isCheckoutLoading, onPayLater, isPayLaterLoading }: RootLayoutProps) {
  const location = useLocation();
  const isLandingPage = location.pathname === '/';
  const isOrderPage = location.pathname === '/order' || location.pathname === '/gift';
  const isStorePage = location.pathname === '/store' || location.pathname.startsWith('/store/');
  const isCampaignPage = ['/valentines', '/pets', '/holiday'].includes(location.pathname);
  const { cart } = useCart();


  const hideCartIndicator =
    isLandingPage ||
    isOrderPage ||
    isStorePage ||
    isCampaignPage ||
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/order-tracker');

  const showCartOnPage = !hideCartIndicator && cart.length > 0;

  return (
    <div className="min-h-screen transition-colors duration-300">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {isLandingPage ? (
        <>
          <Header />
          <Hero />
          <main id="main-content" />
          {cart.length > 0 && (
            <CartDrawer onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />
          )}
        </>
      ) : isOrderPage || isStorePage || isCampaignPage ? (
        <>
          <CartDrawer onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />
        </>
      ) : (
        <TopBar />
      )}
      {showCartOnPage && (
        <CartDrawer onCheckout={onCheckout} isCheckoutLoading={isCheckoutLoading} onPayLater={onPayLater} isPayLaterLoading={isPayLaterLoading} />
      )}
      {!isLandingPage && <PromoPopup />}
      <Outlet />
      {!isOrderPage && <Footer />}
    </div>
  );
}
