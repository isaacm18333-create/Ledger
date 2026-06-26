import { useState } from "react";
import { Sparkles, Infinity as InfinityIcon } from "lucide-react";
import { useGetScanUsage } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { UpgradeDialog } from "./UpgradeDialog";

export function UsageIndicator() {
  const { data } = useGetScanUsage();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const used = data?.used ?? 0;
  const limit = data?.limit ?? 10;
  const subscribed = data?.subscribed ?? false;
  const capped = Math.min(used, limit);
  const percent = limit > 0 ? (capped / limit) * 100 : 0;

  if (subscribed) {
    return (
      <div
        className="mt-3 flex items-center gap-2 text-xs"
        data-testid="usage-indicator"
      >
        <InfinityIcon className="h-4 w-4 text-primary" />
        <span className="font-medium text-foreground">Ledger Unlimited</span>
        <span className="text-muted-foreground">— unlimited scans</span>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-1.5" data-testid="usage-indicator">
      <Progress value={percent} className="h-1.5" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Free Account:</span>{" "}
          {capped} / {limit} monthly scans used.
        </p>
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs text-primary"
          onClick={() => setUpgradeOpen(true)}
          data-testid="button-upgrade"
        >
          <Sparkles className="mr-1 h-3 w-3" />
          Upgrade to Pro
        </Button>
      </div>

      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        reason="manual"
      />
    </div>
  );
}
