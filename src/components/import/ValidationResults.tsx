import { CheckCircle, XCircle } from "lucide-react";
import type { ValidationResult } from "@/lib/import-utils";

interface Props {
  validation: ValidationResult;
}

export function ValidationResults({ validation }: Props) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-4 animate-slide-up">
      <h3 className="text-sm font-semibold text-card-foreground">Resultado de Validación</h3>
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2 text-sm">
          <CheckCircle className="w-4 h-4 text-primary" />
          <span className="text-card-foreground">{validation.valid.length} válidos</span>
        </div>
        {validation.errors.length > 0 && (
          <div className="flex items-center gap-2 text-sm">
            <XCircle className="w-4 h-4 text-destructive" />
            <span className="text-card-foreground">{validation.errors.length} errores</span>
          </div>
        )}
        {validation.duplicates > 0 && (
          <div className="text-sm text-warning">{validation.duplicates} duplicados eliminados</div>
        )}
      </div>
      {validation.errors.length > 0 && (
        <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3 max-h-32 overflow-y-auto">
          {validation.errors.map((e, i) => (
            <p key={i} className="text-xs text-destructive">{e}</p>
          ))}
        </div>
      )}
    </div>
  );
}