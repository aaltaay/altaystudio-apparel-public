import { Size, SizeQuantities, calculateWeightedSizeSurcharge, formatSizeQuantities } from '../lib/supabase';

interface PriceSummaryProps {
  basePrice: number;
  printSurcharge: number;
  colorAdjustment: number;
  sizeQuantities: SizeQuantities;
  sizes: Size[];
  totalQuantity: number;
}

export function PriceSummary({
  basePrice,
  printSurcharge,
  colorAdjustment,
  sizeQuantities,
  sizes,
  totalQuantity,
}: PriceSummaryProps) {
  const totalSizeSurcharge = calculateWeightedSizeSurcharge(sizeQuantities, sizes);
  const baseTotal = (basePrice + printSurcharge + colorAdjustment) * totalQuantity;
  const grandTotal = baseTotal + totalSizeSurcharge;

  const sizeBreakdown = Object.entries(sizeQuantities)
    .filter(([, qty]) => qty > 0)
    .map(([sizeName, qty]) => {
      const size = sizes.find(s => s.name === sizeName);
      return {
        name: sizeName,
        quantity: qty,
        surcharge: size?.surcharge || 0,
        subtotal: (size?.surcharge || 0) * qty,
      };
    });

  const hasSizeSurcharges = sizeBreakdown.some(s => s.surcharge > 0);

  return (
    <div className="sticky top-24 bg-gradient-to-br from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-700 border-2 border-blue-200 dark:border-blue-800 rounded-2xl p-6 shadow-lg transition-colors duration-300">
      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 transition-colors duration-300">Price Summary</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-slate-600 dark:text-slate-300 transition-colors duration-300">
          <span>Base Price:</span>
          <span>${basePrice.toFixed(2)} x {totalQuantity}</span>
        </div>
        {printSurcharge > 0 && (
          <div className="flex justify-between text-slate-600 dark:text-slate-300 transition-colors duration-300">
            <span>Print Surcharge:</span>
            <span>+${printSurcharge.toFixed(2)} x {totalQuantity}</span>
          </div>
        )}
        {colorAdjustment !== 0 && (
          <div className="flex justify-between text-slate-600 dark:text-slate-300 transition-colors duration-300">
            <span>Color Adjustment:</span>
            <span>{colorAdjustment > 0 ? '+' : ''}${colorAdjustment.toFixed(2)} x {totalQuantity}</span>
          </div>
        )}

        {hasSizeSurcharges && (
          <div className="pt-2 mt-2 border-t border-blue-200 dark:border-blue-700 transition-colors duration-300">
            <div className="text-slate-700 dark:text-slate-200 font-medium mb-1 transition-colors duration-300">Size Surcharges:</div>
            {sizeBreakdown
              .filter(s => s.surcharge > 0)
              .map(s => (
                <div key={s.name} className="flex justify-between text-slate-600 dark:text-slate-400 text-xs pl-2 transition-colors duration-300">
                  <span>{s.name} (+${s.surcharge.toFixed(2)} x {s.quantity})</span>
                  <span>+${s.subtotal.toFixed(2)}</span>
                </div>
              ))}
          </div>
        )}

        <div className="border-t border-blue-300 dark:border-blue-600 pt-2 mt-2 transition-colors duration-300">
          <div className="flex justify-between text-slate-600 dark:text-slate-300 transition-colors duration-300">
            <span>Sizes:</span>
            <span className="text-right">{formatSizeQuantities(sizeQuantities)}</span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-300 transition-colors duration-300">
            <span>Total Items:</span>
            <span>{totalQuantity}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 pt-4 border-t-2 border-blue-300 dark:border-blue-600 transition-colors duration-300">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">Total:</span>
          <span className="text-3xl font-bold text-blue-600 dark:text-blue-400 transition-colors duration-300">${grandTotal.toFixed(2)}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 transition-colors duration-300">
          Tax and shipping calculated at checkout
        </p>
      </div>
    </div>
  );
}
