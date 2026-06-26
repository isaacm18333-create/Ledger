import { useGetReceiptsSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, DollarSign, PieChart, TrendingUp } from "lucide-react";

export function ReceiptsSummary() {
  const { data: summary, isLoading } = useGetReceiptsSummary();

  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <div className="h-4 w-20 bg-muted rounded"></div>
              <div className="h-4 w-4 bg-muted rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 w-24 bg-muted rounded mb-1"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val);

  const topCategory = summary.byCategory.length > 0 
    ? summary.byCategory.reduce((prev, current) => (prev.total > current.total) ? prev : current)
    : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8" data-testid="receipts-summary">
      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Spend</CardTitle>
          <DollarSign className="h-4 w-4" style={{ color: '#228B22' }} />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground" data-testid="text-total-spend">
            {formatCurrency(summary.totalSpend)}
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Receipts</CardTitle>
          <FileText className="h-4 w-4" style={{ color: '#001F5B' }} />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground" data-testid="text-receipt-count">
            {summary.receiptCount}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top Category</CardTitle>
          <PieChart className="h-4 w-4" style={{ color: '#8B0000' }} />
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold text-foreground truncate" data-testid="text-top-category">
            {topCategory ? topCategory.category : "N/A"}
          </div>
          {topCategory && (
            <p className="text-xs text-muted-foreground font-mono mt-1">
              {formatCurrency(topCategory.total)}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top Vendor</CardTitle>
          <TrendingUp className="h-4 w-4" style={{ color: '#4B0082' }} />
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold text-foreground truncate" data-testid="text-top-vendor">
            {summary.topVendors[0]?.vendor || "N/A"}
          </div>
          {summary.topVendors[0] && (
            <p className="text-xs text-muted-foreground font-mono mt-1">
              {formatCurrency(summary.topVendors[0].total)}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
