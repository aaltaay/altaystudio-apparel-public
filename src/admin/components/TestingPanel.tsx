import { useState } from 'react';
import {
  FlaskConical,
  ShoppingBag,
  Palette,
  Package,
  Truck,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { OrderStatus } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

type ProductType = 't-shirt' | 'long-sleeve' | 'hoodie';
type PrintType = 'front' | 'back' | 'front-back';
type Color = 'black' | 'white' | 'navy' | 'gray';

interface TestOrderConfig {
  productType: ProductType;
  printType: PrintType;
  color: Color;
  quantity: number;
  targetStatus: OrderStatus;
  includeArtwork: boolean;
  includeMockup: boolean;
  customerApproved: boolean;
}

interface GeneratedOrder {
  id: string;
  orderReference: string;
  status: OrderStatus;
  createdAt: string;
}

const PRODUCT_OPTIONS: { value: ProductType; label: string; icon: string }[] = [
  { value: 't-shirt', label: 'T-Shirt', icon: '👕' },
  { value: 'long-sleeve', label: 'Long Sleeve', icon: '🧥' },
  { value: 'hoodie', label: 'Hoodie', icon: '🧤' },

];

const PRINT_OPTIONS: { value: PrintType; label: string }[] = [
  { value: 'front', label: 'Front Print' },
  { value: 'back', label: 'Back Print' },
  { value: 'front-back', label: 'Front & Back' },
];

const COLOR_OPTIONS: { value: Color; label: string; hex: string }[] = [
  { value: 'black', label: 'Black', hex: '#1a1a1a' },
  { value: 'white', label: 'White', hex: '#ffffff' },
  { value: 'navy', label: 'Navy', hex: '#1e3a5f' },
  { value: 'gray', label: 'Gray', hex: '#6b7280' },
];

const STATUS_OPTIONS: { value: OrderStatus; label: string; description: string }[] = [
  { value: 'order_received', label: 'Order Received', description: 'Fresh order, awaiting review' },
  { value: 'send_mockups', label: 'Preparing Mockups', description: 'Ready for mockup creation' },
  { value: 'waiting_for_customer', label: 'Awaiting Approval', description: 'Mockup sent, waiting on customer' },
  { value: 'in_production', label: 'In Production', description: 'Approved and being printed' },
  { value: 'shipped', label: 'Shipped', description: 'Order completed and shipped' },
  { value: 'on_hold', label: 'On Hold', description: 'Paused due to issue' },
];

const QUICK_PRESETS = [
  {
    name: 'New Order',
    description: 'Fresh order just placed',
    config: {
      productType: 't-shirt' as ProductType,
      printType: 'front' as PrintType,
      color: 'black' as Color,
      quantity: 10,
      targetStatus: 'order_received' as OrderStatus,
      includeArtwork: true,
      includeMockup: false,
      customerApproved: false,
    },
  },
  {
    name: 'Needs Mockup',
    description: 'Ready for mockup creation',
    config: {
      productType: 'hoodie' as ProductType,
      printType: 'front-back' as PrintType,
      color: 'navy' as Color,
      quantity: 25,
      targetStatus: 'send_mockups' as OrderStatus,
      includeArtwork: true,
      includeMockup: false,
      customerApproved: false,
    },
  },
  {
    name: 'Awaiting Approval',
    description: 'Mockup sent to customer',
    config: {
      productType: 'long-sleeve' as ProductType,
      printType: 'front' as PrintType,
      color: 'white' as Color,
      quantity: 15,
      targetStatus: 'waiting_for_customer' as OrderStatus,
      includeArtwork: true,
      includeMockup: true,
      customerApproved: false,
    },
  },
  {
    name: 'In Production',
    description: 'Customer approved, printing',
    config: {
      productType: 't-shirt' as ProductType,
      printType: 'front' as PrintType,
      color: 'gray' as Color,
      quantity: 50,
      targetStatus: 'in_production' as OrderStatus,
      includeArtwork: true,
      includeMockup: true,
      customerApproved: true,
    },
  },
];

interface TestingPanelProps {
  onOrderCreated?: () => void;
}

export function TestingPanel({ onOrderCreated }: TestingPanelProps) {
  const [config, setConfig] = useState<TestOrderConfig>({
    productType: 't-shirt',
    printType: 'front',
    color: 'black',
    quantity: 10,
    targetStatus: 'order_received',
    includeArtwork: true,
    includeMockup: false,
    customerApproved: false,
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedOrders, setGeneratedOrders] = useState<GeneratedOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const applyPreset = (preset: typeof QUICK_PRESETS[0]) => {
    setConfig(preset.config);
  };

  const generateTestOrder = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-test-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify(config),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Failed to generate order' }));
        throw new Error(err.error || 'Failed to generate test order');
      }

      const result = await response.json();

      setGeneratedOrders(prev => [{
        id: result.orderId,
        orderReference: result.orderReference,
        status: config.targetStatus,
        createdAt: new Date().toISOString(),
      }, ...prev].slice(0, 10));

      onOrderCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'order_received':
        return <ShoppingBag className="w-4 h-4" />;
      case 'send_mockups':
        return <Palette className="w-4 h-4" />;
      case 'waiting_for_customer':
        return <AlertTriangle className="w-4 h-4" />;
      case 'in_production':
        return <Package className="w-4 h-4" />;
      case 'shipped':
        return <Truck className="w-4 h-4" />;
      default:
        return <CheckCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-amber-50 to-orange-50 rounded-t-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <FlaskConical className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Testing Panel</h2>
            <p className="text-sm text-slate-500">Generate test orders for development</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        <div>
          <h3 className="text-sm font-medium text-slate-700 mb-3">Quick Presets</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => applyPreset(preset)}
                className="p-3 text-left border border-slate-200 rounded-lg hover:border-amber-300 hover:bg-amber-50 transition-colors"
              >
                <span className="text-sm font-medium text-slate-900">{preset.name}</span>
                <p className="text-xs text-slate-500 mt-0.5">{preset.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Product Type</label>
            <div className="grid grid-cols-3 gap-2">
              {PRODUCT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setConfig(c => ({ ...c, productType: option.value }))}
                  className={`p-2 rounded-lg border text-center transition-colors ${
                    config.productType === option.value
                      ? 'border-amber-500 bg-amber-50 text-amber-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="text-lg">{option.icon}</span>
                  <p className="text-xs mt-1">{option.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Print Type</label>
            <div className="flex flex-wrap gap-2">
              {PRINT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setConfig(c => ({ ...c, printType: option.value }))}
                  className={`px-3 py-2 rounded-lg border text-sm transition-colors ${
                    config.printType === option.value
                      ? 'border-amber-500 bg-amber-50 text-amber-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Color</label>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setConfig(c => ({ ...c, color: option.value }))}
                  className={`p-2 rounded-lg border transition-colors ${
                    config.color === option.value
                      ? 'border-amber-500 ring-2 ring-amber-200'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  title={option.label}
                >
                  <div
                    className="w-6 h-6 rounded-full border border-slate-300"
                    style={{ backgroundColor: option.hex }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Quantity</label>
            <input
              type="number"
              min="1"
              max="500"
              value={config.quantity}
              onChange={(e) => setConfig(c => ({ ...c, quantity: Math.max(1, parseInt(e.target.value) || 1) }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Target Status</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => setConfig(c => ({ ...c, targetStatus: option.value }))}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  config.targetStatus === option.value
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={config.targetStatus === option.value ? 'text-amber-600' : 'text-slate-400'}>
                    {getStatusIcon(option.value)}
                  </span>
                  <span className={`text-sm font-medium ${
                    config.targetStatus === option.value ? 'text-amber-700' : 'text-slate-700'
                  }`}>
                    {option.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{option.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={config.includeArtwork}
              onChange={(e) => setConfig(c => ({ ...c, includeArtwork: e.target.checked }))}
              className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
            />
            <span className="text-sm text-slate-700">Include Artwork</span>
          </label>

          <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={config.includeMockup}
              onChange={(e) => setConfig(c => ({ ...c, includeMockup: e.target.checked }))}
              className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
            />
            <span className="text-sm text-slate-700">Include Mockup</span>
          </label>

          <label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={config.customerApproved}
              onChange={(e) => setConfig(c => ({ ...c, customerApproved: e.target.checked }))}
              className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
            />
            <span className="text-sm text-slate-700">Pre-Approved</span>
          </label>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          onClick={generateTestOrder}
          disabled={isGenerating}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <FlaskConical className="w-4 h-4" />
              Generate Test Order
            </>
          )}
        </button>

        {generatedOrders.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-slate-700 mb-2">Recently Generated</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {generatedOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{getStatusIcon(order.status)}</span>
                    <div>
                      <span className="font-mono text-sm font-medium text-slate-900">
                        {order.orderReference}
                      </span>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyToClipboard(order.orderReference, order.id)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded transition-colors"
                      title="Copy reference"
                    >
                      {copiedId === order.id ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <a
                      href={`/admin?order=${order.id}`}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded transition-colors"
                      title="View order"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
