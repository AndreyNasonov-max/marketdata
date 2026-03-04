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

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ventas fecha="${date}">
  <venta>
    <transaction_id>XML-001</transaction_id>
    <fecha>${date}T09:00:00Z</fecha>
    <cantidad>2</cantidad>
    <precio_unitario>1500</precio_unitario>
    <producto_sku>GADS-01</producto_sku>
    <cliente>Cliente XML A</cliente>
    <moneda>MXN</moneda>
  </venta>
  <venta>
    <transaction_id>XML-002</transaction_id>
    <fecha>${date}T10:30:00Z</fecha>
    <cantidad>1</cantidad>
    <precio_unitario>3000</precio_unitario>
    <producto_sku>VIDEO-01</producto_sku>
    <cliente>Cliente XML B</cliente>
    <moneda>MXN</moneda>
  </venta>
  <venta>
    <transaction_id>XML-003</transaction_id>
    <fecha>${date}T12:00:00Z</fecha>
    <cantidad>4</cantidad>
    <precio_unitario>800</precio_unitario>
    <producto_sku>SEO-01</producto_sku>
    <moneda>MXN</moneda>
    <sucursal_id>SUC-003</sucursal_id>
  </venta>
  <venta>
    <transaction_id>XML-004</transaction_id>
    <fecha>${date}T15:00:00Z</fecha>
    <cantidad>1</cantidad>
    <precio_unitario>500</precio_unitario>
    <producto_sku>CONS-01</producto_sku>
    <cliente>Cliente XML C</cliente>
    <moneda>MXN</moneda>
  </venta>
</ventas>`;

    return new Response(xml, {
      headers: { ...corsHeaders, "Content-Type": "application/xml" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
