"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav } from "@/components/ui";

type Row = Record<string, any>;
const count = async (t: string, f?: (q: any) => any) => {
  let q: any = supabase.from(t).select("*", { count: "exact", head: true }); if (f) q = f(q);
  const { count: n, error } = await q; return error ? null : (n as number);
};
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("fr-FR") : "");

export default function AdminHub() {
  const [ok, setOk] = useState<boolean | undefined>(undefined);
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState(""); const [msg, setMsg] = useState("");
  const [st, setSt] = useState<[string, number | null][]>([]);
  const [creators, setCreators] = useState<Row[]>([]); const [videos, setVideos] = useState<Row[]>([]);
  const [entries, setEntries] = useState<Row[]>([]); const [payouts, setPayouts] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) return setOk(false);
    const { data: adm } = await supabase.rpc("tubetop_is_admin");
    if (!adm) return setOk(false);
    setOk(true);
    const [cr, vd, va, ep, ea, pp, sp, ic] = await Promise.all([
      count("creator_profiles"), count("videos"), count("videos", (q) => q.eq("status", "active")),
      count("crown_entries", (q) => q.eq("status", "pending")), count("crown_entries", (q) => q.eq("status", "approved")),
      count("crown_payouts", (q) => q.eq("status", "to_pay")), count("crown_sponsors"), count("import_candidates", (q) => q.eq("status", "pending")),
    ]);
    setSt([["Créateurs", cr], ["Vidéos", vd], ["Vidéos actives", va], ["Participations à vérifier", ep], ["Participations validées", ea], ["Gains à payer", pp], ["Sponsors", sp], ["Contenus à valider", ic]]);
    const c = await supabase.from("creator_profiles").select("public_name,handle,country_code,created_at").order("created_at", { ascending: false }).limit(8);
    setCreators(c.data ?? []);
    const v = await supabase.from("videos").select("title,platform,status,created_at").order("created_at", { ascending: false }).limit(8);
    setVideos(v.data ?? []);
    const e = await supabase.from("crown_entries").select("id,week_start,status,reference,creator_id").order("created_at", { ascending: false }).limit(8);
    const list = (e.data ?? []) as Row[];
    const ids = [...new Set(list.map((r) => r.creator_id))];
    const nm: Record<string, string> = {};
    if (ids.length) { const { data: n } = await supabase.from("creator_profiles").select("id,public_name").in("id", ids); (n ?? []).forEach((x: any) => (nm[x.id] = x.public_name)); }
    setEntries(list.map((r) => ({ ...r, name: nm[r.creator_id] ?? "" })));
    const p = await supabase.from("crown_payouts").select("week_start,crown,amount,currency,status,country_code").order("created_at", { ascending: false }).limit(8);
    setPayouts(p.data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }

  if (ok === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!ok) return (
    <Shell><h2>Administration</h2>
      <div className="tt-box"><div className="tt-form">
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Mot de passe" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="tt-btn red" onClick={login}>Connexion</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg || "Réservé aux administrateurs."}</p></div></div></Shell>
  );
  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 } as const;
  const line = { display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--line)", fontSize: 13 } as const;
  return (
    <Shell><AdminNav active="/admin" /><h2>Vue d’ensemble</h2>
      <div style={grid}>{st.map(([l, n]) => <div className="tt-tile" key={l}><b>{n ?? "—"}</b><span>{l}</span></div>)}</div>
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link className="tt-btn red" href="/admin/couronnes">Valider les participations</Link>
        <Link className="tt-btn" href="/admin/contenu">Importer et gérer le contenu</Link>
        <button className="tt-btn" onClick={load}>Actualiser</button>
      </p>
      <div className="tt-box"><b>Dernières participations</b>{entries.length === 0 && <p className="tt-msg" style={{ margin: 0 }}>Aucune participation.</p>}
        {entries.map((r) => <div style={line} key={r.id}><span>{r.name || "Créateur"} · semaine du {r.week_start}</span><span className={"tt-st " + (r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "pending")}>{r.status === "approved" ? "Validée" : r.status === "rejected" ? "Refusée" : "À vérifier"}</span></div>)}</div>
      <div className="tt-box"><b>Gains récents</b>{payouts.length === 0 && <p className="tt-msg" style={{ margin: 0 }}>Aucun gain calculé.</p>}
        {payouts.map((r, i) => <div style={line} key={i}><span>{r.crown === "king" ? "Roi" : "Reine"} · {r.country_code} · semaine du {r.week_start}</span><span>{r.amount} {r.currency} · {r.status === "paid" ? "payé" : "à payer"}</span></div>)}</div>
      <div className="tt-box"><b>Derniers créateurs</b>{creators.map((r, i) => <div style={line} key={i}><span>{r.public_name} (@{r.handle})</span><span style={{ color: "var(--mut)" }}>{r.country_code ?? ""} · {fmtDate(r.created_at)}</span></div>)}</div>
      <div className="tt-box"><b>Dernières vidéos</b>{videos.map((r, i) => <div style={line} key={i}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</span><span style={{ color: "var(--mut)" }}>{r.platform} · {r.status}</span></div>)}</div>
    </Shell>
  );
}
