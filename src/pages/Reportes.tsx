import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAutoReport } from "@/hooks/useAutoReport";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { FileBarChart, Loader2, Calendar, Zap, Play, RefreshCw } from "lucide-react";
import { format } from "date-fns";

export default function Reportes() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { generateReport } = useAutoReport();
  const [reportes, setReportes] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [triggeringSync, setTriggeringSync] = useState(false);

  useEffect(() => {
    loadReportes();
  }, []);

  async function loadReportes() {
    const { data } = await supabase
      .from("reportes")
      .select("*, sync_runs(trigger_type, inserted_count, status)")
      .order("fecha_generacion", { ascending: false });
    setReportes(data || []);
  }

  async function handleManualGenerate() {
    setGenerating(true);
    await generateReport();
    setGenerating(false);
    loadReportes();
  }

  async function handleManualSync() {
    setTriggeringSync(true);
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/daily-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trigger_type: "manual" }),
      });
      const result = await res.json();
      if (result.success) {
        toast({ title: "✅ Sync manual completado", description: `${result.inserted} insertados, ${result.duplicatesSkipped} duplicados` });
        // Auto-generate Excel report after sync
        await generateReport();
        loadReportes();
      } else {
        toast({ variant: "destructive", title: "Error en sync", description: result.error });
      }
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
    setTriggeringSync(false);
  }

  // Group reports by date
  const grouped = reportes.reduce((acc: Record<string, any[]>, r) => {
    const date = format(new Date(r.fecha_generacion), "yyyy-MM-dd");
    if (!acc[date]) acc[date] = [];
    acc[date].push(r);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reportes</h1>
          <p className="text-muted-foreground text-sm mt-1">Reportes generados automáticamente tras cada sincronización</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleManualSync} disabled={triggeringSync} variant="default" size="sm">
            {triggeringSync ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
            Ejecutar Sync Manual
          </Button>
          <Button onClick={handleManualGenerate} disabled={generating} variant="outline" size="sm">
            {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileBarChart className="w-4 h-4 mr-2" />}
            Generar Excel
          </Button>
        </div>
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start gap-3">
        <Zap className="w-5 h-5 text-primary mt-0.5" />
        <div>
          <p className="text-sm font-medium text-card-foreground">Flujo Automático Diario</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cada día a las 23:55 UTC, el job programado ejecuta la sincronización completa (Normalize → Validate → Deduplicate → Persist). 
            Al completarse exitosamente, se publica el evento <code className="font-mono bg-muted px-1 rounded">DATA_SYNC_COMPLETED</code> y se genera el reporte automáticamente.
          </p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-card-foreground">Historial de Reportes</h3>
        </div>
        <div className="divide-y divide-border">
          {Object.entries(grouped).map(([date, reports]: [string, any[]]) => (
            <div key={date}>
              <div className="px-5 py-2 bg-muted/30 border-b border-border">
                <p className="text-xs font-semibold text-muted-foreground">{format(new Date(date), "dd/MM/yyyy")}</p>
              </div>
              {reports.map((r: any) => {
                const syncRun = r.sync_runs;
                const meta = r.metadata as any;
                return (
                  <div key={r.id} className="flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <FileBarChart className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-card-foreground capitalize">Reporte {r.tipo}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">{format(new Date(r.fecha_generacion), "HH:mm:ss")}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {meta?.ventas_count != null && (
                        <span className="text-xs text-muted-foreground">{meta.ventas_count} ventas</span>
                      )}
                      {syncRun && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${syncRun.trigger_type === "scheduled" ? "bg-primary/10 text-primary" : "bg-secondary text-secondary-foreground"}`}>
                          {syncRun.trigger_type === "scheduled" ? "Programado" : "Manual"}
                        </span>
                      )}
                      {meta?.trigger === "DATA_SYNC_COMPLETED" && (
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Auto</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          {reportes.length === 0 && (
            <div className="px-5 py-12 text-center text-muted-foreground text-sm">
              No hay reportes generados aún. Ejecuta un sync o importa datos.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
