import { useState, useEffect } from 'react';
import { Check, Loader2, Phone, Shield, Clock, Users, User } from 'lucide-react';
import { trackPageView, trackLead } from '../../lib/analytics';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

function getUtmParams(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get('utm_source') || '',
    utm_medium: params.get('utm_medium') || '',
    utm_campaign: params.get('utm_campaign') || '',
  };
}

export default function CityOfOaksClassic() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    trackPageView('/city-of-oaks-classic', 'City of Oaks Classic - Campaign');
  }, []);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    setError('');
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneInput(e.target.value);
    setPhone(formatted);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const phoneDigits = phone.replace(/\D/g, '');

    if (!trimmedName) {
      setError('Please enter your name');
      return;
    }

    if (!phoneDigits) {
      setError('Please enter your phone number');
      return;
    }

    if (phoneDigits.length < 10) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const utmParams = getUtmParams();
      const response = await fetch(`${SUPABASE_URL}/functions/v1/submit-campaign-lead`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          phone: phoneDigits,
          email: null,
          source: 'city_of_oaks',
          ...utmParams,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      trackLead('city_of_oaks_classic');
      setIsSuccess(true);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasValidName = name.trim().length > 0;
  const hasValidPhone = phone.replace(/\D/g, '').length >= 10;
  const isFormValid = hasValidName && hasValidPhone;

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            You're In!
          </h2>
          <p className="text-slate-600 text-lg">
            We'll text you shortly to get your team's needs addressed!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,900;1,900&family=Permanent+Marker&family=Roboto:wght@400;700&display=swap');

        .font-headline { font-family: 'Montserrat', sans-serif; font-style: italic; font-weight: 900; }
        .font-marker { font-family: 'Permanent Marker', cursive; }
        .font-body { font-family: 'Roboto', sans-serif; }

        .text-shadow-heavy {
          text-shadow: 2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000, 0px 4px 10px rgba(0,0,0,1);
        }

        .text-shadow-medium {
          text-shadow: 1px 1px 0px #000, -1px -1px 0px #000, 1px -1px 0px #000, -1px 1px 0px #000, 0px 2px 8px rgba(0,0,0,0.9);
        }

        .brush-splash {
          position: relative;
          z-index: 1;
        }
        .brush-splash::before {
          content: '';
          position: absolute;
          top: 10%; left: -5%; right: -5%; bottom: 10%;
          background: #E3000F;
          transform: skewX(-12deg);
          z-index: -1;
          box-shadow: 3px 3px 15px rgba(0,0,0,0.6);
        }

        .cta-banner {
          background: linear-gradient(to bottom, #1e3a5f 0%, #0a1a2f 100%);
          border-top: 1px solid #4a6fa5;
          box-shadow: 0 10px 40px rgba(0,0,0,0.8);
        }
      `}</style>

      <section
        className="min-h-screen flex flex-col items-center pt-8 md:pt-12 px-4 text-center relative"
        style={{
          background: `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.7)), url('/background1.png')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          backgroundAttachment: 'scroll',
        }}
      >
        <div className="brush-splash mb-4 md:mb-6 px-4 md:px-8 py-2">
          <h2 className="font-headline text-lg md:text-2xl lg:text-3xl text-shadow-heavy uppercase">
            Is your youth soccer team playing in the
          </h2>
        </div>

        <h1 className="font-headline text-4xl sm:text-5xl md:text-7xl lg:text-8xl text-shadow-heavy leading-none mb-2 md:mb-4"
            style={{ color: '#FDB927' }}>
          CITY OF OAKS CLASSIC
        </h1>

        <div className="relative inline-block mb-6 md:mb-10">
          <h2 className="font-marker text-3xl sm:text-4xl md:text-6xl lg:text-7xl text-shadow-heavy transform -rotate-2"
              style={{ color: '#E3000F' }}>
            NEXT MONTH?
          </h2>
        </div>

        <div className="w-full max-w-3xl text-left bg-black/40 backdrop-blur-sm p-4 md:p-6 rounded-xl border border-white/10 shadow-2xl mb-8 md:mb-12">
          <div className="space-y-4 md:space-y-6 text-base md:text-xl lg:text-2xl font-bold text-shadow-medium font-body">
            <p>
              <span style={{ color: '#FDB927' }}>You have your official game kits sorted.</span> But what is your team wearing to travel, warm up, and lounge between games?
            </p>
            <p>
              Don't show up looking disjointed. We provide{' '}
              <span className="italic underline" style={{ color: '#FDB927' }}>
                Premium "Tournament Travel Packs"
              </span>{' '}
              — matching moisture-wicking tees for the players and sideline bragwear for the parents.
            </p>
          </div>

          <ul className="mt-6 md:mt-8 space-y-3 md:space-y-4 text-lg md:text-xl lg:text-2xl font-black italic font-body">
            <li className="flex items-start gap-3">
              <span className="text-2xl md:text-3xl flex-shrink-0" style={{ color: '#E3000F' }}>&#10004;</span>
              <span className="text-shadow-medium">
                We <span className="italic" style={{ color: '#FDB927' }}>handle everything</span> and deliver in{' '}
                <span style={{ color: '#FDB927' }}>EXACTLY 48 HOURS</span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-2xl md:text-3xl flex-shrink-0" style={{ color: '#E3000F' }}>&#10004;</span>
              <span className="text-shadow-medium">Premium Black, White & Navy Gear</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-2xl md:text-3xl flex-shrink-0" style={{ color: '#E3000F' }}>&#10004;</span>
              <span className="text-shadow-medium">One Link — Parents Order Their Own Sizes</span>
            </li>
          </ul>
        </div>

        <div className="w-full max-w-4xl mb-16 md:mb-20 relative">
          <p className="text-xl md:text-3xl lg:text-4xl font-black italic text-shadow-heavy mb-3 md:mb-4 font-headline">
            We only have{' '}
            <span className="italic underline" style={{ color: '#FDB927' }}>
              5 team production slots
            </span>{' '}
            open this week.
          </p>
          <p className="text-base md:text-xl lg:text-2xl font-bold text-shadow-medium mb-4 md:mb-6 font-body">
            Claim your slot today and get the{' '}
            <span style={{ color: '#FDB927' }}>Manager & Coach VIP Kit</span>{' '}
            (Premium Tote Bag, Coach Polo, and Cap) absolutely{' '}
            <span className="uppercase" style={{ color: '#E3000F' }}>FREE</span>{' '}
            with your team's order.
          </p>

          <div className="hidden lg:block absolute -left-16 xl:-left-24 bottom-4 pointer-events-none">
            <svg width="120" height="120" viewBox="0 0 100 100" className="drop-shadow-lg">
              <path d="M90 10 Q 10 10 15 80" stroke="#FDB927" strokeWidth="5" fill="none" strokeLinecap="round"/>
              <path d="M5 65 L 15 85 L 30 70" stroke="#FDB927" strokeWidth="5" fill="none" strokeLinecap="round"/>
            </svg>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="cta-banner p-4 md:p-6 rounded-xl flex flex-col md:flex-row items-center gap-4 md:gap-6 border-2 border-white/20">
              <div className="flex flex-col md:flex-row gap-3 md:gap-4 w-full md:flex-1">
                <div className="relative w-full md:w-1/2">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 md:w-6 md:h-6 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={handleNameChange}
                    placeholder="Your Name"
                    className="w-full pl-12 md:pl-14 pr-4 py-4 md:py-5 rounded-lg bg-white text-black font-bold text-lg md:text-xl outline-none border-4 border-transparent focus:border-yellow-500 transition-all placeholder:text-slate-400"
                  />
                </div>
                <div className="relative w-full md:w-1/2">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 md:w-6 md:h-6 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="Phone#"
                    className="w-full pl-12 md:pl-14 pr-4 py-4 md:py-5 rounded-lg bg-white text-black font-bold text-lg md:text-xl outline-none border-4 border-transparent focus:border-yellow-500 transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !isFormValid}
                className="w-full md:w-auto text-center group disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105"
              >
                <div className="flex flex-col items-center md:items-start">
                  <div className="flex items-baseline gap-2 flex-wrap justify-center md:justify-start">
                    <span
                      className="text-2xl md:text-4xl lg:text-5xl font-black italic tracking-tight text-shadow-heavy font-headline"
                      style={{ color: '#FDB927' }}
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin" />
                          SENDING...
                        </span>
                      ) : (
                        'CLICK HERE'
                      )}
                    </span>
                    <span className="text-sm md:text-base lg:text-lg font-bold">and a real person</span>
                  </div>
                  <span className="text-sm md:text-base lg:text-lg font-bold">from Wake County area will call you!</span>
                </div>
              </button>
            </div>

            {error && (
              <p className="mt-3 text-red-400 font-bold text-center bg-red-900/30 py-2 px-4 rounded-lg">
                {error}
              </p>
            )}
          </form>

          <p className="mt-4 text-gray-400 font-bold uppercase tracking-widest text-xs md:text-sm">
            Zero Stress. Guaranteed Delivery. 100% Risk-Free.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 md:py-20 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 text-slate-900">
          <div className="text-center space-y-4 p-6">
            <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
              <Users className="w-8 h-8 text-slate-700" />
            </div>
            <h3 className="text-xl md:text-2xl font-black italic uppercase font-headline">Zero Effort Sizing</h3>
            <p className="text-slate-600 font-medium">
              Stop chasing parents. We give you a single shareable link. Parents input their own sizes and pay directly. You lift zero fingers.
            </p>
          </div>

          <div className="text-center space-y-4 p-6">
            <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
              <Clock className="w-8 h-8 text-slate-700" />
            </div>
            <h3 className="text-xl md:text-2xl font-black italic uppercase font-headline">The 48-Hour Lock</h3>
            <p className="text-slate-600 font-medium">
              Don't stress about 3-week delays. We strictly print on premium black, white, and navy gear so we can deliver your order in exactly 48 hours.
            </p>
          </div>

          <div className="text-center space-y-4 border-2 border-red-600 p-6 rounded-xl shadow-xl md:scale-105 bg-red-50">
            <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-xl md:text-2xl font-black italic uppercase font-headline" style={{ color: '#E3000F' }}>
              The Friday Guarantee
            </h3>
            <p className="text-slate-800 font-bold">
              Guaranteed delivery before your first game of the weekend, or your team's entire order is completely free. We take 100% of the risk.
            </p>
          </div>
        </div>
      </section>

      <footer className="bg-black py-8 md:py-10 text-center text-gray-500 text-xs md:text-sm px-4">
        <p>2026 Altay Studio. Premium Merch.</p>
      </footer>
    </div>
  );
}
