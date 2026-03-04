import { useState, useCallback } from "react";
import { Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { parseFileToRows, type PreviewRow } from "@/lib/import-utils";

interface Props {
  onFileParsed: (rows: PreviewRow[]) => void;
}

export function FileDropZone({ onFileParsed }: Props) {
  const { toast } = useToast();
  const [dragActive, setDragActive] = useState(false);

  async function handleFile(file: File) {
    try {
      const rows = await parseFileToRows(file);
      onFileParsed(rows);
    } catch (err: any) {
      toast({ variant: "destructive", title: err.message });
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer
        ${dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
      onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => document.getElementById("file-input")?.click()}
    >
      <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
      <p className="text-sm font-medium text-card-foreground">Arrastra tu archivo aquí o haz clic para seleccionar</p>
      <p className="text-xs text-muted-foreground mt-1">Soporta CSV, XLS, XLSX</p>
      <input
        id="file-input"
        type="file"
        className="hidden"
        accept=".csv,.xlsx,.xls"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
    </div>
  );
}