import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AIResponse {
  success: boolean;
  action: string;
  data?: Record<string, unknown>;
  message: string;
  next_steps?: string[];
  documentation?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const action = pathParts[pathParts.length - 1] || 'help';

    if (req.method === 'GET' && action === 'ai-agent-api') {
      const helpResponse: AIResponse = {
        success: true,
        action: 'help',
        message: 'Altay Studio AI Agent API - Available actions',
        data: {
          available_actions: [
            {
              action: 'validate-coupon',
              method: 'POST',
              description: 'Validate a coupon code',
              endpoint: '/functions/v1/ai-agent-api/validate-coupon',
              request_body: { code: 'string - The coupon code to validate' },
              response: { valid: 'boolean', discount_type: 'free|null', message: 'string' }
            },
            {
              action: 'get-products',
              method: 'GET',
              description: 'Get available products and pricing',
              endpoint: '/functions/v1/ai-agent-api/get-products'
            },
            {
              action: 'get-checkout-url',
              method: 'GET',
              description: 'Get the direct checkout page URL',
              endpoint: '/functions/v1/ai-agent-api/get-checkout-url'
            }
          ],
          website: 'https://demo-apparel.example.com',
          checkout_page: 'https://demo-apparel.example.com/checkout',
          contact: 'hello@example.com'
        },
        documentation: 'https://demo-apparel.example.com/llms.txt'
      };
      return new Response(JSON.stringify(helpResponse, null, 2), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'validate-coupon' && req.method === 'POST') {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

      if (!supabaseUrl || !supabaseServiceKey) {
        throw new Error('Database not configured');
      }

      const supabase = createClient(supabaseUrl, supabaseServiceKey);
      const { code } = await req.json();

      if (!code || typeof code !== 'string') {
        const response: AIResponse = {
          success: false,
          action: 'validate-coupon',
          message: 'Missing required parameter: code',
          data: { valid: false },
          next_steps: ['Provide a coupon code in the request body as JSON: {"code": "YOUR_CODE"}']
        };
        return new Response(JSON.stringify(response, null, 2), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const normalizedCode = code.trim().toUpperCase();

      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('id, code, discount_type, is_active')
        .eq('code', normalizedCode)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.error('Database error:', error);
        throw new Error('Failed to validate coupon');
      }

      if (!coupon) {
        const response: AIResponse = {
          success: true,
          action: 'validate-coupon',
          message: 'Coupon code is invalid or expired',
          data: {
            valid: false,
            code: normalizedCode
          },
          next_steps: [
            'Try a different coupon code',
            'Contact support at hello@example.com for assistance'
          ]
        };
        return new Response(JSON.stringify(response, null, 2), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const response: AIResponse = {
        success: true,
        action: 'validate-coupon',
        message: 'Coupon code is valid! The order will be complimentary (100% off).',
        data: {
          valid: true,
          code: coupon.code,
          discount_type: coupon.discount_type,
          discount_description: coupon.discount_type === 'free' ? '100% off - complimentary order' : 'Unknown discount'
        },
        next_steps: [
          'Navigate user to checkout page: https://demo-apparel.example.com/checkout',
          'The coupon will be auto-applied if stored in browser localStorage',
          'User can also manually enter the code in the coupon field'
        ]
      };
      return new Response(JSON.stringify(response, null, 2), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'get-products' && req.method === 'GET') {
      const response: AIResponse = {
        success: true,
        action: 'get-products',
        message: 'Available products and pricing',
        data: {
          products: [
            {
              name: 'Short Sleeve T-Shirt',
              base_price: 15.00,
              bulk_price: 12.50,
              bulk_minimum: 6,
              sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']
            },
            {
              name: 'Long Sleeve T-Shirt',
              base_price: 20.00,
              bulk_price: 17.50,
              bulk_minimum: 6,
              sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']
            },
            {
              name: 'Hoodie',
              base_price: 32.00,
              bulk_price: 27.50,
              bulk_minimum: 6,
              sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']
            }
          ],
          print_options: ['Front Print', 'Back Print', 'Both Sides'],
          volume_discounts: [
            { quantity: '1-5', discount: '0%' },
            { quantity: '6-11', discount: '10%' },
            { quantity: '12-23', discount: '15%' },
            { quantity: '24-47', discount: '20%' },
            { quantity: '48+', discount: '25%' }
          ],
          free_shipping_threshold: 99,
          currency: 'USD'
        },
        next_steps: [
          'Direct user to https://demo-apparel.example.com to configure their order',
          'Or navigate to https://demo-apparel.example.com/checkout if they have items in cart'
        ]
      };
      return new Response(JSON.stringify(response, null, 2), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'get-checkout-url' && req.method === 'GET') {
      const response: AIResponse = {
        success: true,
        action: 'get-checkout-url',
        message: 'Checkout page URL for AI-friendly navigation',
        data: {
          checkout_url: 'https://demo-apparel.example.com/checkout',
          home_url: 'https://demo-apparel.example.com',
          notes: [
            'The /checkout page is a full-page checkout (AI-friendly)',
            'The home page also has a cart drawer (less AI-friendly)',
            'Recommend using /checkout for programmatic flows'
          ]
        },
        next_steps: [
          'Navigate user to https://demo-apparel.example.com/checkout',
          'User can apply coupon codes directly on this page',
          'Coupon input is always visible on the checkout page'
        ]
      };
      return new Response(JSON.stringify(response, null, 2), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const notFoundResponse: AIResponse = {
      success: false,
      action: action,
      message: `Unknown action: ${action}`,
      next_steps: [
        'GET /functions/v1/ai-agent-api - View available actions',
        'POST /functions/v1/ai-agent-api/validate-coupon - Validate coupon',
        'GET /functions/v1/ai-agent-api/get-products - View products',
        'GET /functions/v1/ai-agent-api/get-checkout-url - Get checkout URL'
      ],
      documentation: 'https://demo-apparel.example.com/llms.txt'
    };
    return new Response(JSON.stringify(notFoundResponse, null, 2), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('AI Agent API error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const response: AIResponse = {
      success: false,
      action: 'error',
      message: `An error occurred: ${errorMessage}`,
      next_steps: [
        'Try the request again',
        'Contact support at hello@example.com if the issue persists'
      ]
    };
    return new Response(JSON.stringify(response, null, 2), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
