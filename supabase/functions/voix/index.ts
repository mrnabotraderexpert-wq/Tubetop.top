import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const CONSENT = "C'est ma voix. J'autorise TubeTop à l'utiliser via Treblo pour créer les chansons de ses clients, pendant 1 an, et je peux la suspendre à tout moment.";
const bytes = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  if (!user) return reply({ error: "Connexion requise." }, 401);
  const b = await req.json().catch(() => ({}));
  const t = (v: unknown, n = 80) => String(v || "").trim().slice(0, n);
  // Liens facultatifs : seulement https vers TikTok ou YouTube.
  const lien = (v: unknown, hotes: string[]) => {
    const s = t(v, 200);
    if (!s) return "";
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      if (!hotes.some(h => u.hostname === h || u.hostname.endsWith(`.${h}`))) return null;
      u.protocol = "https:";
      return u.href;
    } catch { return null; }
  };
  const champs = () => ({ nom: t(b.nom), presentation: t(b.presentation, 300), langues: t(b.langues), genres: t(b.genres), type_voix: t(b.type_voix),
    tarif: Math.min(5, Math.max(2, Math.round(Number(b.tarif)) || 2)) });

  if (b.action === "save" || b.action === "update") {
    const tiktok = lien(b.tiktok, ["tiktok.com"]), youtube = lien(b.youtube, ["youtube.com", "youtu.be"]);
    if (tiktok === null) return reply({ error: "Lien TikTok invalide." }, 400);
    if (youtube === null) return reply({ error: "Lien YouTube invalide." }, 400);
    const image = String(b.image || "");
    if (image && (image.length > 600000 || !image.startsWith("/9j/"))) return reply({ error: "Image refusée." }, 400);
    const envoyerImage = async () => {
      const path = `${user.id}/${Date.now()}-image.jpg`;
      const { error } = await db.storage.from("voix").upload(path, bytes(image), { contentType: "image/jpeg" });
      return error ? null : path;
    };

    if (b.action === "update") {
      const path = image ? await envoyerImage() : undefined;
      if (path === null) return reply({ error: "Image non enregistrée." }, 500);
      const { error } = await db.from("voice_artists").update({ ...champs(), tiktok, youtube, ...(path ? { image: path } : {}), actif: b.actif === true }).eq("user_id", user.id);
      return error ? reply({ error: "Modification impossible." }, 500) : reply({ ok: true });
    }

    if (b.accord !== true) return reply({ error: "Le consentement est obligatoire." }, 400);
    if (!t(b.nom)) return reply({ error: "Indiquez votre nom d'artiste." }, 400);
    const wav = String(b.traite || ""), orig = String(b.original || ""), demo = String(b.demo || "");
    // WAV mono 22 050 Hz : environ 45 secondes exigées.
    if (wav.length < 2550000 || wav.length > 2750000 || !wav.startsWith("UklGR")) return reply({ error: "Il faut un enregistrement de 45 secondes." }, 400);
    if (!orig || orig.length > 4000000 || !demo || demo.length > 600000) return reply({ error: "Fichier audio refusé." }, 400);
    const base = `${user.id}/${Date.now()}`, paths = { original: `${base}-original`, traite: `${base}.wav`, demo: `${base}-demo.wav` };
    for (const [path, data] of [[paths.original, orig], [paths.traite, wav], [paths.demo, demo]]) {
      const { error } = await db.storage.from("voix").upload(path, bytes(data), { contentType: path.endsWith(".wav") ? "audio/wav" : "application/octet-stream" });
      if (error) return reply({ error: "Sauvegarde impossible." }, 500);
    }
    const photo = image ? await envoyerImage() : undefined;
    if (photo === null) return reply({ error: "Image non enregistrée." }, 500);
    const c = await db.from("voice_consents").insert({ user_id: user.id, texte: CONSENT, fichier: paths.traite });
    if (c.error) return reply({ error: "Base non prête." }, 500);
    const { error } = await db.from("voice_artists").upsert({ user_id: user.id, ...champs(), tiktok, youtube, ...(photo ? { image: photo } : {}), ...paths, actif: true, expire_le: new Date(Date.now() + 365 * 864e5).toISOString() });
    return error ? reply({ error: "Profil non enregistré." }, 500) : reply({ ok: true });
    }
  // Termine les chansons restées en attente (client parti trop tôt), pour créditer l'artiste.
  const key = Deno.env.get("TREBLO_API_KEY")?.trim();
  if (key) {
    const { data: attente } = await db.from("music_generations").select("id,task_id").eq("voice_artist_id", user.id)
      .not("task_id", "is", null).not("status", "in", "(SUCCESS,FAILURE)").order("id", { ascending: false }).limit(20);
    const get = (path: string) => fetch(`https://api.treblo.com/v1/generations/${path}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000) });
    await Promise.all((attente || []).map(async g => {
      try {
        const r = await get(`status/${encodeURIComponent(g.task_id)}`);
        if (!r.ok) return;
        const s = await r.json(), status = typeof s === "string" ? s : s.status;
        if (status === "FAILURE") await db.from("music_generations").update({ status }).eq("id", g.id);
        if (status !== "SUCCESS") return;
        const res = await get(encodeURIComponent(g.task_id));
        if (!res.ok) return;
        const p = (await res.json()).song_paths || [];
        await db.from("music_generations").update({ status, song_url: Array.isArray(p) ? p[0] : p.mp3 || p.ogg }).eq("id", g.id);
      } catch { /* nouvel essai à la prochaine visite */ }
    }));
  }
  if (b.action === "retrait") {
    const numero = t(b.numero, 20);
    if (!numero) return reply({ error: "Indiquez votre numéro Mobile Money." }, 400);
    const { data } = await db.rpc("voice_retrait", { p_user: user.id, p_montant: Math.floor(Number(b.montant)) || 0, p_numero: numero });
    return data === true ? reply({ ok: true }) : reply({ error: "Retrait refusé : minimum 1 000 FCFA, dans la limite du solde." }, 400);
  }
  const { data: rows, error } = await db.from("voice_artists").select("*").eq("actif", true).eq("suspendu_admin", false).gt("expire_le", new Date().toISOString()).limit(100);
  if (error) return reply({ error: "Catalogue indisponible." }, 500);
  const url = async (p: string | null) => p ? (await db.storage.from("voix").createSignedUrl(p, 600)).data?.signedUrl : undefined;
  const voix = await Promise.all((rows || []).map(async r => ({ id: r.user_id, nom: r.nom, presentation: r.presentation, langues: r.langues, genres: r.genres, type_voix: r.type_voix, tarif: r.tarif,
    tiktok: r.tiktok, youtube: r.youtube, image: await url(r.image), demo: await url(r.demo) })));
  const profil = (await db.from("voice_artists").select("nom,presentation,langues,genres,type_voix,tarif,actif,tiktok,youtube,image").eq("user_id", user.id).maybeSingle()).data;
  const moi = profil ? { ...profil, image: await url(profil.image) } : null;
  const revenus = moi ? (await db.rpc("voice_solde", { p_user: user.id })).data : null;
  const retraits = moi ? (await db.from("voice_withdrawals").select("montant,statut,created_at").eq("user_id", user.id).order("id", { ascending: false }).limit(10)).data : [];
  return reply({ voix, moi, revenus, retraits, consentement: CONSENT });
});
