import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, File as FileIcon, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUploadFile } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { AiAnalysis } from "@workspace/api-client-react/src/generated/api.schemas";

export function FileUpload({ 
  onUploadSuccess,
  isPremium 
}: { 
  onUploadSuccess: (analysis: AiAnalysis) => void;
  isPremium: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const { mutateAsync: uploadFile, isPending } = useUploadFile();
  const { toast } = useToast();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!isPremium) return;
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, [isPremium]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png']
    },
    maxSize: 5 * 1024 * 1024, // 5MB
    multiple: false,
    disabled: !isPremium || isPending
  });

  const handleUpload = async () => {
    if (!file) return;
    try {
      const res = await uploadFile({ data: { file } });
      if (res.success && res.data?.analysis) {
        toast({ title: "Analysis complete!" });
        onUploadSuccess(res.data.analysis);
        setFile(null);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err: any) {
      toast({ 
        title: "Upload failed", 
        description: err.message || "Failed to process document", 
        variant: "destructive" 
      });
    }
  };

  return (
    <div className="w-full space-y-4">
      {!file ? (
        <div 
          {...getRootProps()} 
          className={cn(
            "border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200",
            isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-card",
            (!isPremium || isPending) && "opacity-50 cursor-not-allowed"
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
              <Upload className="w-6 h-6" />
            </div>
            <div className="text-sm">
              <p className="font-semibold text-foreground">Click to upload or drag and drop</p>
              <p className="text-muted-foreground mt-1">PDF, PNG, JPG (Max 5MB)</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-card">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="p-2 bg-primary/20 text-primary rounded-lg">
              <FileIcon className="w-5 h-5" />
            </div>
            <div className="truncate">
              <p className="text-sm font-medium text-foreground truncate max-w-[200px]">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 w-8 p-0 rounded-full"
              onClick={() => setFile(null)}
              disabled={isPending}
            >
              <X className="w-4 h-4" />
            </Button>
            <Button 
              size="sm" 
              onClick={handleUpload} 
              disabled={isPending}
              className="gap-2"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isPending ? "Analyzing..." : "Analyze"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
