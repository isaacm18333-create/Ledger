import { useGetScanUsage } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";

export function UsageIndicator() {
  const { data } = useGetScanUsage();

  const used = data?.used ?? 0;
  const limit = data?.limit ?? 10;
  const capped = Math.min(used, limit);
  const percent = limit > 0 ? (capped / limit) * 100 : 0;

  return (
    <div className="mt-3 space-y-1.5" data-testid="usage-indicator">
      <Progress value={percent} className="h-1.5" />
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Free Account:</span>{" "}
        {capped} / {limit} monthly scans used.{" "}
        <span className="font-medium text-primary">Upgrade to Pro</span> for unlimited scans.
      </p>
    </div>
  );
}
