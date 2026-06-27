---
name: Stripe — managed connector vs. own key
description: Migrating stripe-replit-sync off the Replit-managed Stripe connector onto a user-supplied STRIPE_SECRET_KEY, and the greyed-out Publish bug.
---

# Stripe: managed connector → own STRIPE_SECRET_KEY

The Replit-managed Stripe connector can leave `[agent].integrations = ["stripe:1.0.0"]`
in `.replit`, which Replit Support has identified as a trigger for a **greyed-out /
disabled Publish button**. The fix is to stop using the managed connector and
authenticate with the user's own key.

**Migration (code side, fully doable by agent):**
- `getStripeCredentials()` (in `artifacts/api-server/src/lib/stripeClient.ts` AND
  `scripts/src/stripeClient.ts`) reads `process.env.STRIPE_SECRET_KEY` (required) +
  optional `process.env.STRIPE_WEBHOOK_SECRET`, instead of fetching the connectors API.
- `stripe-replit-sync` only ever needed the secret key. `findOrCreateManagedWebhook`
  (called in `index.ts` initStripe) creates and manages its OWN webhook + signing
  secret via the Stripe API, so `STRIPE_WEBHOOK_SECRET` is optional.
- Keep the `stripe` + `stripe-replit-sync` npm packages — they are still used.

**What the agent CANNOT do (user must):**
- Removing `integrations = ["stripe:1.0.0"]` from `.replit`: direct `.replit` edits are
  blocked, and the integrations skill has NO remove/delete function (only
  search/view/add/propose). The user must disconnect Stripe in the Integrations tab UI,
  which clears the registration.

**Why:** the env-key approach keeps all paywall/billing functionality while removing the
managed-integration registration that disables Publish.

**Caveat:** secrets are global (not env-scoped), so a single STRIPE_SECRET_KEY is used by
both dev and prod. A live key means dev hits live Stripe.

## Switching keys = test↔live data mismatch (critical)

The Replit-managed Stripe connector typically provisions **test-mode** data. A
user-supplied `STRIPE_SECRET_KEY` is often a **live** key. After the swap, all the
`stripe.*` rows synced into the DB are `livemode=false` and the live key rejects them:
checkout → `No such price`, backfill → `No such customer`. Symptom: "subscription not
available" in the published app.

Fix:
1. Re-run the product seed with the live key (creates the product/price in the live account).
2. Purge stale `stripe.*` synced rows AND null out `users.stripe_customer_id` (the stored
   customer ids are test-mode and invalid under the live key).
3. Restart the server → `findOrCreateManagedWebhook` + full `syncBackfill` repopulate clean
   live data. Verify `stripe.products`/`stripe.prices` are `livemode=true`.

**CASCADE gotcha:** `TRUNCATE ... CASCADE` on the `stripe.*` data tables also wipes
`stripe._managed_webhooks` (FK chain), destroying the webhook signing secret. That's
recoverable — a server restart recreates the managed webhook + secret — BUT each running
environment (dev AND the deployed prod) has its OWN webhook row keyed by its domain. Only
the env you restart gets its row rebuilt; **production must be re-published** to recreate its
webhook secret and run a clean backfill. Prefer deleting by `WHERE livemode=false` over
TRUNCATE CASCADE to avoid nuking the webhook table.

**Separate DBs (verified):** the deployed app has its OWN database, distinct from dev. Cleaning
the dev DB does NOT touch prod. Prod's `stripe.*` tables can still hold stale test-mode rows
(livemode=false) from the old managed connector even after dev is clean. Confirm with a prod
read-only query (`executeSql` environment:"production") before assuming prod is fixed.

**Permanent guard:** `getSubscriptionPriceId()` filters `pr.livemode=true AND p.livemode=true`.
Without it, when a test-mode and a live price share the same unit_amount the `ORDER BY unit_amount`
tie can return the test price → live key rejects checkout with "No such price". The filter makes
the query ignore leftover test rows in any environment, so the prod DB never needs manual cleanup
for this — just re-publish so prod runs the filtered code.

**Drizzle `= ANY(jsArray)` bug (subscription check):** In a raw `db.execute(sql\`...\`)`,
embedding a JS array as `status = ANY(${arr})` makes Drizzle render a parenthesized tuple
`ANY(($2,$3,$4))`, which Postgres rejects: "op ANY/ALL (array) requires array on right side".
Use `status IN (${sql.join(arr.map((s) => sql\`${s}\`), sql\`, \`)})` instead. This stayed hidden
in dev because `isSubscribed` returns early when the user has no `stripeCustomerId`; it only fires
once a real (paid) customer id exists — i.e. straight after a successful production checkout. Symptom:
`/receipts/usage` 500s (bar never flips to Pro) and the scan quota check fails CLOSED with 503
("Scan Failed") for the freshly-subscribed user.
