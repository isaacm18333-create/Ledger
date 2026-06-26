import { getUncachableStripeClient } from "./stripeClient";

/**
 * Seeds the "Ledger Unlimited" subscription product ($10/month).
 *
 * Idempotent: checks for an existing active product before creating one.
 * Run with: pnpm --filter @workspace/scripts exec tsx src/seed-products.ts
 */
async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();

    console.log("Seeding Ledger Unlimited product...");

    const existing = await stripe.products.search({
      query: "name:'Ledger Unlimited' AND active:'true'",
    });

    if (existing.data.length > 0) {
      console.log(
        `Ledger Unlimited already exists (${existing.data[0].id}). Skipping.`,
      );
      return;
    }

    const product = await stripe.products.create({
      name: "Ledger Unlimited",
      description: "Unlimited receipt and invoice scans for freelancers.",
    });
    console.log(`Created product: ${product.name} (${product.id})`);

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: 1000, // $10.00
      currency: "usd",
      recurring: { interval: "month" },
    });
    console.log(`Created monthly price: $10.00/month (${price.id})`);

    console.log("\u2713 Product and price created successfully!");
    console.log("Webhooks will sync this data to your database automatically.");
  } catch (error) {
    console.error(
      "Error creating products:",
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  }
}

createProducts();
