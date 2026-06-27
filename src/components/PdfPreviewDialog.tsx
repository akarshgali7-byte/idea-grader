import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { generateAnalysisPdf } from "@/lib/generatePdf";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  analysis: any;
  idea: string;
}

export const PdfPreviewDialog = ({ open, onOpenChange, analysis, idea }: Props) => {
  const [url, setUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState("report.pdf");

  useEffect(() => {
    if (!open || !analysis) return;
    const { blob, filename } = generateAnalysisPdf(analysis, idea);
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    setFilename(filename);
    return () => URL.revokeObjectURL(objectUrl);
  }, [open, analysis, idea]);

  const handleDownload = () => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle>Preview report</DialogTitle>
        </DialogHeader>
        <div className="flex-1 bg-muted overflow-hidden">
          {url ? (
            <iframe src={`${url}#toolbar=0`} title="PDF preview" className="w-full h-full bg-white" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              Generating preview…
            </div>
          )}
        </div>
        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={handleDownload} disabled={!url} className="gap-2">
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
