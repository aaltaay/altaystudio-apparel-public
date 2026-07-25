import { useState } from 'react';
import { Search, Plus, ToggleLeft, ToggleRight, Trash2, Copy, Check, ChevronUp, ChevronDown, Calendar, Percent, Gift } from 'lucide-react';
import { Coupon, CouponFilter, CouponStats } from '../types';
import { DateDisplay } from './DateDisplay';

interface CouponsTableProps {
  coupons: Coupon[];
  stats: CouponStats;
  isLoading: boolean;
  activeFilter: CouponFilter;
  searchQuery: string;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  onFilterChange: (filter: CouponFilter) => void;
  onSearchChange: (query: string) => void;
  onSort: (column: string) => void;
  onToggleActive: (coupon: Coupon) => void;
  onDelete: (coupon: Coupon) => void;
  onCreateNew: () => void;
}

const FILTER_LABELS: Record<CouponFilter, string> = {
  all: 'All',
  active: 'Active',
  inactive: 'Inactive',
  expired: 'Expired',
  promo: 'Promo',
  manual: 'Manual',
};

export function CouponsTable({
  coupons,
  stats,
  isLoading,
  activeFilter,
  searchQuery,
  sortBy,
  sortDirection,
  onFilterChange,
  onSearchChange,
  onSort,
  onToggleActive,
  onDelete,
  onCreateNew,
}: CouponsTableProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const isExpired = (coupon: Coupon) => {
    if (!coupon.expires_at) return false;
    return new Date(coupon.expires_at) < new Date();
  };

  const getDiscountLabel = (coupon: Coupon) => {
    if (coupon.discount_type === 'free') {
      return '100% OFF';
    }
    return `${coupon.discount_percent || 0}% OFF`;
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return null;
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    );
  };

  return (
    <div>
      <div className="p-4 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by code, description, or email..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
          <button
            onClick={onCreateNew}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Coupon
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {(Object.keys(FILTER_LABELS) as CouponFilter[]).map((filter) => {
            const count = filter === 'all' ? stats.total :
              filter === 'active' ? stats.active :
              filter === 'expired' ? stats.expired :
              filter === 'promo' ? stats.promo :
              filter === 'manual' ? stats.manual :
              stats.total - stats.active;

            return (
              <button
                key={filter}
                onClick={() => onFilterChange(filter)}
                className={`
                  px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                  ${activeFilter === filter
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }
                `}
              >
                {FILTER_LABELS[filter]}
                <span className="ml-1.5 opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50">
              <th
                onClick={() => onSort('code')}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-1">
                  Code
                  <SortIcon column="code" />
                </div>
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Discount
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Type
              </th>
              <th
                onClick={() => onSort('usage_count')}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-1">
                  Uses
                  <SortIcon column="usage_count" />
                </div>
              </th>
              <th
                onClick={() => onSort('expires_at')}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-1">
                  Expires
                  <SortIcon column="expires_at" />
                </div>
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Status
              </th>
              <th
                onClick={() => onSort('created_at')}
                className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-1">
                  Created
                  <SortIcon column="created_at" />
                </div>
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-500">
                    <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                    Loading coupons...
                  </div>
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                  {searchQuery ? 'No coupons match your search' : 'No coupons found'}
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => {
                const expired = isExpired(coupon);
                return (
                  <tr
                    key={coupon.id}
                    className={`
                      border-b border-slate-100 hover:bg-slate-50 transition-colors
                      ${expired || !coupon.is_active ? 'opacity-60' : ''}
                    `}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <code className="px-2 py-1 bg-slate-100 rounded text-sm font-mono font-semibold text-slate-900">
                          {coupon.code}
                        </code>
                        <button
                          onClick={() => handleCopyCode(coupon.code)}
                          className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                          title="Copy code"
                        >
                          {copiedCode === coupon.code ? (
                            <Check className="w-4 h-4 text-green-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {coupon.description && (
                        <p className="mt-1 text-xs text-slate-500 max-w-xs truncate">
                          {coupon.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {coupon.discount_type === 'free' ? (
                          <Gift className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Percent className="w-4 h-4 text-blue-600" />
                        )}
                        <span className={`
                          text-sm font-semibold
                          ${coupon.discount_type === 'free' ? 'text-emerald-600' : 'text-blue-600'}
                        `}>
                          {getDiscountLabel(coupon)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`
                        px-2 py-1 rounded-full text-xs font-medium
                        ${coupon.is_promo
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                        }
                      `}>
                        {coupon.is_promo ? 'Promo' : 'Manual'}
                      </span>
                      {coupon.email && (
                        <p className="mt-1 text-xs text-slate-500 truncate max-w-[150px]" title={coupon.email}>
                          {coupon.email}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-slate-700 tabular-nums">
                        {coupon.usage_count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {coupon.expires_at ? (
                        <div className="flex items-center gap-1.5">
                          <Calendar className={`w-4 h-4 ${expired ? 'text-red-500' : 'text-slate-400'}`} />
                          <span className={`text-sm ${expired ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                            <DateDisplay date={coupon.expires_at} showRelative={false} />
                          </span>
                          {expired && (
                            <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded">
                              Expired
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">Never</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`
                        px-2 py-1 rounded-full text-xs font-medium
                        ${coupon.is_active && !expired
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-500'
                        }
                      `}>
                        {coupon.is_active && !expired ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      <DateDisplay date={coupon.created_at} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onToggleActive(coupon)}
                          className={`
                            p-2 rounded-lg transition-colors
                            ${coupon.is_active
                              ? 'text-green-600 hover:bg-green-50'
                              : 'text-slate-400 hover:bg-slate-100'
                            }
                          `}
                          title={coupon.is_active ? 'Deactivate' : 'Activate'}
                        >
                          {coupon.is_active ? (
                            <ToggleRight className="w-5 h-5" />
                          ) : (
                            <ToggleLeft className="w-5 h-5" />
                          )}
                        </button>
                        <button
                          onClick={() => onDelete(coupon)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {stats.totalUsage > 0 && (
        <div className="p-4 border-t border-slate-200 bg-slate-50/50">
          <p className="text-sm text-slate-600">
            Total coupon usage: <span className="font-semibold text-slate-900">{stats.totalUsage}</span> redemptions
          </p>
        </div>
      )}
    </div>
  );
}
