"use client";
import { useEffect, useState } from "react";

export default function Affiliation({ sb }: { sb: any }) {
  const [d, setD] = useState<any>(null), [msg, setMsg] = useState("");
  async function charger() {
    const r = await sb.rpc("affi_tableau");
    if (r.error) setMsg("Affiliation indisponible."); else setD(r.data);
  }
  useEffect(() => { charger(); }, []);
  async function agir(nom: string, args?: object, ok = "") {
    const { error } = await sb.rpc(nom, args);
    setMsg(error ? error.message : ok);
    await charger();
  }
  if (!d) return <p className="notice">{msg || "Chargement…"}</p>;
  const lien = `https://tubetop.top/?ref=${d.code}`, texte = encodeURIComponent("Créez votre musique sur TubeTop : " + lien);
  const admin = (a: string, c: string, v: string) => agir("affi_admin", { p_action: a, p_cible: c, p_valeur: v }, "Enregistré.");

  return <div>
    <h2>Affiliation</h2>
    <p className="muted">Gagnez {d.taux} % sur chaque achat payé par les personnes inscrites avec votre lien. Les clics seuls et vos propres achats ne sont pas payés. Retrait validé manuellement, minimum {d.minimum} FCFA.</p>
    {!d.actif && <p className="notice">Le programme est suspendu.</p>}
    {!d.code ? <button className="primary wide" onClick={() => agir("affi_activer")}>Activer mon compte affilié</button> : <>
      <div className="panel menu">
        <strong>{lien}</strong>
        <button className="ghost" onClick={() => navigator.clipboard.writeText(lien).then(() => setMsg("Lien copié."), () => setMsg("Copiez le lien à la main."))}>Copier (pour TikTok)</button>
        <a className="ghost" href={`https://wa.me/?text=${texte}`} target="_blank" rel="noopener noreferrer">Partager sur WhatsApp</a>
        <a className="ghost" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(lien)}`} target="_blank" rel="noopener noreferrer">Partager sur Facebook</a>
      </div>
      <div className="panel">
        <p>{d.clics} clic(s) · {d.inscrits} inscription(s) · {d.achats} achat(s)</p>
        <p>En attente : {d.attente} FCFA</p><p><strong>Disponible : {d.dispo} FCFA</strong></p><p>Déjà payé : {d.paye} FCFA</p>
      </div>
      <form className="panel" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        agir("affi_retrait", { p_montant: Number(f.get("m")), p_operateur: f.get("o"), p_numero: f.get("n") }, "Demande envoyée."); }}>
        <h3>Mes retraits</h3>
        <label>Opérateur<select name="o"><option>Orange Money</option><option>Moov Money</option></select></label>
        <label>Numéro<input name="n" type="tel" required /></label>
        <label>Montant (FCFA)<input name="m" type="number" min={d.minimum} required /></label>
        <button className="primary wide">Demander le retrait</button>
        {d.retraits.map((w: any) => <p key={w.id}>{w.montant} FCFA · {w.operateur} · {w.statut}</p>)}
      </form>
    </>}
    <p className="notice">{msg}</p>
    {d.admin && <div className="panel menu">
      <h3>Administration</h3>
      <button className="ghost" onClick={() => admin("programme", "", String(!d.actif))}>{d.actif ? "Désactiver" : "Activer"} le programme</button>
      <form onSubmit={e => { e.preventDefault(); admin("taux", "", String(new FormData(e.currentTarget).get("t"))); }}><label>Taux (%)<input name="t" type="number" min={0} max={30} defaultValue={d.taux} /></label><button className="ghost">Enregistrer le taux</button></form>
      {d.admin.map((w: any) => <div key={w.id}><p>{w.code} · {w.montant} FCFA · {w.operateur} {w.numero}</p>
        <button className="ghost" onClick={() => admin("retrait", String(w.id), "paye")}>J’ai payé</button>
        <button className="ghost" onClick={() => admin("retrait", String(w.id), "refuse")}>Refuser</button>
        <button className="ghost" onClick={() => admin("suspendre", w.code, "true")}>Suspendre ce compte</button></div>)}
    </div>}
  </div>;
}
