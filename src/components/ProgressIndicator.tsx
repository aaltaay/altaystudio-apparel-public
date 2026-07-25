import { Check } from 'lucide-react';

interface Step {
  label: string;
  completed: boolean;
}

interface ProgressIndicatorProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (stepIndex: number) => void;
  isCartOpen?: boolean;
}

export function ProgressIndicator({ steps, currentStep, onStepClick, isCartOpen }: ProgressIndicatorProps) {
  const progress = (steps.filter((s) => s.completed).length / steps.length) * 100;

  if (isCartOpen) return null;

  return (
    <div className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shadow-sm" role="navigation" aria-label="Order progress">
      <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 transition-colors duration-300">
            Your Custom Order
          </span>
          <span className="text-sm sm:text-base text-slate-700 dark:text-slate-300 transition-colors duration-300" role="status" aria-live="polite">
            {Math.round(progress)}% Complete
          </span>
        </div>
        <div className="relative" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Order completion progress">
          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden transition-colors duration-300">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-blue-600 dark:from-blue-400 dark:to-blue-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <div className="flex justify-between mt-2 sm:mt-3 gap-1 sm:gap-2 overflow-x-auto">
          {steps.map((step, index) => {
            const isActive = index === currentStep;
            const allPreviousCompleted = steps.slice(0, index).every(s => s.completed);
            const isCompleted = step.completed && allPreviousCompleted;

            return (
              <button
                key={index}
                onClick={() => onStepClick?.(index)}
                className="flex items-center gap-0.5 sm:gap-1 text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:opacity-80 transition-opacity"
                aria-label={`Jump to ${step.label} section`}
              >
                {isCompleted ? (
                  <Check className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 animate-scale-in flex-shrink-0 transition-colors duration-300" aria-hidden="true" />
                ) : isActive ? (
                  <div className="relative w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" aria-hidden="true">
                    <div className="absolute inset-0 rounded-full border-2 border-orange-500 dark:border-orange-400 animate-pulse transition-colors duration-300" />
                    <div className="absolute inset-[3px] sm:inset-1 rounded-full bg-orange-500 dark:bg-orange-400 transition-colors duration-300" />
                  </div>
                ) : (
                  <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 border-slate-300 dark:border-slate-600 flex-shrink-0 transition-colors duration-300" aria-hidden="true" />
                )}
                <span className={isCompleted ? 'text-emerald-700 dark:text-emerald-400 font-semibold transition-colors duration-300' : isActive ? 'text-orange-600 dark:text-orange-400 font-semibold transition-colors duration-300' : 'text-slate-600 dark:text-slate-400 transition-colors duration-300'}>
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
