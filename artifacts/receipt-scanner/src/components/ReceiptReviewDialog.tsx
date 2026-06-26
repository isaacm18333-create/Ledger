import { useState, useEffect } from "react";
import { format } from "date-fns";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  type Receipt,
  type ScanResult,
} from "@workspace/api-client-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TAX_CATEGORIES } from "@/lib/categories";

export interface ReviewDraft {
  vendor: string;
  date: string;
  total: string;
  currency: string;
  taxCategory: string;
  notes: string;
  originalFilename: string;
}

interface Props {
  scan: ScanResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (draft: ReviewDraft) => void;
  isSaving: boolean;
}

function toDraft(scan: ScanResult): ReviewDraft {
  return {
    vendor: scan.vendor ?? "",
    date: scan.date ?? "",
    total: scan.total != null ? String(scan.total) : "",
    currency: scan.currency ?? "USD",
    taxCategory: scan.taxCategory ?? "Uncategorized",
    notes: scan.notes ?? "",
    originalFilename: scan.originalFilename,
  };
}

export function ReceiptReviewDialog({ scan, open, onOpenChange, onConfirm, isSaving }: Props) {
  const [draft, setDraft] = useState<ReviewDraft | null>(null);

  useEffect(() => {
    if (scan) setDraft(toDraft(scan));
  }, [scan]);

  if (!draft) return null;

  const duplicate: Receipt | null = scan?.possibleDuplicate ?? null;
  const set = <K extends keyof ReviewDraft>(key: K, value: ReviewDraft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const handleConfirm = () => {
    if (!draft.vendor.trim()) return;
    onConfirm(draft);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="review-dialog">
        <DialogHeader>
          <DialogTitle>Review &amp; Approve</DialogTitle>
          <DialogDescription>
            Double-check the details AI pulled from your receipt, then save it to your ledger.
          </DialogDescription>
        </DialogHeader>

        {duplicate && (
          <div className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
            <div className="text-foreground">
              <span className="font-medium">Possible duplicate.</span> You logged{" "}
              <span className="font-medium">{duplicate.vendor}</span> for{" "}
              <span className="font-mono">
                {duplicate.total != null ? `$${duplicate.total.toFixed(2)}` : "—"}
              </span>{" "}
              on {duplicate.date ? format(new Date(duplicate.date), "MMM d, yyyy") : "—"} within the
              last 24 hours.
            </div>
          </div>
        )}

        <div className="grid gap-4 py-1">
          <div className="grid gap-1.5">
            <Label htmlFor="review-vendor">Vendor</Label>
            <Input
              id="review-vendor"
              value={draft.vendor}
              onChange={(e) => set("vendor", e.target.value)}
              data-testid="input-review-vendor"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="review-date">Date</Label>
              <Input
                id="review-date"
                type="date"
                value={draft.date}
                onChange={(e) => set("date", e.target.value)}
                data-testid="input-review-date"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="review-total">Total</Label>
              <Input
                id="review-total"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={draft.total}
                onChange={(e) => set("total", e.target.value)}
                data-testid="input-review-total"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="review-category">Category</Label>
            <Select value={draft.taxCategory} onValueChange={(v) => set("taxCategory", v)}>
              <SelectTrigger id="review-category" data-testid="select-review-category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {TAX_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="review-notes">Notes</Label>
            <Textarea
              id="review-notes"
              rows={2}
              value={draft.notes}
              onChange={(e) => set("notes", e.target.value)}
              data-testid="input-review-notes"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-review-cancel">
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isSaving || !draft.vendor.trim()}
            className="bg-green-600 text-white hover:bg-green-700"
            data-testid="button-confirm-save"
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm &amp; Save to Ledger
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
