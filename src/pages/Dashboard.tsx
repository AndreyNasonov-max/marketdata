import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import KPICard from "@/components/KPICard";
import { DollarSign, ShoppingCart, Package, AlertTriangle, Clock, RefreshCw } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

const COLORS = [
  "hsl(160, 84%, 39%)", "hsl(200, 80%, 50%)", "hsl(270, 60%, 55%)",
  "hsl(35, 92%, 55%)", "hsl(340, 65%, 55%)"
];

export default function Dashboard() {
  const { role } = useAuth();
  const [stats, setStats] = useState({ ventasHoy: 0, totalHoy: 0, productosCount: 0, bajosStock: 0 });
  const [ventasPorDia, setVentasPorDia] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [ultimasVentas, setUltimasVentas] = useState<any[]>([]);
  const [lastSync, setLastSync] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const today = new Date().toISOString().split("T")[0];

    const [ventasRes, productosRes, inventarioRes, allVentas, syncRes] = await Promise.all([
      supabase.from("ventas").select("*, productos(nombre, categoria)"),
      supabase.from("productos").select("id"),
      supabase.from("inventario").select("stock, producto_id, productos(nombre)").lt("stock", 10),
      supabase.from("ventas").select("*, productos(nombre, categoria), clientes(nombre)").order("fecha", { ascending: false }).limit(10),
      supabase.from("sync_runs").select("*").order("started_at", { ascending: false }).limit(1),
    ]);

    const ventas = ventasRes.data || [];
    const ventasHoy = ventas.filter(v => v.fecha.startsWith(today));

    setStats({
      ventasHoy: ventasHoy.length,
      totalHoy: ventasHoy.reduce((s, v) => s + v.cantidad * v.precio_unitario, 0),
      productosCount: productosRes.data?.length || 0,
      bajosStock: inventarioRes.data?.length || 0,
    });

    setLastSync(syncRes.data?.[0] || null);

    // Ventas por día (last 7 days)
    const days: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days[format(d, "dd/MM")] = 0;
    }
    ventas.forEach(v => {
      const key = format(new Date(v.fecha), "dd/MM");
      if (key in days) days[key] += v.cantidad * v.precio_unitario;
    });
    setVentasPorDia(Object.entries(days).map(([name, total]) => ({ name, total })));

    // Categorias
    const catMap: Record<string, number> = {};
    ventas.forEach(v => {
      const cat = (v.productos as any)?.categoria || "Otro";
      catMap[cat] = (catMap[cat] || 0) + v.cantidad * v.precio_unitario;
    });
    setCategorias(Object.entries(catMap).map(([name, value]) => ({ name, value })));

    setUltimasVentas(allVentas.data || []);
  }

  // Calculate next scheduled run (23:55 today or tomorrow)
  const getNextRun = () => {
    const now = new Date();
    const next = new Date(now);
    next.setHours(23, 55, 0, 0);
    if (now > next) next.setDate(next.getDate() + 1);
    return format(next, "dd/MM/yyyy HH:mm");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Resumen general de tu negocio</p>
      </div>

      {/* Sync Schedule Banner (admin only) */}
      {role === "admin" && (
        <div className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-card-foreground">Sincronización Programada</p>
              <p className="text-xs text-muted-foreground">Cron: <code className="bg-muted px-1 rounded font-mono">55 23 * * *</code> (diario 23:55 UTC)</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 text-xs">
            <div className="bg-muted/50 rounded-lg px-3 py-2">
              <span className="text-muted-foreground">Próx. ejecución: </span>
              <span className="font-medium text-card-foreground">{getNextRun()}</span>
            </div>
            {lastSync && (
              <div className="bg-muted/50 rounded-lg px-3 py-2 flex items-center gap-2">
                <RefreshCw className="w-3 h-3 text-muted-foreground" />
                <span className="text-muted-foreground">Última: </span>
                <span className="font-medium text-card-foreground">{format(new Date(lastSync.started_at), "dd/MM HH:mm")}</span>
                <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${lastSync.status === "completed" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                  {lastSync.status}
                </span>
                <span className="text-muted-foreground">
                  ({lastSync.inserted_count} ins / {lastSync.duplicates_skipped} dup / {lastSync.validation_errors} err)
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Ventas Hoy" value={stats.ventasHoy} icon={ShoppingCart} variant="primary" />
        <KPICard title="Ingresos Hoy" value={`$${stats.totalHoy.toLocaleString()}`} icon={DollarSign} variant="info" />
        <KPICard title="Productos" value={stats.productosCount} icon={Package} variant="default" />
        <KPICard title="Bajo Stock" value={stats.bajosStock} icon={AlertTriangle} variant="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-5 shadow-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">Ventas últimos 7 días</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ventasPorDia}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  labelStyle={{ color: "hsl(var(--card-foreground))" }}
                />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 shadow-card">
          <h3 className="text-sm font-semibold text-card-foreground mb-4">Ventas por Categoría</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categorias} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name }) => name}>
                  {categorias.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-card-foreground">Últimas Ventas</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">ID</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Producto</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Cliente</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Cant.</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Total</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {ultimasVentas.map((v) => (
                <tr key={v.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{v.transaction_id || v.id.slice(0, 8)}</td>
                  <td className="px-5 py-3 text-card-foreground">{(v.productos as any)?.nombre || "-"}</td>
                  <td className="px-5 py-3 text-card-foreground">{(v.clientes as any)?.nombre || "-"}</td>
                  <td className="px-5 py-3 text-right text-card-foreground">{v.cantidad}</td>
                  <td className="px-5 py-3 text-right font-semibold text-card-foreground">${(v.cantidad * v.precio_unitario).toLocaleString()}</td>
                  <td className="px-5 py-3 text-muted-foreground">{format(new Date(v.fecha), "dd/MM/yyyy")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
