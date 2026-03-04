import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { PreviewRow } from "@/lib/import-utils";

interface Props {
  preview: PreviewRow[];
  importing: boolean;
  canImport: boolean;
  onConfirm: () => void;
}

export function PreviewTable({ preview, importing, canImport, onConfirm }: Props) {
  return (
    <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden animate-slide-up">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-semibold text-card-foreground">Vista previa ({preview.length} registros)</h3>
        <Button onClick={onConfirm} disabled={importing || !canImport}>
          {importing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Confirmar Importación
        </Button>
      </div>
      <div className="overflow-x-auto max-h-80">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {Object.keys(preview[0]).slice(0, 6).map(key => (
                <th key={key} className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase">{key}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.slice(0, 50).map((row, i) => (
              <tr key={i} className="border-b border-border last:border-0">
                {Object.values(row).slice(0, 6).map((val, j) => (
                  <td key={j} className="px-4 py-2 text-card-foreground truncate max-w-[200px]">{String(val ?? "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}