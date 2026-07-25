import { useState } from 'react';
import { X, Sparkles, Percent, Gift, Calendar, FileText, Loader2 } from 'lucide-react';
import { CouponDiscountType } from '../types';

interface CreateCouponModalProps {
  isOpen: boolean;
  isCreating: boolean;
  onClose: () => void;
  onCreate: (params: {
    code: string;
    discount_type: CouponDiscountType;
    discount_percent?: number;
    description?: string;
    expires_at?: string;
  }) => void;
}

function generateRandomCode(length: number = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function CreateCouponModal({
  isOpen,
  isCreating,
  onClose,
  onCreate,
}: CreateCouponModalProps) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percent');
  const [discountPercent, setDiscountPercent] = useState(10);
  const [description, setDescription] = useState('');
  const [hasExpiration, setHasExpiration] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerateCode = () => {
    setCode(generateRandomCode());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      setError('Coupon code is required');
      return;
    }

    if (trimmedCode.length < 3) {
      setError('Code must be at least 3 characters');
      return;
    }

    if (discountType === 'percent' && (discountPercent < 1 || discountPercent > 100)) {
      setError('Discount percentage must be between 1 and 100');
      return;
    }

    onCreate({
      code: trimmedCode,
      discount_type: discountType,
      discount_percent: discountType === 'percent' ? discountPercent : undefined,
      description: description.trim() || undefined,
      expires_at: hasExpiration && expiresAt ? new Date(expiresAt).toISOString() : undefined,
    });
  };

  const resetForm = () => {
    setCode('');
    setDiscountType('percent');
    setDiscountPercent(10);
    setDescription('');
    setHasExpiration(false);
    setExpiresAt('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 rounded-t-2xl">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold text-slate-900">Create New Coupon</h2>
          <p className="text-sm text-slate-500 mt-1">Create a discount code for your customers</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g., SUMMER20"
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                maxLength={20}
              />
              <button
                type="button"
                onClick={handleGenerateCode}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Generate
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Discount Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDiscountType('percent')}
                className={`
                  flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 transition-all
                  ${discountType === 'percent'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }
                `}
              >
                <Percent className="w-5 h-5" />
                <span className="font-medium">Percentage</span>
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('free')}
                className={`
                  flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 transition-all
                  ${discountType === 'free'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }
                `}
              >
                <Gift className="w-5 h-5" />
                <span className="font-medium">100% Free</span>
              </button>
            </div>
          </div>

          {discountType === 'percent' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Discount Percentage
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  min={1}
                  max={100}
                  className="w-full px-4 py-2.5 pr-12 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">%</span>
              </div>
              <div className="flex gap-2 mt-2">
                {[10, 20, 30, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`
                      flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors
                      ${discountPercent === pct
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }
                    `}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Description (optional)
              </div>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Internal note about this coupon"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              maxLength={100}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Calendar className="w-4 h-4" />
                Expiration Date
              </label>
              <button
                type="button"
                onClick={() => setHasExpiration(!hasExpiration)}
                className={`
                  relative w-10 h-6 rounded-full transition-colors
                  ${hasExpiration ? 'bg-slate-900' : 'bg-slate-200'}
                `}
              >
                <div className={`
                  absolute top-1 w-4 h-4 rounded-full bg-white transition-transform shadow-sm
                  ${hasExpiration ? 'translate-x-5' : 'translate-x-1'}
                `} />
              </button>
            </div>
            {hasExpiration && (
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isCreating}
              className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || !code.trim()}
              className="flex-1 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Coupon'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
