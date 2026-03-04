import Papa from "papaparse";
import * as XLSX from "xlsx";

export interface PreviewRow {
  transaction_id?: string;
  producto_id?: string;
  cliente_id?: string;
  cantidad?: number;
  precio_unitario?: number;
  fecha?: string;
  [key: string]: any;
}

export interface ValidationResult {
  valid: PreviewRow[];
  errors: string[];
  duplicates: number;
}

export function validateData(rows: PreviewRow[]): ValidationResult {
  const errors: string[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  const valid: PreviewRow[] = [];

  rows.forEach((row, i) => {
    const issues: string[] = [];
    if (!row.fecha) issues.push("fecha");
    if (!row.cantidad && row.cantidad !== 0) issues.push("cantidad");
    if (!row.precio_unitario && row.precio_unitario !== 0) issues.push("precio_unitario");

    if (issues.length > 0) {
      errors.push(`Fila ${i + 1}: campos faltantes: ${issues.join(", ")}`);
      return;
    }

    if (row.transaction_id) {
      if (seen.has(row.transaction_id)) {
        duplicates++;
        return;
      }
      seen.add(row.transaction_id);
    }

    valid.push({
      ...row,
      cantidad: Number(row.cantidad),
      precio_unitario: Number(row.precio_unitario),
      fecha: new Date(row.fecha).toISOString(),
    });
  });

  return { valid, errors, duplicates };
}

export function parseFileToRows(file: File): Promise<PreviewRow[]> {
  return new Promise((resolve, reject) => {
    const ext = file.name.split(".").pop()?.toLowerCase();

    if (ext === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => resolve(result.data as PreviewRow[]),
        error: () => reject(new Error("Error al leer CSV")),
      });
    } else if (ext === "xlsx" || ext === "xls") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const wb = XLSX.read(e.target?.result, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        resolve(XLSX.utils.sheet_to_json<PreviewRow>(ws));
      };
      reader.onerror = () => reject(new Error("Error al leer Excel"));
      reader.readAsBinaryString(file);
    } else {
      reject(new Error("Formato no soportado. Usa CSV o Excel."));
    }
  });
}
