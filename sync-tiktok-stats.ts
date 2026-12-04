// Supabase Edge Function : sync-tiktok-stats
// Met à jour vues / j'aime / partages des vidéos TikTok via l'API officielle TikTok (Display API).
// Condition : le créateur a connecté son compte (Login Kit, scope video.list) ; son token est stocké.
// À planifier avec pg_cron (ex. toutes les 6 h). Les noms de tables/colonnes ci-dessous sont à adapter.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

Deno.serve(async () => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Créateurs ayant autorisé TikTok
  const { data: creators } = await db.from("creators").select("id, tiktok_access_token").not("tiktok_access_token", "is", null);
  let updated = 0;

  for (const c of creators ?? []) {
    const { data: vids } = await db.from("videos").select("id, external_id").eq("creator_id", c.id).eq("platform", "tiktok");
    for (let i = 0; i < (vids?.length ?? 0); i += 20) { // l'API accepte 20 ids par requête
      const batch = vids!.slice(i, i + 20);
      const r = await fetch("https://open.tiktokapis.com/v2/video/query/?fields=id,view_count,like_count,comment_count,share_count", {
        method: "POST",
        headers: { Authorization: `Bearer ${c.tiktok_access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ filters: { video_ids: batch.map((b) => b.external_id) } }),
      });
      if (!r.ok) break; // token expiré : prévoir le refresh_token
      const stats = (await r.json())?.data?.videos ?? [];
      for (const s of stats) {
        await db.from("videos").update({
          view_count: s.view_count, like_count: s.like_count, share_count: s.share_count,
          stats_updated_at: new Date().toISOString(),
        }).eq("external_id", s.id);
        updated++;
      }
    }
  }
  return new Response(JSON.stringify({ updated }), { headers: { "Content-Type": "application/json" } });
});
