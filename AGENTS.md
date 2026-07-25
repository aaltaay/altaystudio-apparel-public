# altaystudio-apparel — Agent Contract

Governance for AI agents and contributors working on this e-commerce portfolio repository.

## Repository role

`altaystudio-apparel` is a **custom apparel e-commerce SPA** built with React, Vite, Fabric.js, Supabase, and Stripe. It demonstrates:

- Interactive garment designer (Fabric.js canvas, placements, artwork upload)
- Configurator → cart → Stripe Checkout flow
- Admin order dashboard (design review, status, mockups)
- Optional Order Assistant (OpenAI + Supabase Edge Functions)

This public portfolio copy contains **demo catalog data and placeholder credentials only**. It is not wired to production infrastructure.

## Architectural invariants

| # | Rule | Rationale |
|---|------|-----------|
| 1 | **Env-only secrets** | Supabase, Stripe, OpenAI, Resend, Meta CAPI keys via env — never commit real values |
| 2 | **Server-side pricing** | Cart totals, discounts, and checkout amounts computed in Edge Functions — not trusted from the client |
| 3 | **Stripe Checkout only** | Never collect card data in React; redirect to Stripe-hosted checkout |
| 4 | **RLS on tenant tables** | Orders, drafts, and admin data scoped by Supabase RLS policies |
| 5 | **No auto-submit apply** | Order Assistant guides collection then creates checkout URL — human completes payment |
| 6 | **Module boundaries** | `src/admin/` is isolated from storefront components; shared logic lives in `src/lib/` |
| 7 | **Demo data only** | Use `scripts/seed-demo-catalog.mjs` for portfolio seeding — no production seed scripts |

## Agent boundaries

| Domain | Path | Agent scope |
|--------|------|-------------|
| Storefront UI | `src/components/`, `src/pages/` | Product configurator, cart, checkout UX |
| Designer | `src/components/InteractiveDesigner.tsx`, Fabric.js hooks | Canvas, placements, artwork |
| Admin | `src/admin/` | Order ops dashboard — `VITE_ADMIN_PASSWORD` + `VITE_ADMIN_API_SECRET` (no bundled fallback) |
| Order Assistant | `src/components/OrderAssistant*`, `docs/ORDER_ASSISTANT.md` | Chat UX only; backend in `supabase/functions/order-assistant-*` |
| Edge Functions | `supabase/functions/` | Checkout, webhooks, email, AI tools — Deno, env-driven |
| Database | `supabase/migrations/` | Schema + RLS — apply to your own Supabase project |
| Static assets | `public/`, `public-clean/` | Demo garment mockups and SEO files |

Agents must **not**:

- Add hardcoded API keys, JWTs, or webhook secrets
- Point seed scripts at production Supabase projects
- Expose service-role keys to the Vite frontend
- Bypass Stripe Checkout for payment collection

## Key integrations

```text
Frontend (Vite)          Supabase Edge Functions          External
───────────────          ───────────────────────          ────────
Configurator ──────────► cart-checkout ─────────────────► Stripe Checkout
Order Assistant ───────► order-assistant-chat ───────────► OpenAI
Admin dashboard ───────► admin-* functions ─────────────► Resend (email)
                         (requires X-Admin-Secret or admin JWT)
Stripe webhook ◄─────── stripe-webhook ◄───────────────── Stripe events
```

## Environment variables

### Frontend (Vercel / `.env`)

```text
VITE_SUPABASE_URL=https://[YOUR_PROJECT_ID].supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...[YOUR_ANON_KEY]
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
VITE_STRIPE_PRODUCT_ID=prod_...
VITE_STRIPE_PRICE_ID=price_...
VITE_ADMIN_PASSWORD=demo-admin-change-me
VITE_ADMIN_API_SECRET=demo-admin-api-secret-change-me
VITE_ENABLE_DEV_TOOLS=false
```

### Edge Functions (Supabase secrets)

```text
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
OPENAI_API_KEY=sk-...          # Order Assistant only
RESEND_API_KEY=re_...          # Transactional email
ADMIN_API_SECRET=...           # Required: admin-* + dev endpoints reject anon-only callers
META_PIXEL_ACCESS_TOKEN=...    # Optional analytics
```

See `.env.production.example` for the full template.

## Demo catalog

Five fictional products ship as static images under `public/store/` (sourced from `public-clean/`). Seed your Supabase `store_products` table with:

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... node scripts/seed-demo-catalog.mjs
```

## Change checklist

Before merging portfolio changes:

- [ ] No secrets, JWTs, or personal emails in tracked files
- [ ] Stripe/Supabase IDs are placeholders or env-driven
- [ ] Admin auth uses `VITE_ADMIN_PASSWORD` (required) and `VITE_ADMIN_API_SECRET` for Edge Functions — no hardcoded password fallback
- [ ] `test-email`, `generate-test-order`, and `/admin/email-test` gated for production (`VITE_ENABLE_DEV_TOOLS` / server auth)
- [ ] Playwright defaults to `localhost:5173`, not a live production URL
- [ ] `npm run build` succeeds

## Web verification

For deployment tasks, verify the deployed demo URL in a headless browser before marking work complete. Do not assume localhost behavior matches production CDN caching.
