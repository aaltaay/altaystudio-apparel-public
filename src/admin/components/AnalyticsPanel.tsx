import { useState, useEffect } from 'react';
import { RefreshCw, Eye, Users, ShoppingBag, DollarSign, TrendingUp, ArrowUpDown } from 'lucide-react';
import { fetchAnalytics, AnalyticsData, AnalyticsDateRange, CampaignAnalytics } from '../api';
import { WorldMap } from './WorldMap';

type SortField = 'campaign' | 'visits' | 'orders' | 'revenue' | 'conversionRate';
type SortDirection = 'asc' | 'desc';

export function AnalyticsPanel() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('30days');
  const [sortField, setSortField] = useState<SortField>('revenue');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAnalytics(dateRange);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dateRange]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedCampaigns = data?.campaigns
    ? [...data.campaigns].sort((a, b) => {
        const aVal = a[sortField];
        const bVal = b[sortField];
        const modifier = sortDirection === 'asc' ? 1 : -1;
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return aVal.localeCompare(bVal) * modifier;
        }
        return ((aVal as number) - (bVal as number)) * modifier;
      })
    : [];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const dateRangeOptions: { value: AnalyticsDateRange; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' },
    { value: 'all', label: 'All Time' },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Campaign Analytics</h2>
            <p className="text-sm text-slate-500 mt-1">
              Track traffic sources and conversion rates from your marketing campaigns
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-slate-200 overflow-hidden">
              {dateRangeOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setDateRange(option.value)}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                    dateRange === option.value
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 m-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="p-12 text-center">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto" />
          <p className="mt-2 text-slate-500">Loading analytics...</p>
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
            <StatCard
              icon={<Eye className="w-5 h-5" />}
              label="Page Views"
              value={data.totalPageViews.toLocaleString()}
              color="cyan"
            />
            <StatCard
              icon={<Users className="w-5 h-5" />}
              label="Unique Sessions"
              value={data.uniqueSessions.toLocaleString()}
              color="teal"
            />
            <StatCard
              icon={<ShoppingBag className="w-5 h-5" />}
              label="Orders"
              value={data.totalOrders.toLocaleString()}
              color="emerald"
            />
            <StatCard
              icon={<DollarSign className="w-5 h-5" />}
              label="Revenue"
              value={formatCurrency(data.totalRevenue)}
              color="rose"
            />
          </div>

          <div className="px-6 pb-2">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <TrendingUp className="w-4 h-4" />
              <span>
                Overall Conversion Rate: <strong>{formatPercent(data.overallConversionRate)}</strong>
              </span>
            </div>
          </div>

          <div className="p-6 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Campaign Performance</h3>
            {sortedCampaigns.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                <BarChartIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No campaign data yet</p>
                <p className="text-slate-400 text-xs mt-1">
                  Add UTM parameters to your links to track campaigns
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <SortableHeader
                        field="campaign"
                        label="Campaign"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                      <th className="text-left py-3 px-3 font-medium text-slate-500">Source</th>
                      <th className="text-left py-3 px-3 font-medium text-slate-500">Medium</th>
                      <SortableHeader
                        field="visits"
                        label="Visits"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                        align="right"
                      />
                      <SortableHeader
                        field="orders"
                        label="Orders"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                        align="right"
                      />
                      <SortableHeader
                        field="revenue"
                        label="Revenue"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                        align="right"
                      />
                      <SortableHeader
                        field="conversionRate"
                        label="Conv. Rate"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                        align="right"
                      />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedCampaigns.map((campaign, idx) => (
                      <CampaignRow key={idx} campaign={campaign} formatCurrency={formatCurrency} formatPercent={formatPercent} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="p-6 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Geographic Distribution</h3>
            <WorldMap data={data.countries || []} />
          </div>
        </>
      ) : null}
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: 'cyan' | 'teal' | 'emerald' | 'rose';
}

function StatCard({ icon, label, value, color }: StatCardProps) {
  const colorClasses = {
    cyan: 'from-cyan-500 to-cyan-600',
    teal: 'from-teal-500 to-teal-600',
    emerald: 'from-emerald-500 to-emerald-600',
    rose: 'from-rose-500 to-rose-600',
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-xl p-4 text-white`}>
      <div className="flex items-center gap-2 opacity-90 mb-1">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

interface SortableHeaderProps {
  field: SortField;
  label: string;
  currentField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  align?: 'left' | 'right';
}

function SortableHeader({ field, label, currentField, direction, onSort, align = 'left' }: SortableHeaderProps) {
  const isActive = currentField === field;
  return (
    <th
      className={`py-3 px-3 font-medium text-slate-500 cursor-pointer hover:text-slate-700 transition-colors ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
      onClick={() => onSort(field)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        {label}
        <ArrowUpDown className={`w-3 h-3 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
      </div>
    </th>
  );
}

interface CampaignRowProps {
  campaign: CampaignAnalytics;
  formatCurrency: (value: number) => string;
  formatPercent: (value: number) => string;
}

function CampaignRow({ campaign, formatCurrency, formatPercent }: CampaignRowProps) {
  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
      <td className="py-3 px-3">
        <span className="font-medium text-slate-900">{campaign.campaign}</span>
      </td>
      <td className="py-3 px-3 text-slate-600">{campaign.source}</td>
      <td className="py-3 px-3 text-slate-600">{campaign.medium}</td>
      <td className="py-3 px-3 text-right text-slate-600">{campaign.visits.toLocaleString()}</td>
      <td className="py-3 px-3 text-right text-slate-600">{campaign.orders.toLocaleString()}</td>
      <td className="py-3 px-3 text-right font-medium text-slate-900">{formatCurrency(campaign.revenue)}</td>
      <td className="py-3 px-3 text-right">
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
          campaign.conversionRate >= 5
            ? 'bg-emerald-100 text-emerald-700'
            : campaign.conversionRate >= 2
            ? 'bg-amber-100 text-amber-700'
            : 'bg-slate-100 text-slate-600'
        }`}>
          {formatPercent(campaign.conversionRate)}
        </span>
      </td>
    </tr>
  );
}

function BarChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  );
}
