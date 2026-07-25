import { Check, Pause } from 'lucide-react';
import { OrderStatus } from '../types';
import {
  WORKFLOW_STAGES,
  getCompletionPercentage,
  isStageCompleted,
  isStageActive,
  canAdvanceToStage,
} from '../workflow';

interface OrderProgressTrackerProps {
  status: OrderStatus;
  variant?: 'compact' | 'detailed';
  showPercentage?: boolean;
  interactive?: boolean;
  onStageClick?: (stageIndex: number, defaultStatus: OrderStatus) => void;
  onMockupStageClick?: () => void;
}

export function OrderProgressTracker({
  status,
  variant = 'compact',
  showPercentage = true,
  interactive = false,
  onStageClick,
  onMockupStageClick,
}: OrderProgressTrackerProps) {
  const isOnHold = status === 'on_hold';
  const completionPercentage = getCompletionPercentage(status);

  const handleStageClick = (stageIndex: number) => {
    if (!interactive || isOnHold) return;

    const stage = WORKFLOW_STAGES[stageIndex];

    if (stage.requiresMockupModal && (status === 'order_received' || status === 'send_mockups') && onMockupStageClick) {
      onMockupStageClick();
      return;
    }

    const canAdvance = canAdvanceToStage(stageIndex, status);
    if (canAdvance && onStageClick) {
      onStageClick(stageIndex, stage.defaultStatus);
    }
  };

  if (variant === 'compact') {
    return (
      <div className="w-full">
        {showPercentage && (
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600">
              {isOnHold ? 'On Hold' : 'Progress'}
            </span>
            <span className="text-xs text-slate-500">
              {isOnHold ? (
                <span className="flex items-center gap-1 text-red-600">
                  <Pause className="w-3 h-3" />
                  On Hold
                </span>
              ) : (
                `${completionPercentage}%`
              )}
            </span>
          </div>
        )}

        <div className="relative">
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isOnHold ? 'bg-red-500' : 'bg-blue-500'
              }`}
              style={{ width: `${isOnHold ? 100 : completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex justify-between mt-2 gap-1">
          {WORKFLOW_STAGES.map((stage, index) => {
            const isCompleted = isStageCompleted(index, status);
            const isActiveStage = isStageActive(index, status);
            const canAdvance = interactive && canAdvanceToStage(index, status);
            const isMockupClickable = interactive && stage.requiresMockupModal && (status === 'order_received' || status === 'send_mockups');
            const isClickable = canAdvance || isMockupClickable;
            const isWaitingActive = stage.isWaitingForCustomer && isActiveStage;
            const Icon = stage.icon;

            return (
              <div
                key={stage.id}
                className="flex flex-col items-center gap-1 flex-1"
                title={isMockupClickable ? 'Click to send mockups' : stage.label}
              >
                <div
                  onClick={() => handleStageClick(index)}
                  className={`
                    w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300
                    ${isWaitingActive ? 'animate-waiting-customer' : ''}
                    ${
                      isOnHold
                        ? 'bg-red-100 text-red-500'
                        : isCompleted
                        ? 'bg-emerald-500 text-white'
                        : isMockupClickable
                        ? 'bg-blue-500 text-white cursor-pointer ring-2 ring-blue-400 ring-offset-1 hover:bg-blue-600'
                        : isActiveStage
                        ? stage.isWaitingForCustomer
                          ? 'bg-amber-500 text-white'
                          : 'bg-blue-500 text-white'
                        : canAdvance
                        ? 'bg-slate-200 text-slate-500 ring-2 ring-blue-400 ring-offset-1 cursor-pointer hover:bg-blue-100 hover:text-blue-600'
                        : 'bg-slate-200 text-slate-400'
                    }
                  `}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
                <span
                  className={`
                    text-[10px] font-medium text-center leading-tight
                    ${
                      isOnHold
                        ? 'text-red-600'
                        : isCompleted
                        ? 'text-emerald-600'
                        : isActiveStage
                        ? stage.isWaitingForCustomer
                          ? 'text-amber-600'
                          : 'text-blue-600'
                        : isClickable
                        ? 'text-blue-500'
                        : 'text-slate-400'
                    }
                  `}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-900">Order Progress</h3>
        <span className="text-sm font-medium text-slate-600">
          {isOnHold ? (
            <span className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1 rounded-full">
              <Pause className="w-4 h-4" />
              On Hold
            </span>
          ) : (
            <span className="text-slate-900">{completionPercentage}% Complete</span>
          )}
        </span>
      </div>

      <div className="relative mb-6">
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isOnHold ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-blue-600'
            }`}
            style={{ width: `${isOnHold ? 100 : completionPercentage}%` }}
          />
        </div>
      </div>

      <div className="relative">
        <div className="flex justify-between items-start">
          {WORKFLOW_STAGES.map((stage, index) => {
            const isCompleted = isStageCompleted(index, status);
            const isActiveStage = isStageActive(index, status);
            const canAdvance = interactive && canAdvanceToStage(index, status);
            const isMockupClickable = interactive && stage.requiresMockupModal && (status === 'order_received' || status === 'send_mockups');
            const isClickable = canAdvance || isMockupClickable;
            const isWaitingActive = stage.isWaitingForCustomer && isActiveStage;
            const Icon = stage.icon;

            return (
              <div key={stage.id} className="flex flex-col items-center gap-2 flex-1 relative">
                {index > 0 && (
                  <div
                    className={`absolute top-5 right-1/2 w-full h-0.5 -z-10 transition-colors duration-300 ${
                      isOnHold
                        ? 'bg-red-200'
                        : isCompleted
                        ? 'bg-emerald-300'
                        : isActiveStage && stage.isWaitingForCustomer
                        ? 'bg-amber-300'
                        : 'bg-slate-200'
                    }`}
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleStageClick(index)}
                  disabled={!isClickable}
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2
                    ${isWaitingActive ? 'animate-waiting-customer' : ''}
                    ${
                      isOnHold
                        ? 'bg-red-50 border-red-300 text-red-600 cursor-default'
                        : isCompleted
                        ? 'bg-emerald-500 border-emerald-500 text-white cursor-default'
                        : isMockupClickable
                        ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30 cursor-pointer hover:bg-blue-600 hover:border-blue-600 active:scale-95'
                        : isActiveStage
                        ? stage.isWaitingForCustomer
                          ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/30 cursor-default'
                          : 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30 cursor-default'
                        : canAdvance
                        ? 'bg-white border-blue-400 text-blue-500 cursor-pointer hover:bg-blue-50 hover:border-blue-500 hover:shadow-md hover:shadow-blue-200/50 active:scale-95'
                        : 'bg-white border-slate-300 text-slate-400 cursor-default'
                    }
                  `}
                >
                  {isCompleted && !isOnHold ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </button>

                <div className="text-center">
                  <div
                    className={`
                      text-xs font-semibold leading-tight
                      ${
                        isOnHold
                          ? 'text-red-700'
                          : isCompleted
                          ? 'text-emerald-700'
                          : isActiveStage
                          ? stage.isWaitingForCustomer
                            ? 'text-amber-700'
                            : 'text-blue-700'
                          : canAdvance
                          ? 'text-blue-600'
                          : 'text-slate-500'
                      }
                    `}
                  >
                    {stage.label}
                  </div>
                  {isMockupClickable && (
                    <div className="text-[10px] text-blue-500 mt-0.5">Click to send</div>
                  )}
                  {canAdvance && !isMockupClickable && (
                    <div className="text-[10px] text-blue-500 mt-0.5">Click to advance</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
