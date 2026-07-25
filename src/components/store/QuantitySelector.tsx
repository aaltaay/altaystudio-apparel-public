import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export function QuantitySelector({
  quantity,
  onQuantityChange,
  min = 1,
  max = 99,
  size = 'md',
  disabled = false
}: QuantitySelectorProps) {
  const handleDecrement = () => {
    if (disabled || quantity <= min) return;
    onQuantityChange(quantity - 1);
  };

  const handleIncrement = () => {
    if (disabled || quantity >= max) return;
    onQuantityChange(quantity + 1);
  };

  const isSmall = size === 'sm';
  const buttonSize = isSmall ? 'w-9 h-9' : 'w-11 h-11';
  const iconSize = isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const numberSize = isSmall ? 'w-10 h-9' : 'w-12 h-11';
  const textSize = isSmall ? 'text-sm' : 'text-base';

  return (
    <div className={`flex items-center ${disabled ? 'opacity-40' : ''}`}>
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || quantity <= min}
        className={`${buttonSize} flex items-center justify-center bg-slate-500 dark:bg-slate-600 text-white transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100`}
        aria-label="Decrease quantity"
      >
        <Minus className={iconSize} strokeWidth={2.5} />
      </button>

      <div className={`${numberSize} flex items-center justify-center ${textSize} font-semibold text-slate-900 dark:text-white bg-white dark:bg-slate-800 border-y border-slate-200 dark:border-slate-700`}>
        {quantity}
      </div>

      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled || quantity >= max}
        className={`${buttonSize} flex items-center justify-center bg-slate-500 dark:bg-slate-600 text-white transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100`}
        aria-label="Increase quantity"
      >
        <Plus className={iconSize} strokeWidth={2.5} />
      </button>
    </div>
  );
}
