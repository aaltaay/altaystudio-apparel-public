import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Package, Truck, AlertCircle, Loader2, MapPin, RefreshCw,
  Paperclip, X, Image as ImageIcon, MessageCircle, ChevronDown, CheckCircle2, Clock, Send,
  CreditCard, ShoppingBag, Copy, Check, ExternalLink
} from 'lucide-react';
import { ApprovalConfirmModal } from '../components/ApprovalConfirmModal';
import { RequestChangesModal } from '../components/RequestChangesModal';
import { CelebrationBanner } from '../components/CelebrationBanner';
import { OrderProgressTracker } from '../components/shared/OrderProgressTracker';
import { StickyArtworkUpload } from '../components/StickyArtworkUpload';
import { getStatusInfo, OrderStatus } from '../shared/orderTypes';
import { createClient } from '@supabase/supabase-js';

interface Attachment {
  name: string;
  storage_path: string;
  mime_type: string;
  size: number;
  url?: string;
}

interface Message {
  id: string;
  order_id: string;
  sender_type: 'customer' | 'admin';
  sender_name: string;
  message: string;
  attachments: Attachment[];
  is_read: boolean;
  created_at: string;
}

interface CartSnapshot {
  products: Array<{
    productId: string;
    productName: string;
    basePrice: number;
    sizeQuantities: Record<string, number>;
  }>;
  color: { name: string; hexCode: string; priceAdjustment: number } | null;
  printType: { name: string; surcharge: number; placements: string[] } | null;
  artwork: Array<{ filename: string; storagePath: string; placement: string }>;
  specialInstructions: string;
  deliveryMethod: 'pickup' | 'shipping';
  shippingAddress: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  } | null;
  pricing: {
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    shipping: number;
    total: number;
  };
}

interface CustomerArtwork {
  id?: string;
  url: string;
  file_name: string;
  placement: string;
  file_size?: number;
}

interface PublicOrderData {
  order_reference: string;
  order_date: string;
  customer_name: string;
  order_status: OrderStatus;
  product_type: string;
  quantity: number;
  color: string;
  sizes: Record<string, number>;
  shipping_method: string;
  payment_status: 'unpaid' | 'paid';
  order_type?: 'custom' | 'store' | 'mixed';
  mockups?: { url: string; file_name: string; placement: string }[];
  status_history?: {
    new_status: string;
    changed_at: string;
  }[];
  messages?: Message[];
  unread_message_count?: number;
  cart_snapshot?: CartSnapshot;
  expires_at?: string;
  total_amount?: number;
  line_items?: Array<{
    productName: string;
    printType: string;
    color: string;
    quantity: number;
    sizeQuantities?: Array<{ size: string; quantity: number }>;
  }>;
  customer_artwork?: CustomerArtwork[];
  tracking_number?: string | null;
  carrier?: string | null;
  tracking_url?: string | null;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const STATUS_INFO: Record<OrderStatus, { label: string; description: string; customerMessage: string }> = {
  order_received: {
    label: 'Order Received',
    description: 'Your order has been received',
    customerMessage: 'Thank you for your order! Our team is preparing your design mockups.',
  },
  send_mockups: {
    label: 'Preparing Mockups',
    description: 'We are preparing your design mockups',
    customerMessage: 'Our design team is preparing mockups of your custom print. This usually takes 1-2 business days.',
  },
  waiting_for_customer: {
    label: 'Awaiting Your Approval',
    description: 'Please review and approve your design',
    customerMessage: 'Please review the mockups below and approve your design to proceed to production.',
  },
  in_production: {
    label: 'In Production',
    description: 'Your order is being printed',
    customerMessage: 'Your custom items are being printed. This typically takes 3-5 business days.',
  },
  shipped: {
    label: 'Shipped',
    description: 'Your order is on its way',
    customerMessage: 'Your order has been shipped! You should receive it within 3-7 business days.',
  },
  on_hold: {
    label: 'On Hold',
    description: 'Your order is temporarily on hold',
    customerMessage: 'Your order is on hold. Please contact us for more information.',
  },
};

const STORE_STATUS_INFO: Record<OrderStatus, { label: string; description: string; customerMessage: string }> = {
  order_received: {
    label: 'Order Received',
    description: 'Your order has been received',
    customerMessage: 'Thank you for your order! Your items are being prepared for production.',
  },
  send_mockups: {
    label: 'Processing',
    description: 'Your order is being processed',
    customerMessage: 'Your order is being processed and will move to production soon.',
  },
  waiting_for_customer: {
    label: 'Processing',
    description: 'Your order is being processed',
    customerMessage: 'Your order is being prepared and will move to production soon.',
  },
  in_production: {
    label: 'In Production',
    description: 'Your order is being printed',
    customerMessage: 'Your items are being printed. This typically takes 3-5 business days.',
  },
  shipped: {
    label: 'Shipped',
    description: 'Your order is on its way',
    customerMessage: 'Your order has been shipped! You should receive it within 3-7 business days.',
  },
  on_hold: {
    label: 'On Hold',
    description: 'Your order is temporarily on hold',
    customerMessage: 'Your order is on hold. Please contact us for more information.',
  },
};

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function detectStoreOnlyFromCart(cartSnapshot: CartSnapshot | undefined): boolean {
  if (!cartSnapshot) return false;
  const hasNoPrintType = !cartSnapshot.printType;
  const hasNoArtwork = !cartSnapshot.artwork || cartSnapshot.artwork.length === 0;
  return hasNoPrintType && hasNoArtwork;
}

function formatMessageTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday ' + date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  } else if (diffDays < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'short' }) + ' ' +
           date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
         date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function formatSizes(sizes: Record<string, number>): string {
  if (!sizes || Object.keys(sizes).length === 0) return 'Not specified';
  return Object.entries(sizes)
    .filter(([, qty]) => qty > 0)
    .map(([size, qty]) => `${size}: ${qty}`)
    .join(', ');
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function OrderTracker() {
  const [order, setOrder] = useState<PublicOrderData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [approvalSuccess, setApprovalSuccess] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [isRequestingChanges, setIsRequestingChanges] = useState(false);
  const [changesRequested, setChangesRequested] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showMessaging, setShowMessaging] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { orderRef } = useParams<{ orderRef: string }>();
  const [searchParams] = useSearchParams();

  const orderReference = orderRef;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchOrder = async (showRefreshing = false) => {
    if (!orderReference) {
      setError('Order reference not found');
      setIsLoading(false);
      return;
    }

    if (showRefreshing) setIsRefreshing(true);

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/public-order-lookup?ref=${orderReference}`, {
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Order not found');
      }

      const data = await response.json();
      setOrder(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load order');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleApproveDesign = async () => {
    if (!orderReference) return;

    setIsApproving(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/customer-approve-design`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderReference }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to approve design');
      }

      setApprovalSuccess(true);
      setShowApprovalModal(false);
      await fetchOrder(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to approve design');
      setShowApprovalModal(false);
    } finally {
      setIsApproving(false);
    }
  };

  const handleRequestChanges = async (reason: string) => {
    if (!orderReference) return;

    setIsRequestingChanges(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/customer-request-changes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderReference, reason }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit change request');
      }

      setChangesRequested(true);
      setShowRequestChangesModal(false);
      await fetchOrder(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to submit change request');
    } finally {
      setIsRequestingChanges(false);
    }
  };

  const handleSendMessage = async () => {
    if (!orderReference || (!newMessage.trim() && attachedFiles.length === 0)) return;

    setIsSendingMessage(true);
    try {
      const formData = new FormData();
      formData.append('orderReference', orderReference);
      formData.append('senderType', 'customer');
      formData.append('senderName', order?.customer_name || 'Customer');
      formData.append('message', newMessage.trim() || '(Attached files)');

      for (const file of attachedFiles) {
        formData.append('files', file);
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/order-messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      setNewMessage('');
      setAttachedFiles([]);
      await fetchOrder(true);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(f => f.type.startsWith('image/'));

    if (imageFiles.length !== files.length) {
      alert('Only image files are allowed');
    }

    const validFiles = imageFiles.filter(f => f.size <= 10 * 1024 * 1024);
    if (validFiles.length !== imageFiles.length) {
      alert('Some files exceed the 10MB limit');
    }

    setAttachedFiles(prev => [...prev, ...validFiles].slice(0, 5));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleCheckout = async () => {
    if (!orderReference) return;

    setIsCheckingOut(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/ai-order-checkout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderReference }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.alreadyPaid) {
          await fetchOrder(true);
          return;
        }
        if (data.expired) {
          setError('This order has expired. Please start a new order.');
          return;
        }
        throw new Error(data.error || 'Failed to create checkout session');
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Checkout error:', err);
      alert(err instanceof Error ? err.message : 'Failed to proceed to checkout');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const copyOrderReference = () => {
    if (order?.order_reference) {
      navigator.clipboard.writeText(order.order_reference);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  useEffect(() => {
    const paymentParam = searchParams.get('payment');
    if (paymentParam === 'success') {
      setPaymentSuccess(true);
      setShowCelebration(true);
      window.history.replaceState({}, '', window.location.pathname);
      const timer = setTimeout(() => {
        setShowCelebration(false);
        setPaymentSuccess(false);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(() => fetchOrder(true), 30000);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    if (orderReference) {
      channel = supabase
        .channel(`order-${orderReference}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'admin_orders',
            filter: `order_reference=eq.${orderReference.toUpperCase()}`,
          },
          (payload) => {
            console.log('Order updated via real-time:', payload);
            fetchOrder(true);
          }
        )
        .subscribe();
    }

    return () => {
      clearInterval(interval);
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [orderReference]);

  useEffect(() => {
    if (order?.messages?.length) {
      scrollToBottom();
    }
  }, [order?.messages?.length]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isNewOrder = urlParams.get('new') === 'true';

    if (isNewOrder && !isLoading && order) {
      setShowCelebration(true);

      const timer = setTimeout(() => {
        setShowCelebration(false);
      }, 8000);

      window.history.replaceState({}, '', window.location.pathname);

      if (typeof window !== 'undefined' && (window as any).clearCart) {
        (window as any).clearCart();
      }

      return () => clearTimeout(timer);
    }
  }, [isLoading, order]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800 flex items-center justify-center transition-colors">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-slate-400 dark:text-slate-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">Loading your order...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800 flex items-center justify-center px-4 transition-colors">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Order Not Found</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            {error || "We couldn't find an order with that reference number."}
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
          >
            Return to Homepage
          </a>
        </div>
      </div>
    );
  }

  const isStoreOnlyOrder = order.order_type === 'store' || detectStoreOnlyFromCart(order.cart_snapshot);
  const statusInfo = isStoreOnlyOrder ? STORE_STATUS_INFO[order.order_status] : STATUS_INFO[order.order_status] || getStatusInfo(order.order_status);
  const isOnHold = order.order_status === 'on_hold';
  const hasMockups = order.mockups && order.mockups.length > 0;
  const canApprove = order.order_status === 'waiting_for_customer' && !approvalSuccess;
  const messages = order.messages || [];
  const unreadCount = order.unread_message_count || 0;
  const isUnpaid = order.payment_status === 'unpaid';
  const cartSnapshot = order.cart_snapshot;
  const requiredPlacements = cartSnapshot?.printType?.placements || [];
  const hasAllArtwork = requiredPlacements.length === 0 ||
    requiredPlacements.every(p => order.customer_artwork?.some(a => a.placement === p));

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800 transition-colors">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 sticky top-12 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-xl font-bold text-slate-900 dark:text-white">Altay Studio</a>
          <button
            onClick={() => fetchOrder(true)}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {showCelebration && (
          <CelebrationBanner onDismiss={() => setShowCelebration(false)} />
        )}

        {isUnpaid && (
          <div className="bg-gradient-to-r from-amber-700 to-amber-800 rounded-2xl shadow-lg border border-amber-600 dark:border-amber-700 overflow-hidden mb-6">
            <div className="px-6 py-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <CreditCard className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Payment Required</h3>
                    <p className="text-sm text-amber-100">Complete your payment to start order processing</p>
                  </div>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={isCheckingOut || (requiredPlacements.length > 0 && !hasAllArtwork)}
                  className="px-6 py-3 bg-white text-amber-800 rounded-xl font-semibold hover:bg-amber-50 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isCheckingOut ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5" />
                      Pay Now
                    </>
                  )}
                </button>
              </div>
              {requiredPlacements.length > 0 && !hasAllArtwork && (
                <div className="mt-4 p-3 bg-white/10 rounded-lg">
                  <p className="text-sm text-white flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Please upload all required artwork before completing payment
                  </p>
                </div>
              )}
              <p className="text-xs text-amber-200 mt-3">Secure payment powered by Stripe</p>
            </div>
          </div>
        )}

        {!isStoreOnlyOrder && isUnpaid && requiredPlacements.length > 0 && (
          <div className="mb-8">
            <StickyArtworkUpload
              orderReference={order.order_reference}
              requiredPlacements={requiredPlacements}
              existingArtwork={order.customer_artwork}
              onUploadComplete={() => fetchOrder(true)}
            />
          </div>
        )}

        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden mb-8">
          <div className={`px-6 py-8 ${isOnHold ? 'bg-red-50 dark:bg-red-900/30' : 'bg-gradient-to-r from-slate-900 to-slate-800'}`}>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className={`text-sm font-medium ${isOnHold ? 'text-red-700 dark:text-red-400' : 'text-slate-400'}`}>
                  Order Reference
                </p>
                <h1 className={`text-2xl font-bold font-mono ${isOnHold ? 'text-red-900 dark:text-red-200' : 'text-white'}`}>
                  {order.order_reference}
                </h1>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className={`px-4 py-2 rounded-xl ${isOnHold ? 'bg-red-200 dark:bg-red-800 text-red-900 dark:text-red-200' : 'bg-white/10 text-white'}`}>
                  <div className="flex items-center gap-2">
                    {isOnHold ? (
                      <AlertCircle className="w-5 h-5" />
                    ) : order.order_status === 'shipped' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Clock className="w-5 h-5" />
                    )}
                    <span className="font-semibold">{statusInfo.label}</span>
                  </div>
                </div>
                {isUnpaid && (
                  <div className="px-3 py-1 bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      <span className="text-sm font-medium text-amber-800 dark:text-amber-300">Unpaid</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 py-6 border-b border-slate-100 dark:border-slate-700">
            <div className={`p-4 rounded-xl ${isOnHold ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800'}`}>
              <p className={`text-sm ${isOnHold ? 'text-red-800 dark:text-red-300' : 'text-blue-800 dark:text-blue-300'}`}>
                {statusInfo.customerMessage}
              </p>
            </div>
          </div>

          {!isStoreOnlyOrder && (
            <div className="px-6 py-8">
              <OrderProgressTracker
                status={order.order_status}
                userRole="customer"
                variant="detailed"
                onApprove={() => setShowApprovalModal(true)}
                onReject={() => setShowRequestChangesModal(true)}
                isApproving={isApproving}
                isRejecting={isRequestingChanges}
              />
            </div>
          )}
        </div>

        {!isStoreOnlyOrder && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your Design Mockups</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Preview how your custom print will look</p>
          </div>
          <div className="p-6">
            {hasMockups ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {order.mockups?.map((mockup, index) => (
                  <div key={index} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                    <div className="aspect-square bg-slate-50 dark:bg-slate-900 relative">
                      <img
                        src={mockup.url}
                        alt={`Mockup ${index + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-700">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{mockup.placement}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{mockup.file_name}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                  <Package className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-slate-600 dark:text-slate-400 font-medium">Mockups Coming Soon</p>
                <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
                  Your design mockups will be displayed here once they are ready.
                </p>
              </div>
            )}

            {approvalSuccess && (
              <div className="mt-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="font-medium text-emerald-800 dark:text-emerald-300">Design Approved!</p>
                    <p className="text-sm text-emerald-700 dark:text-emerald-400">Your order will now move to production.</p>
                  </div>
                </div>
              </div>
            )}

            {changesRequested && (
              <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="font-medium text-amber-800 dark:text-amber-300">Changes Requested!</p>
                    <p className="text-sm text-amber-700 dark:text-amber-400">We'll review your feedback and send you updated mockups soon.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          </div>
        )}

        {!isStoreOnlyOrder && (
          <div id="messaging-section" className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden mb-8">
          <button
            onClick={() => setShowMessaging(!showMessaging)}
            className="w-full px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <MessageCircle className="w-5 h-5 text-slate-600 dark:text-slate-400" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Messages</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-blue-500 text-white text-xs font-medium rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${showMessaging ? 'rotate-180' : ''}`} />
          </button>

          {showMessaging && (
            <div className="flex flex-col">
              <div className="h-80 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-900">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <MessageCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-slate-500 dark:text-slate-400 font-medium">No messages yet</p>
                    <p className="text-sm text-slate-400 dark:text-slate-500">Send a message to communicate with our team</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender_type === 'customer' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          msg.sender_type === 'customer'
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-md shadow-sm'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-medium ${
                            msg.sender_type === 'customer' ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'
                          }`}>
                            {msg.sender_name}
                          </span>
                          <span className={`text-xs ${
                            msg.sender_type === 'customer' ? 'text-blue-300' : 'text-slate-400 dark:text-slate-500'
                          }`}>
                            {formatMessageTime(msg.created_at)}
                          </span>
                        </div>
                        <p className={`text-sm whitespace-pre-wrap ${
                          msg.sender_type === 'customer' ? 'text-white' : 'text-slate-700 dark:text-slate-300'
                        }`}>
                          {msg.message}
                        </p>
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {msg.attachments.map((att, idx) => (
                              <div key={idx}>
                                {att.mime_type.startsWith('image/') && att.url ? (
                                  <button
                                    onClick={() => setSelectedImage(att.url!)}
                                    className="block max-w-[200px] rounded-lg overflow-hidden hover:opacity-90 transition-opacity"
                                  >
                                    <img
                                      src={att.url}
                                      alt={att.name}
                                      className="w-full h-auto"
                                    />
                                  </button>
                                ) : (
                                  <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-2 text-xs underline ${
                                      msg.sender_type === 'customer' ? 'text-blue-200' : 'text-blue-600 dark:text-blue-400'
                                    }`}
                                  >
                                    <Paperclip className="w-3 h-3" />
                                    {att.name}
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {attachedFiles.length > 0 && (
                <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-2">
                  {attachedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600"
                    >
                      <ImageIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      <span className="text-sm text-slate-600 dark:text-slate-300 max-w-[120px] truncate">{file.name}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">{formatFileSize(file.size)}</span>
                      <button
                        onClick={() => removeAttachedFile(index)}
                        className="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-600 rounded"
                      >
                        <X className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      rows={2}
                      className="w-full px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-xl resize-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={attachedFiles.length >= 5}
                    className="p-3 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
                    title="Attach images (max 5)"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleSendMessage}
                    disabled={isSendingMessage || (!newMessage.trim() && attachedFiles.length === 0)}
                    className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSendingMessage ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                  Press Enter to send, Shift+Enter for new line. You can attach up to 5 images.
                </p>
              </div>
            </div>
          )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-slate-400 dark:text-slate-500" />
              Order Details
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Order Date</span>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{formatDate(order.order_date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Product</span>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{order.product_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Color</span>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{order.color}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Quantity</span>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{order.quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Sizes</span>
                <span className="text-sm font-medium text-slate-900 dark:text-white text-right">{formatSizes(order.sizes)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Truck className="w-5 h-5 text-slate-400 dark:text-slate-500" />
              Delivery Method
            </h2>
            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl">
              {order.shipping_method === 'pickup' ? (
                <>
                  <MapPin className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Local Pickup</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">We will notify you when ready</p>
                  </div>
                </>
              ) : (
                <>
                  <Truck className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Shipping</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Delivery to your address</p>
                  </div>
                </>
              )}
            </div>
            {order.shipping_method !== 'pickup' && order.tracking_number && (
              <div className="border-t border-slate-100 dark:border-slate-700 pt-4 mt-4">
                <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold mb-1">
                  USPS Tracking Number
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-200">
                    {order.tracking_number}
                  </span>
                  <a
                    href={order.tracking_url || `https://tools.usps.com/go/TrackConfirmAction?tLabels=${order.tracking_number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold uppercase rounded-lg transition-colors shadow-sm whitespace-nowrap"
                  >
                    Track Package <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {!isStoreOnlyOrder && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-8">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-slate-400 dark:text-slate-500" />
              Your Uploaded Artwork
            </h2>
          {order.customer_artwork && order.customer_artwork.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {order.customer_artwork.map((file, index) => (
                <div key={index} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <div className="aspect-square bg-slate-50 dark:bg-slate-900 relative">
                    <img
                      src={file.url}
                      alt={file.file_name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-700">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">{file.file_name}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-slate-400 dark:text-slate-500" />
              </div>
              <p className="text-slate-600 dark:text-slate-400 font-medium">No artwork uploaded yet</p>
              <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
                Your uploaded artwork files will appear here.
              </p>
            </div>
          )}
          </div>
        )}

        {order.status_history && order.status_history.length > 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-8">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400 dark:text-slate-500" />
              Status History
            </h2>
            <div className="space-y-4">
              {order.status_history.map((entry, index) => {
                const statusKey = entry.new_status as OrderStatus;
                const info = STATUS_INFO[statusKey] || { label: entry.new_status, description: '' };
                return (
                  <div key={index} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full ${index === 0 ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                      {index < order.status_history!.length - 1 && (
                        <div className="w-0.5 flex-1 bg-slate-200 dark:bg-slate-700 my-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{info.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(entry.changed_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-4xl mx-auto px-4 py-8 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          2025 Altay Studio. Made with care in Demo City, ST.
        </p>
      </footer>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
          <img
            src={selectedImage}
            alt="Full size"
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {!isStoreOnlyOrder && (
        <ApprovalConfirmModal
          isOpen={showApprovalModal}
          onClose={() => setShowApprovalModal(false)}
          onConfirm={handleApproveDesign}
          isApproving={isApproving}
        />
      )}

      {!isStoreOnlyOrder && (
        <RequestChangesModal
          isOpen={showRequestChangesModal}
          onClose={() => setShowRequestChangesModal(false)}
          onSubmit={handleRequestChanges}
          isSubmitting={isRequestingChanges}
        />
      )}
    </div>
  );
}
