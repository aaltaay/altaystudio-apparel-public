import { OrderStatus, getValidNextStatuses } from './types';
import { Package, Send, Clock, Settings, Truck } from 'lucide-react';

export interface WorkflowStage {
  id: string;
  label: string;
  icon: typeof Package;
  statuses: OrderStatus[];
  defaultStatus: OrderStatus;
  alwaysComplete?: boolean;
  requiresMockupModal?: boolean;
  isWaitingForCustomer?: boolean;
  color: {
    completed: string;
    active: string;
    pending: string;
  };
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'received',
    label: 'Order Received',
    icon: Package,
    statuses: ['order_received'],
    defaultStatus: 'order_received',
    alwaysComplete: true,
    color: {
      completed: 'bg-emerald-500 text-white',
      active: 'bg-emerald-500 text-white',
      pending: 'bg-emerald-500 text-white',
    },
  },
  {
    id: 'send_mockups',
    label: 'Send Mockups',
    icon: Send,
    statuses: ['send_mockups'],
    defaultStatus: 'send_mockups',
    requiresMockupModal: true,
    color: {
      completed: 'bg-emerald-500 text-white',
      active: 'bg-blue-500 text-white',
      pending: 'bg-slate-200 text-slate-400',
    },
  },
  {
    id: 'waiting_for_customer',
    label: 'Waiting for Customer',
    icon: Clock,
    statuses: ['waiting_for_customer'],
    defaultStatus: 'waiting_for_customer',
    isWaitingForCustomer: true,
    color: {
      completed: 'bg-emerald-500 text-white',
      active: 'bg-amber-500 text-white',
      pending: 'bg-slate-200 text-slate-400',
    },
  },
  {
    id: 'production',
    label: 'Production',
    icon: Settings,
    statuses: ['in_production'],
    defaultStatus: 'in_production',
    color: {
      completed: 'bg-emerald-500 text-white',
      active: 'bg-blue-500 text-white',
      pending: 'bg-slate-200 text-slate-400',
    },
  },
  {
    id: 'shipped',
    label: 'Shipped',
    icon: Truck,
    statuses: ['shipped'],
    defaultStatus: 'shipped',
    color: {
      completed: 'bg-emerald-500 text-white',
      active: 'bg-emerald-500 text-white',
      pending: 'bg-slate-200 text-slate-400',
    },
  },
];

export function getCurrentStage(status: OrderStatus): number {
  if (status === 'on_hold') {
    return -1;
  }

  for (let i = 0; i < WORKFLOW_STAGES.length; i++) {
    if (WORKFLOW_STAGES[i].statuses.includes(status)) {
      return i;
    }
  }

  return 0;
}

export function getCompletionPercentage(status: OrderStatus): number {
  if (status === 'on_hold') {
    return 0;
  }

  const stageIndex = getCurrentStage(status);
  if (stageIndex === -1) return 0;

  const stage = WORKFLOW_STAGES[stageIndex];
  const statusIndexInStage = stage.statuses.indexOf(status);
  const progressInStage = (statusIndexInStage + 1) / stage.statuses.length;

  const baseProgress = (stageIndex / WORKFLOW_STAGES.length) * 100;
  const stageProgress = (progressInStage / WORKFLOW_STAGES.length) * 100;

  return Math.round(baseProgress + stageProgress);
}

export function isStageCompleted(stageIndex: number, currentStatus: OrderStatus): boolean {
  const stage = WORKFLOW_STAGES[stageIndex];
  if (stage?.alwaysComplete) return true;
  const currentStageIndex = getCurrentStage(currentStatus);
  if (currentStageIndex > stageIndex) return true;
  if (currentStageIndex === stageIndex && currentStatus === 'shipped' && stageIndex === 4) return true;
  return false;
}

export function isStageActive(stageIndex: number, currentStatus: OrderStatus): boolean {
  const currentStageIndex = getCurrentStage(currentStatus);
  return currentStageIndex === stageIndex;
}

export function canAdvanceToStage(targetStageIndex: number, currentStatus: OrderStatus): boolean {
  if (currentStatus === 'on_hold') return false;
  const currentStageIndex = getCurrentStage(currentStatus);
  if (targetStageIndex !== currentStageIndex + 1) return false;

  const targetStage = WORKFLOW_STAGES[targetStageIndex];
  if (!targetStage) return false;

  const validNextStatuses = getValidNextStatuses(currentStatus);
  return validNextStatuses.includes(targetStage.defaultStatus);
}

export function getNextStatus(currentStatus: OrderStatus): OrderStatus | null {
  if (currentStatus === 'on_hold') return null;

  const currentStageIndex = getCurrentStage(currentStatus);
  const currentStage = WORKFLOW_STAGES[currentStageIndex];

  const statusIndexInStage = currentStage.statuses.indexOf(currentStatus);
  if (statusIndexInStage < currentStage.statuses.length - 1) {
    return currentStage.statuses[statusIndexInStage + 1];
  }

  if (currentStageIndex < WORKFLOW_STAGES.length - 1) {
    return WORKFLOW_STAGES[currentStageIndex + 1].defaultStatus;
  }

  return null;
}

export function getStageDefaultStatus(stageIndex: number): OrderStatus | null {
  if (stageIndex < 0 || stageIndex >= WORKFLOW_STAGES.length) return null;
  return WORKFLOW_STAGES[stageIndex].defaultStatus;
}
