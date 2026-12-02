"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getVideo, embedUrl, getCountryNames, track, type Video } from "@/lib/catalog";
import { Shell, Avatar, LISTING_LABEL, fmt } from "@/components/ui";
import PromoLinks from "@/components/PromoLinks";

function VideoInner() {
  const id = useSearchParams().get("id") ?? "";
  const [v, setV] = useState<Video | null | undefined>(undefined);
  const [names, setNames] = useState<Record<string, string>>({}); const [play, setPlay] = useState(false);
  useEffect(() => { getVideo(id).then((x) => { setV(x); if (x) track("impression", x.creator_id, x.id); }); getCountryNames().then(setNames); }, [id]);

  if (v === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!v) return <Shell><p className="tt-msg">Contenu introuvable ou retiré. <Link href="/">Retour à l’accueil</Link></p></Shell>;
  const c = v.creator; const yt = v.platform === "youtube";
  return (
    <Shell>
      <div className="tt-player">
        {play
          ? <iframe src={embedUrl(v)} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={{ aspectRatio: yt && !v.is_short ? "16/9" : "9/16", maxHeight: "78vh" }} />
          : <div className="tt-th" style={{ aspectRatio: "16/9", borderRadius: 14, overflow: "hidden" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {v.thumbnail_url && <img src={v.thumbnail_url} alt="" />}
              <button className="tt-btn red" style={{ position: "relative" }} onClick={() => { setPlay(true); track("embedded_play", v.creator_id, v.id); }}>▶ Lire dans le lecteur officiel</button>
            </div>}
        <h1 style={{ fontSize: 22, margin: "14px 0 6px" }}>{v.title}</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Avatar c={c} size={44} />
          <div style={{ flex: 1 }}><b>{c?.public_name}</b>
            <div style={{ color: "var(--mut)", fontSize: 12 }}>{v.country_code ? names[v.country_code] ?? v.country_code : "Monde"} · Source : {yt ? "YouTube" : "TikTok"}{c ? ` · ${LISTING_LABEL[c.listing_status]}` : ""}
              {c?.official_subscriber_count != null && ` · ${fmt(c.official_subscriber_count)} abonnés ${yt ? "YouTube" : "TikTok"} (officiel)`}</div></div>
          {c && <Link className="tt-btn" href={`/creator?h=${encodeURIComponent(c.handle)}`}>Profil</Link>}
          <a className="tt-btn" href={v.url} target="_blank" rel="noopener noreferrer" onClick={() => track(yt ? "outbound_youtube" : "outbound_tiktok", v.creator_id, v.id)}>Ouvrir l’original ↗</a>
        </div>
        {c && <PromoLinks creatorId={c.id} />}
        <p style={{ color: "var(--mut)", fontSize: 12 }}>Un problème avec ce contenu ? <a style={{ textDecoration: "underline" }} href={`mailto:contact@tubetop.app?subject=Signalement%20${v.id}`}>Signaler ou demander un retrait</a>.</p>
      </div>
    </Shell>
  );
}

export default function VideoPage() { return <Suspense fallback={null}><VideoInner /></Suspense>; }
