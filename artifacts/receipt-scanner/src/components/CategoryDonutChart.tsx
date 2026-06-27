import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type CategorySlice = {
  category: string;
  total: number;
  count: number;
};

const PALETTE = [
  "#FF2D78",
  "#2E9BFF",
  "#8BD32A",
  "#FFC400",
  "#FF8A1E",
  "#2BC4B6",
  "#A85CFF",
  "#FF5A5A",
  "#00C2A8",
  "#FFD23F",
  "#5B7CFF",
  "#FF6FB5",
  "#39D353",
  "#FF9F1C",
];

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);

type Slice = CategorySlice & { color: string; percent: number };

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Slice }[];
}) {
  if (!active || !payload?.length) return null;
  const s = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 shadow-md">
      <p className="text-xs font-semibold text-foreground">{s.category}</p>
      <p className="text-xs text-muted-foreground font-mono mt-1">
        {formatCurrency(s.total)} · {s.percent.toFixed(1)}%
      </p>
    </div>
  );
}

export function CategoryDonutChart({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: CategorySlice[];
}) {
  const { slices, total } = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.total - a.total);
    const sum = sorted.reduce((s, d) => s + d.total, 0);
    return {
      total: sum,
      slices: sorted.map((d, i) => ({
        ...d,
        color: PALETTE[i % PALETTE.length],
        percent: sum > 0 ? (d.total / sum) * 100 : 0,
      })),
    };
  }, [data]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="text-lg">Spending by Category</DialogTitle>
          <DialogDescription>
            {total > 0
              ? `${formatCurrency(total)} across ${slices.length} categor${slices.length === 1 ? "y" : "ies"}.`
              : "No spending data yet — scan some receipts to see your breakdown."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row">
          <div className="h-[300px] sm:h-[440px] flex-1 bg-card relative">
            {total <= 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Nothing to chart yet.
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip content={<ChartTooltip />} />
                    <Pie
                      data={slices}
                      dataKey="total"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="85%"
                      paddingAngle={1.5}
                      stroke="hsl(var(--card))"
                      strokeWidth={2}
                    >
                      {slices.map((s) => (
                        <Cell key={s.category} fill={s.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    Total
                  </span>
                  <span className="text-2xl font-bold font-mono text-foreground">
                    {formatCurrency(total)}
                  </span>
                </div>
              </>
            )}
          </div>

          {total > 0 && (
            <div className="sm:w-64 shrink-0 border-t sm:border-t-0 sm:border-l border-border px-5 py-4 sm:max-h-[440px] overflow-y-auto">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                Categories
              </p>
              <div className="flex flex-col gap-2.5">
                {slices.map((s) => (
                  <div
                    key={s.category}
                    className="flex items-center gap-2.5 text-sm"
                    data-testid={`legend-${s.category}`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-sm shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="truncate text-foreground font-medium">
                      {s.category}
                    </span>
                    <span className="ml-auto font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {s.percent.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">Total</span>
                <span className="font-mono text-foreground">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
