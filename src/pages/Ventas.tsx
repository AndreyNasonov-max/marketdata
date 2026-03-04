import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

const PAGE_SIZE = 20;

export default function Ventas() {
  const [ventas, setVentas] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [fechaFilter, setFechaFilter] = useState("");

  useEffect(() => {
    loadVentas();
  }, [page, fechaFilter]);

  async function loadVentas() {
    let query = supabase
      .from("ventas")
      .select("*, productos(nombre, categoria), clientes(nombre)", { count: "exact" })
      .order("fecha", { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (fechaFilter) {
      query = query.gte("fecha", fechaFilter).lt("fecha", fechaFilter + "T23:59:59");
    }

    const { data, count } = await query;
    setVentas(data || []);
    setTotal(count || 0);
  }

  const filtered = search
    ? ventas.filter(v =>
        (v.transaction_id || "").toLowerCase().includes(search.toLowerCase()) ||
        ((v.productos as any)?.nombre || "").toLowerCase().includes(search.toLowerCase()) ||
        ((v.clientes as any)?.nombre || "").toLowerCase().includes(search.toLowerCase())
      )
    : ventas;

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Ventas</h1>
        <p className="text-muted-foreground text-sm mt-1">Historial completo de transacciones</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por ID, producto o cliente..."
            className="pl-10"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Input
          type="date"
          className="w-auto"
          value={fechaFilter}
          onChange={e => { setFechaFilter(e.target.value); setPage(0); }}
        />
        {fechaFilter && (
          <Button variant="ghost" size="sm" onClick={() => { setFechaFilter(""); setPage(0); }}>Limpiar</Button>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">ID Transacción</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Producto</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Categoría</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Cliente</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Cantidad</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">P. Unit.</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Total</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{v.transaction_id || v.id.slice(0, 8)}</td>
                  <td className="px-5 py-3 text-card-foreground font-medium">{(v.productos as any)?.nombre || "-"}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                      {(v.productos as any)?.categoria || "-"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-card-foreground">{(v.clientes as any)?.nombre || "-"}</td>
                  <td className="px-5 py-3 text-right text-card-foreground">{v.cantidad}</td>
                  <td className="px-5 py-3 text-right text-muted-foreground">${v.precio_unitario.toLocaleString()}</td>
                  <td className="px-5 py-3 text-right font-semibold text-card-foreground">${(v.cantidad * v.precio_unitario).toLocaleString()}</td>
                  <td className="px-5 py-3 text-muted-foreground">{format(new Date(v.fecha), "dd/MM/yyyy HH:mm")}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-8 text-center text-muted-foreground">No se encontraron ventas</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-border">
          <p className="text-xs text-muted-foreground">{total} registros en total</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-xs text-muted-foreground">Pág. {page + 1} de {totalPages || 1}</span>
            <Button variant="outline" size="icon" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
