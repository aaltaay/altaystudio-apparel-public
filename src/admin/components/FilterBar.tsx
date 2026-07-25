import { Search } from 'lucide-react';
import { OrderFilter } from '../types';

interface FilterOption {
  value: OrderFilter;
  label: string;
  count?: number;
}

interface FilterBarProps {
  activeFilter: OrderFilter;
  onFilterChange: (filter: OrderFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterCounts?: Partial<Record<OrderFilter, number>>;
}

export function FilterBar({
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  filterCounts = {},
}: FilterBarProps) {
  const filters: FilterOption[] = [
    { value: 'all', label: 'All Orders', count: filterCounts.all },
    { value: 'pending_payment', label: 'Pending Payment', count: filterCounts.pending_payment },
    { value: 'needs_my_action', label: 'Needs My Action', count: filterCounts.needs_my_action },
    { value: 'waiting_on_customer', label: 'Waiting on Customer', count: filterCounts.waiting_on_customer },
    { value: 'awaiting_artwork', label: 'Awaiting Artwork', count: filterCounts.awaiting_artwork },
    { value: 'in_design_review', label: 'In Design Review', count: filterCounts.in_design_review },
    { value: 'in_production', label: 'In Production', count: filterCounts.in_production },
    { value: 'ready_to_ship', label: 'Ready to Ship', count: filterCounts.ready_to_ship },
    { value: 'at_risk', label: 'At Risk / Late', count: filterCounts.at_risk },
  ];

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by order ID, customer name, or email..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 outline-none transition-all text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => onFilterChange(filter.value)}
            className={`
              px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${activeFilter === filter.value
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }
            `}
          >
            {filter.label}
            {filter.count !== undefined && filter.count > 0 && (
              <span className={`ml-1.5 ${activeFilter === filter.value ? 'text-slate-300' : 'text-slate-400'}`}>
                ({filter.count})
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}