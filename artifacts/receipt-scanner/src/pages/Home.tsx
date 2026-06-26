import { Download, LogOut } from "lucide-react";
import { useClerk, useUser } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { UploadArea } from "@/components/UploadArea";
import { UsageIndicator } from "@/components/UsageIndicator";
import { ReceiptsSummary } from "@/components/ReceiptsSummary";
import { ReceiptsTable } from "@/components/ReceiptsTable";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Home() {
  const { user } = useUser();
  const { signOut } = useClerk();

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
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="Ledger" className="h-7 w-7" />
            <h1 className="text-xl font-semibold tracking-tight">Ledger</h1>
          </div>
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
