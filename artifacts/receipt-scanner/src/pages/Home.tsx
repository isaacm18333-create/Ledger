import { useEffect } from "react";
import { Download, LogOut } from "lucide-react";
import { useClerk, useUser } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetScanUsageQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { UploadArea } from "@/components/UploadArea";
import { UsageIndicator } from "@/components/UsageIndicator";
import { ReceiptsSummary } from "@/components/ReceiptsSummary";
import { ReceiptsTable } from "@/components/ReceiptsTable";
import { useToast } from "@/hooks/use-toast";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Home() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Surface the result of a Stripe Checkout redirect (?checkout=success|cancel).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get("checkout");
    if (!checkout) return;

    if (checkout === "success") {
      toast({
        title: "Welcome to Ledger Unlimited!",
        description: "Your subscription is active — scan as much as you like.",
      });
      // Subscription status is updated via webhook; refresh the meter shortly.
      queryClient.invalidateQueries({ queryKey: getGetScanUsageQueryKey() });
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: getGetScanUsageQueryKey() });
      }, 2000);
    } else if (checkout === "cancel") {
      toast({
        title: "Checkout canceled",
        description: "No charge was made. You can upgrade anytime.",
      });
    }

    params.delete("checkout");
    const newUrl =
      window.location.pathname +
      (params.toString() ? `?${params}` : "") +
      window.location.hash;
    window.history.replaceState({}, "", newUrl);
  }, [toast, queryClient]);

  const handleDownloadCSV = () => {
    window.location.href = "/api/receipts/export";
  };

  const displayName =
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress ||
    "your account";

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-5xl">
          <img src={`${basePath}/logo.png`} alt="Ledger" className="h-8 w-auto" />

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-muted-foreground" data-testid="text-user">
              {displayName}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadCSV}
              className="text-xs font-medium"
              data-testid="button-download-csv"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ redirectUrl: basePath || "/" })}
              className="text-xs font-medium"
              data-testid="button-sign-out"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl space-y-8">
        <section>
          <ReceiptsSummary />
        </section>

        <section className="grid gap-8 md:grid-cols-[1fr_2fr] items-start">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Scan Receipt</h2>
            <UploadArea />
            <UsageIndicator />
          </div>
          
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Recent Transactions</h2>
            <ReceiptsTable />
          </div>
        </section>
      </main>
    </div>
  );
}
