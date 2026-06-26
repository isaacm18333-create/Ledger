import { useCallback, useState } from "react";
import { UploadCloud, FileText, Loader2, AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  getListReceiptsQueryKey,
  getGetReceiptsSummaryQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function UploadArea() {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

      toast({
        title: "Receipt Scanned",
        description: "Successfully processed and saved.",
      });

      queryClient.invalidateQueries({ queryKey: getListReceiptsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetReceiptsSummaryQueryKey() });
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

  return (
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
  );
}
