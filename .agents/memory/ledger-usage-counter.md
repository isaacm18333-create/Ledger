---
name: Ledger freemium usage counter
description: How the per-user monthly scan counter behaves and the deliberate scope limit.
---

The freemium scan counter (`scan_usage` table, `GET /api/receipts/usage` → `{used, limit}`) is **display-only**: it counts successful scans per user per UTC month and surfaces a meter in the UI.

**Decision:** No hard enforcement and no payment/upgrade gating is wired — a user can scan past the limit. This was intentional; only a visible counter + "Upgrade to Pro" copy was requested.

**Why:** The task asked for the counter to start at 0/10 and count up, not to block usage or take payment. Adding enforcement/billing would be scope creep.
**How to apply:** If asked to "enforce the limit" or "add Pro/payments", that is net-new work — pick a provider via the `monetization` skill and add server-side gating in the scan route.
