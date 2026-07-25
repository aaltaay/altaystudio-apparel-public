import { Link } from 'react-router-dom';
import { Phone, Instagram, MessageCircle, Mail, MapPin, ShieldCheck, Ruler, Users, Truck } from 'lucide-react';
import { DarkModeToggle } from './DarkModeToggle';
import { useEffect } from 'react';
import { PHONE_DISPLAY, PHONE_SMS, PHONE_WHATSAPP } from '../lib/constants';

export function Footer() {
  useEffect(() => {
    function loadScript(callback: () => void) {
      const head = document.getElementsByTagName("head")[0];
      const script = document.createElement("script");
      script.type = "text/javascript";
      script.src = "https://tracker.metricool.com/resources/be.js";
      script.onload = callback;
      head.appendChild(script);
    }

    loadScript(() => {
      if (typeof (window as any).beTracker !== 'undefined') {
        (window as any).beTracker.t({ hash: "a8db0c356ea785efbc16fb324dc4e531" });
      }
    });
  }, []);

  return (
    <footer className="hidden md:block bg-gradient-to-b from-slate-900 to-slate-950 text-white py-16 px-4 mt-24" role="contentinfo">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          <div>
            <h3 className="text-2xl font-bold mb-4">Altay Studio</h3>
            <p className="text-slate-400 mb-6 leading-relaxed">
              Every shirt is made to order — no mass production, just quality and care.
            </p>
            <div className="flex items-center gap-3 text-slate-400">
              <MapPin className="w-5 h-5 flex-shrink-0" />
              <span>Demo City, ST</span>
            </div>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-4">Customer Confidence</h4>
            <ul className="space-y-3">
              <li>
                <Link
                  to="/size-guide"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <Ruler className="w-4 h-4 text-slate-400 group-hover:text-slate-300" />
                  Size Guide
                </Link>
              </li>
              <li>
                <Link
                  to="/customer-confidence"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <ShieldCheck className="w-4 h-4 text-blue-500 group-hover:text-blue-400" />
                  Customer Confidence
                </Link>
              </li>
              <li>
                <Link
                  to="/our-customers"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <Users className="w-4 h-4 text-slate-400 group-hover:text-slate-300" />
                  Our Customers
                </Link>
              </li>
              <li>
                <Link
                  to="/returns"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-500 group-hover:text-emerald-400" />
                  Refund & Returns
                </Link>
              </li>
              <li>
                <Link
                  to="/secure-payment"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <ShieldCheck className="w-4 h-4 text-blue-500 group-hover:text-blue-400" />
                  Secure Payment Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  to="/track"
                  className="text-slate-300 hover:text-white transition-colors flex items-center gap-2 group"
                >
                  <Truck className="w-4 h-4 text-emerald-500 group-hover:text-emerald-400 animate-pulse" />
                  Track Your Order
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-bold mb-4">Get in Touch</h4>
            <div className="space-y-4">
              <a
                href="mailto:hello@example.com"
                className="flex items-center gap-3 text-slate-300 hover:text-white transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-800 group-hover:bg-slate-700 flex items-center justify-center transition-colors">
                  <Mail className="w-5 h-5" />
                </div>
                <span>hello@example.com</span>
              </a>

              <a
                href={PHONE_SMS}
                className="flex items-center gap-3 text-slate-300 hover:text-white transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-800 group-hover:bg-slate-700 flex items-center justify-center transition-colors">
                  <Phone className="w-5 h-5" />
                </div>
                <span>{PHONE_DISPLAY}</span>
              </a>

              <div className="flex gap-3 pt-2">
                <a
                  href={PHONE_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-green-600 flex items-center justify-center transition-colors"
                  aria-label="WhatsApp"
                >
                  <MessageCircle className="w-5 h-5" />
                </a>
                <a
                  href="https://instagram.com/example.demo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-pink-600 flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <p className="text-slate-400 text-sm">
            © 2025 Altay Studio. All rights reserved. Made with care in Demo City, ST.
          </p>
          <DarkModeToggle />
        </div>
      </div>
    </footer>
  );
}
