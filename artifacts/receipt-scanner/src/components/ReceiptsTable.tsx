import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Edit2, Trash2, Check, X, Search } from "lucide-react";
import { 
  useListReceipts, 
  useUpdateReceipt, 
  useDeleteReceipt,
  getListReceiptsQueryKey,
  getGetReceiptsSummaryQueryKey,
  type Receipt
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { TAX_CATEGORIES } from "@/lib/categories";

const DATE_RANGES = [
  { value: "all", label: "All time" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "year", label: "This year" },
  { value: "lastyear", label: "Last year" },
] as const;

type DateRange = (typeof DATE_RANGES)[number]["value"];

function matchesDateRange(receipt: Receipt, range: DateRange): boolean {
  if (range === "all") return true;
  if (!receipt.date) return false;
  const d = new Date(receipt.date);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  if (range === "year") return d.getFullYear() === now.getFullYear();
  if (range === "lastyear") return d.getFullYear() === now.getFullYear() - 1;
  const days = range === "30d" ? 30 : 90;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return d >= cutoff;
}

function useReceiptRow(receipt: Receipt) {
  const [isEditing, setIsEditing] = useState(false);
  const [vendor, setVendor] = useState(receipt.vendor);
  const [date, setDate] = useState(receipt.date ? format(new Date(receipt.date), "yyyy-MM-dd") : "");
  const [total, setTotal] = useState(receipt.total?.toString() || "");
  const [taxCategory, setTaxCategory] = useState(receipt.taxCategory);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateReceipt = useUpdateReceipt();
  const deleteReceipt = useDeleteReceipt();

  const handleSave = () => {
    updateReceipt.mutate({
      id: receipt.id,
      data: {
        vendor,
        date: date ? new Date(date).toISOString() : undefined,
        total: parseFloat(total) || undefined,
        taxCategory
      }
    }, {
      onSuccess: () => {
        setIsEditing(false);
        queryClient.invalidateQueries({ queryKey: getListReceiptsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetReceiptsSummaryQueryKey() });
        toast({ title: "Receipt updated" });
      },
      onError: () => {
        toast({ title: "Failed to update", variant: "destructive" });
      }
    });
  };

  const handleDelete = () => {
    if (!confirm("Are you sure you want to delete this receipt?")) return;
    deleteReceipt.mutate({ id: receipt.id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListReceiptsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetReceiptsSummaryQueryKey() });
        toast({ title: "Receipt deleted" });
      }
    });
  };

  const cancelEdit = () => {
    setVendor(receipt.vendor);
    setDate(receipt.date ? format(new Date(receipt.date), "yyyy-MM-dd") : "");
    setTotal(receipt.total?.toString() || "");
    setTaxCategory(receipt.taxCategory);
    setIsEditing(false);
  };

  return {
    isEditing, setIsEditing,
    vendor, setVendor,
    date, setDate,
    total, setTotal,
    taxCategory, setTaxCategory,
    handleSave, handleDelete, cancelEdit,
    updateReceipt, deleteReceipt,
  };
}

function ReceiptRow({ receipt }: { receipt: Receipt }) {
  const r = useReceiptRow(receipt);

  if (r.isEditing) {
    return (
      <TableRow data-testid={`row-receipt-${receipt.id}`}>
        <TableCell>
          <Input value={r.vendor} onChange={e => r.setVendor(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell>
          <Input type="date" value={r.date} onChange={e => r.setDate(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell>
          <Input type="number" step="0.01" value={r.total} onChange={e => r.setTotal(e.target.value)} className="h-8 rounded-sm text-sm font-mono" />
        </TableCell>
        <TableCell>
          <Input value={r.taxCategory} onChange={e => r.setTaxCategory(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell className="text-right">
          <div className="flex justify-end gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600 hover:text-green-700" onClick={r.handleSave} disabled={r.updateReceipt.isPending}>
              <Check className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={r.cancelEdit}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow className="group" data-testid={`row-receipt-${receipt.id}`}>
      <TableCell className="font-medium">{receipt.vendor}</TableCell>
      <TableCell className="text-muted-foreground">
        {receipt.date ? format(new Date(receipt.date), "MMM d, yyyy") : "—"}
      </TableCell>
      <TableCell className="font-mono">
        {receipt.total ? `$${receipt.total.toFixed(2)}` : "—"}
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
          {receipt.taxCategory}
        </span>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => r.setIsEditing(true)}>
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={r.handleDelete} disabled={r.deleteReceipt.isPending}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const r = useReceiptRow(receipt);

  if (r.isEditing) {
    return (
      <div className="rounded-md border border-border bg-card p-4 space-y-3" data-testid={`card-receipt-${receipt.id}`}>
        <div className="space-y-1">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Vendor</label>
          <Input value={r.vendor} onChange={e => r.setVendor(e.target.value)} className="h-9 rounded-sm text-sm" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Date</label>
          <Input type="date" value={r.date} onChange={e => r.setDate(e.target.value)} className="h-9 rounded-sm text-sm" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total</label>
          <Input type="number" step="0.01" value={r.total} onChange={e => r.setTotal(e.target.value)} className="h-9 rounded-sm text-sm font-mono" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Category</label>
          <Input value={r.taxCategory} onChange={e => r.setTaxCategory(e.target.value)} className="h-9 rounded-sm text-sm" />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={r.cancelEdit}>
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
          <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={r.handleSave} disabled={r.updateReceipt.isPending}>
            <Check className="h-4 w-4 mr-1" /> Save
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-card p-4" data-testid={`card-receipt-${receipt.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-foreground truncate">{receipt.vendor}</p>
          <p className="text-sm text-muted-foreground">
            {receipt.date ? format(new Date(receipt.date), "MMM d, yyyy") : "—"}
          </p>
        </div>
        <p className="font-mono font-semibold text-foreground whitespace-nowrap">
          {receipt.total ? `$${receipt.total.toFixed(2)}` : "—"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 mt-3">
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
          {receipt.taxCategory}
        </span>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => r.setIsEditing(true)}>
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={r.handleDelete} disabled={r.deleteReceipt.isPending}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function FilterBar({
  search,
  setSearch,
  category,
  setCategory,
  dateRange,
  setDateRange,
}: {
  search: string;
  setSearch: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  dateRange: DateRange;
  setDateRange: (v: DateRange) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-2 mb-4">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by vendor..."
          className="pl-9 h-9 text-sm"
          data-testid="input-search-vendor"
        />
      </div>
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger className="h-9 sm:w-44 text-sm" data-testid="select-filter-category">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {TAX_CATEGORIES.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
        <SelectTrigger className="h-9 sm:w-40 text-sm" data-testid="select-filter-date">
          <SelectValue placeholder="Date range" />
        </SelectTrigger>
        <SelectContent>
          {DATE_RANGES.map((r) => (
            <SelectItem key={r.value} value={r.value}>
              {r.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ReceiptsTable() {
  const { data: receipts, isLoading } = useListReceipts();
  const isMobile = useIsMobile();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange>("all");

  const filtered = useMemo(() => {
    if (!receipts) return [];
    const q = search.trim().toLowerCase();
    return receipts.filter((r) => {
      if (q && !r.vendor.toLowerCase().includes(q)) return false;
      if (category !== "all" && r.taxCategory !== category) return false;
      if (!matchesDateRange(r, dateRange)) return false;
      return true;
    });
  }, [receipts, search, category, dateRange]);

  if (isLoading) {
    return (
      <div className="rounded-md border border-border p-8 text-center text-muted-foreground">
        Loading receipts...
      </div>
    );
  }

  if (!receipts || receipts.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-12 text-center">
        <p className="text-sm font-medium text-foreground mb-1">No receipts yet</p>
        <p className="text-sm text-muted-foreground">Upload your first receipt above to get started.</p>
      </div>
    );
  }

  const filterBar = (
    <FilterBar
      search={search}
      setSearch={setSearch}
      category={category}
      setCategory={setCategory}
      dateRange={dateRange}
      setDateRange={setDateRange}
    />
  );

  const noMatches = (
    <div className="rounded-md border border-dashed border-border p-12 text-center">
      <p className="text-sm font-medium text-foreground mb-1">No matching receipts</p>
      <p className="text-sm text-muted-foreground">Try adjusting your search or filters.</p>
    </div>
  );

  if (isMobile) {
    return (
      <div>
        {filterBar}
        {filtered.length === 0 ? (
          noMatches
        ) : (
          <div className="space-y-3">
            {filtered.map((receipt) => (
              <ReceiptCard key={receipt.id} receipt={receipt} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {filterBar}
      {filtered.length === 0 ? (
        noMatches
      ) : (
        <div className="rounded-md border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[30%]">Vendor</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((receipt) => (
                <ReceiptRow key={receipt.id} receipt={receipt} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
