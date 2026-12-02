"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shell } from "@/components/ui";

type Cr = { id: string; handle: string; public_name: string; country_code: string | null };
type V = { id: string; title: string; platform: "youtube" | "tiktok"; url: string; status: string; thumbnail_url: string | null };
type Parsed = { platform: "youtube" | "tiktok"; external_id: string; url: string; is_short: boolean; thumbnail_url: string | null } | null;

const RESERVED = ["admin", "api", "creator", "video", "youtube", "tiktok", "trending", "login", "signup", "settings", "dashboard", "search", "category", "country", "promote", "legal", "support"];
const ERR: Record<string, string> = {
  active_video_limit_reached: "Vous avez atteint le nombre maximum de vidéos actives. Masquez ou supprimez-en une pour en ajouter une autre.",
  duplicate: "Ce contenu est déjà présent dans le catalogue.",
  creator_profiles_handle: "Ce nom d’utilisateur est déjà pris.",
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
  const [vids, setVids] = useState<V[]>([]); const [countries, setCountries] = useState<{ code: string; name_fr: string }[]>([]);
  const [handle, setHandle] = useState(""); const [name, setName] = useState(""); const [bio, setBio] = useState(""); const [cc, setCc] = useState("");
  const [link, setLink] = useState(""); const [title, setTitle] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const id = s.session?.user.id ?? null; setUid(id); if (!id) return;
    const { data: c } = await supabase.from("creator_profiles").select("id,handle,public_name,country_code").eq("user_id", id).maybeSingle();
    setCr(c as Cr | null); if (!c) return;
    const { data: v } = await supabase.from("videos").select("id,title,platform,url,status,thumbnail_url").eq("creator_id", c.id).order("created_at", { ascending: false });
    setVids((v ?? []) as V[]);
  }, []);
  useEffect(() => { load(); supabase.from("countries").select("code,name_fr").order("name_fr").then(({ data }) => setCountries((data ?? []) as any)); }, [load]);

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
    const { error } = await supabase.from("creator_profiles").insert({ user_id: uid, handle: h, public_name: name.trim(), bio: bio.trim() || null, country_code: cc || null });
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
    const { error } = await supabase.from("videos").insert({
      creator_id: cr.id, platform: p.platform, external_id: p.external_id, url: p.url, title: t.slice(0, 200),
      thumbnail_url: thumb, is_short: p.is_short, country_code: cr.country_code, status: "active",
    });
    setBusy(false);
    if (error) return setMsg(explain(error.message));
    setLink(""); setTitle(""); setMsg("Vidéo ajoutée au catalogue."); load();
  }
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
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p></div></div></Shell>
  );
  if (cr === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!cr) return (
    <Shell><h2>Créer mon profil créateur</h2>
      <div className="tt-box"><div className="tt-form">
        <input placeholder="Nom d’utilisateur (ex. mon-nom)" maxLength={30} value={handle} onChange={(e) => setHandle(e.target.value)} />
        <input placeholder="Nom public" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <select value={cc} onChange={(e) => setCc(e.target.value)}><option value="">Pays (facultatif)</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name_fr}</option>)}</select>
        <textarea placeholder="Présentation (facultatif, 1000 caractères max)" maxLength={1000} rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        <button className="tt-btn red" disabled={busy} onClick={createProfile}>Créer mon profil</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p></div></div>
      <button className="tt-btn" onClick={logout}>Déconnexion</button></Shell>
  );
  return (
    <Shell><h2>Mes contenus — {cr.public_name}</h2>
      <p><Link className="tt-btn" href={`/creator?h=${encodeURIComponent(cr.handle)}`}>Voir mon profil public</Link>{" "}
        <Link className="tt-btn" href="/dashboard/links">Mes liens promo</Link></p>
      <div className="tt-box"><div className="tt-form">
        <b>Ajouter une vidéo</b>
        <input placeholder="Lien YouTube ou TikTok (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
        <input placeholder="Titre (facultatif : rempli automatiquement si possible)" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="tt-btn red" disabled={busy} onClick={addVideo}>{busy ? "Ajout…" : "Ajouter au catalogue"}</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        <small style={{ color: "var(--mut)" }}>La vidéo reste hébergée sur YouTube ou TikTok et s’affiche avec leur lecteur officiel. N’ajoutez que vos propres contenus. Elle est publiée immédiatement ; TUBETOP peut la retirer en cas de signalement.</small>
      </div></div>
      {vids.map((v) => <div className="tt-box" key={v.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 180 }}><b>{v.title}</b><div style={{ color: "var(--mut)", fontSize: 12 }}>{v.platform === "youtube" ? "YouTube" : "TikTok"}</div></div>
        <span className={"tt-st " + (v.status === "active" ? "approved" : "pending")}>{v.status === "active" ? "Publié" : v.status === "hidden" ? "Masqué" : "Retiré"}</span>
        {(v.status === "active" || v.status === "hidden") && <button className="tt-btn" onClick={() => toggle(v)}>{v.status === "active" ? "Masquer" : "Publier"}</button>}
        <button className="tt-btn" onClick={() => del(v)}>Supprimer</button>
      </div>)}
      {!vids.length && <p className="tt-msg">Aucune vidéo pour le moment.</p>}
      <button className="tt-btn" onClick={logout}>Déconnexion</button>
    </Shell>
  );
}
