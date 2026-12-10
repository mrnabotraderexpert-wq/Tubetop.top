"use client";
import { useCallback, useEffect, useState } from "react";
import TikTokLogin from "@/components/TikTokLogin";
import TikTokVideos from "@/components/TikTokVideos";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shell, fmt, AdSlot } from "@/components/ui";

type Cr = { id: string; handle: string; public_name: string; country_code: string | null; crown_category: string | null };
type V = { id: string; title: string; platform: "youtube" | "tiktok"; url: string; status: string; thumbnail_url: string | null };
type Parsed = { platform: "youtube" | "tiktok"; external_id: string; url: string; is_short: boolean; thumbnail_url: string | null } | null;

// Numéro malien à 8 chiffres (accepte +223, 00223, espaces, tirets)
function phone8(v: string): string | null {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("00223")) d = d.slice(5);
  else if (d.startsWith("223") && d.length === 11) d = d.slice(3);
  return /^\d{8}$/.test(d) ? d : null;
}
const RESERVED = ["admin", "api", "creator", "video", "youtube", "tiktok", "trending", "login", "signup", "settings", "dashboard", "search", "category", "country", "promote", "legal", "support"];
const ERR: Record<string, string> = {
  active_video_limit_reached: "Vous avez atteint le nombre maximum de vidéos actives. Masquez ou supprimez-en une pour en ajouter une autre.",
  duplicate: "Ce contenu est déjà présent dans le catalogue.",
  creator_profiles_handle: "Ce nom d’utilisateur est déjà pris.",
  choose_king_or_queen: "Choisissez d’abord Roi ou Reine ci-dessus.",
  country_required: "Votre profil créateur est incomplet. Rechargez la page puis réessayez.",
  reference_too_short: "Référence trop courte : collez la référence complète de votre paiement.",
  maya_not_configured: "Le paiement automatique n’est pas encore ouvert. Réessayez plus tard.",
  mali_only: "La couronne est réservée aux créateurs du Mali.",
  tiktok_required: "Ajoutez d’abord une vidéo TikTok par son lien (ou connectez TikTok) : votre score est calculé sur ses statistiques TikTok.",
  bad_address: "Numéro de réception invalide : saisissez votre numéro Orange ou Moov Money à 8 chiffres (ex. 76 00 00 00).",
  no_creator_profile: "Créez d’abord votre profil créateur.",
  login_required: "Votre session a expiré : reconnectez-vous.",
  maya_bad_response: "Le service de paiement ne répond pas correctement. Réessayez dans un instant.",
  already_approved: "Votre participation de cette semaine est déjà validée.",
};
const explain = (m: string) => Object.entries(ERR).find(([k]) => m.includes(k))?.[1] ?? (m.includes("duplicate key") ? (m.includes("handle") ? ERR.creator_profiles_handle : ERR.duplicate) : m);

function parseLink(raw: string): Parsed {
  let u: URL; try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const h = u.hostname.replace(/^www\.|^m\./, "");
  if (h === "youtu.be") { const id = u.pathname.slice(1).split("/")[0]; return id ? yt(id, false, u.href) : null; }
  if (h === "youtube.com") {
    if (u.pathname.startsWith("/shorts/")) return yt(u.pathname.split("/")[2], true, u.href);
    if (u.pathname.startsWith("/embed/")) return yt(u.pathname.split("/")[2], false, u.href);
    const id = u.searchParams.get("v"); return id ? yt(id, false, u.href) : null;
  }
  if (h.endsWith("tiktok.com")) {
    const m = u.pathname.match(/\/video\/(\d+)/);
    return m ? { platform: "tiktok", external_id: m[1], url: u.origin + u.pathname, is_short: true, thumbnail_url: null } : null;
  }
  return null;
}
function yt(id: string, short: boolean, url: string): Parsed {
  if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
  return { platform: "youtube", external_id: id, url, is_short: short, thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}

export default function MesContenus() {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [cr, setCr] = useState<Cr | null | undefined>(undefined);
  const [vids, setVids] = useState<V[]>([]);
  const [crown, setCrown] = useState(""); const [handle, setHandle] = useState(""); const [name, setName] = useState(""); const [bio, setBio] = useState("");
  const [link, setLink] = useState(""); const [title, setTitle] = useState("");
  const [pay, setPay] = useState<any>(null); const [payUrl, setPayUrl] = useState(""); const [addr, setAddr] = useState(""); const [gains, setGains] = useState<any[]>([])
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const id = s.session?.user.id ?? null; setUid(id); if (!id) return;
    const { data: c } = await supabase.from("creator_profiles").select("id,handle,public_name,country_code,crown_category").eq("user_id", id).maybeSingle();
    if (c && c.country_code !== "ML") { await supabase.from("creator_profiles").update({ country_code: "ML" }).eq("id", c.id); c.country_code = "ML"; }
    setCr(c as Cr | null); if (!c) return;
    const { data: v } = await supabase.from("videos").select("id,title,platform,url,status,thumbnail_url").eq("creator_id", c.id).order("created_at", { ascending: false });
    setVids((v ?? []) as V[]);
    const { data: g } = await supabase.from("crown_payouts").select("week_start,crown,amount,currency,status").order("week_start", { ascending: false });
    setGains(g ?? []);
    const { data: p } = await supabase.rpc("tubetop_crown_payment_info");
    setPay(Array.isArray(p) ? p[0] ?? null : p ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }
  async function signup() {
    if (pwd.length < 8) return setMsg("Mot de passe : 8 caractères minimum.");
    const { data, error } = await supabase.auth.signUp({ email, password: pwd });
    if (error) return setMsg(error.message);
    if (data.session) { setMsg(""); load(); } else setMsg("Compte créé. Vérifiez votre e-mail pour confirmer, puis cliquez sur Connexion.");
  }
  async function logout() { await supabase.auth.signOut(); setCr(undefined); setUid(null); }

  async function createProfile() {
    const h = handle.trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,30}$/.test(h)) return setMsg("Nom d’utilisateur : 3 à 30 caractères (lettres minuscules, chiffres, - ou _).");
    if (RESERVED.includes(h)) return setMsg("Ce nom d’utilisateur est réservé.");
    if (name.trim().length < 2 || name.trim().length > 80) return setMsg("Nom public : 2 à 80 caractères.");
    setBusy(true);
    const { error } = await supabase.from("creator_profiles").insert({ user_id: uid, handle: h, public_name: name.trim(), bio: bio.trim() || null, country_code: "ML", crown_category: crown || null });
    setBusy(false);
    if (error) return setMsg(explain(error.message));
    setMsg("Profil créé."); load();
  }

  async function lookupTitle(p: NonNullable<Parsed>) {
    try {
      const api = p.platform === "youtube" ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(p.url)}` : `https://www.tiktok.com/oembed?url=${encodeURIComponent(p.url)}`;
      const r = await fetch(api); if (!r.ok) return null; const j = await r.json();
      return { title: (j.title as string) || null, thumb: (j.thumbnail_url as string) || null };
    } catch { return null; }
  }
  async function addVideo() {
    if (!cr) return;
    const p = parseLink(link);
    if (!p) return setMsg("Lien non reconnu. Collez le lien complet (https://) d’une vidéo YouTube ou d’une publication TikTok.");
    setBusy(true); setMsg("");
    let t = title.trim(); let thumb = p.thumbnail_url;
    if (!t || !thumb) { const info = await lookupTitle(p); if (info) { t = t || info.title || ""; thumb = thumb || info.thumb; } }
    if (!t) { setBusy(false); return setMsg("Titre introuvable automatiquement : saisissez le titre de la vidéo ci-dessus."); }
    const { data: ins, error } = await supabase.from("videos").insert({
      creator_id: cr.id, platform: p.platform, external_id: p.external_id, url: p.url, title: t.slice(0, 200),
      thumbnail_url: thumb, is_short: p.is_short, country_code: cr.country_code, status: "active",
    }).select("id").single();
    if (error) { setBusy(false); return setMsg(explain(error.message)); }
    let note = "Vidéo ajoutée au catalogue.";
    if (p.platform === "tiktok" && ins) { const r = await linkStats(ins.id); note += r.ok ? ` Statistiques TikTok lues : ${fmt(r.views)} vues, ${fmt(r.likes)} j’aime, ${fmt(r.shares)} partages.` : ` Statistiques non lues : ${r.msg}`; }
    setBusy(false);
    setLink(""); setTitle(""); setMsg(note); load();
  }
  // Statistiques TikTok lues à partir du simple lien de la vidéo (sans connexion TikTok)
  const LS: Record<string, string> = { tiktok_blocked: "TikTok n’a pas répondu pour le moment, réessayez plus tard.", video_not_found: "TikTok ne trouve pas cette vidéo (privée ou supprimée ?).", video_taken: "Cette vidéo est déjà liée à un autre compte.", video_mismatch: "Le lien ne correspond pas à cette vidéo.", forbidden: "Cette vidéo n’est pas la vôtre." };
  async function linkStats(id: string): Promise<{ ok: boolean; views: number; likes: number; shares: number; msg: string }> {
    const { data, error } = await supabase.functions.invoke("tiktok-link-stats", { body: { action: "refresh", video_id: id } });
    if (!error && data?.ok) return { ok: true, views: Number(data.views ?? 0), likes: Number(data.likes ?? 0), shares: Number(data.shares ?? 0), msg: "" };
    let code = data?.error as string | undefined;
    if (!code) { try { code = (await (error as any).context.json()).error; } catch { /* inconnu */ } }
    return { ok: false, views: 0, likes: 0, shares: 0, msg: LS[code ?? ""] ?? ("lecture impossible pour le moment" + (code ? " (" + code + ")." : ".")) };
  }
  async function refreshStats(v: V) {
    setMsg("Lecture des statistiques TikTok…");
    const r = await linkStats(v.id);
    setMsg(r.ok ? `Statistiques actualisées : ${fmt(r.views)} vues, ${fmt(r.likes)} j’aime, ${fmt(r.shares)} partages.` : `Statistiques non lues : ${r.msg}`);
  }
  // Actualisation automatique : à l'ouverture de l'espace, les vidéos TikTok dont les chiffres datent de plus de 15 min sont relues une par une
  useEffect(() => {
    const tk = vids.filter((v) => v.platform === "tiktok" && v.status === "active").slice(0, 10);
    if (!tk.length) return;
    let stop = false;
    (async () => {
      for (const v of tk) {
        if (stop) return;
        const k = "tt-vs-" + v.id;
        try { if (Date.now() - Number(localStorage.getItem(k) ?? 0) < 15 * 60000) continue; localStorage.setItem(k, String(Date.now())); } catch { /* stockage indisponible */ }
        await linkStats(v.id);
        await new Promise((r) => setTimeout(r, 700));
      }
    })();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vids.map((v) => v.id).join(",")]);
  async function setCrownCat(v: string) {
    if (!cr) return;
    const { error } = await supabase.from("creator_profiles").update({ crown_category: v || null }).eq("id", cr.id);
    if (error) setMsg(explain(error.message)); else load();
  }
  async function fnError(error: any): Promise<string> {
    try { const j = await error.context.json(); return explain(String(j.error ?? error.message)); } catch { return explain(String(error?.message ?? error)); }
  }
  async function payMaya() {
    const num = phone8(addr);
    if (!num) return setMsg(ERR.bad_address);
    setBusy(true); setMsg("");
    const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "create", address: num } });
    setBusy(false);
    if (error) return setMsg(await fnError(error));
    if (data?.status === "approved") { setMsg("Participation déjà validée."); return load(); }
    if (data?.pay_url) { setPayUrl(data.pay_url); setMsg(`Ouvrez la page de paiement, payez ${fmt(Number(pay?.amount ?? 1100))} FCFA, collez le SMS de confirmation sur Maya-Pay, puis revenez ici : la validation est automatique.`); }
    load();
  }
  useEffect(() => {
    if (!payUrl && pay?.entry_status !== "pending") return;
    const t = setInterval(async () => { await supabase.functions.invoke("crown-maya", { body: { action: "sync" } }); load(); }, 6000);
    return () => clearInterval(t);
  }, [payUrl, pay?.entry_status, load]);
  async function toggle(v: V) {
    const { error } = await supabase.from("videos").update({ status: v.status === "active" ? "hidden" : "active" }).eq("id", v.id);
    if (error) setMsg(explain(error.message)); else load();
  }
  async function del(v: V) {
    if (!confirm("Supprimer définitivement cette vidéo du catalogue ?")) return;
    const { error } = await supabase.from("videos").delete().eq("id", v.id);
    if (error) setMsg(explain(error.message)); else load();
  }

  if (uid === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!uid) return (
    <Shell><h2>Espace créateur</h2>
      <div className="tt-box"><div className="tt-form">
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Mot de passe" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="tt-btn red" onClick={login}>Connexion</button>
        <button className="tt-btn" onClick={signup}>Créer un compte</button>
        <TikTokLogin />
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p></div></div></Shell>
  );
  if (cr === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!cr) return (
    <Shell><h2>Créer mon profil créateur</h2>
      <div className="tt-box"><div className="tt-form">
        <input placeholder="Nom d’utilisateur (ex. mon-nom)" maxLength={30} value={handle} onChange={(e) => setHandle(e.target.value)} />
        <input placeholder="Nom public" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <select value={crown} onChange={(e) => setCrown(e.target.value)}><option value="">Concours Roi / Reine de la semaine : ne pas participer</option><option value="king">Je participe comme Roi</option><option value="queen">Je participe comme Reine</option></select>
        <textarea placeholder="Présentation (facultatif, 1000 caractères max)" maxLength={1000} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        <button className="tt-btn red" disabled={busy} onClick={createProfile}>Créer mon profil</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p></div></div>
      <button className="tt-btn" onClick={logout}>Déconnexion</button></Shell>
  );
  return (
    <Shell><h2>Mes contenus — {cr.public_name}</h2>
      <p><Link className="tt-btn" href={`/creator?h=${encodeURIComponent(cr.handle)}`}>Voir mon profil public</Link>{" "}
        <Link className="tt-btn" href="/dashboard/links">Mes liens promo</Link></p>
      <AdSlot placement="creator_dashboard" />
      <>
      <div className="tt-box"><div className="tt-form">
        <b>Roi / Reine de la semaine</b>
        <select value={cr.crown_category ?? ""} onChange={(e) => setCrownCat(e.target.value)}>
          <option value="">Ne pas participer</option><option value="king">Participer comme Roi</option><option value="queen">Participer comme Reine</option></select>
        <small style={{ color: "var(--mut)" }}>Le créateur qui a le meilleur score TikTok de la semaine (vues + 3 × j’aime + 5 × partages) dans chaque catégorie reçoit la couronne automatiquement.</small>
      </div></div>
      </>
      {gains.length > 0 && <div className="tt-box"><b>Mes gains</b>{gains.map((g, i) => <div key={i} style={{ fontSize: 13 }}>Semaine du {g.week_start} · {g.crown === "king" ? "Roi" : "Reine"} · {g.amount} {g.currency} · {g.status === "paid" ? "payé" : "à payer"}</div>)}</div>}
      {cr.crown_category && pay && <div className="tt-box"><div className="tt-form">
        <b>Participation de la semaine</b>
        {pay.entry_status === "approved"
          ? <span className="tt-st approved">Participation validée pour cette semaine</span>
          : <>
            {pay.currency && pay.currency !== "XOF" && <p className="tt-msg" style={{ margin: 0 }}>Le paiement de la participation se fait uniquement par Maya-Pay (Orange Money ou Moov Money) et n’est pas encore disponible hors du Mali.</p>}
            <p style={{ margin: 0 }}>Montant : <b>{fmt(Number(pay?.amount ?? 1100))} FCFA (Orange Money ou Moov Money)</b></p>
            <input type="tel" inputMode="numeric" autoComplete="tel" placeholder="Votre numéro Orange/Moov pour recevoir vos gains (ex. 76 00 00 00)" value={addr} onChange={(e) => setAddr(e.target.value)} />
            <button className="tt-btn red" disabled={busy} onClick={payMaya}>{busy ? "Préparation…" : `Payer ${fmt(Number(pay?.amount ?? 1100))} FCFA avec Maya-Pay`}</button>
            {payUrl && <a className="tt-btn" href={payUrl} target="_blank" rel="noopener noreferrer">Ouvrir la page de paiement</a>}
            {pay.entry_status === "pending" && <span className="tt-st pending">En attente de la confirmation du paiement</span>}
            {pay.entry_status === "rejected" && <span className="tt-st rejected">Refusée{pay.rejection_reason ? ` : ${pay.rejection_reason}` : ""}</span>}
          </>}
        <small style={{ color: "var(--mut)" }}>La participation vaut pour la semaine en cours (lundi à dimanche) et se renouvelle chaque semaine. 70 % des participations sont reversées aux gagnants (Roi et Reine), 30 % à la plateforme. Les gains sont envoyés au numéro indiqué.</small>
      </div></div>}
      <TikTokVideos creator={cr} onAdded={load} />
      <div className="tt-box"><div className="tt-form">
        <b>Ajouter une vidéo</b>
        <input placeholder="Lien YouTube ou TikTok (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
        <input placeholder="Titre (facultatif : rempli automatiquement si possible)" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="tt-btn red" disabled={busy} onClick={addVideo}>{busy ? "Ajout…" : "Ajouter au catalogue"}</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        <small style={{ color: "var(--mut)" }}>Vidéo TikTok : ses statistiques (vues, j’aime, partages) sont lues automatiquement à partir du lien, sans connexion TikTok. La vidéo reste hébergée sur YouTube ou TikTok et s’affiche avec leur lecteur officiel. N’ajoutez que vos propres contenus. Elle est publiée immédiatement ; TUBETOP peut la retirer en cas de signalement.</small>
      </div></div>
      {vids.map((v) => <div className="tt-box" key={v.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 180 }}><b>{v.title}</b><div style={{ color: "var(--mut)", fontSize: 12 }}>{v.platform === "youtube" ? "YouTube" : "TikTok"}</div></div>
        <span className={"tt-st " + (v.status === "active" ? "approved" : "pending")}>{v.status === "active" ? "Publié" : v.status === "hidden" ? "Masqué" : "Retiré"}</span>
        {v.platform === "tiktok" && <button className="tt-btn" onClick={() => refreshStats(v)}>Actualiser les stats</button>}
        {(v.status === "active" || v.status === "hidden") && <button className="tt-btn" onClick={() => toggle(v)}>{v.status === "active" ? "Masquer" : "Publier"}</button>}
        <button className="tt-btn" onClick={() => del(v)}>Supprimer</button>
      </div>)}
      {!vids.length && <p className="tt-msg">Aucune vidéo pour le moment.</p>}
      <button className="tt-btn" onClick={logout}>Déconnexion</button>
    </Shell>
  );
}
