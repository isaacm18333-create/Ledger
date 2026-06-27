import { useState } from "react";
import { Sparkles, Crown, Loader2, Settings } from "lucide-react";
import {
  useGetScanUsage,
  useCreatePortalSession,
} from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { UpgradeDialog } from "./UpgradeDialog";

export function UsageIndicator() {
  const { data } = useGetScanUsage();
  const { toast } = useToast();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const portal = useCreatePortalSession();

  const used = data?.used ?? 0;
  const limit = data?.limit ?? 10;
  const subscribed = data?.subscribed ?? false;
  const capped = Math.min(used, limit);
  const percent = limit > 0 ? (capped / limit) * 100 : 0;

  const handleManage = () => {
    portal.mutate(undefined, {
      onSuccess: (session) => {
        if (session.url) {
          window.location.href = session.url;
        } else {
          toast({
            title: "Could not open subscription settings",
            description: "Please try again in a moment.",
            variant: "destructive",
          });
        }
      },
      onError: () => {
        toast({
          title: "Could not open subscription settings",
          description: "Please try again in a moment.",
          variant: "destructive",
        });
      },
    });
  };

  if (subscribed) {
    return (
      <div
        className="mt-3 flex items-center justify-between gap-2"
        data-testid="usage-indicator"
      >
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Crown className="h-3.5 w-3.5 text-primary" />
          <span className="font-medium text-foreground">Pro Account</span>
          <span>— unlimited scans</span>
        </p>
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs text-primary"
          onClick={handleManage}
          disabled={portal.isPending}
          data-testid="button-manage-subscription"
        >
          {portal.isPending ? (
            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
          ) : (
            <Settings className="mr-1 h-3 w-3" />
          )}
          Manage Subscription
        </Button>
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
