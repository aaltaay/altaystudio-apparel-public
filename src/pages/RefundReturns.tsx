import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Mail, Phone, AlertTriangle, CheckCircle2, XCircle, Ruler, Palette, Package, CreditCard, Scale, MapPin } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';
import { PHONE_DISPLAY, PHONE_SMS } from '../lib/constants';

export function RefundReturns() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Refund & Returns', 'refund_policy');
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
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Refund & Return Policy</h1>
        </div>

        <div className="max-w-none space-y-8">
          <section className="bg-slate-50 dark:bg-slate-800 border-l-4 border-slate-400 dark:border-slate-500 rounded-r-xl p-6">
            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              Altay Studio creates made-to-order custom apparel. Each item is printed specifically for your order and enters production only after artwork approval.
            </p>
            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed mt-3">
              <strong className="text-slate-900 dark:text-white">By placing an order with Altay Studio, you agree to the terms outlined below.</strong>
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Quality Guarantee
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              If your item arrives defective, misprinted, or damaged, we'll make it right.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              You must contact us within <strong className="text-slate-900 dark:text-white">14 days of delivery</strong> with your order number and clear photos of the issue. Once verified, we will reprint the item at no cost or issue a refund if a replacement is not possible.
            </p>
          </section>

          <section className="bg-emerald-50 dark:bg-emerald-900/20 border-2 border-emerald-200 dark:border-emerald-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100 mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              100% Refund Before Production (No Questions Asked)
            </h2>
            <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed mb-3">
              Before production begins, customers may request a 100% refund with no questions asked.
            </p>
            <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed font-semibold">
              Production begins only after artwork approval.
            </p>
          </section>

          <section className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-200 dark:border-amber-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-amber-900 dark:text-amber-100 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-7 h-7 text-amber-600 dark:text-amber-400" />
              Artwork Approval & Production Authorization
            </h2>
            <p className="text-amber-800 dark:text-amber-200 leading-relaxed mb-4">
              Before printing, customers receive an artwork preview for review.
            </p>
            <p className="text-amber-900 dark:text-amber-100 leading-relaxed mb-4 font-semibold">
              Once artwork is approved, the approval serves as explicit authorization to begin production.
            </p>
            <div className="bg-amber-100 dark:bg-amber-900/40 rounded-lg p-4 space-y-2">
              <p className="text-amber-900 dark:text-amber-100 font-semibold">After artwork approval:</p>
              <ul className="list-disc list-inside space-y-1 text-amber-800 dark:text-amber-200">
                <li>Production begins</li>
                <li>Orders become final</li>
                <li>Cancellations are no longer possible</li>
              </ul>
            </div>
            <p className="text-amber-800 dark:text-amber-200 leading-relaxed mt-4">
              By approving artwork, customers confirm that spelling, placement, sizing, and design details are correct.
            </p>
            <p className="text-amber-900 dark:text-amber-100 leading-relaxed mt-3 font-semibold">
              Artwork approval constitutes customer consent to produce a custom product under this policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-7 h-7 text-green-600 dark:text-green-400" />
              What IS Considered a Defect
            </h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <span>Incorrect print placement compared to approved artwork</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <span>Major print flaws present on arrival</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <span>Wrong garment or size sent</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <span>Damage during shipping</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <XCircle className="w-7 h-7 text-red-600 dark:text-red-400" />
              What is NOT Considered a Defect
            </h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <span>Incorrect size selection by the customer</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <span>Color variations due to screen calibration, lighting, or fabric texture</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <span>Minor alignment variations (±0.5")</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <span>Errors in customer-submitted artwork</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <span>Buyer's remorse or changes requested after approval</span>
              </li>
            </ul>
          </section>

          <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-4 flex items-center gap-2">
              <Ruler className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Sizing Responsibility
            </h2>
            <p className="text-blue-800 dark:text-blue-200 leading-relaxed mb-3">
              Size charts are provided for every garment. Customers are responsible for selecting the correct size.
            </p>
            <p className="text-blue-900 dark:text-blue-100 leading-relaxed font-semibold">
              Returns or refunds are not available for sizing issues once production begins.
            </p>
          </section>

          <section className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-purple-900 dark:text-purple-100 mb-4 flex items-center gap-2">
              <Palette className="w-7 h-7 text-purple-600 dark:text-purple-400" />
              Color Disclaimer
            </h2>
            <p className="text-purple-800 dark:text-purple-200 leading-relaxed">
              Colors may vary slightly between digital previews and the final printed product due to monitor calibration, lighting, and fabric characteristics. This is normal and not considered a defect.
            </p>
          </section>

          <section className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Mail className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              How to Request a Replacement or Refund
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Email <a href="mailto:hello@example.com" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold">hello@example.com</a> and include:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-slate-700 dark:text-slate-300 ml-4">
              <li className="leading-relaxed">Order number</li>
              <li className="leading-relaxed">Clear photos of the issue</li>
              <li className="leading-relaxed">A brief description</li>
            </ol>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed mt-4 text-sm">
              Requests without sufficient photo documentation may be delayed or denied.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mt-3 font-semibold">
              All requests are reviewed within 24 hours.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <CreditCard className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              Refunds & Replacements
            </h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Replacements are our default resolution</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Refunds are issued only when a replacement is not possible</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>Approved refunds are processed within 5–10 business days to the original payment method</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Package className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              Shipping & Delivery Responsibility
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Altay Studio is not responsible for:
            </p>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
                <span>Incorrect delivery addresses provided at checkout</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
                <XCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
                <span>Packages marked as delivered by the carrier but lost or stolen afterward</span>
              </li>
            </ul>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mt-4">
              We will assist with carrier claims when possible.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="w-7 h-7 text-orange-600 dark:text-orange-400" />
              Chargebacks & Dispute Resolution
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
              Customers agree to contact Altay Studio directly before filing a chargeback or payment dispute.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Unauthorized chargebacks may delay resolution and may result in restriction of future purchases.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Scale className="w-7 h-7 text-slate-600 dark:text-slate-400" />
              Limitation of Liability
            </h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Altay Studio's liability is limited to the amount paid for the original order. We are not responsible for indirect, incidental, or consequential damages.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Governing Law</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              This policy is governed by and interpreted under the laws of the State of North Carolina.
            </p>
          </section>

          <section className="border-t-2 border-slate-200 dark:border-slate-700 pt-8 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Mail className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Contact Information
            </h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Email:</p>
                  <a href="mailto:hello@example.com" className="text-lg text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                    hello@example.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone:</p>
                  <a href={PHONE_SMS} className="text-lg text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                    {PHONE_DISPLAY}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <MapPin className="w-6 h-6 text-slate-600 dark:text-slate-400 flex-shrink-0 mt-1" />
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white mb-1">Altay Studio</p>
                  <p className="text-slate-600 dark:text-slate-400">Made to order with care in Demo City, ST.</p>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">© 2025 Altay Studio. All rights reserved.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
