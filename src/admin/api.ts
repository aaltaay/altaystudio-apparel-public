import {
  AdminOrder,
  OrderWithDetails,
  OrderStatus,
  ProductionStatus,
  DesignReview,
  OrderFilter,
  Coupon,
  CouponStats,
  CouponFilter,
  CouponDiscountType,
  Campaign,
  CampaignSettings,
} from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_API_SECRET = import.meta.env.VITE_ADMIN_API_SECRET as string | undefined;

async function adminFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${SUPABASE_URL}/functions/v1/${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      ...(ADMIN_API_SECRET ? { 'X-Admin-Secret': ADMIN_API_SECRET } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export interface FetchOrdersParams {
  filter?: OrderFilter;
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface FetchOrdersResponse {
  orders: OrderWithDetails[];
  total: number;
}

export async function fetchOrders(params: FetchOrdersParams = {}): Promise<FetchOrdersResponse> {
  const queryParams = new URLSearchParams();

  if (params.filter) queryParams.set('filter', params.filter);
  if (params.search) queryParams.set('search', params.search);
  if (params.sortBy) queryParams.set('sortBy', params.sortBy);
  if (params.sortDirection) queryParams.set('sortDirection', params.sortDirection);
  if (params.limit) queryParams.set('limit', params.limit.toString());
  if (params.offset) queryParams.set('offset', params.offset.toString());

  return adminFetch<FetchOrdersResponse>(`admin-orders?${queryParams.toString()}`);
}

export async function fetchOrder(orderId: string): Promise<OrderWithDetails> {
  return adminFetch<OrderWithDetails>(`admin-orders/${orderId}`);
}

export interface UpdateOrderParams {
  order_status?: OrderStatus;
  production_status?: ProductionStatus;
  notes?: string;
}

export async function updateOrder(orderId: string, updates: UpdateOrderParams): Promise<AdminOrder> {
  return adminFetch<AdminOrder>(`admin-orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  notifyCustomer: boolean = false,
  notes?: string
): Promise<AdminOrder> {
  return adminFetch<AdminOrder>('admin-order-status', {
    method: 'POST',
    body: JSON.stringify({
      orderId,
      newStatus,
      notifyCustomer,
      notes,
      changedBy: 'admin',
    }),
  });
}

export interface UpdateDesignReviewParams {
  file_quality?: 'good' | 'needs_fix';
  issues?: string[];
  issue_details?: string;
  customer_contacted?: boolean;
  last_contact_date?: string;
  contact_method?: 'email' | 'phone' | 'sms';
  mockups_shared?: boolean;
  internal_notes?: string;
}

export async function updateDesignReview(
  orderId: string,
  updates: UpdateDesignReviewParams
): Promise<DesignReview> {
  return adminFetch<DesignReview>(`admin-design-reviews/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function fetchDesignReviewQueue(): Promise<OrderWithDetails[]> {
  const response = await adminFetch<{ orders: OrderWithDetails[] }>('admin-design-reviews');
  return response.orders;
}

export async function markMockupsShared(orderId: string, notifyCustomer: boolean = false): Promise<AdminOrder> {
  await updateDesignReview(orderId, {
    mockups_shared: true,
  });

  return updateOrderStatus(orderId, 'waiting_for_customer', notifyCustomer);
}

export async function moveToProduction(orderId: string, notifyCustomer: boolean = false): Promise<AdminOrder> {
  return updateOrderStatus(orderId, 'in_production', notifyCustomer);
}

export interface DeleteOrdersResponse {
  success: boolean;
  deletedCount: number;
  failedCount: number;
  deleted: string[];
  failed: { id: string; error: string }[];
}

export async function deleteOrders(orderIds: string[]): Promise<DeleteOrdersResponse> {
  return adminFetch<DeleteOrdersResponse>('admin-delete-orders', {
    method: 'POST',
    body: JSON.stringify({ orderIds }),
  });
}

export async function deleteOrder(orderId: string): Promise<DeleteOrdersResponse> {
  return deleteOrders([orderId]);
}

export async function getArtworkDownloadUrl(storagePath: string): Promise<string> {
  const response = await adminFetch<{ url: string }>('admin-artwork-url', {
    method: 'POST',
    body: JSON.stringify({ storagePath }),
  });
  return response.url;
}

export interface UploadArtworkParams {
  file: File;
  orderId: string;
  fileType: 'customer_upload' | 'mockup';
  placement: string;
}

export interface UploadArtworkResponse {
  id: string;
  file_path: string;
  file_name: string;
}

export async function uploadArtwork(params: UploadArtworkParams): Promise<UploadArtworkResponse> {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('orderId', params.orderId);
  formData.append('fileType', params.fileType);
  formData.append('placement', params.placement);

  const url = `${SUPABASE_URL}/functions/v1/admin-upload-artwork`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      ...(ADMIN_API_SECRET ? { 'X-Admin-Secret': ADMIN_API_SECRET } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export interface SendMockupParams {
  orderId: string;
  customerEmail: string;
  personalMessage?: string;
}

export async function sendMockupToCustomer(params: SendMockupParams): Promise<{ success: boolean; approvalUrl: string }> {
  return adminFetch<{ success: boolean; approvalUrl: string }>('send-mockup-email', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export interface FetchCouponsParams {
  filter?: CouponFilter;
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface FetchCouponsResponse {
  coupons: Coupon[];
  stats: CouponStats;
}

export async function fetchCoupons(params: FetchCouponsParams = {}): Promise<FetchCouponsResponse> {
  const queryParams = new URLSearchParams();

  if (params.filter) queryParams.set('filter', params.filter);
  if (params.search) queryParams.set('search', params.search);
  if (params.sortBy) queryParams.set('sortBy', params.sortBy);
  if (params.sortDirection) queryParams.set('sortDirection', params.sortDirection);

  return adminFetch<FetchCouponsResponse>(`admin-coupons?${queryParams.toString()}`);
}

export interface CreateCouponParams {
  code: string;
  discount_type: CouponDiscountType;
  discount_percent?: number;
  description?: string;
  expires_at?: string;
  is_promo?: boolean;
  promo_source?: string;
}

export async function createCoupon(params: CreateCouponParams): Promise<{ coupon: Coupon }> {
  return adminFetch<{ coupon: Coupon }>('admin-coupons', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export interface UpdateCouponParams {
  is_active?: boolean;
  discount_type?: CouponDiscountType;
  discount_percent?: number;
  description?: string;
  expires_at?: string | null;
}

export async function updateCoupon(couponId: string, params: UpdateCouponParams): Promise<{ coupon: Coupon }> {
  return adminFetch<{ coupon: Coupon }>(`admin-coupons/${couponId}`, {
    method: 'PATCH',
    body: JSON.stringify(params),
  });
}

export async function deleteCoupon(couponId: string): Promise<{ success: boolean }> {
  return adminFetch<{ success: boolean }>(`admin-coupons/${couponId}`, {
    method: 'DELETE',
  });
}

export interface FetchCampaignsResponse {
  success: boolean;
  campaigns: Campaign[];
}

export async function fetchCampaigns(): Promise<FetchCampaignsResponse> {
  return adminFetch<FetchCampaignsResponse>('admin-campaigns');
}

export async function fetchCampaign(campaignType: string): Promise<{ success: boolean; campaign: Campaign | null }> {
  return adminFetch<{ success: boolean; campaign: Campaign | null }>(`admin-campaigns?type=${encodeURIComponent(campaignType)}`);
}

export interface UpdateCampaignParams {
  campaign_type: string;
  name?: string;
  is_enabled?: boolean;
  settings?: CampaignSettings;
}

export async function updateCampaign(params: UpdateCampaignParams): Promise<{ success: boolean; campaign: Campaign }> {
  return adminFetch<{ success: boolean; campaign: Campaign }>('admin-campaigns', {
    method: 'PUT',
    body: JSON.stringify(params),
  });
}

export type AnalyticsDateRange = 'today' | '7days' | '30days' | 'all';

export interface CampaignAnalytics {
  campaign: string;
  source: string;
  medium: string;
  visits: number;
  uniqueSessions: number;
  orders: number;
  revenue: number;
  conversionRate: number;
}

export interface CountryAnalytics {
  countryId: string;
  visits: number;
}

export interface AnalyticsData {
  totalPageViews: number;
  uniqueSessions: number;
  totalOrders: number;
  totalRevenue: number;
  overallConversionRate: number;
  campaigns: CampaignAnalytics[];
  countries: CountryAnalytics[];
}

export async function fetchAnalytics(dateRange: AnalyticsDateRange = '30days'): Promise<AnalyticsData> {
  return adminFetch<AnalyticsData>('admin-analytics', {
    method: 'POST',
    body: JSON.stringify({ dateRange }),
  });
}