import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type VendorTotal = {
  vendor: string;
  total: number;
  count: number;
};

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    val,
  );

const rankColor = (rank: number) => {
  if (rank === 1) return "bg-amber-400 text-amber-950";
  if (rank === 2) return "bg-slate-300 text-slate-800";
  if (rank === 3) return "bg-orange-400 text-orange-950";
  return "bg-muted text-muted-foreground";
};

export function TopVendorsRanking({
  open,
  onOpenChange,
  data,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: VendorTotal[];
}) {
  const ranked = useMemo(
    () => [...data].sort((a, b) => b.total - a.total),
    [data],
  );

  const maxTotal = ranked.length > 0 ? ranked[0].total : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="text-lg">Top Vendors</DialogTitle>
          <DialogDescription>
            {ranked.length > 0
              ? `Ranked by total spend, highest first.`
              : "No vendor data yet — scan some receipts to see your ranking."}
          </DialogDescription>
        </DialogHeader>

        <div className="px-4 py-4 max-h-[460px] overflow-y-auto">
          {ranked.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">
              Nothing to rank yet.
            </div>
          ) : (
            <ol className="flex flex-col gap-2">
              {ranked.map((v, i) => {
                const rank = i + 1;
                const pct = maxTotal > 0 ? (v.total / maxTotal) * 100 : 0;
                return (
                  <li
                    key={v.vendor}
                    className="relative flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 overflow-hidden"
                    data-testid={`vendor-rank-${rank}`}
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-primary/5"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${rankColor(rank)}`}
                    >
                      {rank}
                    </span>
                    <span className="relative z-10 truncate font-medium text-foreground">
                      {v.vendor || "Unknown"}
                    </span>
                    <div className="relative z-10 ml-auto text-right">
                      <div className="font-mono text-sm font-semibold text-foreground">
                        {formatCurrency(v.total)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {v.count} receipt{v.count === 1 ? "" : "s"}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
