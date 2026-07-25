import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CartProvider, useCart } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { AnimationProvider } from './context/AnimationContext';
import { ScarcityProvider } from './context/ScarcityContext';
import { AppRoutes, getPageTitle } from './routes';
import { trackPageView, trackInitiateCheckout, initializeAnalytics } from './lib/analytics';
import { usePageTracking, getStoredUTMParams } from './hooks/usePageTracking';
import { isProtectedRoute } from './config/protectedRoutes';

function AppContent() {
  const location = useLocation();
  const { cart, deliveryMethod, pickupLocation, appliedCoupon, couponDiscountType, couponDiscountPercent, shippingAddress, customerEmail, clearCart } = useCart();
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [isPayLaterLoading, setIsPayLaterLoading] = useState(false);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty');
      return;
    }

    setIsCheckoutLoading(true);

    try {
      const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const shippingCost = deliveryMethod === 'pickup' ? 0 : (subtotal >= 100 ? 0 : 10.99);
      const orderTotal = subtotal + shippingCost;
      const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

      const eventId = trackInitiateCheckout({
        value: orderTotal,
        currency: 'USD',
        couponCode: appliedCoupon,
        numItems: totalQuantity,
      });

      const cartWithArtworkMetadata = cart.map((item) => {
        if (item.artwork && item.artwork.length > 0) {
          const artworkMetadata = item.artwork.map((art: any) => ({
            filename: art.filename,
            storagePath: art.storagePath,
            placement: art.placement,
          }));
          return {
            ...item,
            artworkFiles: artworkMetadata,
          };
        }
        return item;
      });

      const hasInvalidArtwork = cartWithArtworkMetadata.some((item) => {
        if (item.printType === 'Blank') return false;
        if (!item.artwork || item.artwork.length === 0) return true;
        return item.artwork.some((art: any) => !art.storagePath);
      });

      if (hasInvalidArtwork) {
        alert('Some artwork files are missing. Please remove items with missing artwork and re-add them.');
        setIsCheckoutLoading(false);
        return;
      }

      const isFreeOrder = couponDiscountType === 'free' && appliedCoupon;
      const utmParams = getStoredUTMParams();

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cart-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          cart: cartWithArtworkMetadata,
          deliveryMethod,
          pickupLocation,
          couponCode: isFreeOrder ? appliedCoupon : undefined,
          shippingAddress: isFreeOrder && deliveryMethod === 'shipping' ? shippingAddress : undefined,
          customerEmail,
          customerName: shippingAddress?.name,
          customerPhone: shippingAddress?.phone,
          eventId,
          utmParams,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error && data.error.includes('Stripe secret key')) {
          alert('Stripe integration ready! Add your Stripe keys to enable checkout.\n\nVisit: https://bolt.new/setup/stripe');
          return;
        }
        throw new Error(data.error || 'Failed to create checkout session');
      }

      if (data.isFreeOrder && data.success) {
        clearCart();
        window.location.href = `/order/${data.orderReference}?new=true`;
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error: any) {
      console.error('Checkout error:', error);
      alert(error.message || 'Failed to start checkout. Please try again.');
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  const handlePayLater = async () => {
    if (cart.length === 0) {
      alert('Your cart is empty');
      return;
    }

    if (!customerEmail) {
      alert('Please enter your email address');
      return;
    }

    setIsPayLaterLoading(true);

    try {
      const cartWithArtworkMetadata = cart.map((item) => {
        if (item.artwork && item.artwork.length > 0) {
          const artworkMetadata = item.artwork.map((art: any) => ({
            filename: art.filename,
            storagePath: art.storagePath,
            placement: art.placement,
          }));
          return {
            ...item,
            artworkFiles: artworkMetadata,
          };
        }
        return item;
      });

      const payLaterUtmParams = getStoredUTMParams();

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-pay-later-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          cart: cartWithArtworkMetadata,
          deliveryMethod,
          shippingAddress: deliveryMethod === 'shipping' ? shippingAddress : undefined,
          customerEmail,
          customerName: shippingAddress?.name,
          couponCode: appliedCoupon || undefined,
          couponDiscountPercent: couponDiscountPercent || undefined,
          utmParams: payLaterUtmParams,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create order');
      }

      clearCart();
      window.location.href = `/order/${data.orderReference}?new=true`;
    } catch (error: any) {
      console.error('Pay later error:', error);
      alert(error.message || 'Failed to create order. Please try again.');
    } finally {
      setIsPayLaterLoading(false);
    }
  };

  useEffect(() => {
    document.title = getPageTitle(location.pathname);

    // Add or remove meta robots tag for protected routes
    let metaRobots = document.querySelector('meta[name="robots"]') as HTMLMetaElement;

    if (isProtectedRoute(location.pathname)) {
      if (!metaRobots) {
        metaRobots = document.createElement('meta');
        metaRobots.name = 'robots';
        document.head.appendChild(metaRobots);
      }
      metaRobots.content = 'noindex, nofollow';
    } else if (metaRobots) {
      metaRobots.remove();
    }
  }, [location.pathname]);

  usePageTracking();

  useEffect(() => {
    initializeAnalytics();
    trackPageView(
      location.pathname,
      getPageTitle(location.pathname)
    );
  }, []);

  useEffect(() => {
    trackPageView(
      location.pathname,
      getPageTitle(location.pathname)
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  return (
    <>
      <AppRoutes
        onCheckout={handleCheckout}
        isCheckoutLoading={isCheckoutLoading}
        onPayLater={handlePayLater}
        isPayLaterLoading={isPayLaterLoading}
      />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <CartProvider>
        <ScarcityProvider>
          <AnimationProvider>
            <AppContent />
          </AnimationProvider>
        </ScarcityProvider>
      </CartProvider>
    </ThemeProvider>
  );
}

export default App;
