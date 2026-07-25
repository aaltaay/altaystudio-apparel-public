import { Lock, Check } from 'lucide-react';

interface StepContainerProps {
  stepNumber: number;
  title: string;
  subtitle: string;
  isCompleted?: boolean;
  isLocked?: boolean;
  isActive?: boolean;
  unlockHint?: string;
  children: React.ReactNode;
}

export function StepContainer({
  stepNumber,
  title,
  subtitle,
  isCompleted = false,
  isLocked = false,
  isActive = false,
  unlockHint,
  children,
}: StepContainerProps) {
  const stepStatus = isCompleted ? 'completed' : isLocked ? 'locked' : isActive ? 'active' : 'pending';

  return (
    <div
      data-testid="step-container"
      data-step={stepNumber}
      data-step-title={title}
      data-status={stepStatus}
      className="bg-slate-100/80 dark:bg-slate-800/60 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 transition-colors duration-300"
    >
      <div className="flex items-center gap-3 mb-5">
        {isCompleted ? (
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-emerald-500 transition-colors duration-300">
            <Check className="w-4 h-4 text-white" />
          </div>
        ) : isLocked ? (
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-slate-300 dark:bg-slate-600 transition-colors duration-300">
            <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </div>
        ) : isActive ? (
          <div className="relative w-8 h-8 flex-shrink-0">
            <div className="absolute inset-0 rounded-full border-2 border-orange-500 dark:border-orange-400 animate-pulse" />
            <div className="absolute inset-[6px] rounded-full bg-orange-500 dark:bg-orange-400" />
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full border-2 border-slate-300 dark:border-slate-600 flex-shrink-0 transition-colors duration-300" />
        )}
        <div>
          <h3
            className={`text-lg font-semibold transition-colors duration-300 ${
              isLocked
                ? 'text-slate-400 dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            Step {stepNumber}: {title}
          </h3>
          <p
            className={`text-sm transition-colors duration-300 ${
              isLocked
                ? 'text-slate-400 dark:text-slate-500'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isLocked && unlockHint ? unlockHint : subtitle}
          </p>
        </div>
      </div>

      {isLocked ? (
        <div className="opacity-30 pointer-events-none select-none" aria-hidden="true">
          {children}
        </div>
      ) : (
        <div className="animate-fade-in">{children}</div>
      )}
    </div>
  );
}
