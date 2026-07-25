import { memo } from 'react';
import { Color } from '../lib/supabase';
import { trackSelectColor } from '../lib/analytics';

interface ColorSelectorProps {
  colors: Color[];
  selected: Color | null;
  onSelect: (color: Color) => void;
  disabled?: boolean;
}

export const ColorSelector = memo(function ColorSelector({ colors, selected, onSelect, disabled }: ColorSelectorProps) {
  const handleSelect = (color: Color) => {
    if (disabled) return;
    trackSelectColor(color.name);
    onSelect(color);
  };
  return (
    <div data-testid="color-selector" data-selected-color={selected?.name || ''}>
      <div className="flex flex-wrap gap-6 sm:gap-8 justify-center pb-4">
        {colors.map((color) => (
          <div key={color.id} className="flex flex-col items-center gap-2">
            <button
              data-testid="color-option"
              data-action="select-color"
              data-value={color.name}
              data-color-hex={color.hex_code}
              data-selected={selected?.id === color.id}
              onClick={() => handleSelect(color)}
              disabled={disabled}
              title={color.name}
              className={`relative group ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              aria-label={`Select ${color.name} color`}
            >
              <div
                className={`w-16 h-16 rounded-full border-4 transition-all duration-300 ${
                  selected?.id === color.id
                    ? 'border-blue-500 scale-110 shadow-lg'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:scale-105'
                }`}
                style={{ backgroundColor: color.hex_code }}
              />
              {selected?.id === color.id && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <svg className="w-8 h-8 text-white drop-shadow-lg animate-scale-in" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              <div className="hover-tooltip-desktop absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 transition-colors duration-300">
                  {color.name}
                </span>
              </div>
            </button>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center transition-colors duration-300 max-w-[80px] leading-tight">
              {color.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});
