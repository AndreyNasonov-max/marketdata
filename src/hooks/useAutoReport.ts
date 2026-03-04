import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import * as XLSX from "xlsx";

export function useAutoReport() {
  const { user } = useAuth();
  const { toast } = useToast();

  async function generateReport() {
    try {
      const { data: ventas } = await supabase
        .from("ventas")
        .select("*, productos(nombre, categoria)")
        .order("fecha", { ascending: false });

      const { data: inventario } = await supabase
        .from("inventario")
        .select("*, productos(nombre)")
        .order("stock", { ascending: true });

      if (!ventas?.length) return;

      const wb = XLSX.utils.book_new();

      // Sheet 1: Sales Summary (by day + by category)
      const porDia: Record<string, { total: number; count: number }> = {};
      const porCat: Record<string, number> = {};
      ventas.forEach(v => {
        const day = format(new Date(v.fecha), "yyyy-MM-dd");
        if (!porDia[day]) porDia[day] = { total: 0, count: 0 };
        porDia[day].total += v.cantidad * v.precio_unitario;
        porDia[day].count += v.cantidad;

        const cat = (v.productos as any)?.categoria || "Otro";
        porCat[cat] = (porCat[cat] || 0) + v.cantidad * v.precio_unitario;
      });

      const resumen = Object.entries(porDia).map(([fecha, d]) => ({
        Fecha: fecha,
        "Unidades Vendidas": d.count,
        "Total Ventas": d.total,
      }));
      // Add category summary below
      resumen.push({ Fecha: "", "Unidades Vendidas": 0, "Total Ventas": 0 });
      resumen.push({ Fecha: "--- POR CATEGORÍA ---", "Unidades Vendidas": 0, "Total Ventas": 0 });
      Object.entries(porCat).forEach(([cat, total]) => {
        resumen.push({ Fecha: cat, "Unidades Vendidas": 0, "Total Ventas": total });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(resumen), "Resumen Ventas");

      // Sheet 2: Top 10 productos
      const porProducto: Record<string, { nombre: string; total: number; cantidad: number }> = {};
      ventas.forEach(v => {
        const nombre = (v.productos as any)?.nombre || "Desconocido";
        if (!porProducto[nombre]) porProducto[nombre] = { nombre, total: 0, cantidad: 0 };
        porProducto[nombre].total += v.cantidad * v.precio_unitario;
        porProducto[nombre].cantidad += v.cantidad;
      });
      const top10 = Object.values(porProducto)
        .sort((a, b) => b.total - a.total)
        .slice(0, 10)
        .map((p, i) => ({ "#": i + 1, Producto: p.nombre, Unidades: p.cantidad, "Total $": p.total }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(top10), "Top 10 Productos");

      // Sheet 3: Stock Levels
      if (inventario?.length) {
        const stockData = inventario.map(inv => ({
          Producto: (inv.productos as any)?.nombre || "-",
          Sucursal: inv.sucursal,
          "Stock Actual": inv.stock,
          "Ventas Totales": porProducto[(inv.productos as any)?.nombre || ""]?.cantidad || 0,
          "Estado": inv.stock < 10 ? "⚠️ BAJO" : "✅ OK",
        }));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stockData), "Niveles de Stock");
      }

      XLSX.writeFile(wb, `reporte-${format(new Date(), "yyyy-MM-dd-HHmmss")}.xlsx`);

      await supabase.from("reportes").insert({
        tipo: "auto-importacion",
        metadata: { ventas_count: ventas.length, generated_by: user?.email, trigger: "DATA_SYNC_COMPLETED" },
      });

      await supabase.from("audit_logs").insert({
        user_id: user?.id,
        accion: "auto_generar_reporte",
        detalle: `Reporte automático generado tras importación (${ventas.length} ventas)`,
        entidad: "reportes",
        nivel: "info",
      });

      toast({ title: "📊 Reporte generado automáticamente", description: "El archivo Excel se ha descargado." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error al generar reporte", description: err.message });
    }
  }

  return { generateReport };
}
