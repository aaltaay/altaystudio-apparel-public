# Altay Studio Apparel

> [!CAUTION]
> This repository is a living snapshot of software under ongoing development. The public source code is updated as the work evolves and matures.
>
> It may contain incomplete features, known limitations, bugs, or security vulnerabilities. Do not deploy this snapshot to production or use it with real user data, payments, credentials, or other sensitive information without an independent security review.

Custom apparel e-commerce platform with an interactive Fabric.js designer, Supabase backend, and Stripe Checkout.

## Features

- **Interactive designer** — Fabric.js canvas for front/back/logo placements, color selection, and artwork upload with background removal
- **Product configurator** — T-shirts, long sleeves, and hoodies with size/qty matrix and progressive volume pricing
- **Cart & checkout** — Server-validated pricing via Supabase Edge Functions → Stripe Checkout (no card data in the browser)
- **Ready-made store** — Curated demo garments with a separate catalog flow
- **Admin dashboard** — Order tracking, design review, mockup approval, and status workflows
- **Order Assistant** *(optional)* — GPT-powered conversational ordering ([docs/ORDER_ASSISTANT.md](./docs/ORDER_ASSISTANT.md))

## Architecture

```text
React 18 + Vite + TypeScript + Tailwind CSS
        │
        ├── Fabric.js (designer canvas)
        ├── Supabase JS (auth, realtime, storage)
        └── Stripe.js (publishable key → Checkout redirect)

Supabase Edge Functions (Deno)
        ├── cart-checkout / stripe-webhook
        ├── order-assistant-* (OpenAI tools)
        └── admin-* / customer-* (email, status)
```

## Quick start

```bash
npm install
cp .env.production.example .env
# Fill in your Supabase + Stripe test keys
npm run dev
```

Apply migrations to your Supabase project, then seed the demo catalog:

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node scripts/seed-demo-catalog.mjs
```

Deploy Edge Functions with `supabase functions deploy` and set secrets per `.env.production.example`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run test` | Vitest unit tests |
| `npm run test:e2e` | Playwright (defaults to `localhost:5173`) |
| `node scripts/seed-demo-catalog.mjs` | Insert 5 demo store products |

## Project structure

```text
src/
  components/     Storefront UI, designer, cart
  admin/          Operations dashboard
  lib/            Supabase client, pricing helpers
  pages/          Route-level views
public/           Static assets + demo product images
public-clean/     Sanitized asset mirror for portfolio
supabase/
  migrations/     Postgres schema + RLS
  functions/      Edge Functions (checkout, AI, admin)
docs/             Feature documentation
```

## License

MIT — see [LICENSE](./LICENSE). This repository is a sanitized public extract from a private working monorepo, published for portfolio and demonstration purposes. Client names, credentials, and proprietary content have been replaced with placeholders or demo fixtures.
