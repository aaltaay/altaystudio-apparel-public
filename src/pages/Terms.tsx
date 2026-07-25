import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';

export function Terms() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Terms of Service', 'terms');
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
          <FileText className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Terms of Service</h1>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <p className="text-lg text-slate-800 dark:text-slate-200 leading-relaxed">
              Welcome to Altay Studio. By using our website and services, you agree to these terms.
              Please read them carefully before placing an order.
            </p>
          </section>

          <section>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Last updated: January 1, 2025
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">1. Services</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Altay Studio provides custom apparel printing services including t-shirts, hoodies, long sleeves,
              and other garments. All products are made to order based on customer specifications and artwork.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">2. Orders & Pricing</h2>
            <div className="space-y-3 text-slate-700 dark:text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Custom Products:</strong> All orders are custom-made to your specifications.
                Once production begins, orders cannot be canceled or modified.
              </p>
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Pricing:</strong> Prices are displayed in USD and include the garment
                and printing. Shipping is calculated separately at checkout.
              </p>
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Payment:</strong> Full payment is required at checkout. We accept
                major credit cards, Apple Pay, and Google Pay through Stripe.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">3. Artwork Guidelines</h2>
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-1" />
                <div className="text-slate-700 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white mb-2">You confirm that:</p>
                  <ul className="list-disc list-inside space-y-2">
                    <li>You own or have rights to use all artwork submitted</li>
                    <li>Artwork does not infringe on any copyrights or trademarks</li>
                    <li>Content is not illegal, offensive, or harmful</li>
                    <li>Files meet our quality requirements for printing</li>
                  </ul>
                </div>
              </div>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mt-4">
              We reserve the right to refuse orders with artwork that violates intellectual property rights,
              contains hate speech, or is otherwise inappropriate.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">4. Design Review & Approval</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
              Orders with printed designs include a design review process:
            </p>
            <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300">
              <li>We review all artwork before printing for quality assurance</li>
              <li>Mockups are provided for your approval before production</li>
              <li>You are responsible for reviewing and approving the final design</li>
              <li>Production begins only after your approval</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">5. Shipping & Delivery</h2>
            <div className="space-y-3 text-slate-700 dark:text-slate-300">
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Production Time:</strong> Typical production takes 3-5 business days
                after design approval. Rush orders may be available upon request.
              </p>
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Shipping:</strong> Standard shipping times vary based on location.
                We are not responsible for carrier delays once the package is shipped.
              </p>
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Local Pickup:</strong> Free pickup is available in Demo City, ST
                for orders meeting the minimum requirements.
              </p>
            </div>
          </section>

          <section className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">6. Returns & Refunds</h3>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  Due to the custom nature of our products, we cannot accept returns for size, color, or design
                  preference. However, we will reprint or refund orders that arrive defective, misprinted, or damaged.
                  See our <button onClick={() => navigate('/returns')} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">Refund & Return Policy</button> for details.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">7. Limitation of Liability</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Altay Studio's liability is limited to the purchase price of the products ordered. We are not
              liable for indirect, incidental, or consequential damages arising from your use of our services.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">8. Intellectual Property</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              You retain ownership of artwork you submit. You grant us a limited license to use your artwork
              solely for fulfilling your order. The Altay Studio name, logo, and website content are our
              intellectual property.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">9. Modifications</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              We may update these terms from time to time. Continued use of our services after changes
              constitutes acceptance of the updated terms.
            </p>
          </section>

          <section className="bg-emerald-50 dark:bg-emerald-900/30 border-2 border-emerald-200 dark:border-emerald-800 rounded-xl p-8 text-center">
            <FileText className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              Questions?
            </h3>
            <p className="text-lg text-slate-700 dark:text-slate-300">
              Contact us at{' '}
              <a href="mailto:hello@example.com" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                hello@example.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
