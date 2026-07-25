import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Check, ArrowRight, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { trackLead } from '../lib/analytics';
import { useTheme } from '../context/ThemeContext';

const LEAD_STORAGE_KEY = 'altay_studio_lead';
const COUPON_STORAGE_KEY = 'altay_studio_coupon';

interface LeadData {
  email: string;
  couponCode: string;
  submittedAt: string;
  applicableProducts?: string[] | null;
}

function getUtmParams(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const value = params.get(key);
    if (value) utm[key] = value;
  }
  return utm;
}

function getStoredLead(): LeadData | null {
  try {
    const stored = localStorage.getItem(LEAD_STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    // ignore
  }
  return null;
}

function storeLead(data: LeadData): void {
  try {
    localStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function storeCouponForCart(code: string, applicableProducts?: string[] | null): void {
  try {
    localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify({
      code,
      discountType: 'free',
      discountPercent: 100,
      applicableProducts: applicableProducts || null,
    }));
  } catch {
    // ignore
  }
}

export function LeadCaptureForm() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LeadData | null>(null);
  const [alreadyUsed, setAlreadyUsed] = useState(false);

  useEffect(() => {
    const existing = getStoredLead();
    if (existing) {
      setResult(existing);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setAlreadyUsed(false);

    try {
      const utmParams = getUtmParams();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-lead`,
        {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            email: email.trim(),
            source: 'landing_page',
            ...utmParams,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        trackLead('free_tshirt_landing');
        const leadData: LeadData = {
          email: email.trim(),
          couponCode: data.couponCode,
          submittedAt: new Date().toISOString(),
          applicableProducts: data.applicableProducts || null,
        };
        storeLead(leadData);
        storeCouponForCart(data.couponCode, data.applicableProducts);
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899']
        });
        setResult(leadData);
      } else if (data.alreadyUsed) {
        setAlreadyUsed(true);
        setError(data.message || 'This email has already used a free shirt coupon.');
      } else {
        setError(data.message || 'Something went wrong. Please try again.');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (result) {
    return (
      <div className="w-full text-center py-2">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ${isDark ? 'bg-emerald-900/30 ring-emerald-800/40' : 'bg-emerald-50 ring-emerald-100'}`}>
          <Check className={`w-7 h-7 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
        </div>
        <h3 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          You're all set!
        </h3>
        <p className={`mb-3 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Your free t-shirt coupon code:
        </p>
        <div className={`border border-dashed rounded-xl px-4 py-3 mb-4 ${isDark ? 'bg-slate-900/60 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
          <span className={`text-xl font-mono font-bold tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {result.couponCode}
          </span>
        </div>
        <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Coupon applied to your cart automatically.
        </p>
        <button
          onClick={() => navigate('/order')}
          className="group w-full py-3 px-5 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg hover:shadow-blue-500/25 active:scale-[0.98]"
        >
          <span>Start My Free Order</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className={`w-full px-5 py-4 border rounded-xl backdrop-blur-sm focus:ring-0 transition-colors text-base ${isDark ? 'border-slate-600/80 bg-slate-800/60 text-white placeholder-slate-400 focus:border-blue-500/60' : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-blue-500'}`}
            required
            autoComplete="email"
          />
          {error && (
            <div className="mt-2 flex items-start gap-2">
              {alreadyUsed && <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />}
              <p className={`text-sm ${alreadyUsed ? 'text-amber-400' : 'text-red-400'}`}>{error}</p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading || !email.trim()}
          className="group w-full py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold rounded-xl transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 hover:from-blue-600 hover:to-blue-700 hover:shadow-xl hover:shadow-blue-500/30 active:scale-[0.98] text-lg shadow-lg shadow-blue-600/20"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Claiming...</span>
            </>
          ) : (
            <>
              <span>Claim My Free Shirt</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
