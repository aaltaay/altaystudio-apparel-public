import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Ruler, ShirtIcon, Wind } from 'lucide-react';
import { trackViewContent } from '../lib/analytics';

export function SizeGuide() {
  const navigate = useNavigate();
  useEffect(() => {
    trackViewContent('Size Guide', 'size_guide');
  }, []);
  const garmentTypes = [
    {
      name: 'Short Sleeve T-Shirt',
      path: '/size-guide/short-sleeve',
      icon: ShirtIcon,
      description: '100% USA Cotton, 5.3 oz',
    },
    {
      name: 'Long Sleeve T-Shirt',
      path: '/size-guide/long-sleeve',
      icon: ShirtIcon,
      description: '100% USA Cotton, 5.3 oz',
    },
    {
      name: 'Hoodie',
      path: '/size-guide/hoodie',
      icon: Wind,
      description: '100% USA Cotton, 8.0 oz',
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 py-16 px-4 transition-colors">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 mb-6">
          <Ruler className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Size Guide</h1>
        </div>

        <div className="mb-12">
          <p className="text-lg text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
            Finding the perfect fit is important. Use our size guides to choose the right size for your custom apparel.
          </p>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Each garment type has detailed measurements and material information. If you have questions about sizing, feel free to{' '}
            <button
              onClick={() => navigate('/contact')}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              contact us
            </button>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {garmentTypes.map((garment) => {
            const Icon = garment.icon;
            return (
              <button
                key={garment.path}
                onClick={() => navigate(garment.path)}
                className="group bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-6 hover:border-blue-500 dark:hover:border-blue-400 transition-all duration-200 text-left"
              >
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                    <Icon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                      {garment.name}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {garment.description}
                    </p>
                  </div>
                  <span className="text-sm text-blue-600 dark:text-blue-400 font-medium group-hover:underline">
                    View Size Chart →
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-12 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <h2 className="text-xl font-bold text-blue-900 dark:text-blue-100 mb-3">
            Sizing Tips
          </h2>
          <ul className="space-y-2 text-slate-700 dark:text-slate-300">
            <li className="flex gap-2">
              <span className="text-blue-600 dark:text-blue-400">•</span>
              <span>Measurements are approximate and may vary slightly by brand</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 dark:text-blue-400">•</span>
              <span>For the best fit, measure a similar garment you already own</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 dark:text-blue-400">•</span>
              <span>All garments are unisex sizing unless noted otherwise</span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-600 dark:text-blue-400">•</span>
              <span>When in doubt, size up for a more relaxed fit</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
