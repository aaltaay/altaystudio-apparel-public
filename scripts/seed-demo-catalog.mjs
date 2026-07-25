/**
 * Demo catalog seeder — portfolio / staging only.
 *
 * Requires env vars (never hardcode keys):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Usage:
 *   node scripts/seed-demo-catalog.mjs
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before running.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const demoProducts = [
  {
    slug: 'demo-minimalist-tee',
    title: 'Demo Minimalist Tee',
    description: '<p>Clean white tee with a simple geometric mark — portfolio demo product.</p>',
    description_text: 'Clean white tee with a simple geometric mark — portfolio demo product.',
    material_info: '100% Organic Cotton, 200 GSM',
    base_price: 25.0,
    images: ['/store/minimalist_tee.png'],
    available_sizes: [
      { size: 'S', surcharge: 0 },
      { size: 'M', surcharge: 0 },
      { size: 'L', surcharge: 0 },
      { size: 'XL', surcharge: 0 },
      { size: '2XL', surcharge: 3 },
    ],
    is_active: true,
    sort_order: 1,
  },
  {
    slug: 'demo-abstract-tee',
    title: 'Demo Abstract Tee',
    description: '<p>Black tee with colorful abstract art — portfolio demo product.</p>',
    description_text: 'Black tee with colorful abstract art — portfolio demo product.',
    material_info: '100% Organic Cotton, 200 GSM',
    base_price: 28.0,
    images: ['/store/abstract_tee.png'],
    available_sizes: [
      { size: 'S', surcharge: 0 },
      { size: 'M', surcharge: 0 },
      { size: 'L', surcharge: 0 },
      { size: 'XL', surcharge: 0 },
      { size: '2XL', surcharge: 3 },
    ],
    is_active: true,
    sort_order: 2,
  },
  {
    slug: 'demo-developer-tee',
    title: 'Demo Developer Tee',
    description: '<p>Navy developer-humor tee — portfolio demo product.</p>',
    description_text: 'Navy developer-humor tee — portfolio demo product.',
    material_info: '100% Organic Cotton, 200 GSM',
    base_price: 26.0,
    images: ['/store/dev_tee.png'],
    available_sizes: [
      { size: 'S', surcharge: 0 },
      { size: 'M', surcharge: 0 },
      { size: 'L', surcharge: 0 },
      { size: 'XL', surcharge: 0 },
      { size: '2XL', surcharge: 3 },
    ],
    is_active: true,
    sort_order: 3,
  },
  {
    slug: 'demo-streetwear-hoodie',
    title: 'Demo Streetwear Hoodie',
    description: '<p>Heavyweight hoodie for bulk event orders — portfolio demo product.</p>',
    description_text: 'Heavyweight hoodie for bulk event orders — portfolio demo product.',
    material_info: '80% Cotton / 20% Polyester fleece',
    base_price: 42.0,
    images: ['/store/streetwear_style.png'],
    available_sizes: [
      { size: 'S', surcharge: 0 },
      { size: 'M', surcharge: 0 },
      { size: 'L', surcharge: 0 },
      { size: 'XL', surcharge: 0 },
      { size: '2XL', surcharge: 4 },
    ],
    is_active: true,
    sort_order: 4,
  },
  {
    slug: 'demo-retro-long-sleeve',
    title: 'Demo Retro Long Sleeve',
    description: '<p>Retro stripe long sleeve — portfolio demo product.</p>',
    description_text: 'Retro stripe long sleeve — portfolio demo product.',
    material_info: '100% Ring-spun Cotton',
    base_price: 32.0,
    images: ['/store/retro_style.png'],
    available_sizes: [
      { size: 'S', surcharge: 0 },
      { size: 'M', surcharge: 0 },
      { size: 'L', surcharge: 0 },
      { size: 'XL', surcharge: 0 },
      { size: '2XL', surcharge: 3 },
    ],
    is_active: true,
    sort_order: 5,
  },
];

const { error } = await supabase.from('store_products').insert(demoProducts);

if (error) {
  console.error('Insert failed:', error.message);
  process.exit(1);
}

console.log(`Seeded ${demoProducts.length} demo products.`);
