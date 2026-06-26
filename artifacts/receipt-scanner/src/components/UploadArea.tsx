import { useCallback, useState } from "react";
import { format } from "date-fns";
import { UploadCloud, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  getListReceiptsQueryKey,
  getGetReceiptsSummaryQueryKey,
  useDeleteReceipt,
  type Receipt,
  type ScanResult
} from "@workspace/api-client-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function UploadArea() {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [scanned, setScanned] = useState<Receipt | null>(null);
  const [duplicate, setDuplicate] = useState<Receipt | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteReceipt = useDeleteReceipt();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListReceiptsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetReceiptsSummaryQueryKey() });
  };

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/receipts/scan", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Failed to scan receipt");
      }

      const result: ScanResult = await res.json();

      toast({
        title: "Receipt Scanned",
        description: "Successfully processed and saved.",
      });

      invalidate();

      if (result.possibleDuplicate) {
        setScanned(result);
        setDuplicate(result.possibleDuplicate);
      }
    } catch (err) {
      toast({
        title: "Scan Failed",
        description: "There was an error reading the receipt. Please try another.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const closeDialog = () => {
    setScanned(null);
    setDuplicate(null);
  };

  const confirmDuplicate = () => {
    if (!scanned) return;
    deleteReceipt.mutate({ id: scanned.id }, {
      onSuccess: () => {
        invalidate();
        toast({ title: "Duplicate removed", description: "The duplicate receipt was deleted." });
      },
      onError: () => {
        toast({ title: "Failed to remove duplicate", variant: "destructive" });
      },
      onSettled: closeDialog,
    });
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  };

  const fmtAmount = (r: Receipt) => (r.total != null ? `$${r.total.toFixed(2)}` : "—");
  const fmtDate = (r: Receipt) => (r.date ? format(new Date(r.date), "MMM d, yyyy") : "—");

  return (
    <>
      <div
        data-testid="upload-area"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center w-full h-48 rounded-md border-2 border-dashed transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/50",
          isUploading && "pointer-events-none opacity-80"
        )}
      >
        <input
          type="file"
          accept="image/*,application/pdf"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={onFileSelect}
          disabled={isUploading}
          data-testid="input-file"
        />
        <div className="flex flex-col items-center text-center px-4">
          {isUploading ? (
            <>
              <Loader2 className="h-8 w-8 text-primary animate-spin mb-3" />
              <p className="text-sm font-medium text-foreground">Processing receipt...</p>
              <p className="text-xs text-muted-foreground mt-1 font-mono">Extracting vendor, date, and total</p>
            </>
          ) : (
            <>
              <UploadCloud className="h-8 w-8 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground">
                Click or drag receipt to scan
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Supports JPEG, PNG, PDF
              </p>
            </>
          )}
        </div>
      </div>

      <AlertDialog open={!!duplicate} onOpenChange={(open) => !open && closeDialog()}>
        <AlertDialogContent data-testid="duplicate-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Is this a duplicate?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  This receipt looks like one you already logged in the last 24 hours.
                  Same vendor, amount, and date.
                </p>
                {duplicate && (
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-foreground">
                    <div className="font-medium">{duplicate.vendor}</div>
                    <div className="font-mono">{fmtAmount(duplicate)}</div>
                    <div className="text-muted-foreground">{fmtDate(duplicate)}</div>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={closeDialog} data-testid="button-keep-both">
              No, keep both
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDuplicate}
              disabled={deleteReceipt.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-delete-duplicate"
            >
              Yes, remove duplicate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
