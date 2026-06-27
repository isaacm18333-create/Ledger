# Ledger — Receipt Scanner for Freelancers

A freelancer tax tool: upload a photo or PDF of a receipt/invoice, AI extracts the key data, and you get a clean downloadable spreadsheet for tax season.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/receipt-scanner run dev` — run the frontend (port 25102)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI Integrations (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS, shadcn/ui, Wouter routing
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI gpt-5.1 vision (via Replit AI Integrations, no API key needed)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/receipts.ts` — receipts table schema
- `artifacts/api-server/src/routes/receipts.ts` — all receipt routes + AI extraction logic
- `artifacts/receipt-scanner/src/pages/Home.tsx` — main app page
- `artifacts/receipt-scanner/src/components/` — UploadArea, ReceiptsTable, ReceiptsSummary

## Architecture decisions

- OpenAI vision model (gpt-5.1) runs server-side — the uploaded file is base64-encoded and sent with a structured prompt; JSON is parsed from the response
- File uploads use multer to disk (artifacts/api-server/uploads/) — files persist but are cleaned up on scan errors
- CSV export is a raw GET /api/receipts/export endpoint (not in OpenAPI spec) — frontend uses raw fetch + Blob download
- Summary stats use raw SQL via `db.execute()` — Drizzle query builder `.rows` access needed for node-postgres
- Tax categories are a fixed list of 14 common freelancer expense types; the AI prompt includes per-category guidance and is instructed to infer from line items, avoiding the "Other Business Expense" catch-all unless nothing fits

## Product

- Upload a receipt photo (JPEG, PNG, WebP) or PDF invoice
- AI extracts: vendor name, date, total amount, currency, tax category, notes
- View all receipts in a sortable table; inline-edit any field
- Summary dashboard: total spend, count, by-category breakdown, top vendors
- One-click CSV download for tax season
- Freemium: 10 free scans/month; $10/mo "Ledger Unlimited" Stripe subscription unlocks unlimited scans

## Billing (Stripe)

- Stripe subscriptions via `stripe` + `stripe-replit-sync`; authenticated with the `STRIPE_SECRET_KEY` env secret (NOT the Replit-managed connector — migrated off it so the Publish button works). Optional `STRIPE_WEBHOOK_SECRET`; if unset, `stripe-replit-sync` creates & manages a webhook + signing secret automatically
- `stripe` schema is auto-created & synced by stripe-replit-sync — read from it only, NEVER write
- Local `users` table (`lib/db/src/schema/users.ts`): Clerk userId → email + stripeCustomerId
- Enforcement: POST /receipts/scan checks `isSubscribed` + scan count; free users at the limit get HTTP 402 `{code:"SCAN_LIMIT_REACHED"}`; quota-check failures fail CLOSED with 503
- Routes: POST /api/stripe/checkout (subscription mode), POST /api/stripe/portal; `subscribed` folded into GET /api/receipts/usage
- Frontend: UpgradeDialog (→ checkout redirect), UploadArea catches 402 → opens dialog, UsageIndicator shows "Unlimited" + upgrade button, Home.tsx handles ?checkout=success/cancel
- Seed product: `pnpm --filter @workspace/scripts run seed-products` (idempotent)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after spec changes, before touching routes
- `db.execute(sql`...`)` returns `{ rows: [] }` — always access `.rows`, NOT the result directly
- The scan endpoint uses multipart/form-data — use raw fetch + FormData on the frontend, not the generated hook
- Tax category list is hardcoded in both `receipts.ts` routes file and the frontend dropdown — keep them in sync
- `artifacts/api-server/uploads/` holds user-uploaded receipt files — it is gitignored (never commit them; they're not re-served, only extracted data is stored)
- Stripe key is LIVE mode; all `stripe.*` synced rows must be `livemode=true`. `getSubscriptionPriceId()` filters `pr.livemode=true AND p.livemode=true` so stale test-mode prices are never picked (prod DB is separate from dev and may still hold old test rows the live key rejects with "No such price"). If checkout still fails with "No such price"/"No such customer", the DB has stale test-mode data from the old managed connector — re-run `seed-products`, delete `stripe.*` rows `WHERE livemode=false`, null `users.stripe_customer_id`, then restart. Do NOT `TRUNCATE ... CASCADE` the stripe tables (it wipes `stripe._managed_webhooks` / the webhook secret); after any webhook-table loss, production must be re-published to regenerate its per-domain webhook secret
- Duplicate detection runs in POST /receipts/scan: same vendor (case-insensitive) + total + date logged within 24h → response includes `possibleDuplicate`; the new receipt is still saved, frontend prompts to remove it

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
