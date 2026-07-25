import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireDevEndpointAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface TestOrderConfig {
  productType: 't-shirt' | 'long-sleeve' | 'hoodie';
  printType: 'front' | 'back' | 'front-back';
  color: 'black' | 'white' | 'navy' | 'gray';
  quantity: number;
  targetStatus: string;
  includeArtwork: boolean;
  includeMockup: boolean;
  customerApproved: boolean;
}

const PRODUCT_NAMES: Record<string, string> = {
  't-shirt': 'Short Sleeve T-Shirt',
  'long-sleeve': 'Long Sleeve T-Shirt',
  'hoodie': 'Pullover Hoodie',
};

const PRINT_TYPE_NAMES: Record<string, string> = {
  'front': 'Front Print',
  'back': 'Back Print',
  'front-back': 'Front & Back Print',
};

const COLOR_NAMES: Record<string, { name: string; hex: string }> = {
  'black': { name: 'Black', hex: '#1a1a1a' },
  'white': { name: 'White', hex: '#ffffff' },
  'navy': { name: 'Navy Blue', hex: '#1e3a5f' },
  'gray': { name: 'Heather Gray', hex: '#6b7280' },
};

const TEST_CUSTOMERS = [
  { name: 'John Test', email: 'john.test@example.com', phone: '555-0101' },
  { name: 'Jane Demo', email: 'jane.demo@example.com', phone: '555-0102' },
  { name: 'Bob Sample', email: 'bob.sample@example.com', phone: '555-0103' },
  { name: 'Alice Mock', email: 'alice.mock@example.com', phone: '555-0104' },
  { name: 'Charlie Test', email: 'charlie.test@example.com', phone: '555-0105' },
];

const TEST_ADDRESSES = [
  { name: 'John Test', street: '123 Test Street', city: 'Chicago', state: 'IL', zip: '60601' },
  { name: 'Jane Demo', street: '456 Demo Ave', city: 'Evanston', state: 'IL', zip: '60201' },
  { name: 'Bob Sample', street: '789 Sample Blvd', city: 'Naperville', state: 'IL', zip: '60540' },
];

function generateOrderReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'TEST-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateSizeBreakdown(quantity: number): Record<string, number> {
  const sizes = ['S', 'M', 'L', 'XL'];
  const breakdown: Record<string, number> = {};
  let remaining = quantity;
  
  for (let i = 0; i < sizes.length - 1; i++) {
    const sizeQty = Math.floor(Math.random() * (remaining / 2)) + 1;
    if (sizeQty > 0 && remaining > sizeQty) {
      breakdown[sizes[i]] = sizeQty;
      remaining -= sizeQty;
    }
  }
  
  if (remaining > 0) {
    breakdown[sizes[sizes.length - 1]] = remaining;
  }
  
  return breakdown;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }



    const authError = await requireDevEndpointAuth(req);
    if (authError) return authError;
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const config: TestOrderConfig = await req.json();

    const customer = TEST_CUSTOMERS[Math.floor(Math.random() * TEST_CUSTOMERS.length)];
    const address = TEST_ADDRESSES[Math.floor(Math.random() * TEST_ADDRESSES.length)];
    const orderReference = generateOrderReference();
    const sizes = generateSizeBreakdown(config.quantity);

    const basePrice = config.productType === 'hoodie' ? 35 : config.productType === 'long-sleeve' ? 25 : 18;
    const printSurcharge = config.printType === 'front-back' ? 6 : 3;
    const totalAmount = (basePrice + printSurcharge) * config.quantity;

    const lineItems = [{
      productName: PRODUCT_NAMES[config.productType],
      printType: PRINT_TYPE_NAMES[config.printType],
      color: COLOR_NAMES[config.color].name,
      quantity: config.quantity,
      sizeQuantities: Object.entries(sizes).map(([size, qty]) => ({ size, quantity: qty, surcharge: 0 })),
    }];

    const { data: order, error: orderError } = await supabase
      .from('admin_orders')
      .insert({
        order_reference: orderReference,
        order_date: new Date().toISOString(),
        customer_name: customer.name,
        customer_email: customer.email,
        customer_phone: customer.phone,
        product_type: PRODUCT_NAMES[config.productType],
        quantity: config.quantity,
        color: COLOR_NAMES[config.color].name,
        sizes: sizes,
        print_location: config.printType === 'front-back' ? 'Front & Back' : config.printType === 'back' ? 'Back' : 'Front',
        print_type: PRINT_TYPE_NAMES[config.printType],
        shipping_method: 'shipping',
        shipping_address: address,
        order_status: config.targetStatus,
        production_status: config.targetStatus === 'in_production' ? 'in_production' : 
                          config.targetStatus === 'shipped' ? 'shipped' : 'not_started',
        sla_start_date: new Date().toISOString(),
        notes: '[TEST ORDER] Generated via admin testing panel',
        total_amount: totalAmount,
        special_instructions: 'This is a test order for development purposes.',
        line_items: lineItems,
      })
      .select()
      .single();

    if (orderError) {
      console.error('Order creation error:', orderError);
      throw new Error(`Failed to create order: ${orderError.message}`);
    }

    const { error: historyError } = await supabase
      .from('order_status_history')
      .insert({
        order_id: order.id,
        previous_status: null,
        new_status: config.targetStatus,
        changed_by: 'system',
        notes: 'Test order created via admin testing panel',
      });

    if (historyError) {
      console.error('Status history error:', historyError);
    }

    const { error: reviewError } = await supabase
      .from('design_reviews')
      .insert({
        order_id: order.id,
        file_quality: config.includeArtwork ? 'good' : null,
        issues: [],
        customer_contacted: config.includeMockup,
        mockups_shared: config.includeMockup,
        mockups_shared_date: config.includeMockup ? new Date().toISOString() : null,
        customer_approval_date: config.customerApproved ? new Date().toISOString() : null,
        internal_notes: 'Test order design review record',
      });

    if (reviewError) {
      console.error('Design review error:', reviewError);
    }

    if (config.includeArtwork) {
      const placements = config.printType === 'front-back' ? ['front', 'back'] : [config.printType];
      
      for (const placement of placements) {
        const { error: artworkError } = await supabase
          .from('order_artwork')
          .insert({
            order_id: order.id,
            file_type: 'customer_upload',
            storage_path: `test-orders/${order.id}/${placement}-artwork.png`,
            file_name: `test-${placement}-artwork.png`,
            file_size: 1024 * 50,
            mime_type: 'image/png',
            placement: placement,
          });

        if (artworkError) {
          console.error('Artwork error:', artworkError);
        }
      }
    }

    if (config.includeMockup) {
      const placements = config.printType === 'front-back' ? ['front', 'back'] : [config.printType];
      
      for (const placement of placements) {
        const { error: mockupError } = await supabase
          .from('order_artwork')
          .insert({
            order_id: order.id,
            file_type: 'mockup',
            storage_path: `test-orders/${order.id}/${placement}-mockup.png`,
            file_name: `test-${placement}-mockup.png`,
            file_size: 1024 * 100,
            mime_type: 'image/png',
            placement: placement,
          });

        if (mockupError) {
          console.error('Mockup error:', mockupError);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId: order.id,
        orderReference: order.order_reference,
        status: config.targetStatus,
        message: `Test order ${orderReference} created successfully`,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error('Generate test order error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});