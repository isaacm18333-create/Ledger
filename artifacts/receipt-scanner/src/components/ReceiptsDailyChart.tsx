import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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

type DayCount = {
  day: string;
  count: number;
};

const BAR_COLOR = "#2563EB";

const formatDayLabel = (day: string) => {
  const [year, m, d] = day.split("-");
  const date = new Date(Number(year), Number(m) - 1, Number(d));
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const formatFullDate = (day: string) => {
  const [year, m, d] = day.split("-");
  const date = new Date(Number(year), Number(m) - 1, Number(d));
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

type Point = {
  day: string;
  label: string;
  fullLabel: string;
  count: number;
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
      <p className="text-xs font-semibold text-foreground">{p.fullLabel}</p>
      <p className="text-xs text-muted-foreground font-mono mt-1">
        {p.count} receipt{p.count === 1 ? "" : "s"} scanned
      </p>
    </div>
  );
}

export function ReceiptsDailyChart({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: DayCount[];
}) {
  const points = useMemo<Point[]>(() => {
    return [...data]
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((d) => ({
        day: d.day,
        label: formatDayLabel(d.day),
        fullLabel: formatFullDate(d.day),
        count: d.count,
      }));
  }, [data]);

  const totalScans = points.reduce((s, p) => s + p.count, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="text-lg">Receipts Scanned per Day</DialogTitle>
          <DialogDescription>
            {points.length > 0
              ? `${totalScans} receipt${totalScans === 1 ? "" : "s"} across ${points.length} day${points.length === 1 ? "" : "s"} (all time).`
              : "No receipts yet — scan some to see your daily activity."}
          </DialogDescription>
        </DialogHeader>

        <div className="h-[300px] sm:h-[440px] w-full px-4 py-6 bg-card">
          {points.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Nothing to chart yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={points}
                margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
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
                  interval="preserveStartEnd"
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
                />
                <Bar
                  dataKey="count"
                  fill={BAR_COLOR}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
