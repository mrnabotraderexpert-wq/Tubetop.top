"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getVideo, embedUrl, getCountryNames, track, type Video } from "@/lib/catalog";
import { supabase } from "@/lib/supabase";
import { Shell, Avatar, LISTING_LABEL, fmt, IcLike, IcShare, IcEye } from "@/components/ui";
import PromoLinks from "@/components/PromoLinks";

function VideoInner() {
  const id = useSearchParams().get("id") ?? "";
  const [v, setV] = useState<Video | null | undefined>(undefined);
  const [names, setNames] = useState<Record<string, string>>({}); const [play, setPlay] = useState(false);
  const ttRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!play || !v || v.platform !== "tiktok" || !ttRef.current) return;
    if (!/^\d+$/.test(v.external_id)) return;
    ttRef.current.innerHTML = `<blockquote class="tiktok-embed" cite="${encodeURI(v.url)}" data-video-id="${v.external_id}" style="max-width:605px;min-width:300px;margin:0 auto"><section></section></blockquote>`;
    document.querySelectorAll('script[data-tt-embed]').forEach((s) => s.remove());
    const sc = document.createElement("script"); sc.src = "https://www.tiktok.com/embed.js"; sc.async = true; sc.setAttribute("data-tt-embed", "1");
    document.body.appendChild(sc);
  }, [play, v]);
  const [liked, setLiked] = useState(false); const [uid, setUid] = useState<string | null>(null); const [note, setNote] = useState("");
  useEffect(() => { (async () => {
    const { data: ss } = await supabase.auth.getSession(); const u = ss.session?.user.id ?? null; setUid(u);
    if (u && id) { const { data } = await supabase.from("favorites").select("video_id").eq("user_id", u).eq("video_id", id).maybeSingle(); setLiked(!!data); }
  })(); }, [id]);
  async function like() {
    if (!uid) return setNote("Connectez-vous (menu Compte) pour aimer une vidéo.");
    const { error } = liked ? await supabase.from("favorites").delete().eq("user_id", uid).eq("video_id", id)
                            : await supabase.from("favorites").insert({ user_id: uid, video_id: id });
    if (error) setNote(error.message); else { setLiked(!liked); setNote(""); setV((p) => p ? { ...p, likes: Math.max(0, (p.likes ?? 0) + (liked ? -1 : 1)) } : p); }
  }
  async function share(creatorId: string) {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: v?.title, url }); else { await navigator.clipboard.writeText(url); setNote("Lien copié."); } track("share", creatorId, id); setV((p) => p ? { ...p, shares: (p.shares ?? 0) + 1 } : p); }
    catch { /* partage annulé */ }
  }
  useEffect(() => { getVideo(id).then((x) => { setV(x); if (x) track("impression", x.creator_id, x.id); }); getCountryNames().then(setNames); }, [id]);

  if (v === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!v) return <Shell><p className="tt-msg">Contenu introuvable ou retiré. <Link href="/">Retour à l’accueil</Link></p></Shell>;
  const c = v.creator; const yt = v.platform === "youtube";
  return (
    <Shell>
      <div className="tt-player">
        {play
          ? (yt
              ? <iframe src={embedUrl(v)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{ aspectRatio: !v.is_short ? "16/9" : "9/16", maxHeight: "78vh" }} />
              : <div style={{ maxWidth: 400, margin: "0 auto" }}>
                  <div ref={ttRef} style={{ minHeight: 420 }} />
                  <a className="tt-btn red" style={{ display: "flex", justifyContent: "center", marginTop: 10 }} href={v.url} target="_blank" rel="noopener noreferrer">Ouvrir sur TikTok</a>
                  <p style={{ color: "var(--mut)", fontSize: 12, textAlign: "center", margin: "8px 0 0" }}>Si la vidéo ne s’affiche pas, c’est que le créateur ou ta connexion bloque l’intégration TikTok.</p>
                </div>)
          : <div className="tt-th" style={{ aspectRatio: yt ? "16/9" : "9/16", maxHeight: "70vh", maxWidth: yt ? undefined : 360, margin: "0 auto", borderRadius: 14, overflow: "hidden" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {v.thumbnail_url && <img src={v.thumbnail_url} alt="" />}
              <button className="tt-btn red" style={{ position: "relative" }} onClick={() => { setPlay(true); track("embedded_play", v.creator_id, v.id); setV((p) => p ? { ...p, views: (p.views ?? 0) + 1 } : p); }}>Lire dans le lecteur officiel</button>
            </div>}
        <h1 style={{ fontSize: 22, margin: "14px 0 6px" }}>{v.title}</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Avatar c={c} size={44} />
          <div style={{ flex: 1 }}><b>{c?.public_name}</b>
            <div style={{ color: "var(--mut)", fontSize: 12 }}>{v.country_code ? names[v.country_code] ?? v.country_code : "Monde"} · Source : {yt ? "YouTube" : "TikTok"}{c ? ` · ${LISTING_LABEL[c.listing_status]}` : ""}
              {c?.official_subscriber_count != null && ` · ${fmt(c.official_subscriber_count)} abonnés ${yt ? "YouTube" : "TikTok"} (officiel)`}</div></div>
          {c && <Link className="tt-btn" href={`/creator?h=${encodeURIComponent(c.handle)}`}>Profil</Link>}
          <a className="tt-btn" href={v.url} target="_blank" rel="noopener noreferrer" onClick={() => track(yt ? "outbound_youtube" : "outbound_tiktok", v.creator_id, v.id)}>Ouvrir l’original</a>
        </div>
        <div style={{ display: "flex", gap: 8, margin: "12px 0", flexWrap: "wrap" }}>
          <span className="tt-btn" aria-label="Nombre de vues" style={{ cursor: "default" }}><IcEye />{fmt(v.views ?? 0)} vues</span>
          <button className={"tt-btn" + (liked ? " gold" : "")} onClick={like} aria-pressed={liked}><IcLike />{liked ? "Aimé" : "J’aime"} · {fmt(v.likes ?? 0)}</button>
          {c && <button className="tt-btn" onClick={() => share(v.creator_id)}><IcShare />Partager · {fmt(v.shares ?? 0)}</button>}
          {note && <span className="tt-msg" style={{ margin: 0 }}>{note}</span>}
        </div>
        {c && <PromoLinks creatorId={c.id} />}
        <p style={{ color: "var(--mut)", fontSize: 12 }}>Un problème avec ce contenu ? <a style={{ textDecoration: "underline" }} href={`mailto:techmalibko@gmail.com?subject=Signalement%20${v.id}`}>Signaler ou demander un retrait</a>.</p>
      </div>
    </Shell>
  );
}

export default function VideoPage() { return <Suspense fallback={null}><VideoInner /></Suspense>; }
