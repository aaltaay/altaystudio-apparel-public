import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Eye, Lock, Database, Video } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';

export function PrivacyPolicy() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Privacy Policy', 'privacy');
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
          <Shield className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none space-y-8">
          <section className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <p className="text-lg text-slate-800 dark:text-slate-200 leading-relaxed">
              At Altay Studio, we take your privacy seriously. This policy explains how we collect,
              use, and protect your personal information when you use our custom apparel printing services.
            </p>
          </section>

          <section>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Last updated: December 19, 2025
            </p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <Database className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Information We Collect</h2>
            </div>
            <div className="space-y-4 text-slate-700 dark:text-slate-300">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Contact Information</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>Name and email address</li>
                  <li>Phone number (optional, for order updates)</li>
                  <li>Shipping address for delivery orders</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Order Information</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>Product selections and customization details</li>
                  <li>Artwork files you upload</li>
                  <li>Order history and preferences</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Technical Information</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>Browser type and device information</li>
                  <li>IP address and general location</li>
                  <li>Site usage data through analytics</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <Eye className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">How We Use Your Information</h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300">
              <li>Process and fulfill your custom apparel orders</li>
              <li>Communicate about order status and design approvals</li>
              <li>Send order confirmations and shipping notifications</li>
              <li>Provide customer support and respond to inquiries</li>
              <li>Improve our services and website experience</li>
              <li>Prevent fraud and ensure secure transactions</li>
            </ul>
          </section>

          <section className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">How We Protect Your Data</h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300">
              <li>All transactions are encrypted using SSL technology</li>
              <li>Payment processing handled by Stripe (PCI DSS compliant)</li>
              <li>We never store credit card numbers on our servers</li>
              <li>Artwork files are securely stored and only used for order fulfillment</li>
              <li>Regular security audits and updates</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Information Sharing</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              We do <strong className="text-slate-900 dark:text-white">not</strong> sell, rent, or trade your personal information to third parties for marketing purposes.
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              We may share information with:
            </p>
            <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300 mt-2">
              <li>Payment processors (Stripe) to complete transactions</li>
              <li>Shipping carriers to deliver your orders</li>
              <li>Analytics providers to improve our services (anonymized data)</li>
              <li>Legal authorities when required by law</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Your Rights</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              You have the right to:
            </p>
            <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300">
              <li>Access the personal information we have about you</li>
              <li>Request correction of inaccurate information</li>
              <li>Request deletion of your data (subject to legal requirements)</li>
              <li>Opt out of marketing communications</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Cookies & Analytics</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              We use cookies and similar technologies to enhance your browsing experience and analyze site traffic.
              You can control cookie settings through your browser preferences.
            </p>
          </section>

          <section className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Video className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Session Recording & Behavior Analytics</h2>
            </div>
            <div className="space-y-4 text-slate-700 dark:text-slate-300">
              <p className="leading-relaxed">
                We use Microsoft Clarity to understand how visitors interact with our website. This service may record:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Mouse movements, clicks, and scrolling behavior</li>
                <li>Pages visited and time spent on each page</li>
                <li>Form interactions (content is masked)</li>
                <li>Device and browser information</li>
              </ul>
              <p className="leading-relaxed">
                <strong className="text-slate-900 dark:text-white">What is automatically protected:</strong> Sensitive information such as passwords, payment details, and personal form entries are automatically masked and never recorded. We use this data solely to improve website usability and identify areas of frustration.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                For more information about how Microsoft handles this data, visit the{' '}
                <a
                  href="https://privacy.microsoft.com/en-us/privacystatement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline"
                >
                  Microsoft Privacy Statement
                </a>.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Artwork Files</h2>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              Artwork you upload remains your property. We only use it to fulfill your order and may retain
              copies for quality assurance purposes. We do not share or use your designs for any other purpose
              without explicit permission.
            </p>
          </section>

          <section className="bg-emerald-50 dark:bg-emerald-900/30 border-2 border-emerald-200 dark:border-emerald-800 rounded-xl p-8 text-center">
            <Shield className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              Your Privacy Matters
            </h3>
            <p className="text-lg text-slate-700 dark:text-slate-300">
              Questions or concerns? Contact us at{' '}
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
