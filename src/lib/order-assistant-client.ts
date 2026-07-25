const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface DraftData {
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
  customerEmail: string | null;
  customerName: string | null;
  customerPhone: string | null;
}

export interface DraftPreview {
  products: Array<{ name: string; sizes: string }>;
  color?: string;
  printType?: string;
  artworkCount: number;
  deliveryMethod: string;
}

export interface PricingPreview {
  totalQuantity: number;
  subtotal: string;
  volumeDiscount: string;
  volumeDiscountPercent: number;
  discountedSubtotal: string;
  shippingCost: string;
  shippingNote: string;
  total: string;
  breakdown: Array<{ product: string; sizes: string }>;
}

export interface ChatResponse {
  success: boolean;
  assistantMessage: string;
  quickReplies?: string[];
  draftPreview: DraftPreview | null;
  pricingPreview: PricingPreview | null;
  readyForCheckout: boolean;
  showUploadUI?: boolean;
  requiredPlacements?: string[];
  printPlacements?: string[];
  uploadedArtwork?: Array<{ placement: string; filename: string }>;
  error?: string;
}

export interface CreateDraftResponse {
  success: boolean;
  draftId: string;
  token: string;
  error?: string;
}

export interface UploadResponse {
  success: boolean;
  storagePath?: string;
  publicUrl?: string;
  filename?: string;
  placement?: string;
  error?: string;
}

export interface CheckoutResponse {
  success: boolean;
  url?: string;
  sessionId?: string;
  error?: string;
}

const headers = {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
};

export async function createDraft(): Promise<CreateDraftResponse> {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/order-assistant-draft/create`, {
    method: 'POST',
    headers,
  });
  return response.json();
}

export async function getDraft(draftId: string, token: string): Promise<{
  success: boolean;
  draft?: {
    id: string;
    draftData: DraftData;
    conversationHistory: Array<{ role: string; content: string }>;
    status: string;
  };
  error?: string;
}> {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/order-assistant-draft?draftId=${draftId}&token=${token}`,
    { method: 'GET', headers }
  );
  return response.json();
}

export async function sendMessage(
  draftId: string,
  token: string,
  message: string,
  isInitial: boolean = false
): Promise<ChatResponse> {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/order-assistant-chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ draftId, token, message, isInitial }),
  });
  return response.json();
}

export async function uploadArtwork(
  draftId: string,
  token: string,
  file: File,
  placement: string
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('draftId', draftId);
  formData.append('token', token);
  formData.append('placement', placement);

  const response = await fetch(`${SUPABASE_URL}/functions/v1/order-assistant-upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: formData,
  });
  return response.json();
}

export async function createCheckout(draftId: string, token: string): Promise<CheckoutResponse> {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/order-assistant-checkout`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ draftId, token }),
  });
  return response.json();
}
