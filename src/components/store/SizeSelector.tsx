interface SizeInfo {
  size: string;
  surcharge: number;
}

interface SizeSelectorProps {
  sizes: SizeInfo[];
  selectedSize: string | null;
  onSizeSelect: (size: string) => void;
}

export function SizeSelector({
  sizes,
  selectedSize,
  onSizeSelect
}: SizeSelectorProps) {
  return (
    <div className="w-full">
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
        Select Size: {selectedSize && <span className="text-slate-900 dark:text-white">{selectedSize}</span>}
      </p>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {sizes.map((sizeInfo) => {
          const isSelected = selectedSize === sizeInfo.size;

          return (
            <button
              key={sizeInfo.size}
              type="button"
              onClick={() => onSizeSelect(sizeInfo.size)}
              aria-pressed={isSelected}
              className={`
                relative h-12 sm:h-14 px-2 flex flex-col items-center justify-center
                border-2 transition-all duration-200
                ${isSelected
                  ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 bg-white dark:bg-slate-900'
                }
                active:scale-[0.97]
              `}
            >
              <span className={`text-sm sm:text-base font-medium ${
                isSelected
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}>
                {sizeInfo.size}
              </span>
              {sizeInfo.surcharge > 0 && (
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-tight">
                  +${sizeInfo.surcharge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
