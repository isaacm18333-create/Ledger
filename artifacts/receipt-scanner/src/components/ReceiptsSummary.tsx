import { useState } from "react";
import { useGetReceiptsSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, DollarSign, PieChart, TrendingUp, Maximize2, LineChart, BarChart3 } from "lucide-react";
import { CategoryDonutChart } from "@/components/CategoryDonutChart";
import { SpendLineChart } from "@/components/SpendLineChart";
import { ReceiptsDailyChart } from "@/components/ReceiptsDailyChart";
import { TopVendorsRanking } from "@/components/TopVendorsRanking";

export function ReceiptsSummary() {
  const { data: summary, isLoading } = useGetReceiptsSummary();
  const [pieOpen, setPieOpen] = useState(false);
  const [lineOpen, setLineOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [vendorsOpen, setVendorsOpen] = useState(false);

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
    <>
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8" data-testid="receipts-summary">
      <Card
        role="button"
        tabIndex={0}
        onClick={() => setLineOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLineOpen(true);
          }
        }}
        className="group shadow-sm border-border bg-card cursor-pointer transition-all hover:shadow-md hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        data-testid="card-total-spend"
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Spend</CardTitle>
          <DollarSign className="h-4 w-4" style={{ color: '#228B22' }} />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground" data-testid="text-total-spend">
            {formatCurrency(summary.totalSpend)}
          </div>
          <div className="flex items-center justify-end mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
              <LineChart className="h-3 w-3" />
              View trend
            </span>
          </div>
        </CardContent>
      </Card>
      
      <Card
        role="button"
        tabIndex={0}
        onClick={() => setDailyOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDailyOpen(true);
          }
        }}
        className="group shadow-sm border-border bg-card cursor-pointer transition-all hover:shadow-md hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        data-testid="card-receipt-count"
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Receipts</CardTitle>
          <FileText className="h-4 w-4" style={{ color: '#001F5B' }} />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold font-mono tracking-tight text-foreground" data-testid="text-receipt-count">
            {summary.receiptCount}
          </div>
          <div className="flex items-center justify-end mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
              <BarChart3 className="h-3 w-3" />
              View daily
            </span>
          </div>
        </CardContent>
      </Card>

      <Card
        role="button"
        tabIndex={0}
        onClick={() => setPieOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPieOpen(true);
          }
        }}
        className="group shadow-sm border-border bg-card cursor-pointer transition-all hover:shadow-md hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        data-testid="card-top-category"
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top Category</CardTitle>
          <PieChart className="h-4 w-4" style={{ color: '#8B0000' }} />
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold text-foreground truncate" data-testid="text-top-category">
            {topCategory ? topCategory.category : "N/A"}
          </div>
          <div className="flex items-center justify-between mt-1">
            {topCategory ? (
              <p className="text-xs text-muted-foreground font-mono">
                {formatCurrency(topCategory.total)}
              </p>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="h-3 w-3" />
              View chart
            </span>
          </div>
        </CardContent>
      </Card>

      <Card
        role="button"
        tabIndex={0}
        onClick={() => setVendorsOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setVendorsOpen(true);
          }
        }}
        className="group shadow-sm border-border bg-card cursor-pointer transition-all hover:shadow-md hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        data-testid="card-top-vendor"
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Top Vendor</CardTitle>
          <TrendingUp className="h-4 w-4" style={{ color: '#4B0082' }} />
        </CardHeader>
        <CardContent>
          <div className="text-xl font-semibold text-foreground truncate" data-testid="text-top-vendor">
            {summary.topVendors[0]?.vendor || "N/A"}
          </div>
          <div className="flex items-center justify-between mt-1">
            {summary.topVendors[0] ? (
              <p className="text-xs text-muted-foreground font-mono">
                {formatCurrency(summary.topVendors[0].total)}
              </p>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
              <TrendingUp className="h-3 w-3" />
              View ranking
            </span>
          </div>
        </CardContent>
      </Card>
    </div>

      <CategoryDonutChart
        open={pieOpen}
        onOpenChange={setPieOpen}
        data={summary.byCategory}
      />

      <SpendLineChart
        open={lineOpen}
        onOpenChange={setLineOpen}
        data={summary.byMonth}
      />

      <ReceiptsDailyChart
        open={dailyOpen}
        onOpenChange={setDailyOpen}
        data={summary.byDay}
      />

      <TopVendorsRanking
        open={vendorsOpen}
        onOpenChange={setVendorsOpen}
        data={summary.topVendors}
      />
    </>
  );
}
