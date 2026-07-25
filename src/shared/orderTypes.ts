import { Package, Send, Clock, Settings, Truck } from 'lucide-react';

export type OrderStatus =
  | 'order_received'
  | 'send_mockups'
  | 'waiting_for_customer'
  | 'in_production'
  | 'shipped'
  | 'on_hold';

export type UserRole = 'admin' | 'customer';

export interface WorkflowStage {
  id: string;
  label: string;
  icon: typeof Package;
  status: OrderStatus;
  description: string;
  customerMessage: string;
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'received',
    label: 'Order Received',
    icon: Package,
    status: 'order_received',
    description: 'Your order has been received',
    customerMessage: 'Thank you for your order! Our team is preparing your design mockups.',
  },
  {
    id: 'send_mockups',
    label: 'Send Mockups',
    icon: Send,
    status: 'send_mockups',
    description: 'Design mockups are being prepared',
    customerMessage: 'Our design team is preparing mockups of your custom print. This usually takes 1-2 business days.',
  },
  {
    id: 'waiting_for_customer',
    label: 'Your Approval',
    icon: Clock,
    status: 'waiting_for_customer',
    description: 'Please review and approve your design',
    customerMessage: 'Please review the mockups below and approve your design to proceed to production.',
  },
  {
    id: 'production',
    label: 'Production',
    icon: Settings,
    status: 'in_production',
    description: 'Your order is being printed',
    customerMessage: 'Your custom items are being printed. This typically takes 3-5 business days.',
  },
  {
    id: 'shipped',
    label: 'Shipped',
    icon: Truck,
    status: 'shipped',
    description: 'Your order is on its way',
    customerMessage: 'Your order has been shipped! You should receive it within 3-7 business days.',
  },
];

export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  order_received: ['send_mockups', 'waiting_for_customer', 'on_hold'],
  send_mockups: ['waiting_for_customer', 'on_hold'],
  waiting_for_customer: ['in_production', 'send_mockups', 'on_hold'],
  in_production: ['shipped', 'on_hold'],
  shipped: [],
  on_hold: ['order_received', 'send_mockups', 'waiting_for_customer', 'in_production'],
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  order_received: 'Order Received',
  send_mockups: 'Preparing Mockups',
  waiting_for_customer: 'Awaiting Your Approval',
  in_production: 'In Production',
  shipped: 'Shipped',
  on_hold: 'On Hold',
};

export function getCurrentStageIndex(status: OrderStatus): number {
  if (status === 'on_hold') return -1;
  return WORKFLOW_STAGES.findIndex(stage => stage.status === status);
}

export function isStageCompleted(stageIndex: number, currentStatus: OrderStatus): boolean {
  if (currentStatus === 'on_hold') return false;
  const currentIndex = getCurrentStageIndex(currentStatus);
  if (currentIndex === -1) return false;
  if (stageIndex === 0) return true;
  if (stageIndex < currentIndex) return true;
  if (stageIndex === currentIndex && currentStatus === 'shipped') return true;
  return false;
}

export function isStageActive(stageIndex: number, currentStatus: OrderStatus): boolean {
  if (currentStatus === 'on_hold') return false;
  const currentIndex = getCurrentStageIndex(currentStatus);
  return currentIndex === stageIndex;
}

export function isStageClickable(
  stageIndex: number,
  currentStatus: OrderStatus,
  userRole: UserRole
): boolean {
  if (currentStatus === 'on_hold') return false;
  if (userRole !== 'admin') return false;

  const currentIndex = getCurrentStageIndex(currentStatus);
  const stage = WORKFLOW_STAGES[stageIndex];
  if (!stage) return false;

  if (stageIndex === currentIndex + 1) return true;
  if (stageIndex === 4 && currentIndex === 3) return true;

  return false;
}

export function canCustomerAct(currentStatus: OrderStatus): boolean {
  return currentStatus === 'waiting_for_customer';
}

export function getCompletionPercentage(status: OrderStatus): number {
  if (status === 'on_hold') return 0;
  const currentIndex = getCurrentStageIndex(status);
  if (currentIndex === -1) return 0;
  if (status === 'shipped') return 100;
  return Math.round((currentIndex / (WORKFLOW_STAGES.length - 1)) * 100);
}

export function getStatusInfo(status: OrderStatus): { label: string; description: string; customerMessage: string } {
  const stage = WORKFLOW_STAGES.find(s => s.status === status);
  if (stage) {
    return {
      label: stage.label,
      description: stage.description,
      customerMessage: stage.customerMessage,
    };
  }
  if (status === 'on_hold') {
    return {
      label: 'On Hold',
      description: 'Your order is temporarily on hold',
      customerMessage: 'Your order is on hold. Please contact us for more information.',
    };
  }
  return {
    label: STATUS_LABELS[status] || status,
    description: '',
    customerMessage: '',
  };
}

