export const stripeProducts = [
  {
    id: import.meta.env.VITE_STRIPE_PRODUCT_ID || 'prod_demo_replace_me',
    priceId: import.meta.env.VITE_STRIPE_PRICE_ID || 'price_demo_replace_me',
    name: 'Altay Studio — Custom Apparel',
    description: 'Custom apparel design and printing services',
    mode: 'payment' as const,
  },
];