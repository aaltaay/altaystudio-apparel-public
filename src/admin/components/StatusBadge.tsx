import { CheckCircle2, Image, HourglassIcon, Factory, Package, Truck, Pause, CreditCard, Clock } from 'lucide-react';
import { OrderStatus, ProductionStatus } from '../types';

const ORDER_STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bgColor: string; icon: typeof Package }> = {
  order_received: {
    label: 'Order Received',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
  },
  send_mockups: {
    label: 'Preparing Mockups',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50 border-blue-200',
    icon: Image,
  },
  waiting_for_customer: {
    label: 'Awaiting Approval',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50 border-amber-200',
    icon: HourglassIcon,
  },
  in_production: {
    label: 'In Production',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50 border-orange-200',
    icon: Factory,
  },
  shipped: {
    label: 'Shipped',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 border-emerald-200',
    icon: Truck,
  },
  on_hold: {
    label: 'On Hold',
    color: 'text-red-700',
    bgColor: 'bg-red-50 border-red-200',
    icon: Pause,
  },
};

const PRODUCTION_STATUS_CONFIG: Record<ProductionStatus, { label: string; color: string; bgColor: string }> = {
  not_started: {
    label: 'Not Started',
    color: 'text-slate-600',
    bgColor: 'bg-slate-50 border-slate-200',
  },
  in_production: {
    label: 'In Production',
    color: 'text-orange-700',
    bgColor: 'bg-orange-50 border-orange-200',
  },
  ready_to_ship: {
    label: 'Ready to Ship',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 border-emerald-200',
  },
  shipped: {
    label: 'Shipped',
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50 border-emerald-200',
  },
  on_hold: {
    label: 'On Hold',
    color: 'text-red-700',
    bgColor: 'bg-red-50 border-red-200',
  },
};

interface OrderStatusBadgeProps {
  status: OrderStatus;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

export function OrderStatusBadge({ status, showIcon = true, size = 'md' }: OrderStatusBadgeProps) {
  const config = ORDER_STATUS_CONFIG[status] || ORDER_STATUS_CONFIG.order_received;
  const Icon = config.icon;

  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-xs gap-1'
    : 'px-2.5 py-1 text-xs gap-1.5';

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <span className={`inline-flex items-center ${sizeClasses} rounded-full border font-medium ${config.bgColor} ${config.color}`}>
      {showIcon && <Icon className={iconSize} />}
      {config.label}
    </span>
  );
}

interface ProductionStatusBadgeProps {
  status: ProductionStatus;
  size?: 'sm' | 'md';
}

export function ProductionStatusBadge({ status, size = 'md' }: ProductionStatusBadgeProps) {
  const config = PRODUCTION_STATUS_CONFIG[status] || PRODUCTION_STATUS_CONFIG.not_started;

  const sizeClasses = size === 'sm'
    ? 'px-2 py-0.5 text-xs'
    : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center ${sizeClasses} rounded-full border font-medium ${config.bgColor} ${config.color}`}>
      {config.label}
    </span>
  );
}

interface ResponsibilityBadgeProps {
  isCustomerAction: boolean;
}

export function ResponsibilityBadge({ isCustomerAction }: ResponsibilityBadgeProps) {
  if (isCustomerAction) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
        Customer
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
      You
    </span>
  );
}

export function getResponsibility(status: OrderStatus): 'customer' | 'altay' {
  const customerStatuses: OrderStatus[] = [
    'waiting_for_customer',
  ];

  return customerStatuses.includes(status) ? 'customer' : 'altay';
}

interface SLABadgeProps {
  daysSinceOrder: number;
}

export function SLABadge({ daysSinceOrder }: SLABadgeProps) {
  if (daysSinceOrder >= 10) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
        Late ({daysSinceOrder}d)
      </span>
    );
  }

  if (daysSinceOrder >= 5) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
        At Risk ({daysSinceOrder}d)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
      On Track ({daysSinceOrder}d)
    </span>
  );
}

interface PaymentStatusBadgeProps {
  status: 'unpaid' | 'paid';
  size?: 'sm' | 'md';
}

export function PaymentStatusBadge({ status, size = 'sm' }: PaymentStatusBadgeProps) {
  const sizeClasses = size === 'sm'
    ? 'px-1.5 py-0.5 text-[10px] gap-1'
    : 'px-2 py-0.5 text-xs gap-1';

  const iconSize = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3';

  if (status === 'unpaid') {
    return (
      <span className={`inline-flex items-center ${sizeClasses} rounded-full border font-medium bg-amber-50 border-amber-200 text-amber-700`}>
        <Clock className={iconSize} />
        Unpaid
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center ${sizeClasses} rounded-full border font-medium bg-emerald-50 border-emerald-200 text-emerald-700`}>
      <CreditCard className={iconSize} />
      Paid
    </span>
  );
}