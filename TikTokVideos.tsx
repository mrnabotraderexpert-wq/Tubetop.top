"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fmt } from "@/components/ui";
import TikTokLogin from "@/components/TikTokLogin";

// À placer dans l'espace créateur (p-contenus.tsx) : <TikTokVideos />
// Synchronise mes vidéos TikTok (vraies stats) et les lit dans le lecteur officiel, sans quitter le site.
type TV = { external_id: string; title: string | null; cover_image_url: string | null; embed_link: string | null; view_count: number; like_count: number; comment_count: number; share_count: number };

export default function TikTokVideos() {
  const [list, setList] = useState<TV[]>([]); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [open, setOpen] = useState<string | null>(null); const [notConn, setNotConn] = useState(false);
  async function sync() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.functions.invoke("tiktok-sync");
    setBusy(false);
    if (error || !data?.videos) {
      let code = ""; try { code = (await (error as any).context.json()).error; } catch { /* ignore */ }
      const nc = code === "tiktok_not_connected" || code === "tiktok_reconnect"; setNotConn(nc);
      return setMsg(nc ? "Autorisez TUBETOP à lire vos vidéos et leurs statistiques TikTok pour participer au challenge." : "Synchronisation impossible pour le moment.");
    }
    setNotConn(false); setList(data.videos);
  }
  async function disconnect() {
    if (!confirm("Retirer l’accès TikTok et supprimer vos statistiques synchronisées ?")) return;
    await supabase.functions.invoke("tiktok-sync", { body: { action: "disconnect" } });
    setList([]); setNotConn(true); setMsg("Accès TikTok retiré.");
  }
  useEffect(() => { sync(); }, []);
  return (
    <div className="tt-box">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <b>Mes vidéos TikTok</b>
        {!notConn && <button className="tt-btn" disabled={busy} onClick={sync}>{busy ? "Synchronisation…" : "Actualiser les statistiques"}</button>}
      </div>
      {msg && <p className="tt-msg">{msg}</p>}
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
          </div>
        ))}
      </div>
      {!notConn && list.length > 0 && <button className="tt-btn" style={{ marginTop: 12 }} onClick={disconnect}>Retirer l’accès TikTok</button>}
    </div>
  );
}
