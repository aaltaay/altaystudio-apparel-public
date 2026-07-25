import { useState, useEffect, useCallback, useRef } from 'react';
import { Trash2, AlertTriangle, X, Package, Clock, Truck, CheckCircle2, TrendingUp, AlertCircle } from 'lucide-react';
import { AdminAuth, isAdminAuthenticated } from './AdminAuth';
import { AdminLayout } from './AdminLayout';
import { TabNavigation, DashboardTab } from './components/TabNavigation';
import { FilterBar } from './components/FilterBar';
import { OrdersTable } from './components/OrdersTable';
import { DesignReviewTable } from './components/DesignReviewTable';
import { OrderDetailModal } from './components/OrderDetailModal';
import { TestingPanel } from './components/TestingPanel';
import { CouponsTable } from './components/CouponsTable';
import { CreateCouponModal } from './components/CreateCouponModal';
import { CampaignsPanel } from './components/CampaignsPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { StoreProductsPanel } from './components/StoreProductsPanel';
import { StoresPanel } from './components/StoresPanel';
import { LeadsPanel } from './components/LeadsPanel';
import {
  OrderWithDetails, OrderFilter, OrderStatus, ProductionStatus, IssueType,
  Coupon, CouponFilter, CouponStats, CouponDiscountType
} from './types';
import {
  fetchOrders, updateOrder, updateOrderStatus, updateDesignReview,
  fetchDesignReviewQueue, getArtworkDownloadUrl, deleteOrders,
  fetchCoupons, createCoupon, updateCoupon, deleteCoupon
} from './api';

const POLL_INTERVAL = 30000;

interface DeleteConfirmModalProps {
  isOpen: boolean;
  orderCount: number;
  orderReferences: string[];
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirmModal({
  isOpen,
  orderCount,
  orderReferences,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4 mb-6">
          <div className="p-3 bg-red-100 rounded-full">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Delete {orderCount === 1 ? 'Order' : `${orderCount} Orders`}</h3>
            <p className="text-sm text-slate-500 mt-1">
              This action cannot be undone. All order data including artwork, messages, and history will be permanently deleted.
            </p>
          </div>
        </div>

        {orderReferences.length > 0 && orderReferences.length <= 5 && (
          <div className="mb-6 p-3 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500 mb-2">Orders to be deleted:</p>
            <div className="flex flex-wrap gap-2">
              {orderReferences.map(ref => (
                <span key={ref} className="px-2 py-1 bg-white border border-slate-200 rounded text-xs font-mono text-slate-700">
                  {ref}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 bg-red-600 rounded-lg text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isDeleting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Delete
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => isAdminAuthenticated());
  const [activeTab, setActiveTab] = useState<DashboardTab>('analytics');
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [designReviewOrders, setDesignReviewOrders] = useState<OrderWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] = useState<OrderFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('order_date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [couponStats, setCouponStats] = useState<CouponStats>({ total: 0, active: 0, expired: 0, promo: 0, manual: 0, totalUsage: 0 });
  const [couponFilter, setCouponFilter] = useState<CouponFilter>('all');
  const [couponSearch, setCouponSearch] = useState('');
  const [couponSortBy, setCouponSortBy] = useState('created_at');
  const [couponSortDirection, setCouponSortDirection] = useState<'asc' | 'desc'>('desc');
  const [isCouponsLoading, setIsCouponsLoading] = useState(false);
  const [showCreateCouponModal, setShowCreateCouponModal] = useState(false);
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);
  const [isDeletingCoupon, setIsDeletingCoupon] = useState(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const loadOrders = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    setError(null);

    try {
      const [ordersResponse, designReviewResponse] = await Promise.all([
        fetchOrders({
          filter: activeFilter,
          search: searchQuery,
          sortBy,
          sortDirection,
        }),
        fetchDesignReviewQueue(),
      ]);

      setOrders(ordersResponse.orders);
      setDesignReviewOrders(designReviewResponse);
      setLastRefresh(new Date());
      return ordersResponse.orders;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load orders';
      console.error('Failed to load orders:', err);
      setError(message);
      return [];
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [activeFilter, searchQuery, sortBy, sortDirection]);

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
    }
  }, [isAuthenticated, loadOrders]);

  useEffect(() => {
    if (isAuthenticated) {
      pollIntervalRef.current = setInterval(() => {
        loadOrders(true);
      }, POLL_INTERVAL);
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [isAuthenticated, loadOrders]);

  const handleRefresh = async () => {
    const freshOrders = await loadOrders(true);

    if (selectedOrder && freshOrders.length > 0) {
      const updatedOrder = freshOrders.find(o => o.id === selectedOrder.id);
      if (updatedOrder) {
        setSelectedOrder(updatedOrder);
      }
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortDirection('desc');
    }
  };

  const handleOrderClick = (order: OrderWithDetails) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus, notifyCustomer: boolean, notes?: string) => {
    try {
      await updateOrderStatus(orderId, status, notifyCustomer, notes);

      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, order_status: status } : null);
      }

      await loadOrders(true);
    } catch (error) {
      console.error('Failed to update order status:', error);
      throw error;
    }
  };

  const handleUpdateProductionStatus = async (orderId: string, status: ProductionStatus) => {
    try {
      await updateOrder(orderId, { production_status: status });
      await loadOrders(true);

      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, production_status: status } : null);
      }
    } catch (error) {
      console.error('Failed to update production status:', error);
      alert('Failed to update production status. Please try again.');
    }
  };

  const handleUpdateNotes = async (orderId: string, notes: string) => {
    try {
      await updateOrder(orderId, { notes });
      await loadOrders(true);

      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, notes } : null);
      }
    } catch (error) {
      console.error('Failed to update notes:', error);
      alert('Failed to update notes. Please try again.');
    }
  };

  const handleUpdateDesignReview = async (orderId: string, updates: {
    file_quality?: 'good' | 'needs_fix';
    issues?: IssueType[];
    issue_details?: string;
    customer_contacted?: boolean;
    internal_notes?: string;
  }) => {
    try {
      await updateDesignReview(orderId, updates);
      await loadOrders(true);
    } catch (error) {
      console.error('Failed to update design review:', error);
      alert('Failed to update design review. Please try again.');
    }
  };

  const handleDownloadArtwork = async (order: OrderWithDetails) => {
    const customerUploads = order.artwork?.filter(a => a.file_type === 'customer_upload') || [];

    if (customerUploads.length === 0) {
      alert('No artwork files available for download.');
      return;
    }

    for (const artwork of customerUploads) {
      try {
        const url = await getArtworkDownloadUrl(artwork.storage_path);
        const link = document.createElement('a');
        link.href = url;
        link.download = artwork.file_name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (error) {
        console.error('Failed to download artwork:', error);
        alert(`Failed to download ${artwork.file_name}. Please try again.`);
      }
    }
  };

  const handleDeleteOrder = (orderId: string) => {
    setPendingDeleteIds([orderId]);
    setShowDeleteConfirm(true);
  };

  const handleBulkDelete = () => {
    setPendingDeleteIds(Array.from(selectedOrderIds));
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (pendingDeleteIds.length === 0) return;

    setIsDeleting(true);
    try {
      const result = await deleteOrders(pendingDeleteIds);

      if (result.failedCount > 0) {
        alert(`Deleted ${result.deletedCount} orders. Failed to delete ${result.failedCount} orders.`);
      }

      setSelectedOrderIds(new Set());
      setPendingDeleteIds([]);
      setShowDeleteConfirm(false);

      if (selectedOrder && pendingDeleteIds.includes(selectedOrder.id)) {
        setIsModalOpen(false);
        setSelectedOrder(null);
      }

      await loadOrders(true);
    } catch (error) {
      console.error('Failed to delete orders:', error);
      alert('Failed to delete orders. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
    setPendingDeleteIds([]);
  };

  const getDeleteOrderReferences = () => {
    return orders
      .filter(o => pendingDeleteIds.includes(o.id))
      .map(o => o.order_reference);
  };

  const loadCoupons = useCallback(async () => {
    setIsCouponsLoading(true);
    try {
      const response = await fetchCoupons({
        filter: couponFilter,
        search: couponSearch,
        sortBy: couponSortBy,
        sortDirection: couponSortDirection,
      });
      setCoupons(response.coupons);
      setCouponStats(response.stats);
    } catch (err) {
      console.error('Failed to load coupons:', err);
    } finally {
      setIsCouponsLoading(false);
    }
  }, [couponFilter, couponSearch, couponSortBy, couponSortDirection]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'coupons') {
      loadCoupons();
    }
  }, [isAuthenticated, activeTab, loadCoupons]);

  const handleCouponSort = (column: string) => {
    if (couponSortBy === column) {
      setCouponSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setCouponSortBy(column);
      setCouponSortDirection('desc');
    }
  };

  const handleToggleCouponActive = async (coupon: Coupon) => {
    try {
      await updateCoupon(coupon.id, { is_active: !coupon.is_active });
      await loadCoupons();
    } catch (err) {
      console.error('Failed to toggle coupon:', err);
      alert('Failed to update coupon. Please try again.');
    }
  };

  const handleDeleteCoupon = (coupon: Coupon) => {
    setCouponToDelete(coupon);
  };

  const handleConfirmDeleteCoupon = async () => {
    if (!couponToDelete) return;

    setIsDeletingCoupon(true);
    try {
      await deleteCoupon(couponToDelete.id);
      setCouponToDelete(null);
      await loadCoupons();
    } catch (err) {
      console.error('Failed to delete coupon:', err);
      alert('Failed to delete coupon. Please try again.');
    } finally {
      setIsDeletingCoupon(false);
    }
  };

  const handleCreateCoupon = async (params: {
    code: string;
    discount_type: CouponDiscountType;
    discount_percent?: number;
    description?: string;
    expires_at?: string;
  }) => {
    setIsCreatingCoupon(true);
    try {
      await createCoupon(params);
      setShowCreateCouponModal(false);
      await loadCoupons();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create coupon';
      alert(message);
    } finally {
      setIsCreatingCoupon(false);
    }
  };

  const paidOrders = orders.filter(o => o.payment_status !== 'unpaid');
  const unpaidOrders = orders.filter(o => o.payment_status === 'unpaid');

  const filterCounts: Partial<Record<OrderFilter, number>> = {
    all: paidOrders.length,
    pending_payment: unpaidOrders.length,
    needs_my_action: paidOrders.filter(o =>
      !['waiting_for_customer', 'shipped'].includes(o.order_status)
    ).length,
    waiting_on_customer: paidOrders.filter(o =>
      ['waiting_for_customer'].includes(o.order_status)
    ).length,
    awaiting_artwork: paidOrders.filter(o => o.order_status === 'order_received').length,
    in_design_review: paidOrders.filter(o =>
      ['order_received', 'send_mockups'].includes(o.order_status)
    ).length,
    in_production: paidOrders.filter(o => o.order_status === 'in_production').length,
    ready_to_ship: paidOrders.filter(o => o.order_status === 'in_production').length,
    at_risk: paidOrders.filter(o => {
      const days = Math.floor((Date.now() - new Date(o.order_date).getTime()) / (1000 * 60 * 60 * 24));
      return days >= 5 && !['shipped'].includes(o.order_status);
    }).length,
  };

  if (!isAuthenticated) {
    return <AdminAuth onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  return (
    <AdminLayout
      lastRefresh={lastRefresh}
      isRefreshing={isRefreshing}
      onRefresh={handleRefresh}
      onLogout={handleLogout}
    >
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 shadow-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl p-6 border border-blue-200/50 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-105"
          onClick={() => setActiveFilter('all')}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Package className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-sm font-semibold text-blue-700 mb-1">Total Orders</p>
          <p className="text-3xl font-bold text-blue-900">{orders.length}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 rounded-2xl p-6 border border-amber-200/50 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-105"
          onClick={() => setActiveFilter('in_design_review')}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-amber-600 flex items-center justify-center shadow-lg shadow-amber-600/30">
              <Clock className="w-6 h-6 text-white" />
            </div>
            {designReviewOrders.length > 0 && (
              <div className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs font-bold flex items-center justify-center animate-pulse">
                {designReviewOrders.length}
              </div>
            )}
          </div>
          <p className="text-sm font-semibold text-amber-700 mb-1">Pending Reviews</p>
          <p className="text-3xl font-bold text-amber-900">{designReviewOrders.length}</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl p-6 border border-emerald-200/50 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-105"
          onClick={() => setActiveFilter('in_production')}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/30">
              <Truck className="w-6 h-6 text-white" />
            </div>
          </div>
          <p className="text-sm font-semibold text-emerald-700 mb-1">In Production</p>
          <p className="text-3xl font-bold text-emerald-900">
            {orders.filter(o => o.order_status === 'in_production').length}
          </p>
        </div>

        <div className="bg-gradient-to-br from-violet-50 to-violet-100/50 rounded-2xl p-6 border border-violet-200/50 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer hover:scale-105"
          onClick={() => setActiveFilter('at_risk')}>
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 rounded-xl bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            {filterCounts.at_risk! > 0 && (
              <div className="w-6 h-6 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center animate-pulse">
                {filterCounts.at_risk}
              </div>
            )}
          </div>
          <p className="text-sm font-semibold text-violet-700 mb-1">At Risk</p>
          <p className="text-3xl font-bold text-violet-900">{filterCounts.at_risk || 0}</p>
        </div>
      </div>

      {selectedOrderIds.size > 0 && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-blue-100/50 border border-blue-200 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-semibold text-blue-900">
              {selectedOrderIds.size} order{selectedOrderIds.size === 1 ? '' : 's'} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedOrderIds(new Set())}
              className="px-4 py-2 text-sm text-blue-600 hover:text-blue-800 font-semibold hover:bg-blue-50 rounded-xl transition-all duration-200"
            >
              Clear Selection
            </button>
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl text-sm font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-200 shadow-lg shadow-red-600/30 hover:shadow-xl hover:shadow-red-600/40"
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected
            </button>
          </div>
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/50">
        <TabNavigation
          activeTab={activeTab}
          onTabChange={setActiveTab}
          ordersCount={orders.length}
          designReviewCount={designReviewOrders.length}
          couponsCount={couponStats.active}
        />

        {activeTab === 'orders' && (
          <div className="p-4 border-b border-slate-200">
            <FilterBar
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              filterCounts={filterCounts}
            />
          </div>
        )}

        {activeTab === 'orders' && (
          <OrdersTable
            orders={orders}
            isLoading={isLoading}
            onOrderClick={handleOrderClick}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            selectedOrderIds={selectedOrderIds}
            onSelectionChange={setSelectedOrderIds}
            onDeleteOrder={handleDeleteOrder}
          />
        )}
        {activeTab === 'design-review' && (
          <DesignReviewTable
            orders={designReviewOrders}
            isLoading={isLoading}
            onOrderClick={handleOrderClick}
            onUpdateReview={handleUpdateDesignReview}
            onDownloadArtwork={handleDownloadArtwork}
          />
        )}
        {activeTab === 'coupons' && (
          <CouponsTable
            coupons={coupons}
            stats={couponStats}
            isLoading={isCouponsLoading}
            activeFilter={couponFilter}
            searchQuery={couponSearch}
            sortBy={couponSortBy}
            sortDirection={couponSortDirection}
            onFilterChange={setCouponFilter}
            onSearchChange={setCouponSearch}
            onSort={handleCouponSort}
            onToggleActive={handleToggleCouponActive}
            onDelete={handleDeleteCoupon}
            onCreateNew={() => setShowCreateCouponModal(true)}
          />
        )}
        {activeTab === 'leads' && (
          <LeadsPanel />
        )}
        {activeTab === 'campaigns' && (
          <div className="p-4">
            <CampaignsPanel />
          </div>
        )}
        {activeTab === 'analytics' && (
          <div className="p-4">
            <AnalyticsPanel />
          </div>
        )}
        {activeTab === 'stores' && (
          <StoresPanel />
        )}
        {activeTab === 'products' && (
          <StoreProductsPanel />
        )}
        {activeTab === 'testing' && (
          <div className="p-4">
            <TestingPanel onOrderCreated={() => loadOrders(true)} />
          </div>
        )}
      </div>

      <OrderDetailModal
        order={selectedOrder}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedOrder(null);
        }}
        onUpdateStatus={handleUpdateOrderStatus}
        onUpdateProductionStatus={handleUpdateProductionStatus}
        onUpdateNotes={handleUpdateNotes}
        onDownloadArtwork={handleDownloadArtwork}
        onRefresh={handleRefresh}
      />

      <DeleteConfirmModal
        isOpen={showDeleteConfirm}
        orderCount={pendingDeleteIds.length}
        orderReferences={getDeleteOrderReferences()}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />

      <CreateCouponModal
        isOpen={showCreateCouponModal}
        isCreating={isCreatingCoupon}
        onClose={() => setShowCreateCouponModal(false)}
        onCreate={handleCreateCoupon}
      />

      {couponToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCouponToDelete(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <button
              onClick={() => setCouponToDelete(null)}
              className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Delete Coupon</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Are you sure you want to delete the coupon <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-sm">{couponToDelete.code}</code>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setCouponToDelete(null)}
                disabled={isDeletingCoupon}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteCoupon}
                disabled={isDeletingCoupon}
                className="flex-1 px-4 py-2.5 bg-red-600 rounded-lg text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingCoupon ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
