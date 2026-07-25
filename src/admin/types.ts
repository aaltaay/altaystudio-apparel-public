export type OrderStatus =
  | 'order_received'
  | 'send_mockups'
  | 'waiting_for_customer'
  | 'in_production'
  | 'shipped'
  | 'on_hold';

export type ProductionStatus =
  | 'not_started'
  | 'in_production'
  | 'ready_to_ship'
  | 'shipped'
  | 'on_hold';

export type FileQuality = 'good' | 'needs_fix';

export type IssueType =
  | 'resolution_too_low'
  | 'transparency_issues'
  | 'size_problems'
  | 'color_mode_wrong'
  | 'other';

export interface ShippingAddress {
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  phone?: string;
}

export interface SizeBreakdown {
  [size: string]: number;
}

export interface SizeQuantityItem {
  size: string;
  quantity: number;
  surcharge?: number;
}

export interface LineItemProductBreakdown {
  productName: string;
  productId: string;
  sizeQuantities: SizeQuantityItem[];
}

export interface LineItem {
  productName: string;
  printType: string;
  color: string;
  quantity: number;
  notes?: string;
  size?: string;
  sizeQuantities?: SizeQuantityItem[];
  productBreakdown?: LineItemProductBreakdown[];
}

export interface AdminOrder {
  id: string;
  checkout_session_id: string | null;
  order_reference: string;
  order_date: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  product_type: string;
  quantity: number;
  color: string;
  sizes: SizeBreakdown;
  print_location: string;
  print_type: string | null;
  shipping_method: string;
  shipping_address: ShippingAddress | null;
  order_status: OrderStatus;
  production_status: ProductionStatus;
  payment_status: 'unpaid' | 'paid';
  sla_start_date: string;
  notes: string;
  total_amount: number;
  coupon_code: string | null;
  discount_amount: number;
  special_instructions: string | null;
  line_items: LineItem[] | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  order_type: 'custom' | 'store' | 'mixed' | null;
}

export interface OrderArtwork {
  id: string;
  order_id: string;
  file_type: 'customer_upload' | 'mockup';
  storage_path: string;
  file_name: string;
  file_size: number;
  placement: string;
  uploaded_at: string;
  created_at: string;
}

export interface DesignReview {
  id: string;
  order_id: string;
  file_quality: FileQuality | null;
  issues: IssueType[];
  issue_details: string | null;
  customer_contacted: boolean;
  last_contact_date: string | null;
  contact_method: 'email' | 'phone' | 'sms' | null;
  mockups_shared: boolean;
  mockups_shared_date: string | null;
  customer_approval_date: string | null;
  internal_notes: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  previous_status: string | null;
  new_status: string;
  changed_by: 'admin' | 'customer' | 'system';
  notes: string;
  changed_at: string;
}

export interface OrderWithDetails extends AdminOrder {
  artwork?: OrderArtwork[];
  design_review?: DesignReview | null;
  status_history?: OrderStatusHistory[];
  unread_message_count?: number;
}

export type PaymentStatus = 'unpaid' | 'paid';

export type OrderFilter =
  | 'all'
  | 'pending_payment'
  | 'needs_my_action'
  | 'waiting_on_customer'
  | 'awaiting_artwork'
  | 'in_design_review'
  | 'in_production'
  | 'ready_to_ship'
  | 'at_risk';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  order_received: 'Order Received',
  send_mockups: 'Preparing Mockups',
  waiting_for_customer: 'Awaiting Approval',
  in_production: 'In Production',
  shipped: 'Shipped',
  on_hold: 'On Hold',
};

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  not_started: 'Not Started',
  in_production: 'In Production',
  ready_to_ship: 'Ready to Ship',
  shipped: 'Shipped',
  on_hold: 'On Hold',
};

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  resolution_too_low: 'Resolution Too Low',
  transparency_issues: 'Transparency Issues',
  size_problems: 'Size Problems',
  color_mode_wrong: 'Color Mode Wrong',
  other: 'Other',
};

export function getDaysSinceOrder(orderDate: string): number {
  const now = new Date();
  const order = new Date(orderDate);
  const diffTime = Math.abs(now.getTime() - order.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

export function isCustomerResponsibility(status: OrderStatus): boolean {
  return status === 'waiting_for_customer';
}

export function getValidNextStatuses(currentStatus: OrderStatus): OrderStatus[] {
  const transitions: Record<OrderStatus, OrderStatus[]> = {
    order_received: ['send_mockups', 'waiting_for_customer', 'on_hold'],
    send_mockups: ['waiting_for_customer', 'on_hold'],
    waiting_for_customer: ['in_production', 'send_mockups', 'on_hold'],
    in_production: ['shipped', 'on_hold'],
    shipped: [],
    on_hold: ['order_received', 'send_mockups', 'waiting_for_customer', 'in_production'],
  };

  return transitions[currentStatus] || [];
}

export type CouponDiscountType = 'free' | 'percent';

export type CouponFilter = 'all' | 'active' | 'inactive' | 'expired' | 'promo' | 'manual';

export interface Coupon {
  id: string;
  code: string;
  discount_type: CouponDiscountType;
  discount_percent: number | null;
  is_active: boolean;
  is_promo: boolean;
  usage_count: number;
  description: string | null;
  email: string | null;
  expires_at: string | null;
  promo_source: string | null;
  created_at: string;
  updated_at: string;
}

export interface CouponStats {
  total: number;
  active: number;
  expired: number;
  promo: number;
  manual: number;
  totalUsage: number;
}

export interface CampaignDiscountSettings {
  percentage: number;
  expirationDays: number;
}

export interface CampaignTimingSettings {
  delaySeconds: number;
  showOnExitIntent: boolean;
  dismissCooldownDays: number;
}

export interface CampaignContentSettings {
  headline: string;
  subheadline: string;
  inputPlaceholder: string;
  buttonText: string;
  successMessage: string;
  disclaimer: string;
}

export interface CampaignAppearanceSettings {
  primaryColor: string;
  secondaryColor: string;
  gradientDirection: string;
  fontFamily: string;
  headlineSize: string;
  discountSize: string;
  borderRadius: string;
  showSparkles: boolean;
  showGiftIcon: boolean;
}

export interface CampaignSettings {
  discount: CampaignDiscountSettings;
  timing: CampaignTimingSettings;
  content: CampaignContentSettings;
  appearance: CampaignAppearanceSettings;
}

export interface Campaign {
  id: string;
  campaign_type: string;
  name: string;
  is_enabled: boolean;
  settings: CampaignSettings;
  created_at: string;
  updated_at: string;
}