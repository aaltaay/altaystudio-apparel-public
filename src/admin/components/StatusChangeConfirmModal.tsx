import { useState, useEffect } from 'react';
import { X, ArrowRight, Bell, AlertTriangle, Loader2 } from 'lucide-react';
import { OrderStatus, ORDER_STATUS_LABELS } from '../types';

interface StatusChangeConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (notifyCustomer: boolean, notes?: string) => Promise<void>;
  orderReference: string;
  customerName: string;
  currentStatus: OrderStatus;
  newStatus: OrderStatus;
}

export function StatusChangeConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  orderReference,
  customerName,
  currentStatus,
  newStatus,
}: StatusChangeConfirmModalProps) {
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [notes, setNotes] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNotifyCustomer(shouldNotifyByDefault(newStatus));
      setNotes('');
    }
  }, [isOpen, newStatus]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConfirming) onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose, isConfirming]);

  const shouldNotifyByDefault = (status: OrderStatus): boolean => {
    const notificationStatuses: OrderStatus[] = [
      'waiting_for_customer',
      'in_production',
      'shipped',
    ];
    return notificationStatuses.includes(status);
  };

  const isMajorTransition = (status: OrderStatus): boolean => {
    return status === 'shipped' || status === 'in_production';
  };

  const getStatusColor = (status: OrderStatus): string => {
    if (status === 'on_hold') return 'bg-red-500';
    if (status === 'shipped') return 'bg-emerald-500';
    if (status === 'waiting_for_customer') return 'bg-amber-500';
    return 'bg-blue-500';
  };

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await onConfirm(notifyCustomer, notes.trim() || undefined);
      onClose();
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setIsConfirming(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={!isConfirming ? onClose : undefined} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 className="text-lg font-bold text-slate-900">Confirm Status Change</h2>
          <button
            onClick={onClose}
            disabled={isConfirming}
            className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-xs text-slate-500 mb-1">Order</p>
            <p className="text-sm font-bold text-slate-900">{orderReference}</p>
            <p className="text-sm text-slate-600">{customerName}</p>
          </div>

          <div className="flex items-center justify-center gap-4">
            <div className="text-center">
              <span className={`inline-block px-3 py-1.5 rounded-full text-xs font-medium text-white ${getStatusColor(currentStatus)}`}>
                {ORDER_STATUS_LABELS[currentStatus]}
              </span>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400" />
            <div className="text-center">
              <span className={`inline-block px-3 py-1.5 rounded-full text-xs font-medium text-white ${getStatusColor(newStatus)}`}>
                {ORDER_STATUS_LABELS[newStatus]}
              </span>
            </div>
          </div>

          {isMajorTransition(newStatus) && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800">
                  {newStatus === 'shipped' ? 'Final Status' : 'Major Milestone'}
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  {newStatus === 'shipped'
                    ? 'This will mark the order as complete. This action is typically irreversible.'
                    : 'This indicates significant progress on the order.'}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-sm resize-none"
              placeholder="Add a note for this status change..."
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyCustomer}
              onChange={(e) => setNotifyCustomer(e.target.checked)}
              className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-700">Notify customer of this status change</span>
            </div>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isConfirming}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirming}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {isConfirming ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating...
              </>
            ) : (
              'Confirm Change'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
