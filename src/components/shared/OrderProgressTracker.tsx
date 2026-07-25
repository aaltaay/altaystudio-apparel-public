import { Check, Pause } from 'lucide-react';
import {
  OrderStatus,
  UserRole,
  WORKFLOW_STAGES,
  getCurrentStageIndex,
  isStageCompleted,
  isStageActive,
  isStageClickable,
  canCustomerAct,
  getCompletionPercentage,
} from '../../shared/orderTypes';

interface OrderProgressTrackerProps {
  status: OrderStatus;
  userRole: UserRole;
  variant?: 'compact' | 'detailed';
  showPercentage?: boolean;
  onStageClick?: (stageIndex: number, targetStatus: OrderStatus) => void;
  onApprove?: () => void;
  onReject?: () => void;
  isApproving?: boolean;
  isRejecting?: boolean;
}

export function OrderProgressTracker({
  status,
  userRole,
  variant = 'compact',
  showPercentage = true,
  onStageClick,
  onApprove,
  onReject,
  isApproving = false,
  isRejecting = false,
}: OrderProgressTrackerProps) {
  const isOnHold = status === 'on_hold';
  const completionPercentage = getCompletionPercentage(status);
  const currentIndex = getCurrentStageIndex(status);
  const showCustomerActions = userRole === 'customer' && canCustomerAct(status);

  const handleStageClick = (stageIndex: number) => {
    if (!onStageClick) return;
    if (!isStageClickable(stageIndex, status, userRole)) return;

    const stage = WORKFLOW_STAGES[stageIndex];
    if (!stage) return;

    onStageClick(stageIndex, stage.status);
  };

  if (variant === 'compact') {
    return (
      <div className="w-full">
        {showPercentage && (
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {isOnHold ? 'On Hold' : 'Progress'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isOnHold ? (
                <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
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
          <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isOnHold ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-emerald-500'
              }`}
              style={{ width: `${isOnHold ? 100 : completionPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex justify-between mt-3 gap-1">
          {WORKFLOW_STAGES.map((stage, index) => {
            const completed = isStageCompleted(index, status);
            const active = isStageActive(index, status);
            const clickable = userRole === 'admin' && isStageClickable(index, status, userRole);
            const isWaitingStage = stage.id === 'waiting_for_customer';
            const isWaitingActive = isWaitingStage && active;
            const Icon = stage.icon;

            return (
              <div
                key={stage.id}
                className="flex flex-col items-center gap-1.5 flex-1"
                title={stage.label}
              >
                <button
                  type="button"
                  onClick={() => handleStageClick(index)}
                  disabled={!clickable}
                  className={`
                    w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300
                    ${isWaitingActive ? 'animate-pulse' : ''}
                    ${
                      isOnHold
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400 cursor-default'
                        : completed
                        ? 'bg-emerald-500 text-white cursor-default'
                        : clickable
                        ? 'bg-blue-500 text-white cursor-pointer ring-2 ring-blue-400 ring-offset-2 dark:ring-offset-slate-800 hover:bg-blue-600 active:scale-95'
                        : active
                        ? isWaitingStage
                          ? 'bg-amber-500 text-white cursor-default'
                          : 'bg-blue-500 text-white cursor-default'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-default'
                    }
                  `}
                >
                  {completed ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </button>
                <span
                  className={`
                    text-[10px] font-medium text-center leading-tight max-w-[60px]
                    ${
                      isOnHold
                        ? 'text-red-600 dark:text-red-400'
                        : completed
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : active
                        ? isWaitingStage
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-blue-600 dark:text-blue-400'
                        : clickable
                        ? 'text-blue-500'
                        : 'text-slate-400 dark:text-slate-500'
                    }
                  `}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>

        {showCustomerActions && onApprove && onReject && (
          <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
            <p className="text-sm text-emerald-800 dark:text-emerald-300 mb-4">
              Please review the mockups and let us know if you approve the design or need changes.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={onApprove}
                disabled={isApproving || isRejecting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isApproving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                {isApproving ? 'Approving...' : 'Approve Design'}
              </button>
              <button
                onClick={onReject}
                disabled={isApproving || isRejecting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRejecting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : null}
                {isRejecting ? 'Submitting...' : 'Request Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Order Progress</h3>
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {isOnHold ? (
            <span className="flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-3 py-1 rounded-full">
              <Pause className="w-4 h-4" />
              On Hold
            </span>
          ) : (
            <span className="text-slate-900 dark:text-white">{completionPercentage}% Complete</span>
          )}
        </span>
      </div>

      <div className="relative mb-6">
        <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isOnHold ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-emerald-500'
            }`}
            style={{ width: `${isOnHold ? 100 : completionPercentage}%` }}
          />
        </div>
      </div>

      <div className="relative">
        <div className="flex justify-between items-start">
          {WORKFLOW_STAGES.map((stage, index) => {
            const completed = isStageCompleted(index, status);
            const active = isStageActive(index, status);
            const clickable = userRole === 'admin' && isStageClickable(index, status, userRole);
            const isWaitingStage = stage.id === 'waiting_for_customer';
            const isWaitingActive = isWaitingStage && active;
            const Icon = stage.icon;

            return (
              <div key={stage.id} className="flex flex-col items-center gap-2 flex-1 relative">
                {index > 0 && (
                  <div
                    className={`absolute top-5 right-1/2 w-full h-0.5 -z-10 transition-colors duration-300 ${
                      isOnHold
                        ? 'bg-red-200 dark:bg-red-800'
                        : completed
                        ? 'bg-emerald-300 dark:bg-emerald-600'
                        : active && isWaitingStage
                        ? 'bg-amber-300 dark:bg-amber-600'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleStageClick(index)}
                  disabled={!clickable}
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2
                    ${isWaitingActive ? 'animate-pulse' : ''}
                    ${
                      isOnHold
                        ? 'bg-red-50 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 cursor-default'
                        : completed
                        ? 'bg-emerald-500 border-emerald-500 text-white cursor-default'
                        : clickable
                        ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30 cursor-pointer hover:bg-blue-600 hover:border-blue-600 active:scale-95'
                        : active
                        ? isWaitingStage
                          ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/30 cursor-default'
                          : 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30 cursor-default'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500 cursor-default'
                    }
                  `}
                >
                  {completed && !isOnHold ? (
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
                          ? 'text-red-700 dark:text-red-400'
                          : completed
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : active
                          ? isWaitingStage
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-blue-700 dark:text-blue-400'
                          : clickable
                          ? 'text-blue-600'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    `}
                  >
                    {stage.label}
                  </div>
                  {clickable && (
                    <div className="text-[10px] text-blue-500 mt-0.5">Click to advance</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showCustomerActions && onApprove && onReject && (
        <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
          <p className="text-sm text-emerald-800 dark:text-emerald-300 mb-4">
            Please review the mockups below. If everything looks good, click "Approve Design" to proceed to production.
            If you need any changes, click "Request Changes" and let us know what you'd like modified.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onApprove}
              disabled={isApproving || isRejecting}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApproving ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check className="w-5 h-5" />
              )}
              {isApproving ? 'Approving...' : 'Approve Design'}
            </button>
            <button
              onClick={onReject}
              disabled={isApproving || isRejecting}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRejecting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : null}
              {isRejecting ? 'Submitting...' : 'Request Changes'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
