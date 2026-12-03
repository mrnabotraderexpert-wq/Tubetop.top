"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav, fmt } from "@/components/ui";

type Row = Record<string, any>;
export default function AdminDemandes() {
  const [ok, setOk] = useState<boolean | undefined>(undefined); const [msg, setMsg] = useState("");
  const [defis, setDefis] = useState<Row[]>([]); const [spons, setSpons] = useState<Row[]>([]); const [gains, setGains] = useState<Row[]>([]); const [names, setNames] = useState<Row>({});
  const [launchFee, setLaunchFee] = useState(""); const [sponMin, setSponMin] = useState("");

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); if (!s.session) return setOk(false);
    const { data: adm } = await supabase.rpc("tubetop_is_admin"); if (!adm) return setOk(false); setOk(true);
    const { data: d } = await supabase.from("challenges").select("id,title,starts_at,ends_at,entry_fee,launch_fee,creator_user_id").eq("status", "draft").not("creator_user_id", "is", null).order("created_at"); setDefis((d ?? []) as Row[]);
    const { data: sp } = await supabase.from("sponsor_requests").select("*").eq("status", "pending").order("created_at"); setSpons((sp ?? []) as Row[]);
    const { data: g } = await supabase.from("challenge_launcher_payouts").select("*").eq("status", "to_pay").order("created_at"); setGains((g ?? []) as Row[]);
    const { data: st } = await supabase.from("admin_settings").select("key,value").in("key", ["challenge.launch_fee", "crown.sponsor_min_amount"]);
    (st ?? []).forEach((x: Row) => { if (x.key === "challenge.launch_fee") setLaunchFee(String(x.value)); else setSponMin(String(x.value)); });
    const uids = Array.from(new Set([...(d ?? []).map((x: Row) => x.creator_user_id), ...(sp ?? []).map((x: Row) => x.user_id), ...(g ?? []).map((x: Row) => x.user_id)]));
    if (uids.length) { const { data: n } = await supabase.from("creator_profiles").select("user_id,public_name").in("user_id", uids); const m: Row = {}; (n ?? []).forEach((x: Row) => (m[x.user_id] = x.public_name)); setNames(m); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(fn: string, args: Row, okMsg: string) { const { error } = await supabase.rpc(fn, args); setMsg(error ? error.message : okMsg); load(); }
  async function saveSetting(key: string, v: string) {
    const n = Math.round(Number(v)); if (!Number.isFinite(n) || n < 0) return setMsg("Montant invalide.");
    const { error } = await supabase.from("admin_settings").update({ value: n }).eq("key", key);
    setMsg(error ? error.message : "Réglage enregistré.");
  }
  const ref = (p: string, id: string) => p + "-" + id.slice(0, 6).toUpperCase();

  if (!ok) return <Shell><h2>Admin — Demandes</h2><p className="tt-msg">Réservé aux administrateurs. Connectez-vous depuis la page Challenges de l’administration.</p></Shell>;
  return (
    <Shell><AdminNav active="/admin/demandes" /><h2>Demandes</h2>
      <p className="tt-msg">{msg}</p>
      <div className="tt-box"><div className="tt-form"><b>Montants</b>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Frais pour lancer un défi (FCFA)<input type="number" min={0} value={launchFee} onChange={(e) => setLaunchFee(e.target.value)} /></label>
        <button className="tt-btn" onClick={() => saveSetting("challenge.launch_fee", launchFee)}>Enregistrer les frais de lancement</button>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Montant minimum de sponsoring (FCFA)<input type="number" min={0} value={sponMin} onChange={(e) => setSponMin(e.target.value)} /></label>
        <button className="tt-btn" onClick={() => saveSetting("crown.sponsor_min_amount", sponMin)}>Enregistrer le minimum</button>
      </div></div>
      <div className="tt-box"><b>Défis lancés par des créateurs ({defis.length})</b>
        {defis.map((c) => <div key={c.id} style={{ margin: "10px 0" }}>
          {ref("DF", c.id)} · {c.title} · {names[c.creator_user_id] ?? "créateur"} · frais {fmt(c.entry_fee)} FCFA · lancement à recevoir : {fmt(c.launch_fee)} FCFA
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button className="tt-btn red" onClick={() => run("tubetop_review_launched_challenge", { p_id: c.id, p_approve: true }, "Défi publié.")}>Paiement reçu — publier</button>
            <button className="tt-btn" onClick={() => confirm("Refuser et supprimer cette demande ?") && run("tubetop_review_launched_challenge", { p_id: c.id, p_approve: false }, "Demande supprimée.")}>Refuser</button>
          </div></div>)}
      </div>
      <div className="tt-box"><b>Demandes de sponsoring ({spons.length})</b>
        {spons.map((r) => <div key={r.id} style={{ margin: "10px 0" }}>
          {ref("SP", r.id)} · {r.name} · {fmt(Number(r.amount))} FCFA · {r.challenge_id ? "ajouté à une cagnotte" : "général"} · {names[r.user_id] ?? ""} · <a href={r.link_url} target="_blank" rel="noopener noreferrer">lien</a>
          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button className="tt-btn red" onClick={() => run("tubetop_review_sponsor", { p_id: r.id, p_approve: true }, "Sponsor affiché 7 jours.")}>Paiement reçu — afficher</button>
            <button className="tt-btn" onClick={() => run("tubetop_review_sponsor", { p_id: r.id, p_approve: false }, "Demande refusée.")}>Refuser</button>
          </div></div>)}
      </div>
      <div className="tt-box"><b>Parts de lanceurs à payer ({gains.length})</b>
        {gains.map((g) => <div key={g.challenge_id} style={{ margin: "10px 0" }}>
          {names[g.user_id] ?? "lanceur"} · {fmt(Number(g.amount))} FCFA · {g.payout_address}
          <div><button className="tt-btn" onClick={() => { const r = prompt("Référence du transfert effectué :"); if (r) run("tubetop_mark_launcher_paid", { p_challenge: g.challenge_id, p_reference: r }, "Marqué payé."); }}>Marquer payé</button></div></div>)}
      </div>
    </Shell>
  );
}
