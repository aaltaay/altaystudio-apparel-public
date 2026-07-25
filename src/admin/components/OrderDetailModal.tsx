import { useState, useEffect, useRef } from 'react';
import {
  X, Download, Clock, Truck, Package, MapPin,
  User, Mail, Phone, FileText, Image, History, ChevronRight, Send,
  MessageCircle, Paperclip, Loader2, Image as ImageIcon
} from 'lucide-react';
import {
  OrderWithDetails, OrderStatus, ProductionStatus, ORDER_STATUS_LABELS,
  PRODUCTION_STATUS_LABELS, getValidNextStatuses, getDaysSinceOrder
} from '../types';
import { OrderStatusBadge, SLABadge } from './StatusBadge';
import { DateDisplay } from './DateDisplay';
import { OrderProgressTracker } from '../../components/shared/OrderProgressTracker';
import { ArtworkUploader } from './ArtworkUploader';
import { CustomerArtworkViewer } from './CustomerArtworkViewer';
import { SendMockupModal } from './SendMockupModal';
import { StatusChangeConfirmModal } from './StatusChangeConfirmModal';
import {
  SendMockupsModal,
  ProductionCompleteModal,
  ShipOrderModal
} from '../../components/shared/ConfirmationModals';
import { OrderStatus as SharedOrderStatus } from '../../shared/orderTypes';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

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

interface OrderDetailModalProps {
  order: OrderWithDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus, notifyCustomer: boolean, notes?: string) => Promise<void>;
  onUpdateProductionStatus: (orderId: string, status: ProductionStatus) => Promise<void>;
  onUpdateNotes: (orderId: string, notes: string) => Promise<void>;
  onDownloadArtwork: (order: OrderWithDetails) => void;
  onRefresh?: () => void;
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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function OrderDetailModal({
  order,
  isOpen,
  onClose,
  onUpdateStatus,
  onUpdateProductionStatus,
  onUpdateNotes,
  onDownloadArtwork,
  onRefresh,
}: OrderDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'artwork' | 'messages' | 'history'>('details');
  const [isUpdating, setIsUpdating] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState('');
  const [showSendMockupModal, setShowSendMockupModal] = useState(false);
  const [showStatusConfirmModal, setShowStatusConfirmModal] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<OrderStatus | null>(null);
  const [showSendMockupsModal, setShowSendMockupsModal] = useState(false);
  const [showProductionCompleteModal, setShowProductionCompleteModal] = useState(false);
  const [showShipOrderModal, setShowShipOrderModal] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    if (!order) return;
    setIsLoadingMessages(true);
    try {
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/order-messages?orderId=${order.id}`,
        {
          headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);

        await fetch(`${SUPABASE_URL}/functions/v1/order-messages`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            orderId: order.id,
            markAsRead: true,
            senderType: 'admin',
          }),
        });
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleSendMessage = async () => {
    if (!order || (!newMessage.trim() && attachedFiles.length === 0)) return;

    setIsSendingMessage(true);
    try {
      const formData = new FormData();
      formData.append('orderId', order.id);
      formData.append('senderType', 'admin');
      formData.append('senderName', 'Altay Studio');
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

      if (response.ok) {
        setNewMessage('');
        setAttachedFiles([]);
        await fetchMessages();
        setTimeout(scrollToBottom, 100);
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message');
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

  useEffect(() => {
    if (order) {
      setNotesValue(order.notes || '');
    }
  }, [order]);

  useEffect(() => {
    if (isOpen && order && activeTab === 'messages') {
      fetchMessages();
    }
  }, [isOpen, order, activeTab]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages.length]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      const anyModalOpen = showSendMockupModal || showStatusConfirmModal || showSendMockupsModal || showProductionCompleteModal || showShipOrderModal || selectedImage;
      if (e.key === 'Escape' && !anyModalOpen) onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, showSendMockupModal, showStatusConfirmModal, showSendMockupsModal, showProductionCompleteModal, showShipOrderModal, selectedImage]);

  if (!isOpen || !order) return null;

  const daysSinceOrder = getDaysSinceOrder(order.order_date);
  const validNextStatuses = getValidNextStatuses(order.order_status);
  const customerUploads = order.artwork?.filter(a => a.file_type === 'customer_upload') || [];
  const mockups = order.artwork?.filter(a => a.file_type === 'mockup') || [];
  const unreadMessageCount = messages.filter(m => m.sender_type === 'customer' && !m.is_read).length;

  const handleStatusChange = (newStatus: OrderStatus) => {
    setPendingStatusChange(newStatus);
    setShowStatusConfirmModal(true);
  };

  const handleProgressTrackerStageClick = (_stageIndex: number, targetStatus: SharedOrderStatus) => {
    if (targetStatus === 'send_mockups') {
      setShowSendMockupsModal(true);
    } else if (targetStatus === 'shipped') {
      setShowShipOrderModal(true);
    } else {
      handleStatusChange(targetStatus as OrderStatus);
    }
  };

  const handleSendMockupsConfirm = async (notifyCustomer: boolean) => {
    await onUpdateStatus(order.id, 'waiting_for_customer' as OrderStatus, notifyCustomer, 'Mockups sent to customer');
    onRefresh?.();
  };

  const handleProductionCompleteConfirm = async (notifyCustomer: boolean) => {
    await onUpdateStatus(order.id, 'shipped' as OrderStatus, notifyCustomer, 'Production completed, order shipped');
    onRefresh?.();
  };

  const handleShipOrderConfirm = async (notifyCustomer: boolean, trackingNumber?: string, carrier?: string) => {
    const notes = [
      'Order shipped',
      trackingNumber && `Tracking: ${trackingNumber}`,
      carrier && `Carrier: ${carrier}`,
    ].filter(Boolean).join('. ');
    await onUpdateStatus(order.id, 'shipped' as OrderStatus, notifyCustomer, notes);
    onRefresh?.();
  };

  const handleConfirmStatusChange = async (notifyCustomer: boolean, notes?: string) => {
    if (!pendingStatusChange) return;
    setIsUpdating(true);
    try {
      await onUpdateStatus(order.id, pendingStatusChange, notifyCustomer, notes);
      onRefresh?.();
    } finally {
      setIsUpdating(false);
      setPendingStatusChange(null);
    }
  };

  const handleProductionStatusChange = async (newStatus: ProductionStatus) => {
    setIsUpdating(true);
    try {
      await onUpdateProductionStatus(order.id, newStatus);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveNotes = async () => {
    setIsUpdating(true);
    try {
      await onUpdateNotes(order.id, notesValue);
      setEditingNotes(false);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleArtworkUploadComplete = () => {
    onRefresh?.();
  };

  const handleMockupSent = () => {
    onRefresh?.();
  };

  const formatSizes = (sizes: Record<string, number>) => {
    if (!sizes || Object.keys(sizes).length === 0) return 'Not specified';
    return Object.entries(sizes)
      .filter(([, qty]) => qty > 0)
      .map(([size, qty]) => `${size}: ${qty}`)
      .join(', ');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-slate-900 font-mono">
              {order.order_reference}
            </h2>
            <OrderStatusBadge status={order.order_status} />
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-b border-slate-200">
          <nav className="flex px-6" role="tablist">
            {[
              { id: 'details', label: 'Details', icon: FileText },
              { id: 'artwork', label: 'Artwork', icon: Image, count: customerUploads.length + mockups.length },
              { id: 'messages', label: 'Messages', icon: MessageCircle, count: messages.length, badge: unreadMessageCount },
              { id: 'history', label: 'History', icon: History, count: order.status_history?.length },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors
                  ${activeTab === tab.id
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                  }
                `}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-slate-100">
                    {tab.count}
                  </span>
                )}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-blue-500 text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="px-6 pt-6">
          <OrderProgressTracker
            status={order.order_status}
            userRole="admin"
            variant="detailed"
            onStageClick={handleProgressTrackerStageClick}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Customer Information
                  </h3>
                  <div className="bg-slate-50 rounded-xl p-4 space-y-3">
                    <div>
                      <span className="text-xs text-slate-500">Name</span>
                      <p className="text-sm font-medium text-slate-900">{order.customer_name}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Email</span>
                      <a href={`mailto:${order.customer_email}`} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                        <Mail className="w-3.5 h-3.5" />
                        {order.customer_email}
                      </a>
                    </div>
                    {order.customer_phone && (
                      <div>
                        <span className="text-xs text-slate-500">Phone</span>
                        <a href={`tel:${order.customer_phone}`} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                          <Phone className="w-3.5 h-3.5" />
                          {order.customer_phone}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Product Details
                  </h3>
                  {order.line_items && order.line_items.length > 0 ? (
                    <div className="space-y-3">
                      {order.line_items.map((item, index) => (
                        <div key={index} className="bg-slate-50 rounded-xl p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900">
                              {item.productName}
                            </span>
                            <span className="text-xs px-2 py-1 bg-slate-200 rounded-full text-slate-600">
                              {item.printType}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-xs text-slate-500">Color</span>
                              <p className="font-medium text-slate-800">{item.color}</p>
                            </div>
                            <div>
                              <span className="text-xs text-slate-500">Total Qty</span>
                              <p className="font-medium text-slate-800">{item.quantity}</p>
                            </div>
                          </div>
                          {item.sizeQuantities && item.sizeQuantities.length > 0 && (
                            <div>
                              <span className="text-xs text-slate-500">Sizes</span>
                              <p className="text-sm font-medium text-slate-800">
                                {item.sizeQuantities.map(sq => `${sq.size}: ${sq.quantity}`).join(', ')}
                              </p>
                            </div>
                          )}
                          {item.size && !item.sizeQuantities && (
                            <div>
                              <span className="text-xs text-slate-500">Size</span>
                              <p className="text-sm font-medium text-slate-800">{item.size}</p>
                            </div>
                          )}
                          {item.productBreakdown && item.productBreakdown.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-200">
                              <span className="text-xs text-slate-500">Product Breakdown</span>
                              {item.productBreakdown.map((pb, pbIndex) => (
                                <div key={pbIndex} className="mt-1">
                                  <span className="text-xs font-medium text-slate-700">{pb.productName}: </span>
                                  <span className="text-xs text-slate-600">
                                    {pb.sizeQuantities.map(sq => `${sq.size}(${sq.quantity})`).join(', ')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          {item.notes && (
                            <div className="text-xs text-amber-700 bg-amber-50 rounded px-2 py-1 mt-1">
                              {item.notes}
                            </div>
                          )}
                        </div>
                      ))}
                      <div className="bg-slate-100 rounded-xl p-3 flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Order Total</span>
                        <span className="text-sm font-bold text-slate-900">{order.quantity} items</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-xl p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-xs text-slate-500">Product</span>
                          <p className="text-sm font-medium text-slate-900">{order.product_type}</p>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500">Color</span>
                          <p className="text-sm font-medium text-slate-900">{order.color}</p>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500">Print Location</span>
                          <p className="text-sm font-medium text-slate-900">{order.print_location}</p>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500">Quantity</span>
                          <p className="text-sm font-medium text-slate-900">{order.quantity}</p>
                        </div>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500">Sizes</span>
                        <p className="text-sm font-medium text-slate-900">{formatSizes(order.sizes)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Truck className="w-4 h-4" />
                    Shipping
                  </h3>
                  <div className="bg-slate-50 rounded-xl p-4">
                    {order.shipping_method === 'pickup' ? (
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        Local Pickup
                      </div>
                    ) : order.shipping_address ? (
                      <div className="text-sm text-slate-700 space-y-1">
                        <p className="font-medium">{order.shipping_address.name}</p>
                        <p>{order.shipping_address.street}</p>
                        <p>{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.zip}</p>
                      </div>
                    ) : (
                      <span className="text-sm text-slate-400">No address provided</span>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Order Timeline
                  </h3>
                  <div className="bg-slate-50 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-xs text-slate-500">Order Date</span>
                      <span className="text-sm font-medium text-slate-900">
                        <DateDisplay date={order.order_date} showRelative={false} />
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-slate-500">Days Since Order</span>
                      <SLABadge daysSinceOrder={daysSinceOrder} />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-slate-500">Total</span>
                      <span className="text-sm font-bold text-slate-900">
                        ${order.total_amount.toFixed(2)}
                      </span>
                    </div>
                    {order.coupon_code && (
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Coupon</span>
                        <span className="text-sm font-medium text-emerald-600">
                          {order.coupon_code} (-${order.discount_amount.toFixed(2)})
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {order.special_instructions && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">Special Instructions</h3>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <p className="text-sm text-amber-800">{order.special_instructions}</p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Internal Notes</h3>
                {editingNotes ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesValue}
                      onChange={(e) => setNotesValue(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm resize-none h-24 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 outline-none"
                      placeholder="Add notes about this order..."
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveNotes}
                        disabled={isUpdating}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingNotes(false);
                          setNotesValue(order.notes || '');
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => setEditingNotes(true)}
                    className="bg-slate-50 rounded-xl p-4 text-sm text-slate-600 cursor-pointer hover:bg-slate-100 transition-colors min-h-[60px]"
                  >
                    {order.notes || <span className="text-slate-400 italic">Click to add notes...</span>}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-6 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">Quick Actions</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-500">Order Status</label>
                    <div className="flex flex-wrap gap-2">
                      {validNextStatuses.map(status => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(status)}
                          disabled={isUpdating}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50 transition-colors"
                        >
                          <ChevronRight className="w-3 h-3" />
                          {ORDER_STATUS_LABELS[status]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-500">Production Status</label>
                    <select
                      value={order.production_status}
                      onChange={(e) => handleProductionStatusChange(e.target.value as ProductionStatus)}
                      disabled={isUpdating}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 outline-none"
                    >
                      {Object.entries(PRODUCTION_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'artwork' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">Artwork & Mockups</h3>
                {customerUploads.length > 0 && (
                  <button
                    onClick={() => onDownloadArtwork(order)}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download All
                  </button>
                )}
              </div>

              <CustomerArtworkViewer
                orderId={order.id}
                artwork={customerUploads}
                onUploadComplete={handleArtworkUploadComplete}
                title="Customer Uploads"
                description="Artwork submitted by the customer during checkout"
              />

              <div className="border-t border-slate-200 pt-6">
                <ArtworkUploader
                  orderId={order.id}
                  fileType="mockup"
                  artwork={mockups}
                  onUploadComplete={handleArtworkUploadComplete}
                  title="Mockups"
                  description="Design mockups to share with the customer for approval"
                />

                {mockups.length > 0 && order.design_review?.mockups_shared && (
                  <p className="text-xs text-slate-500 text-center mt-4">
                    Last sent: <DateDisplay date={order.design_review.mockups_shared_date || ''} showRelative />
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="flex flex-col h-[400px]">
              <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <MessageCircle className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="text-slate-500 font-medium">No messages yet</p>
                    <p className="text-sm text-slate-400">Send a message to communicate with the customer</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          msg.sender_type === 'admin'
                            ? 'bg-slate-900 text-white rounded-br-md'
                            : 'bg-slate-100 text-slate-800 rounded-bl-md'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-medium ${
                            msg.sender_type === 'admin' ? 'text-slate-400' : 'text-slate-500'
                          }`}>
                            {msg.sender_name}
                          </span>
                          <span className={`text-xs ${
                            msg.sender_type === 'admin' ? 'text-slate-500' : 'text-slate-400'
                          }`}>
                            {formatMessageTime(msg.created_at)}
                          </span>
                        </div>
                        <p className={`text-sm whitespace-pre-wrap ${
                          msg.sender_type === 'admin' ? 'text-white' : 'text-slate-700'
                        }`}>
                          {msg.message}
                        </p>
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {msg.attachments.map((att, idx) => (
                              <div key={idx}>
                                {att.mime_type?.startsWith('image/') && att.url ? (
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
                                      msg.sender_type === 'admin' ? 'text-slate-300' : 'text-blue-600'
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
                <div className="px-2 py-2 bg-slate-100 rounded-lg mb-2 flex flex-wrap gap-2">
                  {attachedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 px-2 py-1 bg-white rounded border border-slate-200"
                    >
                      <ImageIcon className="w-3 h-3 text-slate-400" />
                      <span className="text-xs text-slate-600 max-w-[100px] truncate">{file.name}</span>
                      <span className="text-xs text-slate-400">{formatFileSize(file.size)}</span>
                      <button
                        onClick={() => removeAttachedFile(index)}
                        className="p-0.5 hover:bg-slate-100 rounded"
                      >
                        <X className="w-3 h-3 text-slate-400" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-2 border-t border-slate-200 pt-4">
                <div className="flex-1">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message to the customer..."
                    rows={2}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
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
                  className="p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50"
                  title="Attach images (max 5)"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                <button
                  onClick={handleSendMessage}
                  disabled={isSendingMessage || (!newMessage.trim() && attachedFiles.length === 0)}
                  className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSendingMessage ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Press Enter to send. Customer will receive an email notification.
              </p>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {order.status_history && order.status_history.length > 0 ? (
                <div className="space-y-3">
                  {order.status_history.map((entry, index) => (
                    <div key={entry.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full ${index === 0 ? 'bg-slate-900' : 'bg-slate-300'}`} />
                        {index < order.status_history!.length - 1 && (
                          <div className="w-0.5 h-full bg-slate-200 my-1" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-slate-900">
                            {ORDER_STATUS_LABELS[entry.new_status as OrderStatus] || entry.new_status}
                          </span>
                          <span className="text-xs text-slate-400">
                            by {entry.changed_by}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          <DateDisplay date={entry.changed_at} showTime />
                        </div>
                        {entry.notes && (
                          <p className="text-xs text-slate-600 mt-1 italic">
                            "{entry.notes}"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
                  <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No status changes recorded</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <SendMockupModal
        order={order}
        mockups={mockups}
        isOpen={showSendMockupModal}
        onClose={() => setShowSendMockupModal(false)}
        onSent={handleMockupSent}
      />

      {pendingStatusChange && (
        <StatusChangeConfirmModal
          isOpen={showStatusConfirmModal}
          onClose={() => {
            setShowStatusConfirmModal(false);
            setPendingStatusChange(null);
          }}
          onConfirm={handleConfirmStatusChange}
          orderReference={order.order_reference}
          customerName={order.customer_name}
          currentStatus={order.order_status}
          newStatus={pendingStatusChange}
        />
      )}

      <SendMockupsModal
        isOpen={showSendMockupsModal}
        onClose={() => setShowSendMockupsModal(false)}
        orderReference={order.order_reference}
        customerName={order.customer_name}
        customerEmail={order.customer_email}
        onConfirm={handleSendMockupsConfirm}
      />

      <ProductionCompleteModal
        isOpen={showProductionCompleteModal}
        onClose={() => setShowProductionCompleteModal(false)}
        orderReference={order.order_reference}
        customerName={order.customer_name}
        onConfirm={handleProductionCompleteConfirm}
      />

      <ShipOrderModal
        isOpen={showShipOrderModal}
        onClose={() => setShowShipOrderModal(false)}
        orderReference={order.order_reference}
        customerName={order.customer_name}
        onConfirm={handleShipOrderConfirm}
      />

      {selectedImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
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
    </div>
  );
}
