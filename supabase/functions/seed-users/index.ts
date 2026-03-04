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
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const users = [
      { email: "admin@marketdata.local", password: "Admin123!", role: "admin", nombre: "Admin" },
      { email: "user@marketdata.local", password: "User123!", role: "marketing", nombre: "Usuario" },
    ];

    const results = [];

    for (const u of users) {
      // Check if user exists
      const { data: existing } = await supabaseAdmin.auth.admin.listUsers();
      const found = existing?.users?.find((x: any) => x.email === u.email);

      if (found) {
        // Ensure role exists
        const { data: roleExists } = await supabaseAdmin
          .from("user_roles")
          .select("id")
          .eq("user_id", found.id)
          .maybeSingle();

        if (!roleExists) {
          await supabaseAdmin.from("user_roles").insert({
            user_id: found.id,
            role: u.role,
          });
        }

        results.push({ email: u.email, status: "already_exists", role: u.role });
        continue;
      }

      // Create user
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { nombre: u.nombre },
      });

      if (error) {
        results.push({ email: u.email, status: "error", error: error.message });
        continue;
      }

      if (created.user) {
        // Update role (trigger creates default 'marketing', update if admin)
        if (u.role === "admin") {
          await supabaseAdmin
            .from("user_roles")
            .update({ role: "admin" })
            .eq("user_id", created.user.id);
        }
        results.push({ email: u.email, status: "created", role: u.role });
      }
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
