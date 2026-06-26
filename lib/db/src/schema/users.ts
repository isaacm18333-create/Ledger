import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Application user record keyed by the Clerk user id. We only persist the
// mapping from a Clerk user to their Stripe customer; subscription state itself
// lives in the `stripe` schema (managed by stripe-replit-sync) and is queried
// from there, never duplicated here.
export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email"),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
