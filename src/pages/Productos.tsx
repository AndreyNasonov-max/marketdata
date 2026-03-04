import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, Warehouse, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

export default function Productos() {
  const [productos, setProductos] = useState<any[]>([]);
  const [inventario, setInventario] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("productos").select("*").order("nombre"),
      supabase.from("inventario").select("*, productos(nombre, categoria)").order("stock", { ascending: true }),
    ]).then(([p, i]) => {
      setProductos(p.data || []);
      setInventario(i.data || []);
    });
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Productos e Inventario</h1>
        <p className="text-muted-foreground text-sm mt-1">Gestión de catálogo y niveles de stock</p>
      </div>

      <Tabs defaultValue="productos">
        <TabsList>
          <TabsTrigger value="productos"><Package className="w-4 h-4 mr-2" />Productos</TabsTrigger>
          <TabsTrigger value="inventario"><Warehouse className="w-4 h-4 mr-2" />Inventario</TabsTrigger>
        </TabsList>

        <TabsContent value="productos" className="mt-4">
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Producto</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Categoría</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Descripción</th>
                    <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Precio</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map(p => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 font-medium text-card-foreground">{p.nombre}</td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          {p.categoria}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground max-w-xs truncate">{p.descripcion || "-"}</td>
                      <td className="px-5 py-3 text-right font-semibold text-card-foreground">${p.precio.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="inventario" className="mt-4">
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Producto</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Sucursal</th>
                    <th className="px-5 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Stock</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Últ. Actualización</th>
                  </tr>
                </thead>
                <tbody>
                  {inventario.map(inv => (
                    <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 font-medium text-card-foreground">{(inv.productos as any)?.nombre || "-"}</td>
                      <td className="px-5 py-3 text-card-foreground">{inv.sucursal}</td>
                      <td className="px-5 py-3 text-right">
                        <span className={`inline-flex items-center gap-1 font-semibold ${inv.stock < 10 ? "text-destructive" : "text-card-foreground"}`}>
                          {inv.stock < 10 && <AlertTriangle className="w-3 h-3" />}
                          {inv.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{format(new Date(inv.fecha_actualizacion), "dd/MM/yyyy HH:mm")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
