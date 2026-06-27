import { db, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { getUncachableStripeClient } from "./stripeClient";

// Subscription statuses that grant unlimited access.
const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

// The single paid plan. Checkout is pinned to this product so we never
// accidentally subscribe a user to some other recurring price on the account.
const PLAN_PRODUCT_NAME = "Ledger Unlimited";

/**
 * Returns true if the Clerk user has an active Stripe subscription.
 * Subscription state is read from the `stripe` schema synced by
 * stripe-replit-sync — never from our own tables.
 */
export async function isSubscribed(userId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user?.stripeCustomerId) return false;

  const result = await db.execute(
    sql`SELECT 1 FROM stripe.subscriptions
        WHERE customer = ${user.stripeCustomerId}
          AND status IN (${sql.join(
            ACTIVE_STATUSES.map((s) => sql`${s}`),
            sql`, `,
          )})
        LIMIT 1`,
  );
  return result.rows.length > 0;
}

/**
 * Ensures an application user row exists and has a Stripe customer.
 * Creates the Stripe customer on first use and persists the id.
 */
export async function getOrCreateCustomerId(
  userId: string,
  email: string | null,
): Promise<string> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (existing?.stripeCustomerId) return existing.stripeCustomerId;

  const stripe = await getUncachableStripeClient();

  // Reuse an existing Stripe customer for this user if one was already created
  // (e.g. a concurrent request or a prior run that failed to persist the id),
  // so we don't leave orphaned duplicate customers on the account.
  const found = await stripe.customers.search({
    query: `metadata['userId']:'${userId}'`,
    limit: 1,
  });
  const customer = found.data[0] ??
    (await stripe.customers.create({
      email: email ?? undefined,
      metadata: { userId },
    }));

  await db
    .insert(usersTable)
    .values({ id: userId, email, stripeCustomerId: customer.id })
    .onConflictDoUpdate({
      target: usersTable.id,
      set: { stripeCustomerId: customer.id, email },
    });

  return customer.id;
}

/**
 * Looks up the active monthly subscription price for the Ledger plan, synced
 * from Stripe. Pinned to the plan product by name so we never pick up some
 * other recurring price on the account. Returns null if not seeded yet.
 */
export async function getSubscriptionPriceId(): Promise<string | null> {
  const result = await db.execute(
    sql`SELECT pr.id
        FROM stripe.prices pr
        JOIN stripe.products p ON pr.product = p.id
        WHERE pr.active = true
          AND p.active = true
          AND pr.type = 'recurring'
          AND pr.livemode = true
          AND p.livemode = true
          AND p.name = ${PLAN_PRODUCT_NAME}
        ORDER BY pr.unit_amount ASC
        LIMIT 1`,
  );
  const row = result.rows[0] as { id: string } | undefined;
  return row?.id ?? null;
}
