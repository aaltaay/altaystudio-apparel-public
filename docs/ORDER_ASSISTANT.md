# Order Assistant

> **Portfolio note:** This document describes the Order Assistant architecture. The public demo repo uses placeholder Supabase/Stripe/OpenAI credentials — configure your own project before enabling chat checkout.

A conversational AI-powered ordering experience for Altay Studio. This feature provides a natural chat interface where customers can describe their order and get guided through the purchase process.

## Overview

The Order Assistant is designed to be the fastest, most natural way to order custom printed apparel. It uses OpenAI's GPT-4 to understand customer requests and guide them through the ordering process while using the existing pricing and checkout infrastructure.

**Key Design Principles:**
- Single entry point that adapts to user input
- Extract multiple details from a single message when possible
- Only ask for missing required information, one thing at a time
- Never hardcode pricing - always use official pricing logic
- Never request card info in chat - checkout via secure Stripe link

## Architecture

```
Frontend                          Backend (Supabase Edge Functions)
--------                          ---------------------------------
OrderAssistantPage               order-assistant-draft
     |                                 |
OrderAssistant (component)       order-assistant-chat (OpenAI + tools)
     |                                 |
ChatWidget (portable)            order-assistant-checkout
     |                                 |
useOrderAssistant (hook)         order-assistant-upload
     |
order-assistant-client.ts
```

## Components

### Frontend

| Component | Location | Purpose |
|-----------|----------|---------|
| `OrderAssistantPage` | `src/pages/OrderAssistantPage.tsx` | Full page at `/order_assistant` |
| `OrderAssistant` | `src/components/OrderAssistant.tsx` | Main chat UI component |
| `ChatWidget` | `src/components/ChatWidget.tsx` | Floating/collapsible widget (not mounted globally) |
| `ChatMessages` | `src/components/chat/ChatMessages.tsx` | Message bubble display |
| `ChatInput` | `src/components/chat/ChatInput.tsx` | Text input with send button |
| `QuickReplies` | `src/components/chat/QuickReplies.tsx` | Clickable suggestion chips |
| `DraftPreview` | `src/components/chat/DraftPreview.tsx` | Order summary card |
| `ArtworkDropzone` | `src/components/chat/ArtworkDropzone.tsx` | Drag-and-drop file upload |

### Hook and Client

| File | Purpose |
|------|---------|
| `src/hooks/useOrderAssistant.ts` | React hook managing chat state, session, and API calls |
| `src/lib/order-assistant-client.ts` | API client for backend communication |

### Backend Edge Functions

| Function | Endpoint | Purpose |
|----------|----------|---------|
| `order-assistant-draft` | `/functions/v1/order-assistant-draft` | Create/retrieve/update draft sessions |
| `order-assistant-chat` | `/functions/v1/order-assistant-chat` | Process messages with OpenAI |
| `order-assistant-checkout` | `/functions/v1/order-assistant-checkout` | Create Stripe checkout session |
| `order-assistant-upload` | `/functions/v1/order-assistant-upload` | Handle artwork file uploads |

## Database Schema

### `order_assistant_drafts` Table

```sql
CREATE TABLE order_assistant_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,          -- Session authentication token
  draft_data jsonb DEFAULT '{}'::jsonb, -- Order data (products, color, print, etc.)
  conversation_history jsonb DEFAULT '[]'::jsonb, -- Message history for AI context
  status text DEFAULT 'collecting_info', -- collecting_info | ready_for_checkout | converted | abandoned
  customer_email text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '30 days')
);
```

### Draft Data Structure

```typescript
interface DraftData {
  products: Array<{
    productId: string;
    productName: string;
    basePrice: number;
    sizeQuantities: Record<string, number>; // { "M": 5, "L": 3 }
  }>;
  color: { name: string; hexCode: string; priceAdjustment: number } | null;
  printType: { name: string; surcharge: number; placements: string[] } | null;
  artwork: Array<{ filename: string; storagePath: string; placement: string }>;
  specialInstructions: string;
  deliveryMethod: 'pickup' | 'shipping';
  shippingAddress: ShippingAddress | null;
  customerEmail: string | null;
  customerName: string | null;
  customerPhone: string | null;
}
```

## OpenAI Integration

### Available Tools

The chat function provides these tools to the AI:

| Tool | Purpose |
|------|---------|
| `get_products` | Fetch available products with pricing from database |
| `get_print_options` | Fetch print types with surcharges and placements |
| `get_colors` | Fetch available colors with price adjustments |
| `get_sizes` | Fetch available sizes with surcharges |
| `update_draft` | Update draft with collected order information |
| `calculate_pricing` | Calculate total using existing pricing logic |
| `check_artwork_required` | Check if artwork upload is needed |
| `generate_artwork_upload_url` | Provide upload instructions |
| `validate_order_ready` | Check if all required info collected |
| `lookup_previous_order` | Find previous order for reordering |
| `mark_ready_for_checkout` | Mark draft ready after customer confirms |

### Pricing Logic

The assistant uses the same pricing calculations as the main site:

- **Progressive Volume Discount**: Up to 20% off at 30+ items
- **Size Surcharges**: 2XL (+$2), 3XL (+$3), 4XL (+$4)
- **Free Shipping**: Orders over $100
- **Standard Shipping**: $10.99 for orders under $100

All pricing is calculated server-side using constants from `PRICING_CONFIG` - never hardcoded in responses.

## Order Flow

1. **Start Session** - Creates draft, displays greeting with quick reply chips
2. **Collect Products** - Customer describes what they want (garment type, quantities)
3. **Collect Color** - Single color selection for the order
4. **Collect Print** - Print type selection (Blank, Front, Back, Both, Logo)
5. **Upload Artwork** - If print requires artwork, provide upload interface
6. **Collect Delivery** - Pickup (free) or shipping
7. **Shipping Address** - If shipping selected, collect address
8. **Show Summary** - Display pricing and get confirmation
9. **Create Checkout** - Generate Stripe checkout URL and redirect

## Environment Variables

Required server-side environment variables (automatically configured):

- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `OPENAI_API_KEY` - OpenAI API key for GPT-4
- `STRIPE_SECRET_KEY` - Stripe secret key for checkout

## Mounting the Chat Widget

The `ChatWidget` component is designed to be portable and can be mounted anywhere:

```tsx
// Example: Add to App.tsx for global floating widget
import { ChatWidget } from './components/ChatWidget';

function App() {
  return (
    <>
      {/* ... existing app content ... */}
      <ChatWidget /> {/* Floating widget in bottom-right */}
    </>
  );
}
```

The widget is currently NOT mounted globally. It can be enabled by uncommenting in `App.tsx` or adding to specific pages.

## Customization Points

### Modifying the System Prompt

Edit `supabase/functions/order-assistant-chat/index.ts`:

```typescript
const SYSTEM_PROMPT = `...`; // Modify assistant behavior here
```

### Adding New Tools

Add tool definitions to the `tools` array and implement in `handleToolCall()`:

```typescript
const tools = [
  // ... existing tools ...
  {
    type: 'function',
    function: {
      name: 'your_new_tool',
      description: 'What this tool does',
      parameters: { /* ... */ },
    },
  },
];

async function handleToolCall(toolName, toolArgs, supabase, draftId, currentDraft) {
  switch (toolName) {
    case 'your_new_tool':
      // Implementation
      return { result: { /* ... */ } };
  }
}
```

### Changing Quick Replies

Quick replies are dynamically generated based on current draft state in `order-assistant-chat/index.ts`. Modify the logic at the end of the chat handler.

## Testing

1. Visit `/order_assistant` to test the full page experience
2. Test various order scenarios:
   - Simple: "I need 10 black t-shirts with a logo on front"
   - Complex: "I want 5 hoodies and 10 long sleeves, all navy, front and back print"
   - Vague: "I need some shirts for an event"
   - Reorder: "I want to reorder my previous order"

## Troubleshooting

### "OpenAI API key not configured"
Ensure `OPENAI_API_KEY` is set in Supabase Edge Function secrets.

### Session not persisting
Check localStorage for `altay_order_assistant_session`. Sessions expire after 7 days of inactivity.

### Pricing mismatch
The assistant uses the same pricing constants as `cart-checkout`. If pricing changes, update both files:
- `supabase/functions/order-assistant-chat/index.ts`
- `supabase/functions/cart-checkout/index.ts`

### Artwork upload fails
Check that the `artwork` storage bucket exists and has appropriate policies in Supabase.

## Future Enhancements

- [ ] Mount ChatWidget globally as floating assistant
- [ ] Add typing indicators for better UX
- [ ] Support multiple colors per order
- [ ] Add order tracking integration
- [ ] Support coupon codes in chat
- [ ] Add image preview for products in chat
