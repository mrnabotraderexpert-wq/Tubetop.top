"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav, ImageUpload } from "@/components/ui";

// Publicités gérées par l'admin (table advertisements). Différent du sponsoring :
// - sponsoring = logos « Partenaires » et ajout à la cagnotte d'un défi, payés via Maya-Pay ;
// - publicité = bannière image + lien publiée par l'admin, toujours marquée « Publicité ».
type Row = Record<string, any>;
const PLACEMENTS: [string, string][] = [
  ["home_banner", "Accueil — bannière en haut de page"],
  ["feed_inline", "Accueil — sous les vidéos populaires"],
  ["category_banner", "Page Challenges — bannière"],
  ["creator_dashboard", "Espace créateur — bannière"],
];
const PL: Record<string, string> = Object.fromEntries(PLACEMENTS);
const ST: Record<string, string> = { active: "En ligne", paused: "En pause", ended: "Terminée", draft: "Brouillon", pending_review: "À valider", rejected: "Refusée" };
const fmtD = (d?: string | null) => (d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default function AdminPubs() {
  const [ok, setOk] = useState<boolean | undefined>(undefined); const [msg, setMsg] = useState("");
  const [list, setList] = useState<Row[]>([]);
  const [title, setTitle] = useState(""); const [img, setImg] = useState(""); const [url, setUrl] = useState("");
  const [pl, setPl] = useState(PLACEMENTS[0][0]); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); if (!s.session) return setOk(false);
    const { data: adm } = await supabase.rpc("tubetop_is_admin"); if (!adm) return setOk(false); setOk(true);
    const { data } = await supabase.from("advertisements").select("*").order("created_at", { ascending: false }).limit(100);
    setList((data ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function publish() {
    const t = title.trim(); const u = url.trim();
    if (t.length < 2 || t.length > 150) return setMsg("Le titre doit faire entre 2 et 150 caractères.");
    if (!/^https:\/\/\S+$/.test(u)) return setMsg("Le lien doit commencer par https://");
    const s = from ? new Date(from) : null; const e = to ? new Date(to) : null;
    if (e && e.getTime() <= Date.now()) return setMsg("La date de fin est déjà passée.");
    if (s && e && e.getTime() <= s.getTime()) return setMsg("La date de fin doit être après la date de début.");
    setBusy(true);
    const { error } = await supabase.from("advertisements").insert({
      title: t, image_url: img || null, target_url: u, placement: pl,
      starts_at: s ? s.toISOString() : null, ends_at: e ? e.toISOString() : null, status: "active", is_labeled: true,
    });
    setBusy(false);
    if (error) return setMsg(error.message);
    setTitle(""); setImg(""); setUrl(""); setFrom(""); setTo(""); setMsg("Publicité publiée."); load();
  }
  async function setStatus(id: string, status: string, okMsg: string) {
    const { error } = await supabase.from("advertisements").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    setMsg(error ? error.message : okMsg); load();
  }
  async function remove(id: string) {
    if (!confirm("Supprimer définitivement cette publicité ?")) return;
    const { error } = await supabase.from("advertisements").delete().eq("id", id);
    setMsg(error ? error.message : "Publicité supprimée."); load();
  }

  if (!ok) return <Shell><h2>Admin — Publicités</h2><p className="tt-msg">Réservé aux administrateurs. Connectez-vous depuis la page Challenges de l’administration.</p></Shell>;
  const now = Date.now();
  const live = (a: Row) => a.status === "active" && (!a.starts_at || new Date(a.starts_at).getTime() <= now) && (!a.ends_at || new Date(a.ends_at).getTime() > now);
  return (
    <Shell><AdminNav active="/admin/publicites" /><h2>Publicités</h2>
      <p className="tt-msg">{msg}</p>
      <div className="tt-box"><div className="tt-form"><b>Publier une publicité</b>
        <small style={{ color: "var(--mut)" }}>Différent du sponsoring : ici vous publiez vous-même une bannière avec un lien. Elle s’affiche avec la mention « Publicité ».</small>
        <input placeholder="Titre de la publicité" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
        <ImageUpload value={img} onChange={setImg} label="Ajouter l’image de la bannière" />
        <input placeholder="Lien de destination (https://…)" inputMode="url" maxLength={500} value={url} onChange={(e) => setUrl(e.target.value)} />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Où l’afficher
          <select value={pl} onChange={(e) => setPl(e.target.value)}>{PLACEMENTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Début (vide = tout de suite)<input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin (vide = jusqu’à ce que vous l’arrêtiez)<input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button className="tt-btn red" disabled={busy} onClick={publish}>{busy ? "Publication…" : "Publier la publicité"}</button>
      </div></div>
      <div className="tt-box"><b>Mes publicités ({list.length})</b>
        {list.length === 0 && <p className="tt-msg">Aucune publicité pour le moment. Publiez la première ci-dessus.</p>}
        {list.map((a) => (
          <div key={a.id} style={{ margin: "12px 0", display: "grid", gap: 6 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {a.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.image_url} alt="" style={{ width: 96, height: 54, objectFit: "cover", borderRadius: 8, flex: "none" }} />}
              <div style={{ minWidth: 0 }}>
                <b>{a.title}</b><br />
                <small style={{ color: "var(--mut)" }}>
                  {PL[a.placement] ?? a.placement} · {live(a) ? "En ligne maintenant" : ST[a.status] ?? a.status} · du {fmtD(a.starts_at)} au {fmtD(a.ends_at)} · <a href={a.target_url} target="_blank" rel="noopener noreferrer">lien</a>
                </small>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {a.status === "active"
                ? <button className="tt-btn" onClick={() => setStatus(a.id, "paused", "Publicité mise en pause.")}>Mettre en pause</button>
                : a.status !== "ended" && <button className="tt-btn red" onClick={() => setStatus(a.id, "active", "Publicité remise en ligne.")}>Mettre en ligne</button>}
              {a.status !== "ended" && <button className="tt-btn" onClick={() => setStatus(a.id, "ended", "Publicité terminée.")}>Terminer</button>}
              <button className="tt-btn" onClick={() => remove(a.id)}>Supprimer</button>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
