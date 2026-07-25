import { useState } from 'react';
import { ChevronUp, ChevronDown, ExternalLink, MapPin, Package, MessageCircle, Trash2, Megaphone, ShoppingBag } from 'lucide-react';
import { OrderWithDetails, getDaysSinceOrder, isCustomerResponsibility } from '../types';
import { OrderStatusBadge, ResponsibilityBadge, SLABadge, ProductionStatusBadge, PaymentStatusBadge } from './StatusBadge';
import { DateDisplay } from './DateDisplay';
import { OrderProgressTracker } from './OrderProgressTracker';

interface OrdersTableProps {
  orders: OrderWithDetails[];
  isLoading: boolean;
  onOrderClick: (order: OrderWithDetails) => void;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  onSort: (column: string) => void;
  selectedOrderIds: Set<string>;
  onSelectionChange: (orderIds: Set<string>) => void;
  onDeleteOrder: (orderId: string) => void;
}

export function OrdersTable({
  orders,
  isLoading,
  onOrderClick,
  sortBy,
  sortDirection,
  onSort,
  selectedOrderIds,
  onSelectionChange,
  onDeleteOrder,
}: OrdersTableProps) {
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [expandedProgress, setExpandedProgress] = useState<Set<string>>(new Set());

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      onSelectionChange(new Set(orders.map(o => o.id)));
    } else {
      onSelectionChange(new Set());
    }
  };

  const handleSelectOne = (orderId: string, checked: boolean) => {
    const next = new Set(selectedOrderIds);
    if (checked) {
      next.add(orderId);
    } else {
      next.delete(orderId);
    }
    onSelectionChange(next);
  };

  const allSelected = orders.length > 0 && orders.every(o => selectedOrderIds.has(o.id));
  const someSelected = orders.some(o => selectedOrderIds.has(o.id));

  const toggleNotes = (orderId: string) => {
    setExpandedNotes(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const toggleProgress = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedProgress(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const SortHeader = ({ column, children }: { column: string; children: React.ReactNode }) => {
    const isActive = sortBy === column;
    return (
      <button
        onClick={() => onSort(column)}
        className="flex items-center gap-1 hover:text-slate-900 transition-colors group"
      >
        {children}
        <span className={`transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`}>
          {sortDirection === 'asc' ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>
    );
  };

  const getRowClassName = (order: OrderWithDetails) => {
    const days = getDaysSinceOrder(order.order_date);
    if (days >= 10) return 'bg-red-50/50';
    if (days >= 5) return 'bg-orange-50/50';
    return '';
  };

  const formatSizes = (sizes: Record<string, number>) => {
    if (!sizes || Object.keys(sizes).length === 0) return '-';
    return Object.entries(sizes)
      .filter(([, qty]) => qty > 0)
      .map(([size, qty]) => `${size}: ${qty}`)
      .join(', ');
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin mb-4" />
          <span className="text-sm">Loading orders...</span>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <Package className="w-12 h-12 mb-4" />
          <span className="text-sm">No orders found</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1200px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="py-3 px-4 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <SortHeader column="order_reference">Order</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <SortHeader column="order_date">Date</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <SortHeader column="customer_name">Customer</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Product
              </th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <SortHeader column="quantity">Qty</SortHeader>
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Status
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Owner
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Production
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Shipping
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                SLA
              </th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Notes
              </th>
              <th className="py-3 px-4 w-12 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => {
              const days = getDaysSinceOrder(order.order_date);
              const isCustomer = isCustomerResponsibility(order.order_status);
              const isProgressExpanded = expandedProgress.has(order.id);

              return (
                <>
                  <tr
                    key={order.id}
                    className={`hover:bg-slate-50/50 transition-colors cursor-pointer ${getRowClassName(order)} ${selectedOrderIds.has(order.id) ? 'bg-blue-50/50' : ''}`}
                    onClick={() => onOrderClick(order)}
                  >
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedOrderIds.has(order.id)}
                        onChange={(e) => handleSelectOne(order.id, e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          className="flex items-center gap-1.5 text-sm font-mono font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOrderClick(order);
                          }}
                        >
                          {order.order_reference}
                          <ExternalLink className="w-3 h-3" />
                        </button>
                        {order.payment_status === 'unpaid' && (
                          <PaymentStatusBadge status="unpaid" />
                        )}
                        {order.order_type === 'store' && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium" title="Shop order">
                            <ShoppingBag className="w-3 h-3" />
                            Shop
                          </span>
                        )}
                        {order.utm_campaign && (
                          <span
                            className="flex items-center gap-1 px-1.5 py-0.5 bg-teal-100 text-teal-700 rounded-full text-xs font-medium"
                            title={`Campaign: ${order.utm_campaign}${order.utm_source ? ` | Source: ${order.utm_source}` : ''}`}
                          >
                            <Megaphone className="w-3 h-3" />
                            {order.utm_campaign.length > 12 ? `${order.utm_campaign.slice(0, 12)}...` : order.utm_campaign}
                          </span>
                        )}
                        {order.unread_message_count !== undefined && order.unread_message_count > 0 && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            <MessageCircle className="w-3 h-3" />
                            {order.unread_message_count}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600">
                      <DateDisplay date={order.order_date} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-slate-900 truncate max-w-[150px]">
                        {order.customer_name}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[150px]">
                        {order.customer_email}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm text-slate-900">
                        {order.product_type}
                      </div>
                      <div className="text-xs text-slate-500">
                        {order.color} - {order.print_location}
                      </div>
                      {order.sizes && Object.keys(order.sizes).length > 0 && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {formatSizes(order.sizes)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-sm font-semibold text-slate-900 tabular-nums">
                        {order.quantity}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-2">
                        <OrderStatusBadge status={order.order_status} size="sm" />
                        <button
                          onClick={(e) => toggleProgress(order.id, e)}
                          className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                        >
                          {isProgressExpanded ? (
                            <>
                              <ChevronUp className="w-3 h-3" />
                              Hide Progress
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3 h-3" />
                              Show Progress
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <ResponsibilityBadge isCustomerAction={isCustomer} />
                    </td>
                    <td className="py-3 px-4">
                      <ProductionStatusBadge status={order.production_status} size="sm" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-sm text-slate-600">
                        {order.shipping_method === 'pickup' ? (
                          <>
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>Pickup</span>
                          </>
                        ) : (
                          <>
                            <Package className="w-3.5 h-3.5 text-slate-400" />
                            <span>Ship</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <SLABadge daysSinceOrder={days} />
                    </td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      {order.notes ? (
                        <button
                          onClick={() => toggleNotes(order.id)}
                          className="text-xs text-slate-500 hover:text-slate-700 truncate max-w-[120px] block text-left"
                          title={order.notes}
                        >
                          {expandedNotes.has(order.id) ? order.notes : `${order.notes.slice(0, 30)}...`}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onDeleteOrder(order.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete order"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  {isProgressExpanded && (
                    <tr key={`${order.id}-progress`} className="bg-slate-50/30">
                      <td colSpan={13} className="py-4 px-6">
                        <OrderProgressTracker status={order.order_status} variant="compact" />
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}