---
name: stripe-replit-sync gotchas
description: Non-obvious failures when wiring stripe-replit-sync into an esbuild-bundled API server
---

# stripe-replit-sync integration gotchas

## syncBackfill() needs `{ object: "all" }`
Calling `syncBackfill()` with no params defaults `object` to a function reference
(`this.getSupportedEventTypes`), which matches no case in its internal switch — so it
silently syncs **zero** entities. Always call `syncBackfill({ object: "all" })`.
**Why:** the default param in the library is effectively a no-op; backfill appears to
succeed ("data synced") while populating nothing.

## Must be esbuild-external
The package ships SQL migration files it locates via its own `__dirname`. If esbuild
bundles it into one file, `runMigrations()` finds no migrations and the `stripe` schema
is never created (later calls fail with `relation "stripe.accounts" does not exist`).
Add `stripe-replit-sync` to the esbuild `external` list and declare it as a real
dependency of the API-server package so it resolves from node_modules at runtime.

## Connection settings field names
The Replit connector proxy (`/api/v2/connection?connector_names=stripe`) returns
`settings.secret` (the API key) and `settings.publishable` — NOT `secret_key` /
`webhook_secret` as some skill templates show. The webhook signing secret is handled
internally by managed webhooks, so the StripeSync constructor's `stripeWebhookSecret`
can be empty.

## Managed webhook vs seed ordering
A managed webhook only captures Stripe changes made *after* it exists. Products seeded
before first server init won't generate webhook events, so the startup
`syncBackfill({ object: "all" })` is what pulls pre-existing products/prices into the
local `stripe` schema.
