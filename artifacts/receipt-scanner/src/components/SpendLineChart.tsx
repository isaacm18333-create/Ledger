import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type MonthTotal = {
  month: string;
  total: number;
  count: number;
};

const LINE_COLOR = "#228B22";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);

const formatMonthLabel = (month: string) => {
  const [year, m] = month.split("-");
  const date = new Date(Number(year), Number(m) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};

type Point = {
  month: string;
  label: string;
  cumulative: number;
  monthly: number;
};

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Point }[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 shadow-md">
      <p className="text-xs font-semibold text-foreground">{p.label}</p>
      <p className="text-xs text-muted-foreground font-mono mt-1">
        Total to date: {formatCurrency(p.cumulative)}
      </p>
      <p className="text-xs text-muted-foreground font-mono">
        This month: {formatCurrency(p.monthly)}
      </p>
    </div>
  );
}

export function SpendLineChart({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: MonthTotal[];
}) {
  const points = useMemo<Point[]>(() => {
    const sorted = [...data].sort((a, b) => a.month.localeCompare(b.month));
    let running = 0;
    return sorted.map((d) => {
      running += d.total;
      return {
        month: d.month,
        label: formatMonthLabel(d.month),
        cumulative: running,
        monthly: d.total,
      };
    });
  }, [data]);

  const total = points.length > 0 ? points[points.length - 1].cumulative : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="text-lg">Spending Over Time</DialogTitle>
          <DialogDescription>
            {points.length > 0
              ? `${formatCurrency(total)} total across ${points.length} month${points.length === 1 ? "" : "s"}.`
              : "No spending data yet — scan some receipts to see your spending trend."}
          </DialogDescription>
        </DialogHeader>

        <div className="h-[300px] sm:h-[440px] w-full px-4 py-6 bg-card">
          {points.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Nothing to chart yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={points}
                margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(Number(v))}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  width={70}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="cumulative"
                  stroke={LINE_COLOR}
                  strokeWidth={3}
                  dot={{ r: 3, fill: LINE_COLOR, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: LINE_COLOR, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
