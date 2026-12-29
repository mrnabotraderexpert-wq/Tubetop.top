// Secrets requis : TREBLO_API_KEY, GENIUSPAY_API_KEY, GENIUSPAY_API_SECRET
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Prix en FCFA -> nombre de chansons.
const PACKS: Record<number, number> = { 1000: 3, 2500: 8, 5000: 17, 10000: 36 };
const GENIUS = "https://geniuspay.ci/api/v1/merchant/payments";
const SITE = "https://tubetop.top/";
const API = "https://api.treblo.com/v1/generations";

// La colonne music_payments.sira_id contient désormais la référence GeniusPay.
function geniusHeaders(): Record<string, string> | null {
  const key = Deno.env.get("GENIUSPAY_API_KEY")?.trim(), secret = Deno.env.get("GENIUSPAY_API_SECRET")?.trim();
  if (!key || !secret) return null;
  return { "X-API-Key": key, "X-API-Secret": secret, "Content-Type": "application/json", Accept: "application/json" };
}

// Vrai seulement si le compte Treblo peut livrer un pack entier.
async function canDeliver(key: string, n: number) {
  try {
    const r = await fetch("https://api.treblo.com/v1/credits/balance", { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) return false;
    const d = await r.json();
    return (d.num_credits || 0) + (d.num_credits_payg || 0) >= n * 100;
  } catch { return false; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  if (!user) return reply({ error: "Connexion requise." }, 401);
  const b = await req.json();
  const table = () => db.from("music_generations");
  const admin = user.app_metadata?.admin === true;
  // Chanson offerte : une par inscrit (e-mail confirmé), 5 par jour au total.
  const offrable = !admin && !!user.email_confirmed_at;
  const balance = async () => {
    // Accès gratuit admin : app_metadata n'est modifiable que côté serveur.
    if (admin) return 9999;
    const paid = await db.from("music_payments").select("chansons").eq("user_id", user.id).eq("paid", true);
    const all = await table().select("cout").eq("user_id", user.id).eq("gratuit", false).neq("status", "FAILURE");
    if (paid.error || all.error) throw new Error("base");
    // Une chanson avec la voix du client compte deux crédits.
    return (paid.data || []).reduce((n, p) => n + p.chansons, 0) - (all.data || []).reduce((n, g) => n + (g.cout || 1), 0);
  };

  if (b.action === "pay" || b.action === "balance") {
    const genius = geniusHeaders();
    if (b.action === "pay") {
      // Pas d'encaissement tant que le moteur musical n'est pas configuré.
      const treblo = Deno.env.get("TREBLO_API_KEY")?.trim();
      if (!genius || !treblo) return reply({ error: "Paiement pas encore ouvert." }, 503);
      const montant = Number(b.pack) || 1000, chansons = PACKS[montant];
      if (!chansons) return reply({ error: "Pack inconnu." }, 400);
      if (!(await canDeliver(treblo, chansons))) return reply({ error: "Paiement momentanément indisponible. Réessayez plus tard." }, 503);
      // Au plus 5 liens de paiement non réglés par heure et par client.
      const recents = await db.from("music_payments").select("sira_id", { count: "exact", head: true }).eq("user_id", user.id).eq("paid", false).gte("created_at", new Date(Date.now() - 36e5).toISOString());
      if (recents.error) return reply({ error: "Base indisponible." }, 500);
      if ((recents.count ?? 0) >= 5) return reply({ error: "Trop de tentatives de paiement. Réessayez dans une heure." }, 429);
      // Sans payment_method : le client choisit son moyen de paiement sur la page GeniusPay.
      const r = await fetch(GENIUS, { method: "POST", headers: genius, body: JSON.stringify({
        amount: montant, currency: "XOF", description: `TubeTop : ${chansons} chansons`,
        customer: { email: user.email }, success_url: SITE, error_url: SITE, metadata: { user_id: user.id },
      }) });
      const d = await r.json().catch(() => ({}));
      const reference = d.data?.reference, url = d.data?.checkout_url || d.data?.payment_url;
      if (!r.ok || !reference || !url) {
        console.log("geniuspay", r.status, JSON.stringify(d).slice(0, 500));
        const code = admin ? ` (admin : GeniusPay ${r.status} ${d.error?.code || ""})` : "";
        return reply({ error: `Paiement refusé. Réessayez plus tard.${code}` }, 502);
      }
      const { error } = await db.from("music_payments").insert({ sira_id: reference, user_id: user.id, montant, chansons });
      if (error) return reply({ error: "Paiement non enregistré. Ne payez pas." }, 500);
      return reply({ ok: true, url });
    }
    let waiting = false;
    if (genius) {
      // Le lien GeniusPay expire après 24 h ; marge pour les confirmations tardives.
      const since = new Date(Date.now() - 2 * 864e5).toISOString();
      const { data: open } = await db.from("music_payments").select("sira_id,montant").eq("user_id", user.id).eq("paid", false).gte("created_at", since);
      for (const p of open || []) {
        try {
          const r = await fetch(`${GENIUS}/${encodeURIComponent(p.sira_id)}`, { headers: genius });
          if (r.status === 404) continue;
          const d = (await r.json()).data;
          // Les paiements de test (sandbox) ne donnent jamais de crédits.
          if (d?.status === "completed" && Number(d.amount) === p.montant && d.environment !== "sandbox") {
            await db.from("music_payments").update({ paid: true }).eq("sira_id", p.sira_id);
          } else if (!["completed", "failed", "cancelled", "expired", "refunded"].includes(d?.status)) waiting = true;
        } catch { waiting = true; }
      }
    }
    const offert = offrable && (await db.rpc("gratuit_dispo", { p_user: user.id })).data === true;
    return reply({ credits: await balance(), waiting, offert });
  }
  const key = Deno.env.get("TREBLO_API_KEY")?.trim();
  if (!key) return reply({ error: "Moteur musical non configuré." }, 503);
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  if (b.task_id) {
    const { data: row } = await table().select("*").eq("task_id", b.task_id).eq("user_id", user.id).single();
    if (!row) return reply({ error: "Création introuvable." }, 404);
    const r = await fetch(`${API}/status/${encodeURIComponent(row.task_id)}`, { headers });
    const s = await r.json();
    if (!r.ok) return reply({ error: "Vérification impossible." }, 502);
    const status = typeof s === "string" ? s : s.status || row.status;
    let song_url = row.song_url;
    if (status === "SUCCESS") {
      const res = await fetch(`${API}/${encodeURIComponent(row.task_id)}`, { headers });
      if (!res.ok) return reply({ error: "Récupération impossible." }, 502);
      const p = (await res.json()).song_paths || [];
      song_url = Array.isArray(p) ? p[0] : p.mp3 || p.ogg;
    }
    await table().update({ status, song_url }).eq("id", row.id);
    return reply({ status, song_url });
  }

  const prompt = String(b.prompt || "").slice(0, 1000), lyrics = String(b.lyrics || "").trim().slice(0, 4000);
  // Voix du client : WAV en base64, de 10 à 75 secondes, avec son accord.
  let voix = typeof b.voix === "string" ? b.voix : "";
  // Voix du catalogue : autorisation revérifiée à chaque génération.
  let art: { user_id: string; tarif: number; traite: string } | null = null;
  if (b.artiste) {
    if (b.instrumental) return reply({ error: "Une chanson instrumentale n'utilise pas de voix." }, 400);
    art = (await db.from("voice_artists").select("user_id,tarif,traite").eq("user_id", b.artiste).eq("actif", true).eq("suspendu_admin", false).gt("expire_le", new Date().toISOString()).maybeSingle()).data;
    if (!art) return reply({ error: "Cette voix n'est plus disponible." }, 410);
    if (b.tarif !== art.tarif) return reply({ error: "Le tarif a changé. Choisissez de nouveau la voix." }, 409);
    const f = await db.storage.from("voix").download(art.traite);
    if (f.error) return reply({ error: "Voix indisponible." }, 500);
    const u = new Uint8Array(await f.data.arrayBuffer());
    let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    voix = btoa(s);
  }
  if (voix) {
    if (!art && b.accord !== true) return reply({ error: "Confirmez que c'est votre voix ou que vous avez l'accord de la personne." }, 400);
    if (b.instrumental) return reply({ error: "Une chanson instrumentale n'utilise pas de voix." }, 400);
    if (voix.length < 580000 || voix.length > 4500000) return reply({ error: "La voix doit durer entre 10 et 75 secondes." }, 400);
  }
  // La ligne est réservée avant de compter, pour bloquer les envois simultanés.
  const { data: row, error } = await table().insert({ user_id: user.id, prompt, cout: art ? art.tarif : voix ? 2 : 1, voice_artist_id: art?.user_id ?? null,
    // 80 % du supplément (crédits au-delà du premier), à 300 FCFA nets par crédit.
    gain: art && !admin && art.user_id !== user.id ? (art.tarif - 1) * 240 : 0 }).select("id").single();
  if (error) return reply({ error: "Base de données non prête." }, 500);
  const cancel = async (msg: string, code: number) => { await table().delete().eq("id", row.id); return reply({ error: msg }, code); };
  // La voix du client n'est jamais offerte.
  const offert = !voix && offrable && (await db.rpc("prendre_gratuit", { p_user: user.id, p_id: row.id })).data === true;
  if (!offert && (await balance()) < 0) return cancel(voix ? `Il faut ${art ? art.tarif : 2} crédits pour cette voix.` : "Plus de crédits : achetez un pack de chansons.", 402);
  const r = await fetch(`${API}/v3${voix ? "/reference" : ""}`, { method: "POST", headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ prompt, instrumental: !!b.instrumental, length_range: b.court ? [30, 60] : [150, 210], ...(lyrics && !b.instrumental ? { lyrics } : {}),
      ...(voix ? { audio_base64: voix, reference_mode: "voice", voice_from_song: false } : {}) }) });
  const raw = await r.text();
  let d: any = {};
  try { d = JSON.parse(raw); } catch { /* réponse non JSON */ }
  const task_id = d.task_ids?.[0] || d.task_id;
  if (!r.ok || !task_id) {
    console.log("treblo", r.status, raw.slice(0, 500));
    // Message simple pour le client ; seul l'admin voit le code d'erreur.
    const code = admin ? ` (admin : erreur Treblo ${r.status})` : "";
    return cancel(`La génération n'est pas possible pour le moment. Veuillez réessayer plus tard.${code}`, 502);
  }
  await table().update({ task_id }).eq("id", row.id);
  return reply({ task_id });
});
