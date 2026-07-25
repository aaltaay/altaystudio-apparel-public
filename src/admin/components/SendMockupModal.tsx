import { useState, useEffect } from 'react';
import { X, Send, Mail, Image as ImageIcon, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { OrderWithDetails, OrderArtwork } from '../types';
import { sendMockupToCustomer, getArtworkDownloadUrl } from '../api';

interface SendMockupModalProps {
  order: OrderWithDetails;
  mockups: OrderArtwork[];
  isOpen: boolean;
  onClose: () => void;
  onSent: () => void;
}

export function SendMockupModal({
  order,
  mockups,
  isOpen,
  onClose,
  onSent,
}: SendMockupModalProps) {
  const [customerEmail, setCustomerEmail] = useState(order.customer_email);
  const [personalMessage, setPersonalMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mockupPreviews, setMockupPreviews] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      setCustomerEmail(order.customer_email);
      setPersonalMessage('');
      setSent(false);
      setError(null);
      loadMockupPreviews();
    }
  }, [isOpen, order.customer_email]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSending) onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose, isSending]);

  const loadMockupPreviews = async () => {
    const previews: Record<string, string> = {};
    for (const mockup of mockups) {
      try {
        const url = await getArtworkDownloadUrl(mockup.storage_path);
        previews[mockup.id] = url;
      } catch (error) {
        console.error('Failed to load mockup preview:', error);
      }
    }
    setMockupPreviews(previews);
  };

  const handleSend = async () => {
    if (!customerEmail.trim()) {
      setError('Customer email is required');
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      await sendMockupToCustomer({
        orderId: order.id,
        customerEmail: customerEmail.trim(),
        personalMessage: personalMessage.trim() || undefined,
      });

      setSent(true);
      setTimeout(() => {
        onSent();
        onClose();
      }, 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send mockup';
      setError(message);
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={!isSending ? onClose : undefined} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Send className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Send Mockup to Customer</h2>
              <p className="text-xs text-slate-500">Order {order.order_reference}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSending}
            className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {sent ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Mockup Sent!</h3>
              <p className="text-sm text-slate-600">
                The customer will receive an email with the mockup and approval link.
              </p>
            </div>
          ) : mockups.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-amber-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No Mockups Uploaded</h3>
              <p className="text-sm text-slate-600 mb-4">
                You need to upload mockup images before sending to the customer.
              </p>
              <p className="text-sm text-slate-500">
                Go to the <span className="font-medium text-slate-700">Artwork</span> tab and upload mockups in the "Mockups" section.
              </p>
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-sm font-medium text-slate-700 mb-3">Mockup Preview</h3>
                <div className="grid grid-cols-2 gap-3">
                  {mockups.map(mockup => (
                    <div key={mockup.id} className="bg-slate-100 rounded-lg overflow-hidden aspect-video">
                      {mockupPreviews[mockup.id] ? (
                        <img
                          src={mockupPreviews[mockup.id]}
                          alt={mockup.file_name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-8 h-8 text-slate-300" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Customer Email
                  </div>
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-sm"
                  placeholder="customer@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Personal Message (Optional)
                </label>
                <textarea
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-sm resize-none"
                  placeholder="Add a personal note to the customer..."
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-sm text-blue-700">
                  The customer will receive an email with the mockup images and a link to approve or request changes.
                  The order status will be updated to "Waiting for Customer Approval".
                </p>
              </div>
            </>
          )}
        </div>

        {!sent && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
            <button
              onClick={onClose}
              disabled={isSending}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              {mockups.length === 0 ? 'Close' : 'Cancel'}
            </button>
            {mockups.length > 0 && (
              <button
                onClick={handleSend}
                disabled={isSending}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send to Customer
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
