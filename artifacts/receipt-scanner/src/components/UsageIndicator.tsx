import { useMemo } from "react";
import { useListReceipts } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";

const FREE_MONTHLY_LIMIT = 10;

export function UsageIndicator() {
  const { data: receipts } = useListReceipts();

  const used = useMemo(() => {
    if (!receipts) return 0;
    const now = new Date();
    return receipts.filter((r) => {
      const d = new Date(r.createdAt);
      return (
        !isNaN(d.getTime()) &&
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth()
      );
    }).length;
  }, [receipts]);

  const capped = Math.min(used, FREE_MONTHLY_LIMIT);
  const percent = (capped / FREE_MONTHLY_LIMIT) * 100;

  return (
    <div className="mt-3 space-y-1.5" data-testid="usage-indicator">
      <Progress value={percent} className="h-1.5" />
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Free Account:</span>{" "}
        {capped} / {FREE_MONTHLY_LIMIT} monthly scans used.{" "}
        <span className="font-medium text-primary">Upgrade to Pro</span> for unlimited scans.
      </p>
    </div>
  );
}
