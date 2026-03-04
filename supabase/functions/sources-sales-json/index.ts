import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const date = url.searchParams.get("date") || new Date().toISOString().split("T")[0];

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Fetch real sales from DB for the given date
    const startOfDay = `${date}T00:00:00.000Z`;
    const endOfDay = `${date}T23:59:59.999Z`;

    const { data: ventas } = await supabase
      .from("ventas")
      .select("transaction_id, fecha, cantidad, precio_unitario, producto_id, cliente_id")
      .gte("fecha", startOfDay)
      .lte("fecha", endOfDay);

    // If no real data, return sample data
    const result = ventas?.length ? ventas.map(v => ({
      transaction_id: v.transaction_id || crypto.randomUUID().slice(0, 8),
      fecha: v.fecha,
      cantidad: v.cantidad,
      precio_unitario: v.precio_unitario,
      producto_sku: v.producto_id || undefined,
      cliente: v.cliente_id || undefined,
    })) : [
      { transaction_id: "API-001", fecha: `${date}T10:00:00Z`, cantidad: 2, precio_unitario: 1500, producto_sku: "GADS-01", cliente: "Cliente A", moneda: "MXN" },
      { transaction_id: "API-002", fecha: `${date}T11:30:00Z`, cantidad: 1, precio_unitario: 800, producto_sku: "SEO-01", cliente: "Cliente B", moneda: "MXN" },
      { transaction_id: "API-003", fecha: `${date}T14:00:00Z`, cantidad: 3, precio_unitario: 600, producto_sku: "EMAIL-01", cliente: "Cliente C", moneda: "MXN" },
      { transaction_id: "API-004", fecha: `${date}T16:45:00Z`, cantidad: 1, precio_unitario: 2500, producto_sku: "LAND-01", moneda: "MXN" },
      { transaction_id: "API-005", fecha: `${date}T18:00:00Z`, cantidad: 2, precio_unitario: 1300, producto_sku: "FB-01", cliente: "Cliente D", moneda: "MXN", sucursal_id: "SUC-002" },
    ];

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
