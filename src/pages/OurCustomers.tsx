import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, ArrowRight } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';
import { OptimizedImage } from '../components/OptimizedImage';

const clients = [
  { name: 'Demo Sushi', logo: '/clients/11.png' },
  { name: 'Demo Diner', logo: '/clients/22.png' },
  { name: 'Demo Thai Kitchen', logo: '/clients/33.png' },
  { name: 'Demo Grill', logo: '/clients/44.png' },
  { name: 'Demo Studio', logo: '/clients/55.png' },
  { name: 'Demo Cafe', logo: '/clients/66.png' },
];

export function OurCustomers() {
  const navigate = useNavigate();

  useEffect(() => {
    trackViewContent('Our Customers', 'our_customers');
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

        <div className="flex items-center gap-3 mb-4">
          <Users className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Our Customers</h1>
        </div>

        <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed mb-12 max-w-2xl">
          From restaurants to retailers, local businesses across Demo City trust Altay Studio for their custom apparel needs. Here are some of the brands we're proud to work with.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client) => (
            <div
              key={client.logo}
              className="bg-slate-50 dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 transition-all duration-300 hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-600 hover:-translate-y-0.5"
            >
              <div className="grayscale opacity-70 dark:opacity-60 hover:grayscale-0 hover:opacity-100 transition-all duration-300">
                <OptimizedImage
                  src={client.logo}
                  alt={client.name}
                  className="h-24 md:h-28 w-full object-contain"
                  priority={false}
                />
              </div>
              <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-4 font-medium">
                {client.name}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-16 bg-gradient-to-br from-blue-50 to-slate-50 dark:from-blue-900/20 dark:to-slate-800/50 rounded-xl p-8 border border-blue-100 dark:border-blue-800/30">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            Ready to join them?
          </h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            Whether you need uniforms, merch, or event apparel — we make it easy to get started with custom printing.
          </p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
          >
            Start Your Order
            <ArrowRight className="w-5 h-5" />
          </button>
        </section>
      </div>
    </div>
  );
}
