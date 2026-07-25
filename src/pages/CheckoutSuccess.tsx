import { useEffect, useState, useRef } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function CheckoutSuccess() {
  const [status, setStatus] = useState<'processing' | 'found' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState('');
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');

    if (!sessionId) {
      setStatus('error');
      setErrorMessage('No session ID found');
      return;
    }

    let attempts = 0;
    const maxAttempts = 15;
    const initialDelay = 500;
    const maxDelay = 3000;

    const completeCheckout = async (): Promise<boolean> => {
      attempts++;
      const currentDelay = Math.min(initialDelay * Math.pow(1.5, attempts - 1), maxDelay);

      try {
        console.log(`Attempt ${attempts}: Calling complete-checkout...`);

        const response = await fetch(
          `${SUPABASE_URL}/functions/v1/complete-checkout?session_id=${sessionId}`,
          {
            headers: {
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
          }
        );

        const data = await response.json();

        if (response.ok && data.success && data.order_reference) {
          console.log('Order found/created:', data.order_reference);
          setStatus('found');
          window.location.href = `/order/${data.order_reference}?new=true`;
          return true;
        }

        if (response.status === 402) {
          console.log('Payment not yet confirmed, will retry...');
          if (attempts < maxAttempts) {
            setTimeout(completeCheckout, currentDelay);
            return false;
          }
        }

        if (!response.ok) {
          console.error('Complete checkout error:', data);
          if (attempts < maxAttempts) {
            setTimeout(completeCheckout, currentDelay);
            return false;
          }
        }

        if (attempts >= maxAttempts) {
          setStatus('error');
          setErrorMessage('Order processing is taking longer than expected. Please check your email for order confirmation or contact support.');
          return false;
        }

        setTimeout(completeCheckout, currentDelay);
        return false;
      } catch (error) {
        console.error('Error completing checkout:', error);
        if (attempts >= maxAttempts) {
          setStatus('error');
          setErrorMessage('Failed to process order. Please check your email for order details or contact support.');
          return false;
        }
        setTimeout(completeCheckout, currentDelay);
        return false;
      }
    };

    completeCheckout();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 text-center">
        {status === 'processing' && (
          <>
            <div className="mb-6">
              <Loader2 className="w-16 h-16 mx-auto text-blue-600 dark:text-blue-400 animate-spin" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              Processing Your Order
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Please wait while we confirm your payment and prepare your order details...
            </p>
          </>
        )}

        {status === 'found' && (
          <>
            <div className="mb-6">
              <CheckCircle2 className="w-16 h-16 mx-auto text-green-600 dark:text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              Order Confirmed!
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Redirecting you to your order tracker...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
                <span className="text-3xl">!</span>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              Order Processing Delayed
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {errorMessage}
            </p>
            <a
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Return to Home
            </a>
          </>
        )}
      </div>
    </div>
  );
}
