import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Ruler, Package, Scale } from 'lucide-react';

export function Hoodie() {
  const navigate = useNavigate();
  const measurements = [
    { size: 'S', chest: '20"', length: '27"', sleeve: '33.5"' },
    { size: 'M', chest: '22"', length: '28"', sleeve: '34.5"' },
    { size: 'L', chest: '24"', length: '29"', sleeve: '35.5"' },
    { size: 'XL', chest: '26"', length: '30"', sleeve: '36.5"' },
    { size: '2XL', chest: '28"', length: '31"', sleeve: '37.5"' },
    { size: '3XL', chest: '30"', length: '32"', sleeve: '38.5"' },
    { size: '4XL', chest: '32"', length: '33"', sleeve: '39.5"' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 py-16 px-4 transition-colors">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/size-guide')}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Size Guide
        </button>

        <div className="flex items-center gap-3 mb-6">
          <Ruler className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white">Hoodie</h1>
        </div>

        <section className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Package className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            Material Information
          </h2>
          <div className="bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Brand & Model</h3>
                <p className="text-lg text-slate-900 dark:text-white">Gildan G18500</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Fabric Type</h3>
                <p className="text-lg text-slate-900 dark:text-white">100% USA Cotton</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Fabric Weight</h3>
                <p className="text-lg text-slate-900 dark:text-white">8.0 oz</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">Fit</h3>
                <p className="text-lg text-slate-900 dark:text-white">Classic unisex fit with hood</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Scale className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            Size Chart
          </h2>
          <div className="bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-200 dark:bg-slate-700">
                    <th className="px-6 py-3 text-left text-sm font-bold text-slate-900 dark:text-white">Size</th>
                    <th className="px-6 py-3 text-left text-sm font-bold text-slate-900 dark:text-white">Chest Width</th>
                    <th className="px-6 py-3 text-left text-sm font-bold text-slate-900 dark:text-white">Body Length</th>
                    <th className="px-6 py-3 text-left text-sm font-bold text-slate-900 dark:text-white">Sleeve Length</th>
                  </tr>
                </thead>
                <tbody>
                  {measurements.map((measurement, index) => (
                    <tr
                      key={measurement.size}
                      className={index % 2 === 0 ? 'bg-white dark:bg-slate-800' : 'bg-slate-50 dark:bg-slate-750'}
                    >
                      <td className="px-6 py-4 text-slate-900 dark:text-white font-medium">{measurement.size}</td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{measurement.chest}</td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{measurement.length}</td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{measurement.sleeve}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-3">
            All measurements are approximate and based on laid-flat garment measurements.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
            How to Measure
          </h2>
          <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <ul className="space-y-3 text-slate-700 dark:text-slate-300">
              <li className="flex gap-2">
                <span className="text-blue-600 dark:text-blue-400 font-bold">Chest Width:</span>
                <span>Measure across the chest from armpit to armpit</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 dark:text-blue-400 font-bold">Body Length:</span>
                <span>Measure from the shoulder seam to the bottom hem</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 dark:text-blue-400 font-bold">Sleeve Length:</span>
                <span>Measure from center back neck to end of sleeve</span>
              </li>
            </ul>
            <div className="mt-4 pt-4 border-t border-blue-200 dark:border-blue-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                For the best fit, measure a similar garment you already own and compare to these measurements. Hoodies typically have a slightly roomier fit.
              </p>
            </div>
          </div>
        </section>

        <section>
          <div className="bg-slate-100 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-xl p-6 text-center">
            <p className="text-slate-700 dark:text-slate-300 mb-3">
              Still unsure about sizing?
            </p>
            <button
              onClick={() => navigate('/contact')}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Contact us for help
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
