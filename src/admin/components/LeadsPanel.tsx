import { useState, useEffect, useCallback } from 'react';
import { Search, Copy, Check, ChevronUp, ChevronDown, RefreshCw, Mail, Ticket, ExternalLink, Phone, Filter } from 'lucide-react';
import { DateDisplay } from './DateDisplay';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

interface LeadCoupon {
  code: string;
  is_active: boolean;
  usage_count: number;
  max_uses: number | null;
  expires_at: string | null;
  discount_percent: number | null;
  discount_type: string;
  applicable_products: string[] | null;
  created_at: string;
}

interface Lead {
  id: string;
  email: string | null;
  phone: string | null;
  source: string;
  coupon_code: string | null;
  status: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  created_at: string;
  coupon: LeadCoupon | null;
  coupon_status: 'active' | 'used' | 'expired' | 'inactive' | 'no_coupon';
}

interface LeadStats {
  total: number;
  active: number;
  used: number;
  expired: number;
  sources: string[];
}

type LeadFilter = 'all' | 'active' | 'used' | 'expired';

const FILTER_LABELS: Record<LeadFilter, string> = {
  all: 'All',
  active: 'Active',
  used: 'Redeemed',
  expired: 'Expired',
};

const SOURCE_LABELS: Record<string, string> = {
  promo_popup: 'Promo Popup',
  city_of_oaks: 'City of Oaks',
};

function formatSourceLabel(source: string): string {
  return SOURCE_LABELS[source] || source.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits[0] === '1') {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return phone;
}

export function LeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats>({ total: 0, active: 0, used: 0, expired: 0, sources: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<LeadFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') params.set('filter', filter);
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      if (search) params.set('search', search);
      params.set('sortBy', sortBy);
      params.set('sortDirection', sortDirection);

      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-leads?${params}`, {
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      setLeads(data.leads || []);
      setStats(data.stats || { total: 0, active: 0, used: 0, expired: 0, sources: [] });
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filter, sourceFilter, search, sortBy, sortDirection]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return null;
    return sortDirection === 'asc'
      ? <ChevronUp className="w-3.5 h-3.5" />
      : <ChevronDown className="w-3.5 h-3.5" />;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Active</span>;
      case 'used':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Redeemed</span>;
      case 'expired':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">Expired</span>;
      case 'inactive':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Inactive</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">No Coupon</span>;
    }
  };

  const conversionRate = stats.total > 0 ? ((stats.used / stats.total) * 100).toFixed(1) : '0';

  return (
    <div className="p-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`p-4 rounded-xl border text-left transition-all ${filter === 'all' ? 'border-slate-900 bg-slate-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Mail className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-500">Total Leads</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
        </button>

        <button
          onClick={() => setFilter('active')}
          className={`p-4 rounded-xl border text-left transition-all ${filter === 'active' ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Ticket className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-medium text-slate-500">Active Coupons</span>
          </div>
          <span className="text-2xl font-bold text-emerald-700">{stats.active}</span>
        </button>

        <button
          onClick={() => setFilter('used')}
          className={`p-4 rounded-xl border text-left transition-all ${filter === 'used' ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
        >
          <div className="flex items-center gap-2 mb-1">
            <Check className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-medium text-slate-500">Redeemed</span>
          </div>
          <span className="text-2xl font-bold text-blue-700">{stats.used}</span>
        </button>

        <div className="p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-1">
            <ExternalLink className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-500">Conversion</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">{conversionRate}%</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, phone, or coupon..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-300"
          />
        </div>

        {stats.sources.length > 0 && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="all">All Sources</option>
              {stats.sources.map((src) => (
                <option key={src} value={src}>{formatSourceLabel(src)}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
          {(Object.keys(FILTER_LABELS) as LeadFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                filter === f
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>

        <button
          onClick={fetchLeads}
          disabled={isLoading}
          className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th
                className="text-left px-4 py-3 font-medium text-slate-600 cursor-pointer hover:text-slate-900"
                onClick={() => handleSort('email')}
              >
                <div className="flex items-center gap-1">
                  Email <SortIcon column="email" />
                </div>
              </th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Phone</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Coupon Code</th>
              <th
                className="text-left px-4 py-3 font-medium text-slate-600 cursor-pointer hover:text-slate-900"
                onClick={() => handleSort('coupon_status')}
              >
                <div className="flex items-center gap-1">
                  Status <SortIcon column="coupon_status" />
                </div>
              </th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Source</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">UTM</th>
              <th
                className="text-left px-4 py-3 font-medium text-slate-600 cursor-pointer hover:text-slate-900"
                onClick={() => handleSort('created_at')}
              >
                <div className="flex items-center gap-1">
                  Signed Up <SortIcon column="created_at" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading leads...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                  No leads found
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3">
                    {lead.email ? (
                      <span className="font-medium text-slate-900">{lead.email}</span>
                    ) : (
                      <span className="text-slate-400">--</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {lead.phone ? (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span className="text-sm text-slate-700">{formatPhoneNumber(lead.phone)}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400">--</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {lead.coupon_code ? (
                      <div className="flex items-center gap-1.5">
                        <code className="px-2 py-0.5 bg-slate-100 rounded text-xs font-mono text-slate-700">
                          {lead.coupon_code}
                        </code>
                        <button
                          onClick={() => handleCopyCode(lead.coupon_code!)}
                          className="p-1 rounded hover:bg-slate-200 transition-colors"
                          title="Copy code"
                        >
                          {copiedCode === lead.coupon_code ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-400">--</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {getStatusBadge(lead.coupon_status)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-slate-500">{formatSourceLabel(lead.source) || '--'}</span>
                  </td>
                  <td className="px-4 py-3">
                    {lead.utm_source ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs text-slate-600">{lead.utm_source}</span>
                        {lead.utm_medium && (
                          <span className="text-[10px] text-slate-400">{lead.utm_medium}{lead.utm_campaign ? ` / ${lead.utm_campaign}` : ''}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Direct</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    <DateDisplay date={lead.created_at} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
