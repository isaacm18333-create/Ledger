import { pgTable, text, serial, integer, unique } from "drizzle-orm/pg-core";

export const scanUsageTable = pgTable(
  "scan_usage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    period: text("period").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [unique("scan_usage_user_period").on(t.userId, t.period)],
);

export type ScanUsage = typeof scanUsageTable.$inferSelect;
