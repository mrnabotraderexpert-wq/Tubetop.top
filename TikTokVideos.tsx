"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fmt } from "@/components/ui";
import TikTokLogin from "@/components/TikTokLogin";

// À placer dans l'espace créateur (p-contenus.tsx) : <TikTokVideos />
// Synchronise mes vidéos TikTok (vraies stats) et les lit dans le lecteur officiel, sans quitter le site.
type TV = { share_url?: string | null; external_id: string; title: string | null; cover_image_url: string | null; embed_link: string | null; view_count: number; like_count: number; comment_count: number; share_count: number };

export default function TikTokVideos({ creator, onAdded }: { creator?: { id: string; country_code: string | null } | null; onAdded?: () => void } = {}) {
  const [added, setAdded] = useState<string[]>([]); const [adding, setAdding] = useState<string | null>(null); const [addMsg, setAddMsg] = useState("");
  const [list, setList] = useState<TV[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [open, setOpen] = useState<string | null>(null); const [notConn, setNotConn] = useState(false);
  async function sync() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.functions.invoke("tiktok-sync");
    setBusy(false);
    if (error || !data?.videos) {
      let code = ""; try { code = (await (error as any).context.json()).error; } catch { /* ignore */ }
      const nc = code === "tiktok_not_connected" || code === "tiktok_reconnect"; setNotConn(nc);
      return setMsg(nc ? "Autorisez TUBETOP à lire vos vidéos et leurs statistiques TikTok pour participer au challenge." : "Synchronisation impossible pour le moment" + (code ? " (" + code + ")." : "."));
    }
    setNotConn(false); setList(data.videos);
  }
  async function addToCatalog(v: TV) {
    if (!creator) return;
    setAdding(v.external_id); setAddMsg("");
    let url = `https://www.tiktok.com/video/${v.external_id}`;
    try { if (v.share_url) { const u = new URL(v.share_url); url = u.origin + u.pathname; } } catch { /* garde l'URL par défaut */ }
    const { error } = await supabase.from("videos").insert({
      creator_id: creator.id, platform: "tiktok", external_id: v.external_id, url,
      title: (v.title || "Vidéo TikTok").slice(0, 200), thumbnail_url: v.cover_image_url,
      is_short: true, country_code: creator.country_code, status: "active",
    });
    setAdding(null);
    if (error && !String(error.message).includes("duplicate")) return setAddMsg("Ajout impossible pour le moment.");
    setAdded((a) => [...a, v.external_id]); setAddMsg(error ? "Cette vidéo est déjà dans le catalogue." : "Vidéo ajoutée au catalogue.");
    onAdded?.();
  }
  async function disconnect() {
    if (!confirm("Retirer l’accès TikTok et supprimer vos statistiques synchronisées ?")) return;
    await supabase.functions.invoke("tiktok-sync", { body: { action: "disconnect" } });
    setList([]); setNotConn(true); setMsg("Accès TikTok retiré.");
  }
  useEffect(() => { sync(); const t = setInterval(() => { if (document.visibilityState === "visible") sync(); }, 300000); return () => clearInterval(t); }, []);
  return (
    <div className="tt-box">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <b>Mes vidéos TikTok</b>
        {!notConn && <button className="tt-btn" disabled={busy} onClick={sync}>{busy ? "Synchronisation…" : "Actualiser les statistiques"}</button>}
      </div>
      {msg && <p className="tt-msg">{msg}</p>}
      {addMsg && <p className="tt-msg">{addMsg}</p>}
      {notConn && <TikTokLogin label="Autoriser TUBETOP à lire mes vidéos TikTok" />}
      <small style={{ color: "var(--mut)" }}>Données lues : liste de vos vidéos, leurs vues, j’aime, commentaires et partages (autorisation « video.list »), uniquement pour afficher vos vidéos et classer le challenge.</small>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", marginTop: 12 }}>
        {list.map((v) => (
          <div key={v.external_id}>
            {open === v.external_id
              ? <iframe src={v.embed_link ?? `https://www.tiktok.com/embed/v2/${v.external_id}`} allow="fullscreen" style={{ width: "100%", aspectRatio: "9/16", border: 0, borderRadius: 12 }} />
              : <button onClick={() => setOpen(v.external_id)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {v.cover_image_url && <img src={v.cover_image_url} alt="" style={{ width: "100%", aspectRatio: "9/16", objectFit: "cover", borderRadius: 12 }} />}
                </button>}
            <small style={{ color: "var(--mut)", display: "block", marginTop: 4 }}>{fmt(v.view_count)} vues · {fmt(v.like_count)} j’aime · {fmt(v.share_count)} partages</small>
            {creator && <button className="tt-btn" style={{ marginTop: 6, width: "100%" }} disabled={adding === v.external_id || added.includes(v.external_id)} onClick={() => addToCatalog(v)}>{added.includes(v.external_id) ? "Dans le catalogue ✓" : adding === v.external_id ? "Ajout…" : "Ajouter au catalogue"}</button>}
          </div>
        ))}
      </div>
      {!notConn && list.length > 0 && <button className="tt-btn" style={{ marginTop: 12 }} onClick={disconnect}>Retirer l’accès TikTok</button>}
    </div>
  );
}
