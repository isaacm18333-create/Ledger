import { Check, Loader2, Sparkles } from "lucide-react";
import { useCreateCheckoutSession } from "@workspace/api-client-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const PERKS = [
  "Unlimited receipt & invoice scans",
  "AI extraction of vendor, date, total & tax category",
  "One-click CSV export for tax season",
  "Cancel anytime",
];

export function UpgradeDialog({
  open,
  onOpenChange,
  reason,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason?: "limit" | "manual";
}) {
  const { toast } = useToast();
  const checkout = useCreateCheckoutSession();

  const handleUpgrade = () => {
    checkout.mutate(
      undefined,
      {
        onSuccess: (session) => {
          if (session.url) {
            window.location.href = session.url;
          } else {
            toast({
              title: "Could not start checkout",
              description: "Please try again in a moment.",
              variant: "destructive",
            });
          }
        },
        onError: () => {
          toast({
            title: "Could not start checkout",
            description: "The subscription plan may not be available yet.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="upgrade-dialog">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle>
            {reason === "limit"
              ? "You've used all your free scans"
              : "Upgrade to Ledger Unlimited"}
          </DialogTitle>
          <DialogDescription>
            {reason === "limit"
              ? "You've hit your 10 free scans for this month. Upgrade for unlimited scanning."
              : "Scan as many receipts as you need, every month."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold">$10</span>
            <span className="text-sm text-muted-foreground">/ month</span>
          </div>
          <ul className="mt-4 space-y-2">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            data-testid="button-upgrade-cancel"
          >
            Maybe later
          </Button>
          <Button
            onClick={handleUpgrade}
            disabled={checkout.isPending}
            data-testid="button-upgrade-checkout"
          >
            {checkout.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Upgrade — $10/mo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
