"use client";
import { useState } from "react";
import type { Video } from "@/lib/catalog";
import { fmt, IcEye, IcLike, IcShare, IcPlay, IcTikTok } from "./ui"; // adapte le chemin si ui.tsx est ailleurs

/* Lit un nombre parmi plusieurs noms de colonnes possibles */
const num = (...c: unknown[]) => { for (const x of c) if (typeof x === "number") return x; return null; };

/* Identifiant TikTok : colonne dédiée ou extrait de l'URL */
function tiktokId(x: any): string | null {
  const raw = x.external_id ?? x.platform_video_id ?? x.video_id ?? x.url ?? x.source_url ?? "";
  return String(raw).match(/(\d{15,22})/)?.[1] ?? null;
}

function ago(iso?: string | null) {
  if (!iso) return null;
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return `il y a ${Math.round(m / 1440)} j`;
}

/* Paramètres officiels du lecteur TikTok (player/v1) : on n'affiche que l'essentiel */
const TT_PARAMS = "autoplay=1&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=0&music_info=0&description=0&rel=0&closed_caption=0&native_context_menu=0";

export function VideoStage({ v }: { v: Video }) {
  const x = v as any;
  const [play, setPlay] = useState(false);
  const isTT = v.platform === "tiktok";
  const id = isTT ? tiktokId(x) : null;
  const views = num(x.views, x.view_count);
  const likes = num(x.likes, x.like_count);
  const shares = num(x.shares, x.share_count);
  const when = ago(x.stats_updated_at);
  const src = isTT
    ? `https://www.tiktok.com/player/v1/${id}?${TT_PARAMS}`
    : `https://www.youtube-nocookie.com/embed/${x.external_id ?? x.video_id}?autoplay=1&rel=0&modestbranding=1`;
  const external = x.url ?? x.source_url ?? (isTT && id ? `https://www.tiktok.com/video/${id}` : undefined);

  return (
    <section className="tt-stage" aria-label="Lecteur vidéo">
      <style>{CSS}</style>
      <div className={"tt-frame " + (isTT ? "v" : "h")}>
        {play ? (
          <iframe src={src} title={v.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button className="tt-poster" onClick={() => setPlay(true)} aria-label={`Lire : ${v.title}`} disabled={isTT && !id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {v.thumbnail_url && <img src={v.thumbnail_url} alt="" />}
            <span className="tt-bigplay"><IcPlay s={34} /></span>
          </button>
        )}
      </div>

      <h1 className="tt-stage-t">{v.title}</h1>

      <ul className="tt-stats" aria-label="Statistiques de la vidéo">
        <li><IcEye /><b>{fmt(views)}</b><span>vues</span></li>
        <li><IcLike /><b>{fmt(likes)}</b><span>j’aime</span></li>
        <li><IcShare /><b>{fmt(shares)}</b><span>partages</span></li>
      </ul>
      {when && <p className="tt-stage-up">Statistiques mises à jour {when}</p>}

      {external && (
        <a className="tt-btn red" href={external} target="_blank" rel="noopener noreferrer">
          {isTT ? <IcTikTok s={16} /> : <IcPlay s={16} />}Voir sur {isTT ? "TikTok" : "YouTube"}
        </a>
      )}
    </section>
  );
}

const CSS = `
.tt-stage{display:flex;flex-direction:column;align-items:center;gap:14px;margin:16px auto;max-width:420px}
.tt-frame{position:relative;width:100%;border-radius:20px;overflow:hidden;background:#050b20;border:1px solid var(--line);box-shadow:var(--glow)}
.tt-frame.v{aspect-ratio:9/16;max-height:74vh}.tt-frame.h{aspect-ratio:16/9;max-width:820px}
.tt-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.tt-poster{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center;justify-content:center}
.tt-poster img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tt-poster::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(2,6,18,.1),rgba(2,6,18,.6))}
.tt-bigplay{position:relative;z-index:1;width:76px;height:76px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(180deg,#ff3a55,#e0102f);box-shadow:0 8px 30px rgba(255,31,61,.5)}
.tt-stage-t{font-size:18px;margin:0;text-align:center}
.tt-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;margin:0;padding:0;list-style:none}
.tt-stats li{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 6px;border-radius:14px;border:1px solid var(--line);background:rgba(61,160,255,.07)}
.tt-stats svg{color:var(--cy)}.tt-stats b{font-size:20px;line-height:1.1}.tt-stats span{font-size:12px;color:var(--mut)}
.tt-stage-up{margin:-6px 0 0;font-size:12px;color:var(--mut)}
`;
