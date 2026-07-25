import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, CheckCircle2, Layers, Settings, Printer, Shirt as ShirtIcon, ClipboardCheck, Shield, ArrowRight } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';

export function CustomerConfidence() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Customer Confidence', 'customer_confidence');
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 py-16 px-4 transition-colors">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Customer Confidence</h1>
        </div>

        <div className="max-w-none space-y-8">
          <section className="bg-slate-50 dark:bg-slate-800 border-l-4 border-slate-400 dark:border-slate-500 rounded-r-xl p-6">
            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              Altay Studio is built to make custom apparel feel predictable, straightforward, and dependable. From garment selection to printing and fulfillment, every step of our process is designed to reduce uncertainty and deliver consistent results.
            </p>
            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed mt-3">
              This page explains how we think about quality and production. For specific terms, eligibility, and conditions, please refer to our{' '}
              <button
                onClick={() => navigate('/returns')}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold underline"
              >
                Refund & Return Policy
              </button>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Layers className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Built for Real Use
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Our apparel is made to be worn, washed, and used — not just printed and forgotten.
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Durable prints designed for repeated wear</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Clean edges and consistent coverage</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Comfortable garments that hold their shape</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Results that match the approved design</span>
              </li>
            </ul>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4 text-sm italic">
              We focus on outcomes customers actually care about.
            </p>
          </section>

          <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-4 flex items-center gap-2">
              <Settings className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Consistency Comes First
            </h2>
            <p className="text-blue-800 dark:text-blue-200 leading-relaxed mb-4">
              Custom products work best when the process is controlled and repeatable.
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-blue-800 dark:text-blue-200">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Standardized production methods</span>
              </li>
              <li className="flex items-start gap-3 text-blue-800 dark:text-blue-200">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Clear checkpoints before printing begins</span>
              </li>
              <li className="flex items-start gap-3 text-blue-800 dark:text-blue-200">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>The same quality standards applied to every order</span>
              </li>
            </ul>
            <p className="text-blue-900 dark:text-blue-100 leading-relaxed mt-4 font-semibold">
              This approach helps eliminate surprises and ensures reliable results.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Printer className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              Our Printing Technology
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              We use professional-grade Direct-to-Film (DTF) printing as part of our production process because it delivers consistent results across different fabrics and garment types.
            </p>
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
              <p className="text-slate-900 dark:text-white font-semibold mb-3">DTF supports:</p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>Reliable prints on light and dark materials</span>
                </li>
                <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>Accurate reproduction of approved artwork</span>
                </li>
                <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>Strong adhesion suitable for regular wear</span>
                </li>
              </ul>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4 text-sm italic">
              Technology is chosen for performance — not trends.
            </p>
          </section>

          <section className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100 mb-4 flex items-center gap-2">
              <ShirtIcon className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              Garments We Stand Behind
            </h2>
            <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed mb-4">
              We don't offer every blank available. Each garment option is selected because it performs well and works reliably with our printing process.
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Curated styles for uniforms, merch, and events</span>
              </li>
              <li className="flex items-start gap-3 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Fabric weights chosen for comfort and durability</span>
              </li>
              <li className="flex items-start gap-3 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Garments tested for print compatibility</span>
              </li>
            </ul>
            <p className="text-emerald-900 dark:text-emerald-100 leading-relaxed mt-4 font-semibold">
              If a garment doesn't meet our standards, it isn't offered.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <ClipboardCheck className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              Clear Expectations
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Confidence comes from knowing what happens next.
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Artwork is reviewed before production</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Customers approve designs prior to printing</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Orders are produced based on approved specifications</span>
              </li>
            </ul>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4 text-sm italic">
              This ensures alignment before anything is made.
            </p>
          </section>

          <section className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Shield className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Designed to Reduce Risk
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Altay Studio is structured to minimize uncertainty when ordering custom apparel. We emphasize clarity, communication, and consistency throughout the process.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              For full details regarding refunds, replacements, and eligibility, please review our{' '}
              <button
                onClick={() => navigate('/returns')}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold underline"
              >
                Refund & Return Policy
              </button>, which governs all orders.
            </p>
          </section>

          <section className="border-t-2 border-slate-200 dark:border-slate-700 pt-8 bg-gradient-to-br from-blue-50 to-slate-50 dark:from-blue-900/20 dark:to-slate-800/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Order With Confidence</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-6">
              Custom apparel doesn't need to be complicated. We've built Altay Studio to be clear, dependable, and easy to work with — so you can move forward with confidence.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6 text-sm">
              Start customizing when you're ready.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
              >
                Start Customizing
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigate('/returns')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-transparent border-2 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ShieldCheck className="w-5 h-5" />
                View Refund & Return Policy
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
