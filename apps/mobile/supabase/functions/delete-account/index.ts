// @ts-nocheck - Supabase Edge Functions run in Deno, outside the app TypeScript runtime.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const jsonResponse = (body: Record<string, unknown>, status = 200): Response =>
  new Response(JSON.stringify(body), {
    headers: {
      "content-type": "application/json",
    },
    status,
  });

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = request.headers.get("authorization");

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !authorization) {
    return jsonResponse({ error: "server_not_configured" }, 500);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: {
      headers: {
        authorization,
      },
    },
  });
  const { data, error: userError } = await userClient.auth.getUser();

  if (userError || !data.user) {
    return jsonResponse({ error: "unauthorized" }, 401);
  }

  const payload = (await request.json().catch(() => null)) as {
    userId?: string;
  } | null;

  if (!payload?.userId || payload.userId !== data.user.id) {
    return jsonResponse({ error: "forbidden" }, 403);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  await adminClient.from("sync_state").delete().eq("user_id", data.user.id);

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(data.user.id);

  if (deleteError) {
    return jsonResponse({ error: "delete_failed" }, 500);
  }

  return jsonResponse({ deleted: true });
});
