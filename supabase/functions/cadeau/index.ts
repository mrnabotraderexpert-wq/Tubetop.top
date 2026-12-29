import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const API = "https://api.treblo.com/v1/generations";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const b = await req.json().catch(() => ({}));
  const url = (p: string) => db.storage.from("cadeaux").getPublicUrl(p).data.publicUrl;

  // Lecture publique : toute personne qui a le lien.
  if (b.action === "voir") {
    const { data: g } = await db.from("gifts").select("pour,de,message,audio,photo,ref").eq("id", String(b.id)).maybeSingle();
    return g ? reply({ ...g, audio: url(g.audio), photo: g.photo && url(g.photo) }) : reply({ error: "Cadeau introuvable." }, 404);
  }

  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  if (!user) return reply({ error: "Connexion requise." }, 401);
  const t = (v: unknown, n: number) => String(v || "").trim().slice(0, n);
  const pour = t(b.pour, 60), photo = String(b.photo || "");
  if (!pour) return reply({ error: "Indiquez à qui vous offrez la chanson." }, 400);
  if (photo && (photo.length > 600000 || !photo.startsWith("/9j/"))) return reply({ error: "Photo refusée." }, 400);
  const jour = await db.from("gifts").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((jour.count ?? 0) >= 10) return reply({ error: "10 cadeaux par jour au maximum." }, 429);
  const { data: song } = await db.from("music_generations").select("task_id").eq("task_id", String(b.task_id)).eq("user_id", user.id).eq("status", "SUCCESS").maybeSingle();
  if (!song) return reply({ error: "Chanson introuvable." }, 404);

  // Les liens Treblo expirent : on demande un lien frais et on garde une copie.
  const r = await fetch(`${API}/${encodeURIComponent(song.task_id)}`, { headers: { Authorization: `Bearer ${Deno.env.get("TREBLO_API_KEY")?.trim()}` } });
  const p = r.ok ? (await r.json()).song_paths || [] : [];
  const source = Array.isArray(p) ? p[0] : p.mp3 || p.ogg;
  const son = source ? await fetch(source) : null;
  if (!son?.ok) return reply({ error: "Cette chanson n'est plus récupérable." }, 410);
  const type = son.headers.get("Content-Type") || "audio/ogg", base = `${user.id}/${crypto.randomUUID()}`;
  const audio = `${base}-son`;
  const up = await db.storage.from("cadeaux").upload(audio, await son.arrayBuffer(), { contentType: type });
  if (up.error) return reply({ error: "Sauvegarde impossible." }, 500);
  let image: string | null = null;
  if (photo) {
    image = `${base}.jpg`;
    const e = await db.storage.from("cadeaux").upload(image, Uint8Array.from(atob(photo), c => c.charCodeAt(0)), { contentType: "image/jpeg" });
    if (e.error) return reply({ error: "Photo non enregistrée." }, 500);
  }
  const ref = (await db.from("affiliates").select("code").eq("user_id", user.id).eq("suspendu", false).maybeSingle()).data?.code ?? null;
  const { data: g, error } = await db.from("gifts").insert({ user_id: user.id, task_id: song.task_id, pour, de: t(b.de, 60), message: t(b.message, 300), audio, photo: image, ref }).select("id").single();
  return error ? reply({ error: "Cadeau non créé." }, 500) : reply({ id: g.id });
});
