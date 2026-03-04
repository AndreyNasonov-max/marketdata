import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const triggerType = body.trigger_type || "scheduled";

    const today = new Date();
    const dateStart = new Date(today);
    dateStart.setHours(0, 0, 0, 0);
    const dateEnd = new Date(today);
    dateEnd.setHours(23, 59, 59, 999);

    // Create sync run record
    const { data: syncRun, error: syncErr } = await supabase
      .from("sync_runs")
      .insert({
        trigger_type: triggerType,
        status: "running",
        date_range_start: dateStart.toISOString(),
        date_range_end: dateEnd.toISOString(),
      })
      .select()
      .single();

    if (syncErr) throw syncErr;

    let insertedCount = 0;
    let duplicatesSkipped = 0;
    let validationErrors = 0;

    // --- PIPELINE: Fetch from test sources ---
    const jsonUrl = `${supabaseUrl}/functions/v1/sources-sales-json?date=${today.toISOString().split("T")[0]}`;
    const xmlUrl = `${supabaseUrl}/functions/v1/sources-sales-xml?date=${today.toISOString().split("T")[0]}`;

    const [jsonRes, xmlRes] = await Promise.all([
      fetch(jsonUrl, { headers: { Authorization: `Bearer ${serviceKey}` } }),
      fetch(xmlUrl, { headers: { Authorization: `Bearer ${serviceKey}` } }),
    ]);

    const jsonData = await jsonRes.json();
    const xmlText = await xmlRes.text();

    // Parse XML manually (no DOMParser in Deno)
    const xmlRows: any[] = [];
    const ventaRegex = /<venta>([\s\S]*?)<\/venta>/g;
    let match;
    while ((match = ventaRegex.exec(xmlText)) !== null) {
      const block = match[1];
      const getTag = (tag: string) => {
        const m = block.match(new RegExp(`<${tag}>(.*?)</${tag}>`));
        return m ? m[1].trim() : undefined;
      };
      xmlRows.push({
        transaction_id: getTag("transaction_id"),
        fecha: getTag("fecha"),
        cantidad: Number(getTag("cantidad") || 0),
        precio_unitario: Number(getTag("precio_unitario") || 0),
      });
    }

    // Combine all rows
    const allRows = [...(Array.isArray(jsonData) ? jsonData : []), ...xmlRows];

    // --- Normalize + Validate + Deduplicate ---
    const seen = new Set<string>();
    // Get existing transaction_ids to deduplicate against DB
    const { data: existing } = await supabase
      .from("ventas")
      .select("transaction_id")
      .not("transaction_id", "is", null);
    const existingIds = new Set((existing || []).map((v: any) => v.transaction_id));

    const validRows: any[] = [];
    for (const row of allRows) {
      // Validate required fields
      if (!row.fecha || !row.cantidad || !row.precio_unitario) {
        validationErrors++;
        continue;
      }
      const txId = row.transaction_id || crypto.randomUUID().slice(0, 12);
      // Deduplicate within batch
      if (seen.has(txId)) {
        duplicatesSkipped++;
        continue;
      }
      // Deduplicate against DB
      if (existingIds.has(txId)) {
        duplicatesSkipped++;
        continue;
      }
      seen.add(txId);
      validRows.push({
        transaction_id: txId,
        fecha: new Date(row.fecha).toISOString(),
        cantidad: Number(row.cantidad),
        precio_unitario: Number(row.precio_unitario),
      });
    }

    // --- Persist ---
    if (validRows.length > 0) {
      const { error: insertErr } = await supabase.from("ventas").insert(validRows);
      if (insertErr) throw insertErr;
      insertedCount = validRows.length;
    }

    // --- Update sync run ---
    await supabase
      .from("sync_runs")
      .update({
        status: "completed",
        finished_at: new Date().toISOString(),
        inserted_count: insertedCount,
        duplicates_skipped: duplicatesSkipped,
        validation_errors: validationErrors,
      })
      .eq("id", syncRun.id);

    // --- EVENT: DATA_SYNC_COMPLETED -> Generate report record ---
    await supabase.from("reportes").insert({
      tipo: "auto-sync",
      sync_run_id: syncRun.id,
      metadata: {
        trigger: "DATA_SYNC_COMPLETED",
        trigger_type: triggerType,
        ventas_count: insertedCount,
        date: today.toISOString().split("T")[0],
      },
    });

    // Audit log
    await supabase.from("audit_logs").insert({
      accion: "daily_sync_completed",
      detalle: `Sync ${triggerType}: ${insertedCount} insertados, ${duplicatesSkipped} duplicados, ${validationErrors} errores`,
      entidad: "sync_runs",
      entidad_id: syncRun.id,
      nivel: "info",
    });

    return new Response(
      JSON.stringify({
        success: true,
        syncRunId: syncRun.id,
        inserted: insertedCount,
        duplicatesSkipped,
        validationErrors,
        triggerType,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
