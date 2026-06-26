import { useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import { Edit2, Trash2, Check, X, Download } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";

function ReceiptRow({ receipt }: { receipt: Receipt }) {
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

  if (isEditing) {
    return (
      <TableRow data-testid={`row-receipt-${receipt.id}`}>
        <TableCell>
          <Input value={vendor} onChange={e => setVendor(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell>
          <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell>
          <Input type="number" step="0.01" value={total} onChange={e => setTotal(e.target.value)} className="h-8 rounded-sm text-sm font-mono" />
        </TableCell>
        <TableCell>
          <Input value={taxCategory} onChange={e => setTaxCategory(e.target.value)} className="h-8 rounded-sm text-sm" />
        </TableCell>
        <TableCell className="text-right">
          <div className="flex justify-end gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600 hover:text-green-700" onClick={handleSave} disabled={updateReceipt.isPending}>
              <Check className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" onClick={cancelEdit}>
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
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => setIsEditing(true)}>
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleDelete} disabled={deleteReceipt.isPending}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export function ReceiptsTable() {
  const { data: receipts, isLoading } = useListReceipts();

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

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden">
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
          {receipts.map((receipt) => (
            <ReceiptRow key={receipt.id} receipt={receipt} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
