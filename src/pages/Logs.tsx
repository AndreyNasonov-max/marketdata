import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ScrollText, Info, AlertTriangle, XCircle, RefreshCw, Clock, CheckCircle2, Ban } from "lucide-react";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const nivelIcon: Record<string, any> = {
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
};
const nivelColor: Record<string, string> = {
  info: "text-info",
  warning: "text-warning",
  error: "text-destructive",
};

const statusConfig: Record<string, { icon: any; color: string }> = {
  completed: { icon: CheckCircle2, color: "text-primary" },
  running: { icon: RefreshCw, color: "text-info" },
  failed: { icon: Ban, color: "text-destructive" },
};

export default function Logs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [syncRuns, setSyncRuns] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("sync_runs").select("*").order("started_at", { ascending: false }).limit(50),
    ]).then(([logsRes, syncRes]) => {
      setLogs(logsRes.data || []);
      setSyncRuns(syncRes.data || []);
    });
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Logs y Sync Runs</h1>
        <p className="text-muted-foreground text-sm mt-1">Auditoría del sistema e historial de sincronizaciones</p>
      </div>

      <Tabs defaultValue="sync" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-sm">
          <TabsTrigger value="sync"><RefreshCw className="w-4 h-4 mr-2" />Sync Runs</TabsTrigger>
          <TabsTrigger value="audit"><ScrollText className="w-4 h-4 mr-2" />Auditoría</TabsTrigger>
        </TabsList>

        <TabsContent value="sync" className="mt-4">
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-sm font-semibold text-card-foreground">Historial de Sincronizaciones</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Estado</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Tipo</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Inicio</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Insertados</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Duplicados</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Errores</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Duración</th>
                  </tr>
                </thead>
                <tbody>
                  {syncRuns.map((run) => {
                    const cfg = statusConfig[run.status] || statusConfig.failed;
                    const StatusIcon = cfg.icon;
                    const duration = run.finished_at
                      ? `${((new Date(run.finished_at).getTime() - new Date(run.started_at).getTime()) / 1000).toFixed(1)}s`
                      : "...";
                    return (
                      <tr key={run.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className={`flex items-center gap-2 ${cfg.color}`}>
                            <StatusIcon className="w-4 h-4" />
                            <span className="text-xs font-medium capitalize">{run.status}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${run.trigger_type === "scheduled" ? "bg-primary/10 text-primary" : "bg-secondary text-secondary-foreground"}`}>
                            {run.trigger_type === "scheduled" ? "Programado" : "Manual"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-card-foreground">{format(new Date(run.started_at), "dd/MM/yyyy HH:mm:ss")}</td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-card-foreground">{run.inserted_count}</td>
                        <td className="px-4 py-3 text-right text-xs text-muted-foreground">{run.duplicates_skipped}</td>
                        <td className="px-4 py-3 text-right text-xs text-muted-foreground">{run.validation_errors}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{duration}</td>
                      </tr>
                    );
                  })}
                  {syncRuns.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground text-sm">
                        <div className="flex flex-col items-center gap-2">
                          <Clock className="w-8 h-8 text-muted-foreground/50" />
                          No hay sincronizaciones registradas
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            <div className="divide-y divide-border">
              {logs.map((log) => {
                const Icon = nivelIcon[log.nivel] || Info;
                const color = nivelColor[log.nivel] || "text-muted-foreground";
                return (
                  <div key={log.id} className="flex items-start gap-4 px-5 py-4 hover:bg-muted/30 transition-colors">
                    <div className={`mt-0.5 ${color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-card-foreground">{log.accion}</p>
                      {log.detalle && <p className="text-xs text-muted-foreground mt-0.5">{log.detalle}</p>}
                      <div className="flex items-center gap-3 mt-1">
                        {log.entidad && (
                          <span className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded">{log.entidad}</span>
                        )}
                        <span className="text-xs text-muted-foreground">{format(new Date(log.created_at), "dd/MM/yyyy HH:mm:ss")}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {logs.length === 0 && (
                <div className="px-5 py-12 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
                  <ScrollText className="w-8 h-8 text-muted-foreground/50" />
                  No hay logs registrados
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
