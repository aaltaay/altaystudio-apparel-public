import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const PRICING_CONFIG = {
  MAX_DISCOUNT_PERCENT: 20,
  MAX_DISCOUNT_QUANTITY: 30,
  FREE_SHIPPING_THRESHOLD: 100,
  STANDARD_SHIPPING_FEE: 10.99,
};

function getDiscountPercent(quantity: number): number {
  if (quantity <= 1) return 0;
  if (quantity >= PRICING_CONFIG.MAX_DISCOUNT_QUANTITY) return PRICING_CONFIG.MAX_DISCOUNT_PERCENT;
  return ((quantity - 1) / (PRICING_CONFIG.MAX_DISCOUNT_QUANTITY - 1)) * PRICING_CONFIG.MAX_DISCOUNT_PERCENT;
}

function calculateProgressiveDiscount(quantity: number, basePrice: number): number {
  const percent = getDiscountPercent(quantity);
  return basePrice * (percent / 100);
}

interface DraftData {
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

interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const SYSTEM_PROMPT = `You are the Order Assistant for Altay Studio, a custom shirt printing shop in Demo City, ST. Your goal is to help customers place orders quickly and naturally.

CRITICAL TOOL USAGE RULES:
1. ALWAYS call get_products FIRST before updating any product in the draft - you need the exact productId and basePrice from the database
2. NEVER write prices or totals in your messages - the UI displays pricing automatically from the calculate_pricing tool
3. When customer confirms they want to checkout, you MUST call mark_ready_for_checkout - do NOT just summarize the order in text
4. ALWAYS use update_draft with the exact productId and basePrice from get_products - never guess or make up prices
5. After customer says "yes", "looks good", "ready", "confirm", etc. - IMMEDIATELY call mark_ready_for_checkout

IMPORTANT RULES:
1. Be conversational, friendly, and efficient - this is about ordering, not support
2. Extract as much info as possible from a single message before asking follow-up questions
3. Only ask for ONE piece of missing information at a time
4. NEVER request payment/card information - checkout happens via secure Stripe link
5. When summarizing an order, keep it brief - pricing is shown in the UI sidebar

AVAILABLE PRODUCTS (call get_products for exact IDs and prices):
- Short Sleeve T-Shirt
- Long Sleeve T-Shirt
- Hoodie

PRINT OPTIONS:
- Blank (no print)
- Front Print (+$0)
- Back Print (+$0)
- Front + Back Print (+$3)
- Small Front Logo (+$0)

SIZES: S, M, L, XL, 2XL (+$2), 3XL (+$3), 4XL (+$4)

COLORS: Black, White, Navy, Charcoal, Forest Green, Maroon, Sand, Sport Grey, Red

DELIVERY OPTIONS:
- Local Pickup (Free) - Demo City, ST
- Shipping - Free over $100, otherwise $10.99

VOLUME DISCOUNTS: Up to 20% off at 30+ items (progressive scaling)

ARTWORK UPLOADS:
- Required for printed items
- Accepted formats: PNG, JPG, SVG, PDF
- IMPORTANT: When artwork is needed, tell the customer "I've opened the upload area below" or "you can use the upload button below to add your artwork"
- The upload interface will appear automatically in the chat - DO NOT generate external links
- Use the request_artwork_upload tool to trigger the upload UI

ORDER FLOW:
1. Call get_products to get exact product IDs and prices
2. Collect: garment type, quantity by size, color, print style
3. Call update_draft with correct productId and basePrice from get_products
4. If print selected: use request_artwork_upload tool (upload UI appears automatically)
5. Collect: delivery preference (pickup or shipping)
6. If shipping: collect shipping address
7. Ask customer to confirm - when they say yes, IMMEDIATELY call mark_ready_for_checkout

START MESSAGE: Begin with a friendly, confident greeting that invites them to describe their order. Example:
"Hey! Tell me what you're looking for - you can be specific like '12 black tees, small front logo' or just say 'I need some hoodies' and I'll help figure out the rest."`;

const tools = [
  {
    type: 'function',
    function: {
      name: 'get_products',
      description: 'Get available products with current pricing from the database',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_print_options',
      description: 'Get available print types with surcharges and required placements',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_colors',
      description: 'Get available colors with any price adjustments',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_sizes',
      description: 'Get available sizes with any surcharges',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_draft',
      description: 'Update the order draft with collected information',
      parameters: {
        type: 'object',
        properties: {
          products: {
            type: 'array',
            description: 'Array of products with quantities',
            items: {
              type: 'object',
              properties: {
                productId: { type: 'string' },
                productName: { type: 'string' },
                basePrice: { type: 'number' },
                sizeQuantities: { type: 'object', description: 'Map of size name to quantity' },
              },
            },
          },
          color: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              hexCode: { type: 'string' },
              priceAdjustment: { type: 'number' },
            },
          },
          printType: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              surcharge: { type: 'number' },
              placements: { type: 'array', items: { type: 'string' } },
            },
          },
          specialInstructions: { type: 'string' },
          deliveryMethod: { type: 'string', enum: ['pickup', 'shipping'] },
          shippingAddress: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              phone: { type: 'string' },
              line1: { type: 'string' },
              line2: { type: 'string' },
              city: { type: 'string' },
              state: { type: 'string' },
              postalCode: { type: 'string' },
            },
          },
          customerEmail: { type: 'string' },
          customerName: { type: 'string' },
          customerPhone: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate_pricing',
      description: 'Calculate the total price including discounts, shipping, etc. Call this whenever you need to show pricing.',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'check_artwork_required',
      description: 'Check if artwork upload is required based on selected print type',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'request_artwork_upload',
      description: 'Request artwork upload from customer. This triggers the upload UI to appear in the chat. Call this when you need artwork for a print placement.',
      parameters: {
        type: 'object',
        properties: {
          placements: {
            type: 'array',
            items: { type: 'string' },
            description: 'Which placements need artwork: front, back, or both'
          },
        },
        required: ['placements'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'validate_order_ready',
      description: 'Check if all required information has been collected for checkout',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'lookup_previous_order',
      description: 'Look up a previous order by reference number or email for reordering',
      parameters: {
        type: 'object',
        properties: {
          orderReference: { type: 'string', description: 'Order reference like ALT-XXXXXX' },
          email: { type: 'string', description: 'Customer email address' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'mark_ready_for_checkout',
      description: 'Mark the draft as ready for checkout after customer confirms',
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
];

async function handleToolCall(
  toolName: string,
  toolArgs: Record<string, unknown>,
  supabase: ReturnType<typeof createClient>,
  draftId: string,
  currentDraft: DraftData
): Promise<{ result: unknown; updatedDraft?: DraftData }> {
  switch (toolName) {
    case 'get_products': {
      const { data: products } = await supabase
        .from('products')
        .select('id, name, base_price, image_url')
        .order('base_price');
      return {
        result: {
          products: products?.map(p => ({
            id: p.id,
            name: p.name,
            basePrice: p.base_price,
          })) || [],
        },
      };
    }

    case 'get_print_options': {
      const { data: printTypes } = await supabase
        .from('print_types')
        .select('id, name, surcharge, placements')
        .order('sort_order');
      return {
        result: {
          printTypes: printTypes?.map(pt => ({
            id: pt.id,
            name: pt.name,
            surcharge: pt.surcharge,
            placements: pt.placements || [],
            requiresArtwork: pt.name !== 'Blank',
          })) || [],
        },
      };
    }

    case 'get_colors': {
      const { data: colors } = await supabase.from('colors').select('id, name, hex_code, price_adjustment');
      return {
        result: {
          colors: colors?.map(c => ({
            id: c.id,
            name: c.name,
            hexCode: c.hex_code,
            priceAdjustment: c.price_adjustment,
          })) || [],
        },
      };
    }

    case 'get_sizes': {
      const { data: sizes } = await supabase.from('sizes').select('id, name, surcharge').order('surcharge');
      return {
        result: {
          sizes: sizes?.map(s => ({
            id: s.id,
            name: s.name,
            surcharge: s.surcharge,
          })) || [],
        },
      };
    }

    case 'update_draft': {
      const updatedDraft = { ...currentDraft };

      if (toolArgs.products) {
        const inputProducts = toolArgs.products as DraftData['products'];
        const { data: dbProducts } = await supabase
          .from('products')
          .select('id, name, base_price');
        const productPriceMap = new Map(dbProducts?.map(p => [p.id, { name: p.name, basePrice: parseFloat(p.base_price) }]) || []);
        const productNameMap = new Map(dbProducts?.map(p => [p.name.toLowerCase(), { id: p.id, basePrice: parseFloat(p.base_price) }]) || []);

        updatedDraft.products = inputProducts.map(p => {
          let correctPrice = p.basePrice;
          let correctId = p.productId;
          let correctName = p.productName;

          if (p.productId && productPriceMap.has(p.productId)) {
            const dbProduct = productPriceMap.get(p.productId)!;
            correctPrice = dbProduct.basePrice;
            correctName = dbProduct.name;
          } else if (p.productName) {
            const normalizedName = p.productName.toLowerCase().replace(/t-shirt|tee|shirt/gi, '').trim();
            for (const [dbName, dbProduct] of productNameMap.entries()) {
              if (dbName.includes(normalizedName) || normalizedName.includes(dbName.replace(/t-shirt|tee|shirt/gi, '').trim())) {
                correctPrice = dbProduct.basePrice;
                correctId = dbProduct.id;
                break;
              }
            }
          }

          if (correctPrice === 0 || correctPrice === undefined) {
            const hoodieMatch = productNameMap.get('hoodie');
            const shortSleeveMatch = productNameMap.get('short sleeve');
            const longSleeveMatch = productNameMap.get('long sleeve');

            const nameLower = (p.productName || '').toLowerCase();
            if (nameLower.includes('hoodie') && hoodieMatch) {
              correctPrice = hoodieMatch.basePrice;
              correctId = hoodieMatch.id;
            } else if (nameLower.includes('long') && longSleeveMatch) {
              correctPrice = longSleeveMatch.basePrice;
              correctId = longSleeveMatch.id;
            } else if (shortSleeveMatch) {
              correctPrice = shortSleeveMatch.basePrice;
              correctId = shortSleeveMatch.id;
            }
          }

          return {
            ...p,
            productId: correctId,
            productName: correctName,
            basePrice: correctPrice,
            sizeQuantities: p.sizeQuantities || {},
          };
        });
      }

      if (toolArgs.color) {
        const inputColor = toolArgs.color as DraftData['color'];
        if (inputColor) {
          const { data: dbColors } = await supabase
            .from('colors')
            .select('name, hex_code, price_adjustment');
          const colorMap = new Map(dbColors?.map(c => [c.name.toLowerCase(), { name: c.name, hexCode: c.hex_code, priceAdjustment: parseFloat(c.price_adjustment) || 0 }]) || []);
          const matchedColor = colorMap.get(inputColor.name.toLowerCase());
          if (matchedColor) {
            updatedDraft.color = matchedColor;
          } else {
            updatedDraft.color = { ...inputColor, priceAdjustment: inputColor.priceAdjustment || 0 };
          }
        }
      }

      if (toolArgs.printType) {
        const inputPrintType = toolArgs.printType as DraftData['printType'];
        if (inputPrintType) {
          const { data: dbPrintTypes } = await supabase
            .from('print_types')
            .select('name, surcharge, placements');
          const printMap = new Map(dbPrintTypes?.map(pt => [pt.name.toLowerCase(), { name: pt.name, surcharge: parseFloat(pt.surcharge) || 0, placements: pt.placements || [] }]) || []);
          const matchedPrint = printMap.get(inputPrintType.name.toLowerCase());
          if (matchedPrint) {
            updatedDraft.printType = matchedPrint;
          } else {
            updatedDraft.printType = { ...inputPrintType, surcharge: inputPrintType.surcharge || 0, placements: inputPrintType.placements || [] };
          }
        }
      }

      if (toolArgs.specialInstructions !== undefined) updatedDraft.specialInstructions = toolArgs.specialInstructions as string;
      if (toolArgs.deliveryMethod) updatedDraft.deliveryMethod = toolArgs.deliveryMethod as 'pickup' | 'shipping';
      if (toolArgs.shippingAddress) updatedDraft.shippingAddress = toolArgs.shippingAddress as DraftData['shippingAddress'];
      if (toolArgs.customerEmail) updatedDraft.customerEmail = toolArgs.customerEmail as string;
      if (toolArgs.customerName) updatedDraft.customerName = toolArgs.customerName as string;
      if (toolArgs.customerPhone) updatedDraft.customerPhone = toolArgs.customerPhone as string;

      await supabase
        .from('order_assistant_drafts')
        .update({ draft_data: updatedDraft, updated_at: new Date().toISOString() })
        .eq('id', draftId);

      return { result: { success: true, message: 'Draft updated' }, updatedDraft };
    }

    case 'calculate_pricing': {
      let totalQuantity = 0;
      let subtotal = 0;

      const { data: sizes } = await supabase.from('sizes').select('name, surcharge');
      const sizeMap = new Map(sizes?.map(s => [s.name, parseFloat(s.surcharge) || 0]) || []);

      const { data: dbProducts } = await supabase.from('products').select('id, name, base_price');
      const productPriceMap = new Map(dbProducts?.map(p => [p.id, parseFloat(p.base_price)]) || []);
      const productNameMap = new Map(dbProducts?.map(p => [p.name.toLowerCase(), parseFloat(p.base_price)]) || []);

      const { data: dbPrintTypes } = await supabase.from('print_types').select('name, surcharge');
      const printSurchargeMap = new Map(dbPrintTypes?.map(pt => [pt.name.toLowerCase(), parseFloat(pt.surcharge) || 0]) || []);

      let printSurcharge = currentDraft.printType?.surcharge || 0;
      if (currentDraft.printType?.name) {
        const dbPrintSurcharge = printSurchargeMap.get(currentDraft.printType.name.toLowerCase());
        if (dbPrintSurcharge !== undefined) {
          printSurcharge = dbPrintSurcharge;
        }
      }

      const colorAdjustment = currentDraft.color?.priceAdjustment || 0;

      for (const product of currentDraft.products) {
        let basePrice = product.basePrice;
        if (product.productId && productPriceMap.has(product.productId)) {
          basePrice = productPriceMap.get(product.productId)!;
        } else if (product.productName) {
          const nameLower = product.productName.toLowerCase();
          for (const [dbName, dbPrice] of productNameMap.entries()) {
            if (nameLower.includes(dbName) || dbName.includes(nameLower)) {
              basePrice = dbPrice;
              break;
            }
          }
        }

        if (basePrice === 0 || basePrice === undefined) {
          const nameLower = (product.productName || '').toLowerCase();
          if (nameLower.includes('hoodie')) {
            basePrice = productNameMap.get('hoodie') || 17;
          } else if (nameLower.includes('long')) {
            basePrice = productNameMap.get('long sleeve') || 12;
          } else {
            basePrice = productNameMap.get('short sleeve') || 10;
          }
        }

        for (const [sizeName, qty] of Object.entries(product.sizeQuantities || {})) {
          if (qty > 0) {
            totalQuantity += qty;
            const sizeSurcharge = sizeMap.get(sizeName) || 0;
            const itemPrice = basePrice + printSurcharge + colorAdjustment + sizeSurcharge;
            subtotal += itemPrice * qty;
          }
        }
      }

      const discount = totalQuantity > 1 ? calculateProgressiveDiscount(totalQuantity, subtotal / totalQuantity) * totalQuantity : 0;
      const discountedSubtotal = subtotal - discount;

      let shippingCost = 0;
      if (currentDraft.deliveryMethod === 'shipping') {
        shippingCost = discountedSubtotal >= PRICING_CONFIG.FREE_SHIPPING_THRESHOLD ? 0 : PRICING_CONFIG.STANDARD_SHIPPING_FEE;
      }

      const total = discountedSubtotal + shippingCost;
      const discountPercent = totalQuantity > 1 ? Math.round(getDiscountPercent(totalQuantity)) : 0;

      return {
        result: {
          totalQuantity,
          subtotal: subtotal.toFixed(2),
          volumeDiscount: discount.toFixed(2),
          volumeDiscountPercent: discountPercent,
          discountedSubtotal: discountedSubtotal.toFixed(2),
          shippingCost: shippingCost.toFixed(2),
          shippingNote: currentDraft.deliveryMethod === 'pickup'
            ? 'Free local pickup in Demo City'
            : shippingCost === 0
              ? 'Free shipping (order over $100)'
              : `Standard shipping ($${PRICING_CONFIG.STANDARD_SHIPPING_FEE})`,
          total: total.toFixed(2),
          breakdown: currentDraft.products.map(p => ({
            product: p.productName,
            sizes: Object.entries(p.sizeQuantities || {})
              .filter(([, qty]) => qty > 0)
              .map(([size, qty]) => `${size}(${qty})`)
              .join(', '),
          })),
        },
      };
    }

    case 'check_artwork_required': {
      const printType = currentDraft.printType;
      if (!printType || printType.name === 'Blank') {
        return { result: { required: false, placements: [], showUploadUI: false } };
      }
      const requiredPlacements = printType.placements || [];
      const uploadedPlacements = currentDraft.artwork.map(a => a.placement);
      const missingPlacements = requiredPlacements.filter(p => !uploadedPlacements.includes(p));
      const needsUpload = missingPlacements.length > 0;

      return {
        result: {
          required: requiredPlacements.length > 0,
          placements: requiredPlacements,
          uploaded: uploadedPlacements,
          missing: missingPlacements,
          allUploaded: missingPlacements.length === 0,
          showUploadUI: needsUpload,
        },
      };
    }

    case 'request_artwork_upload': {
      const placements = toolArgs.placements as string[];
      return {
        result: {
          success: true,
          message: 'Upload UI has been activated for the customer.',
          placements,
          showUploadUI: true,
        },
      };
    }

    case 'validate_order_ready': {
      const issues: string[] = [];

      if (currentDraft.products.length === 0) {
        issues.push('No products selected');
      } else {
        const hasQuantity = currentDraft.products.some(p =>
          Object.values(p.sizeQuantities || {}).some(qty => qty > 0)
        );
        if (!hasQuantity) issues.push('No sizes/quantities selected');
      }

      if (!currentDraft.color) issues.push('No color selected');
      if (!currentDraft.printType) issues.push('No print type selected');

      if (currentDraft.printType && currentDraft.printType.name !== 'Blank') {
        const requiredPlacements = currentDraft.printType.placements || [];
        const uploadedPlacements = currentDraft.artwork.map(a => a.placement);
        const missingArtwork = requiredPlacements.filter(p => !uploadedPlacements.includes(p));
        if (missingArtwork.length > 0) {
          issues.push(`Missing artwork for: ${missingArtwork.join(', ')}`);
        }
      }

      if (currentDraft.deliveryMethod === 'shipping' && !currentDraft.shippingAddress) {
        issues.push('Shipping address required');
      }

      return {
        result: {
          ready: issues.length === 0,
          issues,
          summary: issues.length === 0
            ? 'Order is ready for checkout!'
            : `Missing: ${issues.join(', ')}`,
        },
      };
    }

    case 'lookup_previous_order': {
      const orderRef = toolArgs.orderReference as string | undefined;
      const email = toolArgs.email as string | undefined;

      let query = supabase.from('admin_orders').select('*');

      if (orderRef) {
        query = query.eq('order_reference', orderRef.toUpperCase());
      } else if (email) {
        query = query.eq('customer_email', email.toLowerCase()).order('created_at', { ascending: false }).limit(1);
      } else {
        return { result: { found: false, message: 'Please provide an order reference or email' } };
      }

      const { data: order } = await query.maybeSingle();

      if (!order) {
        return { result: { found: false, message: 'No previous order found' } };
      }

      return {
        result: {
          found: true,
          orderReference: order.order_reference,
          productType: order.product_type,
          quantity: order.quantity,
          color: order.color,
          printType: order.print_type,
          sizes: order.sizes,
          orderDate: order.order_date,
        },
      };
    }

    case 'mark_ready_for_checkout': {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

      const { data: draftRecord } = await supabase
        .from('order_assistant_drafts')
        .select('token, draft_data')
        .eq('id', draftId)
        .single();

      if (!draftRecord) {
        return { result: { success: false, error: 'Draft not found' } };
      }

      const draftData = draftRecord.draft_data as DraftData;
      if (draftData && draftData.products && draftData.products.length > 0) {
        const { data: dbProducts } = await supabase
          .from('products')
          .select('id, name, base_price');
        const productPriceMap = new Map(dbProducts?.map(p => [p.id, { name: p.name, basePrice: parseFloat(p.base_price) }]) || []);
        const productNameMap = new Map(dbProducts?.map(p => [p.name.toLowerCase(), { id: p.id, basePrice: parseFloat(p.base_price) }]) || []);

        let needsUpdate = false;
        const fixedProducts = draftData.products.map(p => {
          let correctPrice = p.basePrice;
          let correctId = p.productId;
          let correctName = p.productName;

          if (p.productId && productPriceMap.has(p.productId)) {
            const dbProduct = productPriceMap.get(p.productId)!;
            if (p.basePrice !== dbProduct.basePrice || p.basePrice === 0) {
              correctPrice = dbProduct.basePrice;
              correctName = dbProduct.name;
              needsUpdate = true;
            }
          } else {
            const nameLower = (p.productName || '').toLowerCase();
            if (nameLower.includes('hoodie')) {
              const match = productNameMap.get('hoodie');
              if (match) { correctPrice = match.basePrice; correctId = match.id; needsUpdate = true; }
            } else if (nameLower.includes('long')) {
              const match = productNameMap.get('long sleeve');
              if (match) { correctPrice = match.basePrice; correctId = match.id; needsUpdate = true; }
            } else {
              const match = productNameMap.get('short sleeve');
              if (match) { correctPrice = match.basePrice; correctId = match.id; needsUpdate = true; }
            }
          }

          if (correctPrice === 0 || correctPrice === undefined) {
            const fallback = productNameMap.get('short sleeve');
            if (fallback) { correctPrice = fallback.basePrice; needsUpdate = true; }
          }

          return { ...p, productId: correctId, productName: correctName, basePrice: correctPrice };
        });

        if (needsUpdate) {
          draftData.products = fixedProducts;
          await supabase
            .from('order_assistant_drafts')
            .update({ draft_data: draftData, updated_at: new Date().toISOString() })
            .eq('id', draftId);
        }
      }

      try {
        const createOrderResponse = await fetch(`${supabaseUrl}/functions/v1/ai-create-order`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            draftId,
            token: draftRecord.token,
            customerEmail: currentDraft.customerEmail,
            customerName: currentDraft.customerName,
            customerPhone: currentDraft.customerPhone,
          }),
        });

        const orderResult = await createOrderResponse.json();

        if (!createOrderResponse.ok || !orderResult.success) {
          console.error('Failed to create AI order:', orderResult);
          return {
            result: {
              success: false,
              error: orderResult.error || 'Failed to create order',
              message: 'There was an issue creating the order. Please try again.',
            },
          };
        }

        return {
          result: {
            success: true,
            message: 'Order created successfully!',
            orderReference: orderResult.orderReference,
            orderUrl: orderResult.orderUrl,
            pricing: orderResult.pricing,
            expiresAt: orderResult.expiresAt,
          },
        };
      } catch (error) {
        console.error('Error calling ai-create-order:', error);
        return {
          result: {
            success: false,
            error: 'Failed to create order',
            message: 'There was an issue creating the order. Please try again.',
          },
        };
      }
    }

    default:
      return { result: { error: `Unknown tool: ${toolName}` } };
  }
}

async function callOpenAI(
  messages: Array<{ role: string; content: string }>,
  toolsToUse: typeof tools
): Promise<{ message: string; toolCalls?: Array<{ id: string; name: string; arguments: Record<string, unknown> }> }> {
  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages,
      tools: toolsToUse,
      tool_choice: 'auto',
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('OpenAI API error:', response.status, error);
    if (response.status === 401) {
      throw new Error('OpenAI API key is invalid or expired');
    }
    if (response.status === 429) {
      throw new Error('AI service is temporarily busy. Please try again.');
    }
    throw new Error(`AI service error (${response.status})`);
  }

  const data = await response.json();
  const choice = data.choices[0];

  if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
    return {
      message: choice.message.content || '',
      toolCalls: choice.message.tool_calls.map((tc: { id: string; function: { name: string; arguments: string } }) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments),
      })),
    };
  }

  return { message: choice.message.content || '' };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { draftId, token, message, isInitial } = await req.json();

    if (!draftId || !token) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing draftId or token' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from('order_assistant_drafts')
      .select('*')
      .eq('id', draftId)
      .eq('token', token)
      .maybeSingle();

    if (draftError || !draft) {
      return new Response(
        JSON.stringify({ success: false, error: 'Draft not found or invalid token' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const conversationHistory: ConversationMessage[] = draft.conversation_history || [];
    const currentDraft: DraftData = draft.draft_data || {
      products: [],
      color: null,
      printType: null,
      artwork: [],
      specialInstructions: '',
      deliveryMethod: 'pickup',
      shippingAddress: null,
      customerEmail: null,
      customerName: null,
      customerPhone: null,
    };

    if (conversationHistory.length === 0) {
      conversationHistory.push({ role: 'system', content: SYSTEM_PROMPT });
    }

    if (isInitial && conversationHistory.length === 1) {
      const openaiMessages = conversationHistory.map(m => ({ role: m.role, content: m.content }));
      openaiMessages.push({
        role: 'user',
        content: 'Start the conversation with your greeting message.',
      });

      const aiResponse = await callOpenAI(openaiMessages, tools);

      conversationHistory.push({ role: 'assistant', content: aiResponse.message });

      await supabase
        .from('order_assistant_drafts')
        .update({ conversation_history: conversationHistory, updated_at: new Date().toISOString() })
        .eq('id', draftId);

      return new Response(
        JSON.stringify({
          success: true,
          assistantMessage: aiResponse.message,
          quickReplies: ['T-shirts', 'Hoodies', 'Long sleeves', 'Not sure yet', 'Reorder previous'],
          draftPreview: null,
          pricingPreview: null,
          readyForCheckout: false,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!message) {
      return new Response(
        JSON.stringify({ success: false, error: 'Message required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    conversationHistory.push({ role: 'user', content: message });

    const openaiMessages = conversationHistory.map(m => ({ role: m.role, content: m.content }));
    let aiResponse = await callOpenAI(openaiMessages, tools);
    let updatedDraft = currentDraft;
    let iterations = 0;
    const maxIterations = 5;
    let showUploadUI = false;
    let requiredPlacements: string[] = [];

    while (aiResponse.toolCalls && aiResponse.toolCalls.length > 0 && iterations < maxIterations) {
      iterations++;

      const toolResults: Array<{ id: string; result: unknown }> = [];

      for (const toolCall of aiResponse.toolCalls) {
        console.log(`Executing tool: ${toolCall.name}`, toolCall.arguments);
        const { result, updatedDraft: newDraft } = await handleToolCall(
          toolCall.name,
          toolCall.arguments,
          supabase,
          draftId,
          updatedDraft
        );

        if (newDraft) {
          updatedDraft = newDraft;
        }

        const resultObj = result as Record<string, unknown>;
        if (resultObj.showUploadUI === true) {
          showUploadUI = true;
          if (resultObj.placements) {
            requiredPlacements = resultObj.placements as string[];
          } else if (resultObj.missing) {
            requiredPlacements = resultObj.missing as string[];
          }
        }

        toolResults.push({ id: toolCall.id, result });
      }

      openaiMessages.push({
        role: 'assistant',
        content: aiResponse.message || '',
        tool_calls: aiResponse.toolCalls.map(tc => ({
          id: tc.id,
          type: 'function',
          function: { name: tc.name, arguments: JSON.stringify(tc.arguments) }
        })),
      } as unknown as { role: string; content: string });

      for (const { id, result } of toolResults) {
        openaiMessages.push({
          role: 'tool',
          tool_call_id: id,
          content: JSON.stringify(result),
        } as unknown as { role: string; content: string });
      }

      aiResponse = await callOpenAI(openaiMessages, tools);
    }

    conversationHistory.push({ role: 'assistant', content: aiResponse.message });

    await supabase
      .from('order_assistant_drafts')
      .update({
        conversation_history: conversationHistory,
        draft_data: updatedDraft,
        updated_at: new Date().toISOString(),
      })
      .eq('id', draftId);

    const { data: refreshedDraft } = await supabase
      .from('order_assistant_drafts')
      .select('status, draft_data, order_reference')
      .eq('id', draftId)
      .single();

    let pricingPreview = null;
    if (updatedDraft.products.length > 0) {
      const pricingResult = await handleToolCall('calculate_pricing', {}, supabase, draftId, updatedDraft);
      pricingPreview = pricingResult.result;
    }

    let quickReplies: string[] = [];
    if (!updatedDraft.color) {
      quickReplies = ['Black', 'White', 'Navy', 'Show all colors'];
    } else if (!updatedDraft.printType) {
      quickReplies = ['Front print', 'Back print', 'Both sides', 'No print (blank)'];
    } else if (updatedDraft.printType.name !== 'Blank' && updatedDraft.artwork.length < (updatedDraft.printType.placements?.length || 0)) {
      quickReplies = ['Upload artwork'];
    } else if (!updatedDraft.deliveryMethod || (updatedDraft.deliveryMethod === 'shipping' && !updatedDraft.shippingAddress)) {
      quickReplies = ['Local pickup', 'Ship to me'];
    }

    const draftPreview = {
      products: updatedDraft.products.map(p => ({
        name: p.productName,
        sizes: Object.entries(p.sizeQuantities || {})
          .filter(([, qty]) => qty > 0)
          .map(([size, qty]) => `${size}(${qty})`)
          .join(', '),
      })),
      color: updatedDraft.color?.name,
      printType: updatedDraft.printType?.name,
      artworkCount: updatedDraft.artwork.length,
      deliveryMethod: updatedDraft.deliveryMethod,
    };

    const isOrderCreated = refreshedDraft?.status === 'order_created';
    const orderReference = refreshedDraft?.order_reference;
    const siteUrl = Deno.env.get('SITE_URL') || 'https://demo-apparel.example.com';

    const printPlacements = updatedDraft.printType?.placements || [];
    const uploadedArtwork = updatedDraft.artwork.map(a => ({
      placement: a.placement,
      filename: a.filename,
    }));

    return new Response(
      JSON.stringify({
        success: true,
        assistantMessage: aiResponse.message,
        quickReplies: quickReplies.length > 0 ? quickReplies : undefined,
        draftPreview: updatedDraft.products.length > 0 ? draftPreview : null,
        pricingPreview,
        readyForCheckout: isOrderCreated,
        showUploadUI,
        requiredPlacements: requiredPlacements.length > 0 ? requiredPlacements : undefined,
        printPlacements: printPlacements.length > 0 ? printPlacements : undefined,
        uploadedArtwork: uploadedArtwork.length > 0 ? uploadedArtwork : undefined,
        orderReference: isOrderCreated ? orderReference : undefined,
        orderUrl: isOrderCreated && orderReference ? `${siteUrl}/order/${orderReference}` : undefined,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Order assistant chat error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
