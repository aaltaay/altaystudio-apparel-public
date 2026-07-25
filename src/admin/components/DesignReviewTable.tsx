import { useState } from 'react';
import { Download, ExternalLink, CheckCircle, XCircle, MessageSquare, Clock, Image, AlertCircle } from 'lucide-react';
import { OrderWithDetails, IssueType, ISSUE_TYPE_LABELS, getDaysSinceOrder } from '../types';
import { OrderStatusBadge } from './StatusBadge';
import { DateDisplay } from './DateDisplay';

interface DesignReviewTableProps {
  orders: OrderWithDetails[];
  isLoading: boolean;
  onOrderClick: (order: OrderWithDetails) => void;
  onUpdateReview: (orderId: string, updates: ReviewUpdates) => Promise<void>;
  onDownloadArtwork: (order: OrderWithDetails) => void;
}

interface ReviewUpdates {
  file_quality?: 'good' | 'needs_fix';
  issues?: IssueType[];
  issue_details?: string;
  customer_contacted?: boolean;
  internal_notes?: string;
}

const ISSUE_OPTIONS: { value: IssueType; label: string }[] = [
  { value: 'resolution_too_low', label: 'Resolution Too Low' },
  { value: 'transparency_issues', label: 'Transparency Issues' },
  { value: 'size_problems', label: 'Size Problems' },
  { value: 'color_mode_wrong', label: 'Color Mode Wrong' },
  { value: 'other', label: 'Other' },
];

export function DesignReviewTable({
  orders,
  isLoading,
  onOrderClick,
  onUpdateReview,
  onDownloadArtwork,
}: DesignReviewTableProps) {
  const [editingOrder, setEditingOrder] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<ReviewUpdates>({});
  const [savingOrder, setSavingOrder] = useState<string | null>(null);

  const groupedOrders = {
    needsReview: orders.filter(o =>
      o.order_status === 'order_received'
    ),
    waitingResponse: orders.filter(o =>
      o.design_review?.customer_contacted && !o.design_review?.mockups_shared
    ),
    mockupsReady: orders.filter(o =>
      o.order_status === 'send_mockups'
    ),
  };

  const handleStartEdit = (order: OrderWithDetails) => {
    setEditingOrder(order.id);
    setEditValues({
      file_quality: order.design_review?.file_quality || undefined,
      issues: order.design_review?.issues || [],
      issue_details: order.design_review?.issue_details || '',
      customer_contacted: order.design_review?.customer_contacted || false,
      internal_notes: order.design_review?.internal_notes || '',
    });
  };

  const handleSaveEdit = async (orderId: string) => {
    setSavingOrder(orderId);
    try {
      await onUpdateReview(orderId, editValues);
      setEditingOrder(null);
    } finally {
      setSavingOrder(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingOrder(null);
    setEditValues({});
  };

  const toggleIssue = (issue: IssueType) => {
    setEditValues(prev => {
      const current = prev.issues || [];
      const hasIssue = current.includes(issue);
      return {
        ...prev,
        issues: hasIssue
          ? current.filter(i => i !== issue)
          : [...current, issue],
      };
    });
  };

  const renderOrderRow = (order: OrderWithDetails) => {
    const isEditing = editingOrder === order.id;
    const isSaving = savingOrder === order.id;
    const review = order.design_review;
    const artwork = order.artwork?.find(a => a.file_type === 'customer_upload');
    const daysSinceUpload = artwork ? getDaysSinceOrder(artwork.uploaded_at) : 0;

    return (
      <tr
        key={order.id}
        className={`hover:bg-slate-50/50 transition-colors ${daysSinceUpload > 2 ? 'bg-amber-50/30' : ''}`}
      >
        <td className="py-3 px-4">
          <button
            onClick={() => onOrderClick(order)}
            className="flex items-center gap-1.5 text-sm font-mono font-semibold text-blue-600 hover:text-blue-800 hover:underline"
          >
            {order.order_reference}
            <ExternalLink className="w-3 h-3" />
          </button>
        </td>
        <td className="py-3 px-4">
          <div className="text-sm font-medium text-slate-900 truncate max-w-[120px]">
            {order.customer_name}
          </div>
          <div className="text-xs text-slate-500 truncate max-w-[120px]">
            {order.customer_email}
          </div>
        </td>
        <td className="py-3 px-4">
          {artwork ? (
            <button
              onClick={() => onDownloadArtwork(order)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          ) : (
            <span className="text-xs text-slate-400">No artwork</span>
          )}
        </td>
        <td className="py-3 px-4 text-sm text-slate-600">
          {artwork ? <DateDisplay date={artwork.uploaded_at} /> : '-'}
        </td>
        <td className="py-3 px-4">
          {isEditing ? (
            <select
              value={editValues.file_quality || ''}
              onChange={(e) => setEditValues(prev => ({
                ...prev,
                file_quality: e.target.value as 'good' | 'needs_fix' | undefined,
              }))}
              className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 focus:border-slate-400 focus:ring-1 focus:ring-slate-200 outline-none"
            >
              <option value="">Select...</option>
              <option value="good">Good</option>
              <option value="needs_fix">Needs Fix</option>
            </select>
          ) : (
            review?.file_quality ? (
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                review.file_quality === 'good' ? 'text-emerald-700' : 'text-red-700'
              }`}>
                {review.file_quality === 'good' ? (
                  <CheckCircle className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {review.file_quality === 'good' ? 'Good' : 'Needs Fix'}
              </span>
            ) : (
              <span className="text-xs text-slate-400">-</span>
            )
          )}
        </td>
        <td className="py-3 px-4">
          {isEditing ? (
            <div className="space-y-1">
              {ISSUE_OPTIONS.map(option => (
                <label key={option.value} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editValues.issues?.includes(option.value) || false}
                    onChange={() => toggleIssue(option.value)}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
                  />
                  {option.label}
                </label>
              ))}
              {editValues.issues?.includes('other') && (
                <input
                  type="text"
                  placeholder="Describe issue..."
                  value={editValues.issue_details || ''}
                  onChange={(e) => setEditValues(prev => ({ ...prev, issue_details: e.target.value }))}
                  className="w-full text-xs rounded border border-slate-200 px-2 py-1 mt-1"
                />
              )}
            </div>
          ) : (
            review?.issues && review.issues.length > 0 ? (
              <div className="space-y-0.5">
                {review.issues.map(issue => (
                  <span key={issue} className="block text-xs text-red-600">
                    {ISSUE_TYPE_LABELS[issue as IssueType] || issue}
                  </span>
                ))}
                {review.issue_details && (
                  <span className="block text-xs text-slate-500 italic">
                    {review.issue_details}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-slate-400">-</span>
            )
          )}
        </td>
        <td className="py-3 px-4">
          {isEditing ? (
            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={editValues.customer_contacted || false}
                onChange={(e) => setEditValues(prev => ({ ...prev, customer_contacted: e.target.checked }))}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-500"
              />
              Contacted
            </label>
          ) : (
            review?.customer_contacted ? (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                <MessageSquare className="w-3.5 h-3.5" />
                Yes
              </span>
            ) : (
              <span className="text-xs text-slate-400">No</span>
            )
          )}
        </td>
        <td className="py-3 px-4 text-xs text-slate-600">
          {review?.last_contact_date ? (
            <DateDisplay date={review.last_contact_date} />
          ) : '-'}
        </td>
        <td className="py-3 px-4">
          {daysSinceUpload > 0 && (
            <span className={`text-xs font-medium tabular-nums ${
              daysSinceUpload > 2 ? 'text-amber-700' : 'text-slate-500'
            }`}>
              {daysSinceUpload}d
            </span>
          )}
        </td>
        <td className="py-3 px-4">
          <OrderStatusBadge status={order.order_status} size="sm" showIcon={false} />
        </td>
        <td className="py-3 px-4">
          {isEditing ? (
            <textarea
              value={editValues.internal_notes || ''}
              onChange={(e) => setEditValues(prev => ({ ...prev, internal_notes: e.target.value }))}
              placeholder="Internal notes..."
              className="w-full text-xs rounded border border-slate-200 px-2 py-1 resize-none h-16"
            />
          ) : (
            review?.internal_notes ? (
              <span className="text-xs text-slate-500 line-clamp-2">
                {review.internal_notes}
              </span>
            ) : (
              <span className="text-xs text-slate-400">-</span>
            )
          )}
        </td>
        <td className="py-3 px-4">
          {isEditing ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleSaveEdit(order.id)}
                disabled={isSaving}
                className="px-2 py-1 text-xs font-medium rounded bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isSaving ? '...' : 'Save'}
              </button>
              <button
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="px-2 py-1 text-xs font-medium rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleStartEdit(order)}
              className="px-2 py-1 text-xs font-medium rounded bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              Edit
            </button>
          )}
        </td>
      </tr>
    );
  };

  const renderSection = (title: string, icon: React.ReactNode, sectionOrders: OrderWithDetails[]) => {
    if (sectionOrders.length === 0) return null;

    return (
      <div className="mb-6">
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 border-y border-slate-200">
          {icon}
          <span className="text-sm font-semibold text-slate-700">{title}</span>
          <span className="text-xs text-slate-500">({sectionOrders.length})</span>
        </div>
        <table className="w-full min-w-[1400px]">
          <tbody className="divide-y divide-slate-100">
            {sectionOrders.map(renderOrderRow)}
          </tbody>
        </table>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin mb-4" />
          <span className="text-sm">Loading design reviews...</span>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 p-12">
        <div className="flex flex-col items-center justify-center text-slate-400">
          <Image className="w-12 h-12 mb-4" />
          <span className="text-sm">No orders in design review</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-b-xl border border-t-0 border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1400px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Order</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Artwork</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Upload Date</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Quality</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Issues</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Contacted</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Contact</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Days</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Notes</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
        </table>

        {renderSection('Needs Review', <AlertCircle className="w-4 h-4 text-blue-600" />, groupedOrders.needsReview)}
        {renderSection('Waiting for Customer Response', <Clock className="w-4 h-4 text-amber-600" />, groupedOrders.waitingResponse)}
        {renderSection('Ready to Share Mockups', <Image className="w-4 h-4 text-emerald-600" />, groupedOrders.mockupsReady)}
      </div>
    </div>
  );
}