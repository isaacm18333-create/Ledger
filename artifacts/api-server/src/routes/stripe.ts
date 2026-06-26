import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { requireAuth, type AuthedRequest } from "../middlewares/requireAuth";
import { getUncachableStripeClient } from "../lib/stripeClient";
import {
  getOrCreateCustomerId,
  getSubscriptionPriceId,
  isSubscribed,
} from "../lib/subscription";

const router: IRouter = Router();

router.use(requireAuth);

// Resolve the public origin so checkout return URLs land back on the app.
function appOrigin(req: import("express").Request): string {
  const domain = process.env.REPLIT_DOMAINS?.split(",")[0];
  if (domain) return `https://${domain}`;
  return `${req.protocol}://${req.get("host")}`;
}

// POST /stripe/checkout — start a subscription checkout session
router.post("/stripe/checkout", async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId!;
  const auth = getAuth(req);
  const email =
    (auth?.sessionClaims?.email as string | undefined) ?? null;

  try {
    const priceId = await getSubscriptionPriceId();
    if (!priceId) {
      res
        .status(503)
        .json({ error: "Subscription plan is not available yet." });
      return;
    }

    const customerId = await getOrCreateCustomerId(userId, email);
    const stripe = await getUncachableStripeClient();
    const origin = appOrigin(req);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/dashboard?checkout=success`,
      cancel_url: `${origin}/dashboard?checkout=cancel`,
      allow_promotion_codes: true,
    });

    res.json({ url: session.url });
  } catch (err) {
    req.log.error({ err }, "Failed to create checkout session");
    res.status(500).json({ error: "Could not start checkout." });
  }
});

// POST /stripe/portal — open the Stripe billing portal to manage/cancel
router.post("/stripe/portal", async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId!;
  const auth = getAuth(req);
  const email = (auth?.sessionClaims?.email as string | undefined) ?? null;

  try {
    const customerId = await getOrCreateCustomerId(userId, email);
    const stripe = await getUncachableStripeClient();
    const origin = appOrigin(req);

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/dashboard`,
    });

    res.json({ url: session.url });
  } catch (err) {
    req.log.error({ err }, "Failed to create billing portal session");
    res.status(500).json({ error: "Could not open billing portal." });
  }
});

// GET /stripe/subscription — current subscription status
router.get("/stripe/subscription", async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId!;
  const subscribed = await isSubscribed(userId);
  res.json({ subscribed });
});

export default router;
