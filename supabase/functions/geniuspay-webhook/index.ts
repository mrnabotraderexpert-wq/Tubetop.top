// Secrets requis : GENIUSPAY_API_KEY, GENIUSPAY_API_SECRET
// Le contenu reçu n'est jamais cru : le paiement est revérifié auprès de GeniusPay.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const PRICE = 1000;
const GENIUS = "https://geniuspay.ci/api/v1/merchant/payments";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const b = await req.json().catch(() => ({}));
  const reference = b?.data?.reference ?? b?.data?.transaction?.reference ?? b?.data?.object?.reference ?? b?.reference;
  if (typeof reference !== "string" || reference.length > 100) {
    console.log("webhook sans reference", String(b?.event));
    return new Response("ignore");
  }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: row, error } = await db.from("music_payments").select("paid,user_id").eq("sira_id", reference).maybeSingle();
  if (error) return new Response("base", { status: 500 });
  if (!row || row.paid) return new Response("ok");
  const r = await fetch(`${GENIUS}/${encodeURIComponent(reference)}`, { headers: {
    "X-API-Key": Deno.env.get("GENIUSPAY_API_KEY")?.trim() || "",
    "X-API-Secret": Deno.env.get("GENIUSPAY_API_SECRET")?.trim() || "",
    Accept: "application/json",
  } });
  if (!r.ok) return new Response("verification impossible", { status: 502 });
  const d = (await r.json()).data;
  console.log("webhook", reference, d?.status, d?.environment);
  // Sandbox (argent fictif) : accepté uniquement pour un compte administrateur.
  let permis = d?.environment !== "sandbox";
  if (!permis) permis = (await db.auth.admin.getUserById(row.user_id)).data.user?.app_metadata?.admin === true;
  if (d?.status === "completed" && Number(d.amount) === PRICE && permis) {
    const { error: e } = await db.from("music_payments").update({ paid: true }).eq("sira_id", reference);
    if (e) return new Response("base", { status: 500 });
  }
  return new Response("ok");
});
