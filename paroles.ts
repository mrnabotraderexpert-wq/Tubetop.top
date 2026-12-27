// Fonction Supabase « paroles ». Secret requis : GEMINI_API_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const MAX_PAR_JOUR = 20;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  if (!user) return reply({ error: "Connexion requise." }, 401);
  const key = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (!key) return reply({ error: "TubeTop IA n'est pas encore configurée." }, 503);

  // Réservé aux clients qui ont au moins une chanson à générer.
  if (user.app_metadata?.admin !== true) {
    const paid = await db.from("music_payments").select("sira_id", { count: "exact", head: true }).eq("user_id", user.id).eq("paid", true);
    const used = await db.from("music_generations").select("id", { count: "exact", head: true }).eq("user_id", user.id).neq("status", "FAILURE");
    if (paid.error || used.error) return reply({ error: "Base indisponible." }, 500);
    if ((paid.count ?? 0) * 3 - (used.count ?? 0) < 1) return reply({ error: "Payez un pack pour utiliser TubeTop IA." }, 402);
  }
  const jour = new Date().toISOString().slice(0, 10);
  const n = user.app_metadata?.ia_jour === jour ? user.app_metadata.ia_nb || 0 : 0;
  if (n >= MAX_PAR_JOUR) return reply({ error: "Limite du jour atteinte. Revenez demain." }, 429);
  await db.auth.admin.updateUserById(user.id, { app_metadata: { ia_jour: jour, ia_nb: n + 1 } });

  const b = await req.json();
  const cut = (v: unknown, max: number) => String(v || "").slice(0, max);
  const demande = [
    `Titre : ${cut(b.titre, 80)}`, `Explication : ${cut(b.prompt, 1000)}`,
    `Genre : ${cut(b.style, 30)}`, `Langue : ${cut(b.lang, 30)}`,
    `À optimiser : ${cut(b.optimiser, 200)}`,
    b.lyrics ? `Paroles actuelles à améliorer :\n${cut(b.lyrics, 4000)}` : "",
  ].join("\n");
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
    method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "Tu es parolier. Écris des paroles originales dans la langue demandée, avec [Couplet] et [Refrain]. Ne recopie aucune chanson existante. Réponds uniquement avec les paroles." }] },
      contents: [{ role: "user", parts: [{ text: demande }] }],
      generationConfig: { maxOutputTokens: 2000 },
    }),
  });
  const d = await r.json().catch(() => ({}));
  const lyrics = (d.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("").trim();
  if (!r.ok || !lyrics) { console.log("gemini", r.status, JSON.stringify(d).slice(0, 500)); return reply({ error: "La rédaction a échoué. Réessayez." }, 502); }
  return reply({ lyrics: lyrics.slice(0, 4000) });
});
