import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, receiptsTable, scanUsageTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ListReceiptsQueryParams,
  CreateReceiptBody,
  GetReceiptParams,
  UpdateReceiptParams,
  UpdateReceiptBody,
  DeleteReceiptParams,
  GetReceiptsSummaryQueryParams,
} from "@workspace/api-zod";
import { requireAuth, type AuthedRequest } from "../middlewares/requireAuth";
import { isSubscribed } from "../lib/subscription";

const router: IRouter = Router();

// Every receipt route is per-user — require a signed-in Clerk session.
router.use(requireAuth);

const FREE_MONTHLY_SCAN_LIMIT = 10;

// Current billing period as YYYY-MM in UTC (deterministic across timezones).
function currentPeriod(): string {
  return new Date().toISOString().slice(0, 7);
}

// Read the user's scan count for the current month (0 if none).
async function getScanUsage(userId: string): Promise<number> {
  const [row] = await db
    .select()
    .from(scanUsageTable)
    .where(
      and(
        eq(scanUsageTable.userId, userId),
        eq(scanUsageTable.period, currentPeriod()),
      ),
    );
  return row?.count ?? 0;
}

// Increment the user's scan counter for the current month (upsert).
async function incrementScanUsage(userId: string): Promise<void> {
  await db
    .insert(scanUsageTable)
    .values({ userId, period: currentPeriod(), count: 1 })
    .onConflictDoUpdate({
      target: [scanUsageTable.userId, scanUsageTable.period],
      set: { count: sql`${scanUsageTable.count} + 1` },
    });
}

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only images (JPEG, PNG, WebP, GIF) and PDFs are allowed"));
    }
  },
});

const TAX_CATEGORIES = [
  "Advertising & Marketing",
  "Business Meals & Entertainment",
  "Equipment & Hardware",
  "Home Office",
  "Insurance",
  "Inventory & COGS",
  "Legal & Professional Services",
  "Office Supplies",
  "Shipping & Logistics",
  "Software & Subscriptions",
  "Travel & Transportation",
  "Utilities",
  "Other Business Expense",
  "Uncategorized",
];

// Short guidance the model uses to map line items to the right category.
const CATEGORY_GUIDANCE: Record<string, string> = {
  "Advertising & Marketing": "ads, sponsorships, promo materials, design/marketing services, social/Google ads",
  "Business Meals & Entertainment": "restaurants, cafes, coffee, catering, client entertainment",
  "Equipment & Hardware": "computers, monitors, phones, cameras, tools, durable physical equipment",
  "Home Office": "rent/portion, furniture, office decor, home internet/electric used for work",
  "Insurance": "liability, health, professional, equipment or business insurance premiums",
  "Inventory & COGS": "raw materials, wholesale goods, parts, packaging, products bought to resell or make goods",
  "Legal & Professional Services": "lawyers, accountants, consultants, contractors, agency/professional fees",
  "Office Supplies": "pens, paper, ink, stationery, small consumable office items",
  "Shipping & Logistics": "postage, couriers (UPS/FedEx/USPS/DHL), freight, fulfillment, shipping labels",
  "Software & Subscriptions": "SaaS, apps, cloud hosting, domains, licenses, recurring digital subscriptions",
  "Travel & Transportation": "flights, hotels, rideshare/taxi, fuel, parking, mileage, transit",
  "Utilities": "electricity, water, gas, internet, phone/mobile service for the business",
  "Other Business Expense": "a genuine business cost that clearly fits none of the categories above",
  "Uncategorized": "only when the receipt is unreadable or there is no usable purchase info",
};

// Normalize vendor text so visually-identical names collapse to one entry.
// The AI (and pasted text) can emit "smart" curly quotes/apostrophes and stray
// whitespace, which otherwise split one vendor into several in grouped views,
// duplicate detection, and exports. Returns "" for empty/missing input.
function normalizeVendor(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201F\u2033]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function extractReceiptData(filePath: string, mimeType: string): Promise<{
  vendor: string;
  date: string | null;
  total: number | null;
  currency: string;
  taxCategory: string;
  notes: string | null;
}> {
  let imageContent: { type: "image_url"; image_url: { url: string } };

  if (mimeType === "application/pdf") {
    // For PDFs, convert first page to base64 and send as image
    const fileBuffer = fs.readFileSync(filePath);
    const base64 = fileBuffer.toString("base64");
    imageContent = {
      type: "image_url",
      image_url: { url: `data:application/pdf;base64,${base64}` },
    };
  } else {
    const fileBuffer = fs.readFileSync(filePath);
    const base64 = fileBuffer.toString("base64");
    imageContent = {
      type: "image_url",
      image_url: { url: `data:${mimeType};base64,${base64}` },
    };
  }

  const categoryList = TAX_CATEGORIES.map(
    (c) => `- ${c}: ${CATEGORY_GUIDANCE[c]}`
  ).join("\n");

  const prompt = `You are a receipt/invoice data extraction assistant for a freelancer tax tool.

Extract the following fields from this receipt or invoice image:
1. vendor: The business or merchant name (required, use "Unknown Vendor" if not found)
2. date: The transaction date in YYYY-MM-DD format (null if not found)
3. total: The total amount as a number (null if not found, exclude currency symbols)
4. currency: The 3-letter ISO currency code (default "USD" if not specified)
5. taxCategory: The single best-fitting category (see rules below)
6. notes: Any relevant notes like invoice number, description, or special notes (null if none)

CATEGORIZATION RULES — this is the most important field, get it right:
- Read the actual line items, product names, and the vendor's business type. Infer the category from WHAT WAS PURCHASED, not just the merchant.
- Pick the SINGLE most specific category that fits the bulk of the spend.
- If a receipt has mixed items, choose the category matching the largest/most representative portion.
- "Other Business Expense" is a LAST RESORT. Do NOT use it just because you are unsure — choose the closest specific category instead. Only use it when the purchase is clearly a business cost that genuinely matches none of the specific categories.
- Only use "Uncategorized" if the image is unreadable or contains no usable purchase information.

Available categories (pick exactly one, by its exact name):
${categoryList}

Respond ONLY with a valid JSON object matching exactly this structure:
{
  "vendor": "string",
  "date": "YYYY-MM-DD or null",
  "total": number_or_null,
  "currency": "USD",
  "taxCategory": "one of the listed categories",
  "notes": "string or null"
}

Do not include any explanation, markdown, or text outside the JSON.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 512,
    messages: [
      {
        role: "user",
        content: [
          imageContent,
          { type: "text", text: prompt },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "";
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Could not parse AI response as JSON");
  }

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    vendor: normalizeVendor(parsed.vendor) || "Unknown Vendor",
    date: parsed.date || null,
    total: typeof parsed.total === "number" ? parsed.total : null,
    currency: parsed.currency || "USD",
    taxCategory: TAX_CATEGORIES.includes(parsed.taxCategory) ? parsed.taxCategory : "Uncategorized",
    notes: parsed.notes || null,
  };
}

// Duplicate detection: find a receipt with the same vendor (case-insensitive),
// total, and date logged within the last 24 hours. Returns null when the values
// are too sparse to compare (missing total or date) or no match is found.
async function findRecentDuplicate(
  userId: string,
  vendor: string,
  total: number | null,
  date: string | null
) {
  if (total === null || date === null) return null;
  const matches = await db
    .select()
    .from(receiptsTable)
    .where(
      and(
        eq(receiptsTable.userId, userId),
        sql`lower(${receiptsTable.vendor}) = lower(${vendor})`,
        eq(receiptsTable.total, total),
        eq(receiptsTable.date, date),
        sql`${receiptsTable.createdAt} >= now() - interval '24 hours'`
      )
    )
    .orderBy(desc(receiptsTable.createdAt))
    .limit(1);
  return matches.length > 0 ? matches[0] : null;
}

// POST /receipts/scan
router.post("/receipts/scan", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const filePath = req.file.path;

  // Enforce the freemium quota before spending an AI call. Subscribers are
  // unlimited; free users are blocked once they hit the monthly limit.
  // Fail closed: if we cannot determine entitlement, do NOT grant a free scan.
  let subscribed: boolean;
  let used: number;
  try {
    [subscribed, used] = await Promise.all([
      isSubscribed(userId),
      getScanUsage(userId),
    ]);
  } catch (err) {
    req.log.error({ err }, "Failed to check scan quota");
    try {
      fs.unlinkSync(filePath);
    } catch {}
    res.status(503).json({
      error: "quota_check_failed",
      code: "QUOTA_CHECK_FAILED",
    });
    return;
  }

  if (!subscribed && used >= FREE_MONTHLY_SCAN_LIMIT) {
    try {
      fs.unlinkSync(filePath);
    } catch {}
    res.status(402).json({
      error: "scan_limit_reached",
      code: "SCAN_LIMIT_REACHED",
      used,
      limit: FREE_MONTHLY_SCAN_LIMIT,
    });
    return;
  }

  try {
    const extracted = await extractReceiptData(filePath, req.file.mimetype);

    // A scan = one AI extraction call; count it against the user's monthly quota.
    await incrementScanUsage(userId);

    // Advisory duplicate check on the extracted values. Extraction does NOT
    // persist — the receipt is saved later via POST /receipts after review,
    // where the check is re-run against the final reviewed values.
    const possibleDuplicate = await findRecentDuplicate(
      userId,
      extracted.vendor,
      extracted.total,
      extracted.date
    );

    res.status(200).json({
      vendor: extracted.vendor,
      date: extracted.date,
      total: extracted.total,
      currency: extracted.currency,
      taxCategory: extracted.taxCategory,
      notes: extracted.notes,
      originalFilename: req.file.originalname,
      possibleDuplicate,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to scan receipt");
    res.status(422).json({ error: "Could not extract data from the uploaded file. Please try a clearer image." });
  } finally {
    // The extracted draft is all we keep — remove the temp upload either way.
    try { fs.unlinkSync(filePath); } catch {}
  }
});

// POST /receipts — save a reviewed receipt to the ledger
router.post("/receipts", async (req, res): Promise<void> => {
  const body = CreateReceiptBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const vendor = normalizeVendor(body.data.vendor) || "Unknown Vendor";
  const date = body.data.date ?? null;
  const total = body.data.total ?? null;

  // Re-check for duplicates against the final reviewed values (the user may
  // have edited vendor/date/total in the review step) and surface the result.
  const possibleDuplicate = await findRecentDuplicate(userId, vendor, total, date);

  const [receipt] = await db
    .insert(receiptsTable)
    .values({
      userId,
      vendor,
      date,
      total,
      currency: body.data.currency ?? "USD",
      taxCategory: body.data.taxCategory ?? "Uncategorized",
      notes: body.data.notes ?? null,
      originalFilename: body.data.originalFilename,
    })
    .returning();

  res.status(201).json({ ...receipt, possibleDuplicate });
});

// GET /receipts
router.get("/receipts", async (req, res): Promise<void> => {
  const params = ListReceiptsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const conditions = [eq(receiptsTable.userId, userId)];

  if (params.data.category) {
    conditions.push(eq(receiptsTable.taxCategory, params.data.category));
  }

  if (params.data.year) {
    conditions.push(
      sql`EXTRACT(YEAR FROM ${receiptsTable.createdAt}) = ${params.data.year}`
    );
  }

  const receipts = await db
    .select()
    .from(receiptsTable)
    .where(and(...conditions))
    .orderBy(desc(receiptsTable.createdAt));
  res.json(receipts);
});

// GET /receipts/usage — current month scan usage for the freemium meter
router.get("/receipts/usage", async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId!;
  const [used, subscribed] = await Promise.all([
    getScanUsage(userId),
    isSubscribed(userId),
  ]);
  res.json({ used, limit: FREE_MONTHLY_SCAN_LIMIT, subscribed });
});

// GET /receipts/export
router.get("/receipts/export", async (req, res): Promise<void> => {
  const userId = (req as AuthedRequest).userId!;
  const receipts = await db
    .select()
    .from(receiptsTable)
    .where(eq(receiptsTable.userId, userId))
    .orderBy(desc(receiptsTable.createdAt));

  const headers = ["ID", "Vendor", "Date", "Total", "Currency", "Tax Category", "Notes", "Original File", "Created At"];

  const csvRows = [
    headers.join(","),
    ...receipts.map((r) => [
      r.id,
      `"${(r.vendor || "").replace(/"/g, '""')}"`,
      r.date || "",
      r.total ?? "",
      r.currency || "",
      `"${(r.taxCategory || "").replace(/"/g, '""')}"`,
      `"${(r.notes || "").replace(/"/g, '""')}"`,
      `"${(r.originalFilename || "").replace(/"/g, '""')}"`,
      r.createdAt ? new Date(r.createdAt).toISOString() : "",
    ].join(",")),
  ];

  const csv = csvRows.join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="receipts-${new Date().toISOString().split("T")[0]}.csv"`);
  res.send(csv);
});

// GET /receipts/summary
router.get("/receipts/summary", async (req, res): Promise<void> => {
  const params = GetReceiptsSummaryQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const yearFilter = params.data.year
    ? sql`WHERE user_id = ${userId} AND EXTRACT(YEAR FROM created_at) = ${params.data.year}`
    : sql`WHERE user_id = ${userId}`;

  const totalsRes = await db.execute(
    sql`SELECT COALESCE(SUM(total), 0)::float as total_spend, COUNT(*)::int as receipt_count
        FROM receipts
        ${yearFilter}`
  );
  const totalsResult = totalsRes.rows[0] as { total_spend: number; receipt_count: number } | undefined;

  const byCategoryRes = await db.execute(
    sql`SELECT tax_category as category, COALESCE(SUM(total), 0)::float as total, COUNT(*)::int as count
        FROM receipts
        ${yearFilter}
        GROUP BY tax_category ORDER BY total DESC`
  );
  const byCategory = byCategoryRes.rows as { category: string; total: number; count: number }[];

  // Monthly spend across ALL time (intentionally ignores the year filter) so
  // the spend-over-time line chart shows the full history.
  const byMonthRes = await db.execute(
    sql`SELECT TO_CHAR(created_at, 'YYYY-MM') as month, COALESCE(SUM(total), 0)::float as total, COUNT(*)::int as count
        FROM receipts
        WHERE user_id = ${userId}
        GROUP BY month ORDER BY month DESC`
  );
  const byMonth = byMonthRes.rows as { month: string; total: number; count: number }[];

  // Daily scan counts across ALL time (intentionally ignores the year filter)
  // so the bar chart shows the full history of scanning activity.
  const byDayRes = await db.execute(
    sql`SELECT TO_CHAR(created_at, 'YYYY-MM-DD') as day, COUNT(*)::int as count
        FROM receipts
        WHERE user_id = ${userId}
        GROUP BY day ORDER BY day ASC`
  );
  const byDay = byDayRes.rows as { day: string; count: number }[];

  const topVendorsRes = await db.execute(
    sql`SELECT vendor, COALESCE(SUM(total), 0)::float as total, COUNT(*)::int as count
        FROM receipts
        ${yearFilter}
        GROUP BY vendor ORDER BY total DESC LIMIT 10`
  );
  const topVendors = topVendorsRes.rows as { vendor: string; total: number; count: number }[];

  res.json({
    totalSpend: totalsResult?.total_spend ?? 0,
    receiptCount: totalsResult?.receipt_count ?? 0,
    byCategory: Array.isArray(byCategory) ? byCategory : [],
    byMonth: Array.isArray(byMonth) ? byMonth : [],
    byDay: Array.isArray(byDay) ? byDay : [],
    topVendors: Array.isArray(topVendors) ? topVendors : [],
  });
});

// GET /receipts/:id
router.get("/receipts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetReceiptParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const [receipt] = await db
    .select()
    .from(receiptsTable)
    .where(and(eq(receiptsTable.id, params.data.id), eq(receiptsTable.userId, userId)));

  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  res.json(receipt);
});

// PATCH /receipts/:id
router.patch("/receipts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateReceiptParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateReceiptBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.vendor !== undefined) updateData.vendor = normalizeVendor(body.data.vendor) || "Unknown Vendor";
  if (body.data.date !== undefined) updateData.date = body.data.date;
  if (body.data.total !== undefined) updateData.total = body.data.total;
  if (body.data.currency !== undefined) updateData.currency = body.data.currency;
  if (body.data.taxCategory !== undefined) updateData.taxCategory = body.data.taxCategory;
  if (body.data.notes !== undefined) updateData.notes = body.data.notes;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const [receipt] = await db
    .update(receiptsTable)
    .set(updateData)
    .where(and(eq(receiptsTable.id, params.data.id), eq(receiptsTable.userId, userId)))
    .returning();

  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  res.json(receipt);
});

// DELETE /receipts/:id
router.delete("/receipts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteReceiptParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = (req as AuthedRequest).userId!;
  const [receipt] = await db
    .delete(receiptsTable)
    .where(and(eq(receiptsTable.id, params.data.id), eq(receiptsTable.userId, userId)))
    .returning();

  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
