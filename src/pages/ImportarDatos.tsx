import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Upload, Globe, Loader2, FileSpreadsheet, Info, Copy, Zap } from "lucide-react";
import { useAutoReport } from "@/hooks/useAutoReport";
import { FileDropZone } from "@/components/import/FileDropZone";
import { ValidationResults } from "@/components/import/ValidationResults";
import { PreviewTable } from "@/components/import/PreviewTable";
import { parseFileToRows, type PreviewRow, type ValidationResult, validateData } from "@/lib/import-utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

function parseXmlToRows(xmlString: string): PreviewRow[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, "application/xml");
  const errorNode = doc.querySelector("parsererror");
  if (errorNode) throw new Error("XML inválido: " + errorNode.textContent?.slice(0, 100));

  const ventaNodes = doc.querySelectorAll("venta");
  if (ventaNodes.length === 0) throw new Error("No se encontraron elementos <venta> en el XML");

  const rows: PreviewRow[] = [];
  ventaNodes.forEach((node) => {
    const row: PreviewRow = {};
    node.childNodes.forEach((child) => {
      if (child.nodeType === 1) {
        const el = child as Element;
        const val = el.textContent?.trim() || "";
        row[el.tagName] = val;
      }
    });
    // Map numeric fields
    if (row.cantidad) row.cantidad = Number(row.cantidad);
    if (row.precio_unitario) row.precio_unitario = Number(row.precio_unitario);
    rows.push(row);
  });
  return rows;
}

const EXAMPLE_JSON = `[
  {
    "transaction_id": "TXN-100",
    "fecha": "2026-03-03T10:00:00Z",
    "cantidad": 2,
    "precio_unitario": 1500,
    "producto_sku": "GADS-01",
    "cliente": "Acme Corp",
    "moneda": "MXN"
  }
]`;

export default function ImportarDatos() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { generateReport } = useAutoReport();
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // API import state
  const [apiUrl, setApiUrl] = useState("");
  const [apiBody, setApiBody] = useState("");

  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const jsonEndpoint = `https://${projectId}.supabase.co/functions/v1/sources-sales-json?date=${new Date().toISOString().split("T")[0]}`;
  const xmlEndpoint = `https://${projectId}.supabase.co/functions/v1/sources-sales-xml?date=${new Date().toISOString().split("T")[0]}`;

  function handleFileParsed(rows: PreviewRow[]) {
    setPreview(rows);
    setValidation(validateData(rows));
  }

  async function handleApiImport() {
    setLoading(true);
    try {
      const url = apiUrl.trim();
      if (!url) throw new Error("URL requerida");
      const body = apiBody.trim() ? JSON.parse(apiBody) : undefined;
      const res = await fetch(url, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });

      const contentType = res.headers.get("content-type") || "";
      let rows: PreviewRow[];

      if (contentType.includes("xml")) {
        const text = await res.text();
        rows = parseXmlToRows(text);
      } else {
        const data = await res.json();
        rows = Array.isArray(data) ? data : data.data || data.results || [data];
      }

      setPreview(rows);
      setValidation(validateData(rows));
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
    setLoading(false);
  }

  async function confirmImport() {
    if (!validation?.valid.length) return;
    setImporting(true);
    const { error } = await supabase.from("ventas").insert(
      validation.valid.map(v => ({
        transaction_id: v.transaction_id || undefined,
        producto_id: v.producto_id || undefined,
        cliente_id: v.cliente_id || undefined,
        cantidad: v.cantidad,
        precio_unitario: v.precio_unitario,
        fecha: v.fecha,
      }))
    );

    if (error) {
      toast({ variant: "destructive", title: "Error al importar", description: error.message });
    } else {
      await supabase.from("audit_logs").insert({
        user_id: user?.id,
        accion: "importar_ventas",
        detalle: `Importadas ${validation.valid.length} ventas`,
        entidad: "ventas",
        nivel: "info",
      });
      toast({ title: "¡Importación exitosa!", description: `${validation.valid.length} registros importados. Generando reporte automático...` });
      await generateReport();
      setPreview([]);
      setValidation(null);
    }
    setImporting(false);
  }

  function loadSampleData() {
    const sample: PreviewRow[] = [
      { transaction_id: "DEMO-001", cantidad: 2, precio_unitario: 1500, fecha: new Date().toISOString() },
      { transaction_id: "DEMO-002", cantidad: 1, precio_unitario: 800, fecha: new Date().toISOString() },
      { transaction_id: "DEMO-003", cantidad: 3, precio_unitario: 600, fecha: new Date().toISOString() },
      { transaction_id: "DEMO-004", cantidad: 1, precio_unitario: 2500, fecha: new Date().toISOString() },
      { transaction_id: "DEMO-005", cantidad: 1, precio_unitario: 3000, fecha: new Date().toISOString() },
    ];
    setPreview(sample);
    setValidation(validateData(sample));
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast({ title: "Copiado al portapapeles" });
  }

  function useTestEndpoint(url: string) {
    setApiUrl(url);
    setApiBody("");
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Importar Datos</h1>
          <p className="text-muted-foreground text-sm mt-1">Importa ventas desde archivos o APIs externas. El reporte se genera automáticamente.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadSampleData}>
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Datos de ejemplo
        </Button>
      </div>

      <Tabs defaultValue="archivo" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-sm">
          <TabsTrigger value="archivo"><Upload className="w-4 h-4 mr-2" />Archivo</TabsTrigger>
          <TabsTrigger value="api"><Globe className="w-4 h-4 mr-2" />API</TabsTrigger>
        </TabsList>

        <TabsContent value="archivo" className="mt-4">
          <FileDropZone onFileParsed={handleFileParsed} />
        </TabsContent>

        <TabsContent value="api" className="mt-4 space-y-4">
          {/* Schema Documentation */}
          <Accordion type="single" collapsible defaultValue="schema">
            <AccordionItem value="schema" className="bg-card border border-border rounded-xl overflow-hidden">
              <AccordionTrigger className="px-5 py-3 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold text-card-foreground">Esquema JSON esperado</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-4">
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs font-semibold text-primary mb-2">Campos requeridos</p>
                      <ul className="space-y-1 text-xs text-card-foreground">
                        <li><code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono">transaction_id</code> — ID único de transacción</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono">fecha</code> — Fecha ISO 8601</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono">cantidad</code> — Unidades (número)</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono">precio_unitario</code> — Precio por unidad (número)</li>
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Campos opcionales</p>
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        <li><code className="bg-muted px-1.5 py-0.5 rounded font-mono">producto_sku</code> — SKU del producto</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded font-mono">cliente</code> — Nombre del cliente</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded font-mono">moneda</code> — Código moneda (MXN, USD)</li>
                        <li><code className="bg-muted px-1.5 py-0.5 rounded font-mono">sucursal_id</code> — ID de sucursal</li>
                      </ul>
                    </div>
                  </div>
                  <div className="relative">
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Ejemplo de payload</p>
                    <pre className="bg-muted/50 border border-border rounded-lg p-3 text-xs font-mono text-card-foreground overflow-x-auto">{EXAMPLE_JSON}</pre>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-6 right-2 h-7 w-7"
                      onClick={() => copyToClipboard(EXAMPLE_JSON)}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    💡 También se acepta XML con elementos <code className="font-mono">&lt;venta&gt;</code> usando los mismos campos.
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Test Endpoints */}
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs font-semibold text-card-foreground mb-3 flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-primary" />
              Endpoints de prueba internos
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="justify-start text-xs font-mono"
                onClick={() => useTestEndpoint(jsonEndpoint)}
              >
                <Globe className="w-3.5 h-3.5 mr-2 shrink-0" />
                <span className="truncate">GET /sources-sales-json (JSON)</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="justify-start text-xs font-mono"
                onClick={() => useTestEndpoint(xmlEndpoint)}
              >
                <Globe className="w-3.5 h-3.5 mr-2 shrink-0" />
                <span className="truncate">GET /sources-sales-xml (XML)</span>
              </Button>
            </div>
          </div>

          {/* API Form */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <div className="space-y-2">
              <Label>URL del API</Label>
              <Input placeholder="https://api.ejemplo.com/ventas" value={apiUrl} onChange={e => setApiUrl(e.target.value)} className="font-mono text-xs" />
            </div>
            <div className="space-y-2">
              <Label>Body (JSON, opcional — para POST)</Label>
              <Textarea placeholder='{"fecha": "2026-01-01"}' value={apiBody} onChange={e => setApiBody(e.target.value)} rows={3} className="font-mono text-sm" />
            </div>
            <Button onClick={handleApiImport} disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Obtener datos
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {validation && <ValidationResults validation={validation} />}
      {preview.length > 0 && (
        <PreviewTable
          preview={preview}
          importing={importing}
          canImport={!!validation?.valid.length}
          onConfirm={confirmImport}
        />
      )}
    </div>
  );
}
