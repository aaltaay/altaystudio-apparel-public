import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, CreditCard, Shield, CheckCircle } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';
import { PHONE_DISPLAY, PHONE_SMS } from '../lib/constants';

export function SecurePayment() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Secure Payment', 'secure_payment');
  }, []);
  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 py-16 px-4 transition-colors">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 mb-8">
          <Lock className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Secure Payment Policy</h1>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-6">
            <p className="text-lg text-slate-800 dark:text-slate-200 leading-relaxed">
              We use <strong className="text-slate-900 dark:text-white">Stripe Checkout</strong>, a globally trusted payment processor that encrypts
              and protects every transaction. Your payment information never touches our servers.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">What Makes Your Payment Secure</h2>
            <div className="grid gap-6">
              <div className="flex items-start gap-4 p-5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2">Bank-Level Encryption</h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    All payment data is encrypted using 256-bit SSL technology - the same security
                    standard used by major financial institutions.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center flex-shrink-0">
                  <CreditCard className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2">PCI DSS Compliant</h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    Stripe is certified as a PCI Service Provider Level 1, the most stringent level
                    of certification in the payments industry.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="w-12 h-12 rounded-full bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2">Zero Data Storage</h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    Your card details never pass through or are stored on our servers. Stripe handles
                    all sensitive payment information securely.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Payment Methods We Accept</h2>
            <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
              <ul className="space-y-3 text-slate-800 dark:text-slate-200">
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <span><strong className="text-slate-900 dark:text-white">Apple Pay</strong> - Quick, secure checkout with Face ID or Touch ID</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <span><strong className="text-slate-900 dark:text-white">Google Pay</strong> - Fast, convenient mobile payments</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <span><strong className="text-slate-900 dark:text-white">Credit & Debit Cards</strong> - Visa, Mastercard, American Express, Discover</span>
                </li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Website Security</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Our entire website is protected with <strong className="text-slate-900 dark:text-white">SSL encryption</strong>. Look for the padlock icon
              in your browser's address bar - this means all communications between you and our site are secure.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              All order confirmations and receipts are sent from verified <strong className="text-slate-900 dark:text-white">Altay Studio domains</strong>,
              so you can trust that communications from us are legitimate.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Privacy Promise</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              We will <strong className="text-slate-900 dark:text-white">never</strong> sell, rent, or share your personal information or payment data
              with third parties for marketing purposes. Your information is used solely to process your order
              and provide customer support.
            </p>
          </section>

          <section className="bg-slate-900 dark:bg-slate-800 text-white rounded-xl p-8">
            <div className="flex items-start gap-4">
              <Lock className="w-10 h-10 flex-shrink-0" />
              <div>
                <h3 className="text-xl font-bold mb-3">Questions About Payment Security?</h3>
                <p className="text-slate-300 leading-relaxed mb-4">
                  We're here to help with any billing or security concerns.
                </p>
                <div className="space-y-2">
                  <p>
                    <strong>Email:</strong> <a href="mailto:hello@example.com" className="text-blue-400 hover:text-blue-300">hello@example.com</a>
                  </p>
                  <p>
                    <strong>Phone:</strong> <a href={PHONE_SMS} className="text-blue-400 hover:text-blue-300">{PHONE_DISPLAY}</a>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="text-center py-8">
            <div className="inline-flex items-center gap-3 text-slate-600 dark:text-slate-400">
              <Shield className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <span className="text-sm">
                Secured by <strong className="text-slate-900 dark:text-white">Stripe</strong> - Trusted by millions worldwide
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
