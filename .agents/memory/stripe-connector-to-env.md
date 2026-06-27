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
