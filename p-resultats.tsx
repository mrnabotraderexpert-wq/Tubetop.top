"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shell, fmt } from "@/components/ui";

type W = { crown: "king" | "queen"; score: number; handle: string; name: string; avatar: string | null; country: string | null; amount: number | null; currency: string | null; paid: boolean };
type CW = { week_start: string; participants: number; winners: W[] };
type P = { rank: number; handle: string; name: string; avatar: string | null; video_title: string | null; thumb: string | null; views: number; likes: number; shares: number; score: number; amount: number | null; paid: boolean };
type CH = { id: string; title: string; ends_at: string; prize_text: string | null; pool: { participants: number; pool_total: number } | null; podium: P[] };
type Data = { generated_at: string; crowns: CW[]; challenges: CH[] };

const REFRESH_MS = 30000;
const dFR = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const weekLabel = (s: string) => { const a = new Date(s + "T00:00:00Z"), b = new Date(a.getTime() + 6 * 864e5); return `Semaine du ${a.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })} au ${b.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })}`; };
const money = (a: number | null, c: string | null) => a == null ? null : `${fmt(Math.round(Number(a)))} ${c === "XOF" || !c ? "FCFA" : c}`;

// Prochain verdict : lundi 00:10 UTC (calcul automatique des gains)
const nextReveal = () => { const n = new Date(); const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 0, 10)); d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7)); if (d.getTime() <= n.getTime()) d.setUTCDate(d.getUTCDate() + 7); return d.getTime(); };

function useCount(to: number, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => { let raf = 0; const t0 = performance.now(); const tick = (t: number) => { const k = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [to, ms]);
  return v;
}
const Num = ({ n }: { n: number }) => <>{fmt(useCount(n))}</>;

function Face({ name, src, size }: { name: string; src: string | null; size: number }) {
  return src ? <img className="rs-face" src={src} alt={name} width={size} height={size} style={{ width: size, height: size }} />
    : <span className="rs-face" style={{ width: size, height: size, fontSize: size / 2.4 }}>{(name || "?").trim().charAt(0).toUpperCase()}</span>;
}

function Countdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => { const f = () => setLeft(Math.max(0, nextReveal() - Date.now())); f(); const i = setInterval(f, 1000); return () => clearInterval(i); }, []);
  const d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1e3) % 60;
  const cell = (n: number, l: string) => <div className="rs-cd"><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>;
  return <div className="rs-cds" aria-label="Compte à rebours avant le prochain verdict">{cell(d, "jours")}{cell(h, "heures")}{cell(m, "min")}{cell(s, "sec")}</div>;
}

function CrownCard({ w, i }: { w: W; i: number }) {
  const king = w.crown === "king";
  return (
    <Link href={`/creator?h=${encodeURIComponent(w.handle)}`} className={"rs-card " + (king ? "king" : "queen")} style={{ animationDelay: `${i * 160}ms` }}>
      <i className="rs-corner tl" /><i className="rs-corner br" />
      <div className="rs-tag">{king ? "ROI DU MALI" : "REINE DU MALI"}</div>
      <div className="rs-ring"><Face name={w.name} src={w.avatar} size={104} /></div>
      <h3>{w.name}</h3>
      <small>@{w.handle}</small>
      <div className="rs-score"><span>SCORE</span><b><Num n={w.score} /></b></div>
      {money(w.amount, w.currency)
        ? <div className="rs-prize">{money(w.amount, w.currency)}<em>{w.paid ? "PAYÉ ✓" : "GAIN VALIDÉ"}</em></div>
        : <div className="rs-prize wait">Calcul du gain en cours…</div>}
    </Link>
  );
}

function Podium({ ch }: { ch: CH }) {
  const by = (r: number) => ch.podium.find((p) => p.rank === r);
  const order = [by(2), by(1), by(3)].filter(Boolean) as P[];
  return (
    <section className="rs-sec">
      <div className="rs-sh"><span className="rs-chip">CHALLENGE TERMINÉ</span><h3>{ch.title}</h3>
        <small>Clôturé le {dFR(ch.ends_at)}{ch.pool ? ` · ${fmt(ch.pool.participants)} participant(s) · cagnotte ${fmt(ch.pool.pool_total)} FCFA` : ""}</small></div>
      {order.length === 0 ? <p className="rs-empty">Aucun participant validé pour ce challenge.</p> :
        <div className="rs-pod">{order.map((p) => (
          <Link key={p.rank} href={`/creator?h=${encodeURIComponent(p.handle)}`} className={"rs-step r" + p.rank} style={{ animationDelay: `${(p.rank === 1 ? 3 : p.rank) * 140}ms` }}>
            <div className="rs-medal">{p.rank === 1 ? "I" : p.rank === 2 ? "II" : "III"}</div>
            <Face name={p.name} src={p.avatar} size={p.rank === 1 ? 84 : 66} />
            <b className="rs-nm">{p.name}</b>
            <small>{fmt(p.views)} vues · {fmt(p.likes)} ♥ · {fmt(p.shares)} partages</small>
            <div className="rs-sc"><Num n={p.score} /> pts</div>
            {money(p.amount, "XOF") && <div className="rs-gain">{money(p.amount, "XOF")}{p.paid ? " · payé ✓" : ""}</div>}
            <div className="rs-base" />
          </Link>))}</div>}
    </section>
  );
}

export default function Resultats() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [ago, setAgo] = useState(0);
  const last = useRef(0);
  const load = useCallback(async () => {
    const { data: d, error } = await supabase.rpc("tubetop_final_results", { p_limit: 6 });
    if (error) { setErr("Résultats momentanément indisponibles."); return; }
    setErr(""); setData(d as Data); last.current = Date.now();
  }, []);
  useEffect(() => { load(); const i = setInterval(load, REFRESH_MS); const v = () => { if (document.visibilityState === "visible") load(); }; document.addEventListener("visibilitychange", v); return () => { clearInterval(i); document.removeEventListener("visibilitychange", v); }; }, [load]);
  useEffect(() => { const i = setInterval(() => setAgo(Math.floor((Date.now() - last.current) / 1000)), 1000); return () => clearInterval(i); }, []);

  const latest = data?.crowns[0];
  const older = data?.crowns.slice(1) ?? [];
  return (
    <Shell>
      <style>{CSS}</style>
      <div className="rs">
        <div className="rs-grid" aria-hidden="true" /><div className="rs-scan" aria-hidden="true" />
        <header className="rs-hero">
          <span className="rs-chip live"><i />RÉSULTATS EN DIRECT</span>
          <h1>VERDICT <b>FINAL</b></h1>
          <p>Couronnes Roi &amp; Reine et podiums des challenges, calculés et publiés automatiquement.</p>
          <div className="rs-next"><span>PROCHAIN VERDICT DES COURONNES DANS</span><Countdown /></div>
        </header>

        {!data && !err && <p className="rs-empty">Initialisation du système…</p>}
        {err && <p className="rs-empty">{err}</p>}

        {data && (<>
          <section className="rs-sec">
            <div className="rs-sh"><span className="rs-chip gold">COURONNES</span><h2>{latest ? weekLabel(latest.week_start) : "Couronnes de la semaine"}</h2>
              {latest && <small>{fmt(latest.participants)} participant(s) validé(s)</small>}</div>
            {latest && latest.winners.length > 0
              ? <div className="rs-duo">{latest.winners.map((w, i) => <CrownCard key={w.crown} w={w} i={i} />)}</div>
              : <p className="rs-empty">{latest ? "Aucun gagnant cette semaine-là (score nul)." : "Les premiers Roi et Reine seront couronnés à la fin de la première semaine de compétition."}</p>}
            {older.length > 0 && <div className="rs-hist"><h4>HISTORIQUE</h4>{older.map((c) => (
              <div className="rs-row" key={c.week_start}><span>{weekLabel(c.week_start)}</span>
                <div>{c.winners.length ? c.winners.map((w) => <Link key={w.crown} href={`/creator?h=${encodeURIComponent(w.handle)}`}>{w.crown === "king" ? "♔" : "♕"} {w.name} <em>{fmt(w.score)}</em></Link>) : <em>—</em>}</div></div>))}</div>}
          </section>

          {data.challenges.length === 0
            ? <section className="rs-sec"><div className="rs-sh"><span className="rs-chip">CHALLENGES</span><h2>Podiums</h2></div><p className="rs-empty">Le premier podium apparaîtra automatiquement à la clôture d’un challenge.</p></section>
            : data.challenges.map((ch) => <Podium key={ch.id} ch={ch} />)}
        </>)}
        <p className="rs-sync"><Link href="/stories/index.html" style={{ color: "var(--cy)" }}>Voir les Web Stories</Link></p>
        <p className="rs-sync">{data ? `Actualisation automatique · mise à jour il y a ${ago}s` : ""}</p>
      </div>
    </Shell>
  );
}

const CSS = `
.rs{position:relative;isolation:isolate;padding:8px 0 30px}
.rs-grid{position:absolute;inset:-20px -18px 0;z-index:-2;background-image:linear-gradient(rgba(61,160,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(61,160,255,.09) 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:radial-gradient(ellipse at 50% 0,#000 20%,transparent 72%);mask-image:radial-gradient(ellipse at 50% 0,#000 20%,transparent 72%)}
.rs-scan{position:absolute;left:-18px;right:-18px;height:120px;z-index:-1;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(61,160,255,.1),transparent);animation:rsscan 7s linear infinite}
@keyframes rsscan{from{top:-120px}to{top:100%}}
.rs-hero{text-align:center;padding:26px 8px 10px}
.rs-hero h1{font-size:clamp(34px,8vw,72px);letter-spacing:.14em;margin:12px 0 6px;font-weight:900;color:#e8f2ff;text-shadow:0 0 18px rgba(61,160,255,.7),0 0 60px rgba(29,107,255,.45)}
.rs-hero h1 b{background:linear-gradient(180deg,#fff1b0,#f5c542 55%,#c98a0a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(245,197,66,.55))}
.rs-hero p{color:var(--mut);max-width:560px;margin:0 auto}
.rs-chip{display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.2em;padding:6px 12px;border-radius:999px;border:1px solid var(--cy);color:var(--cy);background:rgba(61,160,255,.08)}
.rs-chip.gold{border-color:var(--gold);color:var(--gold2);background:rgba(245,197,66,.08)}
.rs-chip.live i{width:8px;height:8px;border-radius:50%;background:#2dff9a;box-shadow:0 0 10px #2dff9a;animation:rsblink 1.2s infinite}
@keyframes rsblink{50%{opacity:.25}}
.rs-next{margin-top:22px}.rs-next>span{display:block;font-size:11px;letter-spacing:.22em;color:var(--mut);margin-bottom:8px}
.rs-cds{display:inline-flex;gap:10px}
.rs-cd{min-width:66px;padding:10px 6px;border-radius:12px;border:1px solid var(--line);background:rgba(5,12,34,.8);box-shadow:inset 0 0 18px rgba(29,107,255,.18)}
.rs-cd b{display:block;font-size:26px;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 0 12px var(--cy)}.rs-cd span{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--mut)}
.rs-sec{margin:34px 0}
.rs-sh{text-align:center;margin-bottom:18px}.rs-sh h2,.rs-sh h3{margin:10px 0 4px;font-size:clamp(20px,3.4vw,30px);letter-spacing:.04em}.rs-sh small{color:var(--mut)}
.rs-duo{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));max-width:760px;margin:0 auto}
.rs-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:26px 18px 22px;border-radius:22px;overflow:hidden;background:linear-gradient(160deg,rgba(20,40,95,.7),rgba(5,10,30,.92));border:1px solid var(--line);opacity:0;animation:rsin .8s cubic-bezier(.2,.8,.2,1) forwards;transition:transform .25s,box-shadow .25s}
.rs-card::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.1) 50%,transparent 65%);transform:translateX(-120%);animation:rssheen 4.5s ease-in-out infinite}
@keyframes rssheen{60%,100%{transform:translateX(120%)}}
@keyframes rsin{from{opacity:0;transform:translateY(26px) scale(.96);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
.rs-card:hover{transform:translateY(-4px)}
.rs-card.king{border-color:rgba(245,197,66,.7);box-shadow:0 0 0 1px rgba(245,197,66,.25),0 0 40px rgba(245,197,66,.25)}
.rs-card.queen{border-color:rgba(61,160,255,.8);box-shadow:0 0 0 1px rgba(61,160,255,.3),0 0 40px rgba(61,160,255,.3)}
.rs-corner{position:absolute;width:22px;height:22px;border:2px solid currentColor}.rs-corner.tl{left:10px;top:10px;border-right:0;border-bottom:0}.rs-corner.br{right:10px;bottom:10px;border-left:0;border-top:0}
.king{color:var(--gold)}.queen{color:var(--cy)}.rs-card h3,.rs-card small,.rs-card div{color:#fff}.rs-card small{color:var(--mut)}
.rs-tag{font-size:12px;font-weight:900;letter-spacing:.3em;color:currentColor!important}
.rs-ring{padding:5px;border-radius:50%;background:conic-gradient(from 0deg,currentColor,transparent 40%,currentColor 70%,transparent);animation:rsspin 6s linear infinite;margin:8px 0}
.rs-ring .rs-face{animation:rsspin 6s linear infinite reverse}
@keyframes rsspin{to{transform:rotate(360deg)}}
.rs-face{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;object-fit:cover;background:linear-gradient(135deg,#1d4fd0,#0a1a4a);border:2px solid rgba(255,255,255,.85);font-weight:800;color:#fff}
.rs-card h3{margin:2px 0 0;font-size:22px}
.rs-score{margin-top:8px}.rs-score span{display:block;font-size:10px;letter-spacing:.3em;color:var(--mut)}.rs-score b{font-size:40px;font-variant-numeric:tabular-nums;text-shadow:0 0 18px currentColor}
.rs-prize{margin-top:8px;padding:9px 16px;border-radius:12px;font-weight:900;font-size:18px;color:#0a1030!important;background:linear-gradient(180deg,#fff1b0,#f5c542);display:flex;flex-direction:column;align-items:center;box-shadow:0 0 24px rgba(245,197,66,.4)}
.rs-prize em{font-style:normal;font-size:10px;letter-spacing:.2em;opacity:.8}.rs-prize.wait{background:rgba(255,255,255,.06);color:var(--mut)!important;font-size:13px;font-weight:600;box-shadow:none}
.rs-hist{max-width:760px;margin:26px auto 0}.rs-hist h4{letter-spacing:.25em;font-size:11px;color:var(--mut);margin:0 0 8px}
.rs-row{display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap;align-items:center;padding:11px 14px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;background:rgba(8,16,42,.7);font-size:14px}
.rs-row>span{color:var(--mut)}.rs-row div{display:flex;gap:14px;flex-wrap:wrap}.rs-row a{font-weight:700}.rs-row em{font-style:normal;color:var(--gold2);margin-left:4px;font-size:12px}
.rs-pod{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:12px;align-items:end;max-width:760px;margin:0 auto}
.rs-step{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;padding:16px 8px 0;border-radius:18px 18px 0 0;border:1px solid var(--line);border-bottom:0;background:linear-gradient(180deg,rgba(20,40,95,.6),rgba(5,10,30,.9));opacity:0;animation:rsin .8s cubic-bezier(.2,.8,.2,1) forwards;min-width:0}
.rs-step.r1{border-color:rgba(245,197,66,.8);box-shadow:0 -10px 40px rgba(245,197,66,.25)}.rs-step.r2{border-color:rgba(190,205,230,.7)}.rs-step.r3{border-color:rgba(205,127,50,.8)}
.rs-medal{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;color:#0a1030;background:linear-gradient(180deg,#fff,#aeb9cf)}.r1 .rs-medal{background:linear-gradient(180deg,#fff1b0,#f5c542)}.r3 .rs-medal{background:linear-gradient(180deg,#f0b27a,#b8692a)}
.rs-nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}.rs-step small{color:var(--mut);font-size:11px}
.rs-sc{font-weight:900;font-size:18px;color:var(--cy);text-shadow:0 0 12px var(--cy);font-variant-numeric:tabular-nums}.rs-gain{font-size:12px;font-weight:800;color:var(--gold2)}
.rs-base{width:100%;margin-top:8px;background:linear-gradient(180deg,rgba(61,160,255,.28),rgba(61,160,255,.04));border-top:1px solid var(--line)}.r1 .rs-base{height:70px}.r2 .rs-base{height:44px}.r3 .rs-base{height:28px}
.rs-empty{text-align:center;color:var(--mut);padding:18px}.rs-sync{text-align:center;color:var(--mut);font-size:11px;letter-spacing:.12em}
@media (max-width:560px){.rs-pod{gap:6px}.rs-step small{display:none}.rs-cd{min-width:56px}.rs-cd b{font-size:22px}}
@media (prefers-reduced-motion:reduce){.rs *,.rs-card::before,.rs-scan{animation:none!important}.rs-card,.rs-step{opacity:1}}
`;
