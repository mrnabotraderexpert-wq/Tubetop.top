"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Shell } from "@/components/ui";
import TikTokLogin from "@/components/TikTokLogin";

type L = { id: string; label: string; url: string; kind: string; status: "pending" | "approved" | "rejected"; rejection_reason: string | null };
const STATUS: Record<string, string> = { pending: "En attente de vérification", approved: "Publié", rejected: "Refusé" };
const ERR: Record<string, string> = {
  shortener_not_allowed: "Les liens raccourcis (bit.ly, tinyurl…) ne sont pas acceptés : utilisez l’adresse complète.",
  invalid_link_url: "Adresse invalide : elle doit commencer par https:// et ne contenir ni identifiants ni adresse IP.",
  link_limit_reached: "Vous avez atteint le nombre maximum de liens. Supprimez-en un pour en ajouter un autre.",
};

export default function CreatorLinks() {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [creator, setCreator] = useState<{ id: string; public_name: string } | null>(null);
  const [links, setLinks] = useState<L[]>([]); const [clicks, setClicks] = useState<Record<string, number>>({});
  const [label, setLabel] = useState(""); const [url, setUrl] = useState(""); const [kind, setKind] = useState("promo");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const id = s.session?.user.id ?? null; setUid(id); if (!id) return;
    const { data: c } = await supabase.from("creator_profiles").select("id,public_name").eq("user_id", id).maybeSingle();
    setCreator(c); if (!c) return;
    const { data: l } = await supabase.from("creator_links").select("id,label,url,kind,status,rejection_reason").eq("creator_id", c.id).order("created_at");
    setLinks((l ?? []) as L[]);
    const { data: st } = await supabase.rpc("tubetop_link_stats", { p_creator_id: c.id });
    setClicks(Object.fromEntries((st ?? []).map((r: any) => [r.link_id, Number(r.clicks)])));
  }, []);
  useEffect(() => { load(); }, [load]);

  const explain = (m: string) => Object.entries(ERR).find(([k]) => m.includes(k))?.[1] ?? m;
  async function signup() {
    if (pwd.length < 8) return setMsg("Mot de passe : 8 caractères minimum.");
    const { data, error } = await supabase.auth.signUp({ email, password: pwd });
    if (error) return setMsg(error.message);
    if (data.session) { setMsg(""); load(); } else setMsg("Compte créé. Vérifiez votre e-mail pour confirmer, puis cliquez sur Connexion.");
  }
  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }
  async function add() {
    if (!creator) return;
    const { error } = await supabase.from("creator_links").insert({ creator_id: creator.id, label: label.trim(), url: url.trim(), kind });
    if (error) return setMsg(explain(error.message));
    setLabel(""); setUrl(""); setMsg("Lien envoyé. Il sera publié après vérification (immédiatement pour les profils vérifiés)."); load();
  }
  async function del(id: string) { if (!confirm("Supprimer ce lien ?")) return; await supabase.from("creator_links").delete().eq("id", id); load(); }

  if (uid === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!uid) return <Shell><h2>Espace créateur</h2><div className="tt-form">
    <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
    <input type="password" placeholder="Mot de passe" value={pwd} onChange={(e) => setPwd(e.target.value)} />
    <button className="tt-btn red" onClick={login}>Connexion</button><button className="tt-btn" style={{ marginTop: 8 }} onClick={signup}>Créer un compte</button><div style={{ marginTop: 8 }}><TikTokLogin /></div><p className="tt-msg">{msg}</p></div></Shell>;
  if (!creator) return <Shell><h2>Mes liens promo</h2><p className="tt-msg">Aucun profil créateur n’est rattaché à votre compte. Créez d’abord votre profil créateur.</p><p><Link className="tt-btn red" href="/dashboard/contenus">Créer mon profil</Link></p></Shell>;

  return (
    <Shell>
      <h2>Mes liens promo — {creator.public_name}</h2>
      <p><Link className="tt-btn" href="/dashboard/contenus">Mes contenus</Link></p>
      <div className="tt-box"><div className="tt-form">
        <input placeholder="Texte du bouton (ex. Ma boutique)" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
        <input placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="promo">Promo / offre</option><option value="shop">Boutique</option><option value="music">Musique</option><option value="website">Site web</option><option value="other">Autre</option>
        </select>
        <button className="tt-btn red" onClick={add}>Ajouter le lien</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        <small style={{ color: "var(--mut)" }}>Règles : adresse https complète (pas de lien raccourci), 3 liens maximum, vérification avant publication. Les clics comptés sont ceux faits depuis TUBETOP, distincts des statistiques de votre site.</small>
      </div></div>
      {links.map((l) => <div className="tt-box" key={l.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 180 }}><b>{l.label}</b><div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>{l.url}</div>
          {l.status === "rejected" && l.rejection_reason && <div style={{ color: "var(--red)", fontSize: 12 }}>Motif : {l.rejection_reason}</div>}</div>
        <span className={"tt-st " + l.status}>{STATUS[l.status]}</span>
        <span style={{ color: "var(--mut)", fontSize: 12 }}>{clicks[l.id] ?? 0} clic(s) via TUBETOP</span>
        <button className="tt-btn" onClick={() => del(l.id)}>Supprimer</button>
      </div>)}
    </Shell>
  );
}
