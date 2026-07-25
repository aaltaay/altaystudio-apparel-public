import { ClipboardList, Palette, FlaskConical, Ticket, Megaphone, BarChart3, ShoppingBag, Store, Users } from 'lucide-react';

export type DashboardTab = 'orders' | 'design-review' | 'coupons' | 'leads' | 'campaigns' | 'analytics' | 'stores' | 'products' | 'testing';

interface TabNavigationProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  ordersCount?: number;
  designReviewCount?: number;
  couponsCount?: number;
  leadsCount?: number;
}

export function TabNavigation({
  activeTab,
  onTabChange,
  ordersCount,
  designReviewCount,
  couponsCount,
  leadsCount,
}: TabNavigationProps) {
  return (
    <div className="border-b border-slate-200 bg-white rounded-t-xl">
      <nav className="flex -mb-px" role="tablist">
        <button
          onClick={() => onTabChange('analytics')}
          role="tab"
          aria-selected={activeTab === 'analytics'}
          aria-controls="analytics-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'analytics'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <BarChart3 className="w-4 h-4" />
          Analytics
        </button>

        <button
          onClick={() => onTabChange('leads')}
          role="tab"
          aria-selected={activeTab === 'leads'}
          aria-controls="leads-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'leads'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <Users className="w-4 h-4" />
          Leads
          {leadsCount !== undefined && leadsCount > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-emerald-100 text-emerald-700">
              {leadsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onTabChange('orders')}
          role="tab"
          aria-selected={activeTab === 'orders'}
          aria-controls="orders-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'orders'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <ClipboardList className="w-4 h-4" />
          Orders & Fulfillment
          {ordersCount !== undefined && ordersCount > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-600">
              {ordersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onTabChange('design-review')}
          role="tab"
          aria-selected={activeTab === 'design-review'}
          aria-controls="design-review-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'design-review'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <Palette className="w-4 h-4" />
          Design Review
          {designReviewCount !== undefined && designReviewCount > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700">
              {designReviewCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onTabChange('coupons')}
          role="tab"
          aria-selected={activeTab === 'coupons'}
          aria-controls="coupons-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'coupons'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <Ticket className="w-4 h-4" />
          Coupons
          {couponsCount !== undefined && couponsCount > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-600">
              {couponsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => onTabChange('campaigns')}
          role="tab"
          aria-selected={activeTab === 'campaigns'}
          aria-controls="campaigns-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'campaigns'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <Megaphone className="w-4 h-4" />
          Campaigns
        </button>

        <button
          onClick={() => onTabChange('stores')}
          role="tab"
          aria-selected={activeTab === 'stores'}
          aria-controls="stores-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'stores'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <Store className="w-4 h-4" />
          Stores
        </button>

        <button
          onClick={() => onTabChange('products')}
          role="tab"
          aria-selected={activeTab === 'products'}
          aria-controls="products-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'products'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <ShoppingBag className="w-4 h-4" />
          Products
        </button>

        <button
          onClick={() => onTabChange('testing')}
          role="tab"
          aria-selected={activeTab === 'testing'}
          aria-controls="testing-panel"
          className={`
            flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors
            ${activeTab === 'testing'
              ? 'border-amber-500 text-amber-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }
          `}
        >
          <FlaskConical className="w-4 h-4" />
          Testing
        </button>
      </nav>
    </div>
  );
}