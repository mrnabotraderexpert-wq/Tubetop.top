"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav, PayRef, ImageUpload } from "@/components/ui";

type E = { id: string; creator_id: string; week_start: string; method: string; amount: number; currency: string; reference: string; status: string; rejection_reason: string | null; created_at: string };

export default function AdminCouronnes() {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [ok, setOk] = useState<boolean | undefined>(undefined);
  const [rows, setRows] = useState<E[]>([]); const [names, setNames] = useState<Record<string, string>>({});
  const [pays, setPays] = useState<any[]>([]); const [mo, setMo] = useState(""); const [mv, setMv] = useState(""); const [sps, setSps] = useState<any[]>([]);
  const [sn, setSn] = useState(""); const [sl, setSl] = useState(""); const [su, setSu] = useState(""); const [sd, setSd] = useState(""); const [se, setSe] = useState(""); const [mm, setMm] = useState(""); const [fee, setFee] = useState("1100"); const [msg, setMsg] = useState(""); const [fe, setFe] = useState(false);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) { setOk(false); return; }
    const { data: adm } = await supabase.rpc("tubetop_is_admin");
    if (!adm) { setOk(false); return; }
    setOk(true);
    const { data } = await supabase.from("crown_entries").select("id,creator_id,user_id,week_start,method,amount,currency,reference,status,rejection_reason,reviewed_by,reviewed_at,created_at,payout_address").order("created_at", { ascending: false }).limit(100);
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
    const { data: st } = await supabase.from("admin_settings").select("value").eq("key", "crown.mobile_money_info").maybeSingle();
    setMm(typeof st?.value === "string" ? st.value : "");
    const { data: fr } = await supabase.from("admin_settings").select("value").eq("key", "crown.free_entry_enabled").maybeSingle();
    setFe(String(fr?.value ?? "true").toLowerCase() !== "false");
    const { data: ef } = await supabase.from("admin_settings").select("value").eq("key", "crown.entry_fee").maybeSingle();
    setFee(String(ef?.value ?? "1100"));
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
  async function paid(id: string, r: string) {
    const { error } = await supabase.rpc("tubetop_mark_payout_paid", { p_id: id, p_reference: r });
    setMsg(error ? error.message : "Marqué payé."); load();
  }
  async function addSponsor() {
    if (sn.trim().length < 2) return setMsg("Nom du sponsor : 2 caractères minimum.");
    if (!sl.startsWith("https://") || !su.startsWith("https://")) return setMsg("L’adresse du logo et le lien doivent commencer par https://");
    const { error } = await supabase.from("crown_sponsors").insert({ name: sn.trim(), logo_url: sl.trim(), link_url: su.trim(), starts_on: sd || null, ends_on: se || null });
    if (error) return setMsg(error.message);
    setSn(""); setSl(""); setSu(""); setSd(""); setSe(""); setMsg("Sponsor ajouté."); load();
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
    setMsg(error ? "Vérification impossible : " + error.message : `${data?.checked ?? 0} paiement(s) vérifié(s), ${data?.approved ?? 0} validé(s).`); load();
  }
  async function toggleFree() {
    const next = !fe;
    const { error } = await supabase.from("admin_settings").update({ value: next }).eq("key", "crown.free_entry_enabled");
    if (error) { setMsg(error.message); return; }
    setFe(next); setMsg(next ? "Accès gratuit activé." : "Accès gratuit désactivé : la participation est payante.");
  }
  async function saveFee() {
    const n = Math.round(Number(fee));
    if (!(n >= 100 && n <= 1000000)) { setMsg("Montant invalide (100 à 1 000 000 FCFA)."); return; }
    const { error } = await supabase.from("admin_settings").update({ value: n }).eq("key", "crown.entry_fee");
    setMsg(error ? error.message : `Frais de participation enregistrés : ${n} FCFA (appliqués aux nouvelles participations).`);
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
        <b>Accès gratuit (couronne Roi/Reine)</b>
        <button className={"tt-btn " + (fe ? "gold" : "red")} onClick={toggleFree}>{fe ? "Accès gratuit : ACTIVÉ — cliquer pour rendre payant" : "Accès payant : cliquer pour rendre gratuit"}</button>
        <small style={{ color: "var(--mut)" }}>Gratuit : possible seulement quand un sponsor avec cagnotte est actif ; la participation est alors validée automatiquement. Payant : {fee} FCFA via Maya-Pay.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Paiement automatique Maya-Pay (Mali, {fee} FCFA)</b>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Frais de participation à la couronne (FCFA)<input type="number" min={100} value={fee} onChange={(e) => setFee(e.target.value)} /></label>
        <button className="tt-btn gold" onClick={saveFee}>Enregistrer les frais</button>
        <input placeholder="Numéro marchand Orange Money" value={mo} onChange={(e) => setMo(e.target.value)} />
        <input placeholder="Numéro marchand Moov Money" value={mv} onChange={(e) => setMv(e.target.value)} />
        <button className="tt-btn" onClick={saveMaya}>Enregistrer les numéros</button>
        <button className="tt-btn red" onClick={syncMaya}>Vérifier les paiements maintenant</button>
        <small style={{ color: "var(--mut)" }}>Au moins un numéro est nécessaire pour ouvrir le paiement automatique. Les participations (Maya-Pay et sponsorisées) sont validées automatiquement, vérification toutes les 2 minutes.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Infos Mobile Money (secours, Mali)</b>
        <input placeholder="Ex. Orange Money 76 00 00 00 — Nom du titulaire" value={mm} onChange={(e) => setMm(e.target.value)} />
        <button className="tt-btn" onClick={saveMm}>Enregistrer</button>
        <small style={{ color: "var(--mut)" }}>Tant que ce champ est vide, les créateurs maliens ne peuvent pas payer.</small>
      </div></div>
      <div className="tt-box"><div className="tt-form">
        <b>Sponsors du panneau Roi et Reine</b>
        <input placeholder="Nom du sponsor" maxLength={80} value={sn} onChange={(e) => setSn(e.target.value)} />
        <ImageUpload bucket="tubetop-sponsors" value={sl} onChange={setSl} label="Envoyer le logo du sponsor" />
        <input placeholder="… ou adresse du logo (https://…)" value={sl} onChange={(e) => setSl(e.target.value)} />
        <input placeholder="Lien du site (https://…)" value={su} onChange={(e) => setSu(e.target.value)} />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Début (facultatif)<input type="date" value={sd} onChange={(e) => setSd(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin (facultatif)<input type="date" value={se} onChange={(e) => setSe(e.target.value)} /></label>
        <button className="tt-btn red" onClick={addSponsor}>Ajouter le sponsor</button>
        <small style={{ color: "var(--mut)" }}>Le panneau reste sans bandeau tant qu’aucun sponsor n’est actif et dans ses dates. Un logo sur fond transparent ou blanc rend mieux.</small>
      </div></div>
      {sps.map((p) => { const today = new Date().toISOString().slice(0, 10); const live = p.is_active && (!p.starts_on || p.starts_on <= today) && (!p.ends_on || p.ends_on >= today);
        return <div className="tt-box" key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ background: "#fff", borderRadius: 8, padding: "6px 10px", display: "inline-flex" }}><img src={p.logo_url} alt={p.name} style={{ height: 28, width: "auto", maxWidth: 100, objectFit: "contain" }} /></span>
          <div style={{ flex: 1, minWidth: 160 }}><b>{p.name}</b>
            <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>{p.starts_on ? ` · du ${p.starts_on}` : ""}{p.ends_on ? ` · au ${p.ends_on}` : ""}</div></div>
          <span className={"tt-st " + (live ? "approved" : "pending")}>{live ? "En ligne" : p.is_active ? "Hors dates" : "Désactivé"}</span>
          <button className="tt-btn" onClick={() => toggleSponsor(p)}>{p.is_active ? "Désactiver" : "Activer"}</button>
          <button className="tt-btn" onClick={() => deleteSponsor(p)}>Supprimer</button>
        </div>; })}
      <div className="tt-box"><div className="tt-form">
        <b>Gains de la semaine passée (70 % aux gagnants, 30 % plateforme) — calcul automatique chaque jour à 00h10 UTC</b>
        <button className="tt-btn red" onClick={compute}>Recalculer maintenant (facultatif)</button>
        <small style={{ color: "var(--mut)" }}>Sans risque de doublon : relancer ne recrée pas les gains déjà calculés.</small></div></div>
      {pays.map((p) => <div className="tt-box" key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}><b>{p.crown === "king" ? "Roi" : "Reine"} · {p.amount} {p.currency}</b>
          <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>Semaine du {p.week_start} · À payer à : {p.payout_address}</div>
          {p.paid_reference && <div style={{ fontSize: 12 }}>Réf. paiement : {p.paid_reference}</div>}</div>
        <span className={"tt-st " + (p.status === "paid" ? "approved" : "pending")}>{p.status === "paid" ? "Payé" : "À payer"}</span>
        {p.status !== "paid" && <PayRef onConfirm={(r) => paid(p.id, r)} />}
      </div>)}
      <p className="tt-msg">{msg}</p>
      {rows.map((r) => <div className="tt-box" key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200 }}><b>{names[r.creator_id] ?? r.creator_id}</b>
          <div style={{ color: "var(--mut)", fontSize: 12, wordBreak: "break-all" }}>Semaine du {r.week_start} · {r.amount} {r.currency} · {r.method === "usdt_trc20" ? "USDT TRC20" : "Mobile Money"}</div>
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
