"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav } from "@/components/ui";

type E = { id: string; creator_id: string; week_start: string; method: string; amount: number; currency: string; reference: string; status: string; rejection_reason: string | null; created_at: string };

export default function AdminCouronnes() {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [ok, setOk] = useState<boolean | undefined>(undefined);
  const [rows, setRows] = useState<E[]>([]); const [names, setNames] = useState<Record<string, string>>({});
  const [pays, setPays] = useState<any[]>([]); const [mo, setMo] = useState(""); const [mv, setMv] = useState(""); const [sps, setSps] = useState<any[]>([]);
  const [sn, setSn] = useState(""); const [sl, setSl] = useState(""); const [su, setSu] = useState(""); const [sd, setSd] = useState(""); const [se, setSe] = useState(""); const [mm, setMm] = useState(""); const [msg, setMsg] = useState("");
  const [free, setFree] = useState(true); const [minSp, setMinSp] = useState("5000");
  const [spz, setSpz] = useState(false); const [spa, setSpa] = useState(""); const [spc, setSpc] = useState("XOF");

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) { setOk(false); return; }
    const { data: adm } = await supabase.rpc("tubetop_is_admin");
    if (!adm) { setOk(false); return; }
    setOk(true);
    const { data } = await supabase.from("crown_entries").select("*").order("created_at", { ascending: false }).limit(100);
    const list = (data ?? []) as E[]; setRows(list);
    const ids = [...new Set(list.map((r) => r.creator_id))];
    if (ids.length) {
      const { data: c } = await supabase.from("creator_profiles").select("id,public_name,handle").in("id", ids);
      setNames(Object.fromEntries((c ?? []).map((x: any) => [x.id, `${x.public_name} (@${x.handle})`])));
    }
    const { data: sp } = await supabase.from("crown_sponsors").select("*").order("sort_order").order("created_at", { ascending: false });
    setSps(sp ?? []);
    const { data: po } = await supabase.from("crown_payouts").select("*").order("created_at", { ascending: false }).limit(100);
    setPays(po ?? []);
    const { data: ms } = await supabase.from("admin_settings").select("key,value").in("key", ["crown.maya_orange", "crown.maya_moov"]);
    const gv = (k: string) => { const v = ms?.find((x: any) => x.key === k)?.value; return typeof v === "string" ? v : ""; };
    setMo(gv("crown.maya_orange")); setMv(gv("crown.maya_moov"));
    const { data: fs } = await supabase.from("admin_settings").select("key,value").in("key", ["crown.free_entry_enabled", "crown.sponsor_min_amount"]);
    setFree(String(fs?.find((x: any) => x.key === "crown.free_entry_enabled")?.value) !== "false");
    setMinSp(String(fs?.find((x: any) => x.key === "crown.sponsor_min_amount")?.value ?? "5000"));
    const { data: st } = await supabase.from("admin_settings").select("value").eq("key", "crown.mobile_money_info").maybeSingle();
    setMm(typeof st?.value === "string" ? st.value : "");
  }, []);
  useEffect(() => { load(); }, [load]);

  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }
  async function review(id: string, approve: boolean) {
    let reason: string | null = null;
    if (!approve) { reason = prompt("Motif du refus (visible par le créateur) :") ?? ""; if (!reason) return; }
    const { error } = await supabase.rpc("tubetop_review_crown_entry", { p_id: id, p_approve: approve, p_reason: reason });
    if (error) setMsg(error.message); else { setMsg(approve ? "Participation validée." : "Participation refusée."); load(); }
  }
  async function compute() {
    const { data, error } = await supabase.rpc("tubetop_compute_crown_payouts", { p_week: null });
    setMsg(error ? error.message : `${data} gain(s) calculé(s) pour la semaine passée.`); load();
  }
  async function paid(id: string) {
    const r = prompt("Référence du transfert effectué :"); if (!r) return;
    const { error } = await supabase.rpc("tubetop_mark_payout_paid", { p_id: id, p_reference: r });
    setMsg(error ? error.message : "Marqué payé."); load();
  }
  async function addSponsor() {
    if (sn.trim().length < 2) return setMsg("Nom du sponsor : 2 caractères minimum.");
    if (!su.startsWith("https://")) return setMsg("Le lien du sponsor doit commencer par https://");
    if (sl && !sl.startsWith("https://")) return setMsg("L’adresse du logo doit commencer par https:// (ou rester vide).");
    const amount = Number(spa);
    if (spz && !(amount > 0)) return setMsg("Prix sponsorisé : indiquez un montant supérieur à 0.");
    const { error } = await supabase.from("crown_sponsors").insert({ name: sn.trim(), logo_url: sl.trim() || null, link_url: su.trim(), starts_on: sd || null, ends_on: se || null, sponsors_prize: spz, prize_amount: spz ? amount : 0, prize_currency: spc });
    if (error) return setMsg(error.message);
    setSn(""); setSl(""); setSu(""); setSd(""); setSe(""); setSpz(false); setSpa(""); setSpc("XOF"); setMsg("Sponsor ajouté."); load();
  }
  async function toggleSponsor(p: any) {
    const { error } = await supabase.from("crown_sponsors").update({ is_active: !p.is_active }).eq("id", p.id);
    setMsg(error ? error.message : ""); load();
  }
  async function deleteSponsor(p: any) {
    if (!confirm(`Supprimer le sponsor « ${p.name} » ?`)) return;
    const { error } = await supabase.from("crown_sponsors").delete().eq("id", p.id);
    setMsg(error ? error.message : "Sponsor supprimé."); load();
  }
  async function saveMaya() {
    const r1 = await supabase.from("admin_settings").update({ value: mo.trim() }).eq("key", "crown.maya_orange");
    const r2 = await supabase.from("admin_settings").update({ value: mv.trim() }).eq("key", "crown.maya_moov");
    setMsg(r1.error || r2.error ? (r1.error ?? r2.error)!.message : "Numéros Maya-Pay enregistrés.");
  }
  async function syncMaya() {
    const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "sync" } });
    const r2 = await supabase.functions.invoke("crown-sponsor", { body: { action: "sync" } });
    setMsg(error ? "Vérification impossible : " + error.message : `${data?.checked ?? 0} paiement(s) vérifié(s), ${data?.approved ?? 0} validé(s) ; sponsors : ${r2.data?.approved ?? 0} activé(s).`); load();
  }
  async function toggleFree() {
    const { error } = await supabase.from("admin_settings").update({ value: !free }).eq("key", "crown.free_entry_enabled");
    setMsg(error ? error.message : !free ? "Participation gratuite activée." : "Participation gratuite désactivée."); load();
  }
  async function saveMinSp() {
    const n = Number(minSp); if (!(n > 0)) return setMsg("Montant minimum invalide.");
    const { error } = await supabase.from("admin_settings").update({ value: n }).eq("key", "crown.sponsor_min_amount");
    setMsg(error ? error.message : "Montant minimum enregistré.");
  }
  async function saveMm() {
    const { error } = await supabase.from("admin_settings").update({ value: mm.trim() }).eq("key", "crown.mobile_money_info");
    setMsg(error ? error.message : "Infos Mobile Money enregistrées.");
  }

  if (ok === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!ok) return (
    <Shell><h2>Admin — Couronnes</h2>
      <div className="tt-box"><div className="tt-form">
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Mot de passe" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="tt-btn red" onClick={login}>Connexion</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg || "Réservé aux administrateurs."}</p></div></div></Shell>
  );
  return (
    <Shell><AdminNav active="/admin/couronnes" /><h2>Participations Roi et Reine</h2>
      <div className="tt-box"><div className="tt-form">
        <b>Paiement automatique Maya-Pay (Mali, 1000 FCFA)</b>
        <input placeholder="Numéro marchand Orange Money" value={mo} onChange={(e) => setMo(e.target.value)} />
        <input placeholder="Numéro marchand Moov Money" value={mv} onChange={(e) => setMv(e.target.value)} />
        <button className="tt-btn" onClick={saveMaya}>Enregistrer les numéros</button>
        <button className="tt-btn red" onClick={syncMaya}>Vérifier les paiements maintenant</button>
        <small style={{ color: "var(--mut)" }}>Au moins un numéro est nécessaire pour ouvrir le paiement automatique. Les participations sont validées dès que Maya-Pay confirme le SMS.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Paiement Mobile Money (Mali, 1000 FCFA)</b>
        <input placeholder="Ex. Orange Money 76 00 00 00 — Nom du titulaire" value={mm} onChange={(e) => setMm(e.target.value)} />
        <button className="tt-btn" onClick={saveMm}>Enregistrer</button>
        <small style={{ color: "var(--mut)" }}>Tant que ce champ est vide, les créateurs maliens ne peuvent pas payer.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Sponsoring et participation gratuite</b>
        <button className={"tt-btn" + (free ? " red" : "")} onClick={toggleFree}>{free ? "Participation gratuite : ACTIVÉE (cliquer pour désactiver)" : "Participation gratuite : DÉSACTIVÉE (cliquer pour activer)"}</button>
        <input type="number" min={1} placeholder="Montant minimum d’un sponsoring (FCFA)" value={minSp} onChange={(e) => setMinSp(e.target.value)} />
        <button className="tt-btn" onClick={saveMinSp}>Enregistrer le minimum</button>
        <small style={{ color: "var(--mut)" }}>Les sponsors paient depuis le site (lien Maya-Pay) et sont activés automatiquement, vérification toutes les 2 minutes. La participation gratuite n’est offerte que si un prix est sponsorisé cette semaine.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Sponsors du panneau Roi et Reine</b>
        <input placeholder="Nom du sponsor" maxLength={80} value={sn} onChange={(e) => setSn(e.target.value)} />
        <input placeholder="Adresse du logo (https://…) — facultatif" value={sl} onChange={(e) => setSl(e.target.value)} />
        <input placeholder="Lien du site (https://…)" value={su} onChange={(e) => setSu(e.target.value)} />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Début (facultatif)<input type="date" value={sd} onChange={(e) => setSd(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin (facultatif)<input type="date" value={se} onChange={(e) => setSe(e.target.value)} /></label>
        <label style={{ flexDirection: "row", alignItems: "center", gap: 8, fontSize: 14 }}><input type="checkbox" checked={spz} onChange={(e) => setSpz(e.target.checked)} />Ce sponsor finance le prix (participation gratuite pour les créateurs)</label>
        {spz && <>
          <input type="number" min={1} placeholder="Montant du prix offert aux gagnants" value={spa} onChange={(e) => setSpa(e.target.value)} />
          <select value={spc} onChange={(e) => setSpc(e.target.value)}><option value="XOF">FCFA (XOF)</option><option value="USDT">USDT</option></select>
          <small style={{ color: "var(--mut)" }}>Le montant est ajouté à 100 % à la cagnotte des gagnants pour la semaine (en plus des 70 % des participations payantes).</small></>}
        <button className="tt-btn red" onClick={addSponsor}>Ajouter le sponsor</button>
        <small style={{ color: "var(--mut)" }}>Le bandeau « Sponsor officiel » (nom + lien, logo facultatif) s’affiche sous la couronne tant qu’un sponsor est actif et dans ses dates.</small>
      </div></div>
      {sps.map((p) => { const today = new Date().toISOString().slice(0, 10); const live = p.is_active && (!p.starts_on || p.starts_on <= today) && (!p.ends_on || p.ends_on >= today);
        return <div className="tt-box" key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {p.logo_url && <span style={{ background: "#fff", borderRadius: 8, padding: "6px 10px", display: "inline-flex" }}><img src={p.logo_url} alt={p.name} style={{ height: 28, width: "auto", maxWidth: 100, objectFit: "contain" }} /></span>}
          <div style={{ flex: 1, minWidth: 160 }}><b>{p.name}</b>
            <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>{p.source === "self" ? "Auto-service · " : ""}{p.sponsors_prize ? `Prix sponsorisé ${p.prize_amount} ${p.prize_currency} · participation gratuite · ` : ""}{p.starts_on ? `du ${p.starts_on}` : ""}{p.ends_on ? ` · au ${p.ends_on}` : ""}</div></div>
          <span className={"tt-st " + (live ? "approved" : "pending")}>{live ? "En ligne" : p.source === "self" && !p.is_active ? "Paiement en attente" : p.is_active ? "Hors dates" : "Désactivé"}</span>
          <button className="tt-btn" onClick={() => toggleSponsor(p)}>{p.is_active ? "Désactiver" : "Activer"}</button>
          <button className="tt-btn" onClick={() => deleteSponsor(p)}>Supprimer</button>
        </div>; })}
      <div className="tt-box"><div className="tt-form">
        <b>Gains de la semaine passée (70 % aux gagnants, 30 % plateforme)</b>
        <button className="tt-btn red" onClick={compute}>Calculer les gains</button>
        <small style={{ color: "var(--mut)" }}>Sans risque de doublon : relancer ne recrée pas les gains déjà calculés.</small></div></div>
      {pays.map((p) => <div className="tt-box" key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}><b>{p.crown === "king" ? "Roi" : "Reine"} · {p.amount} {p.currency}</b>
          <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>Semaine du {p.week_start} · À payer à : {p.payout_address}</div>
          {p.paid_reference && <div style={{ fontSize: 12 }}>Réf. paiement : {p.paid_reference}</div>}</div>
        <span className={"tt-st " + (p.status === "paid" ? "approved" : "pending")}>{p.status === "paid" ? "Payé" : "À payer"}</span>
        {p.status !== "paid" && <button className="tt-btn red" onClick={() => paid(p.id)}>Marquer payé</button>}
      </div>)}
      <p className="tt-msg">{msg}</p>
      {rows.map((r) => <div className="tt-box" key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}><b>{names[r.creator_id] ?? r.creator_id}</b>
          <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>Semaine du {r.week_start} · {r.amount} {r.currency} · {r.method === "usdt_trc20" ? "USDT TRC20" : r.method === "sponsored" ? "Gratuite (prix sponsorisé)" : "Mobile Money"}</div>
          <div style={{ fontSize: 12, wordBreak: "break-all" }}>Réf. : {r.reference}</div>
          {r.rejection_reason && <div style={{ color: "var(--red)", fontSize: 12 }}>Motif : {r.rejection_reason}</div>}</div>
        <span className={"tt-st " + (r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "pending")}>{r.status === "approved" ? "Validée" : r.status === "rejected" ? "Refusée" : "À vérifier"}</span>
        {r.status !== "approved" && <button className="tt-btn red" onClick={() => review(r.id, true)}>Valider</button>}
        {r.status !== "rejected" && <button className="tt-btn" onClick={() => review(r.id, false)}>Refuser</button>}
      </div>)}
      {!rows.length && <p className="tt-msg">Aucune participation pour le moment.</p>}
    </Shell>
  );
}
