import { useState, useEffect, useCallback, useRef } from 'react';
import { X, Loader2, Check, Mail, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { trackPromoPopupSubmit } from '../lib/analytics';

const PROMO_DISMISSED_KEY = 'altay_studio_promo_dismissed';
const PROMO_STORAGE_KEY = 'altay_studio_promo';
const CAMPAIGN_CONFIG_KEY = 'altay_studio_campaign_config';
const CONFIG_CACHE_DURATION = 5 * 60 * 1000;

interface CampaignConfig {
  discount: {
    percentage: number;
    expirationDays: number;
  };
  timing: {
    delaySeconds: number;
    showOnExitIntent: boolean;
    dismissCooldownDays: number;
  };
  content: {
    headline: string;
    subheadline: string;
    inputPlaceholder: string;
    buttonText: string;
    successMessage: string;
    disclaimer: string;
  };
  appearance: {
    primaryColor: string;
    secondaryColor: string;
    gradientDirection: string;
    fontFamily: string;
    headlineSize: string;
    discountSize: string;
    borderRadius: string;
    showSparkles: boolean;
    showGiftIcon: boolean;
  };
}

const DEFAULT_CONFIG: CampaignConfig = {
  discount: { percentage: 20, expirationDays: 7 },
  timing: { delaySeconds: 5, showOnExitIntent: true, dismissCooldownDays: 7 },
  content: {
    headline: 'Exclusive Offer',
    subheadline: 'Your first item as low as',
    inputPlaceholder: 'Enter your email',
    buttonText: 'Send Offer',
    successMessage: 'Your {discount}% discount has been applied to checkout!',
    disclaimer: 'By subscribing, you agree to receive marketing emails. Unsubscribe anytime.',
  },
  appearance: {
    primaryColor: '#18181b',
    secondaryColor: '#27272a',
    gradientDirection: 'to bottom right',
    fontFamily: 'inherit',
    headlineSize: '2xl',
    discountSize: '5xl',
    borderRadius: '2xl',
    showSparkles: false,
    showGiftIcon: false,
  },
};

const RADIUS_CLASSES: Record<string, string> = {
  'lg': 'rounded-lg',
  'xl': 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
};

export function PromoPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [config, setConfig] = useState<CampaignConfig>(DEFAULT_CONFIG);
  const [isEnabled, setIsEnabled] = useState(true);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [isDebugMode, setIsDebugMode] = useState(false);
  const { appliedCoupon, applyPromoCoupon } = useCart();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug_popup') === 'true') {
      setIsDebugMode(true);
      setIsEnabled(true);
      setIsVisible(true);
    }
  }, []);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const cached = localStorage.getItem(CAMPAIGN_CONFIG_KEY);
        if (cached) {
          const { config: cachedConfig, timestamp, enabled } = JSON.parse(cached);
          if (Date.now() - timestamp < CONFIG_CACHE_DURATION) {
            setConfig(cachedConfig);
            setIsEnabled(enabled);
            setConfigLoaded(true);
            return;
          }
        }

        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const response = await fetch(`${supabaseUrl}/functions/v1/campaign-config?type=email_popup`);
        const data = await response.json();

        if (data.success && data.enabled && data.config) {
          setConfig(data.config);
          setIsEnabled(true);
          localStorage.setItem(CAMPAIGN_CONFIG_KEY, JSON.stringify({
            config: data.config,
            enabled: true,
            timestamp: Date.now(),
          }));
        } else {
          setIsEnabled(data.enabled ?? false);
          localStorage.setItem(CAMPAIGN_CONFIG_KEY, JSON.stringify({
            config: DEFAULT_CONFIG,
            enabled: data.enabled ?? false,
            timestamp: Date.now(),
          }));
        }
      } catch {
        // Use default config on error
      } finally {
        setConfigLoaded(true);
      }
    };

    loadConfig();
  }, []);

  const shouldShowPopup = useCallback(() => {
    if (!isEnabled || !configLoaded) return false;
    if (appliedCoupon) return false;

    try {
      if (config.timing.dismissCooldownDays > 0) {
        const dismissed = localStorage.getItem(PROMO_DISMISSED_KEY);
        if (dismissed) {
          const dismissedTime = parseInt(dismissed, 10);
          const daysSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60 * 24);
          if (daysSinceDismissed < config.timing.dismissCooldownDays) return false;
        }
      }

      const promo = localStorage.getItem(PROMO_STORAGE_KEY);
      if (promo) {
        const parsed = JSON.parse(promo);
        if (parsed.expiresAt && new Date(parsed.expiresAt) > new Date()) {
          return false;
        }
      }
    } catch {
      // ignore
    }

    return true;
  }, [appliedCoupon, isEnabled, configLoaded, config.timing.dismissCooldownDays]);

  useEffect(() => {
    if (!shouldShowPopup()) return;

    timerRef.current = setTimeout(() => {
      setIsVisible(true);
    }, config.timing.delaySeconds * 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [config.timing.delaySeconds, shouldShowPopup]);

  useEffect(() => {
    if (!shouldShowPopup() || isVisible || !config.timing.showOnExitIntent) return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        setIsVisible(true);
      }
    };

    document.addEventListener('mouseleave', handleMouseLeave);
    return () => document.removeEventListener('mouseleave', handleMouseLeave);
  }, [shouldShowPopup, isVisible, config.timing.showOnExitIntent]);

  const handleClose = () => {
    setIsVisible(false);
    if (!isDebugMode) {
      localStorage.setItem(PROMO_DISMISSED_KEY, Date.now().toString());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);

    const result = await applyPromoCoupon(email.trim(), 'popup');

    setIsLoading(false);

    if (result.success) {
      trackPromoPopupSubmit(config.discount.percentage);
      setShowSuccess(true);
      if (result.isExisting) {
        setSuccessMessage('Your coupon has already been applied to checkout.');
      } else {
        setSuccessMessage(renderContent(config.content.successMessage));
      }
      setTimeout(() => {
        setIsVisible(false);
      }, 3000);
    } else {
      setError(result.message);
    }
  };

  const renderContent = (text: string) => {
    return text.replace(/{discount}/g, config.discount.percentage.toString());
  };

  if (!isVisible || !isEnabled) return null;

  const { appearance, content, discount } = config;
  const radiusClass = RADIUS_CLASSES[appearance.borderRadius] || 'rounded-2xl';

  return (
    <>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[92vw] md:max-w-[800px] z-[60] animate-scale-in px-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-title"
        style={{ fontFamily: appearance.fontFamily }}
      >
        <div className={`bg-white dark:bg-zinc-900 ${radiusClass} shadow-[0_25px_50px_-12px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col md:flex-row`}>
          <div className="relative flex-1 p-6 sm:p-8 md:p-10 flex flex-col justify-center">
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 md:hidden p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
              aria-label="Close popup"
            >
              <X className="w-5 h-5" />
            </button>

            {showSuccess ? (
              <div className="text-center py-6">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 bg-emerald-50 dark:bg-emerald-900/20 ring-4 ring-emerald-100 dark:ring-emerald-900/30">
                  <Check className="w-10 h-10 text-emerald-500" />
                </div>
                <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  {successMessage}
                </h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No code needed - it's automatically applied.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <span className="inline-block px-3 py-1 text-xs font-medium tracking-wide uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-full mb-4">
                    {content.headline}
                  </span>
                  <h2 id="promo-title" className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-400 font-medium mb-2">
                    {content.subheadline}
                  </h2>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl sm:text-6xl font-bold text-zinc-900 dark:text-white tracking-tight">$11</span>
                    <span className="text-2xl sm:text-3xl text-zinc-400 dark:text-zinc-500 font-medium">!!</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail className="w-5 h-5 text-zinc-400" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={content.inputPlaceholder}
                      className="w-full pl-12 pr-4 py-3.5 border-2 border-zinc-200 dark:border-zinc-700 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:ring-0 focus:border-zinc-900 dark:focus:border-zinc-400 transition-colors text-base"
                      required
                      autoFocus
                    />
                    {error && (
                      <p className="mt-2 text-sm text-red-500">{error}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !email.trim()}
                    className="group w-full py-3.5 px-6 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-semibold rounded-xl transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-100 hover:shadow-lg active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Applying...</span>
                      </>
                    ) : (
                      <>
                        <span>{renderContent(content.buttonText)}</span>
                        <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </form>

                <button
                  onClick={handleClose}
                  className="mt-4 w-full text-center text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors font-medium"
                >
                  Maybe Later
                </button>

                <p className="mt-5 text-xs text-center text-zinc-400 dark:text-zinc-500 leading-relaxed">
                  {content.disclaimer}
                </p>
              </>
            )}
          </div>

          <div className="hidden md:block relative w-[42%] min-h-[420px] bg-zinc-100 dark:bg-zinc-800">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 z-10 p-2 bg-white/90 dark:bg-zinc-900/90 hover:bg-white dark:hover:bg-zinc-800 rounded-full transition-all text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 shadow-lg hover:shadow-xl"
              aria-label="Close popup"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src="/popup-image.png"
              alt="Custom apparel preview"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </>
  );
}
