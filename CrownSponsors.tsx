"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Sp = { id: string; name: string; link_url: string; logo_url: string | null };
type Offer = { sponsor_id: string; sponsor_name: string; prize_amount: number; prize_currency: string };

const ERR: Record<string, string> = {
  login_required: "Connectez-vous pour participer.",
  no_creator_profile: "Créez d’abord votre profil créateur.",
  choose_king_or_queen: "Choisissez d’abord Roi ou Reine.",
  bad_address: "Numéro ou adresse de gain invalide (8 à 120 caractères).",
  no_sponsored_prize: "Aucun prix sponsorisé n’est actif cette semaine.",
  already_approved: "Votre participation de la semaine est déjà validée.",
  entry_rejected: "Votre participation gratuite a été refusée cette semaine.",
  payment_pending: "Votre paiement est en cours de vérification.",
  free_entry_disabled: "La participation gratuite est désactivée pour le moment.",
};

// Petit bandeau « Sponsor officiel » (nom + lien, logo facultatif) à placer sous la couronne.
export function SponsorBanner(_props: { country?: unknown }) {
  const [list, setList] = useState<Sp[]>([]);
  useEffect(() => {
    supabase.from("crown_sponsors").select("id,name,link_url,logo_url").order("sort_order").then(({ data }) => setList((data ?? []) as Sp[]));
  }, []);
  if (!list.length) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "center", marginTop: 10 }}>
      <span className="tt-tag">SPONSOR OFFICIEL</span>
      {list.map((s) => (
        <a key={s.id} href={s.link_url} target="_blank" rel="sponsored noopener noreferrer"
          style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid rgba(255,255,255,.14)", borderRadius: 999, padding: "5px 12px", fontSize: 13, background: "rgba(255,255,255,.05)" }}>
          {s.logo_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.logo_url} alt="" style={{ height: 18, width: "auto", maxWidth: 60, objectFit: "contain" }} />}
          <b>{s.name}</b>
        </a>
      ))}
    </div>
  );
}

// Participation gratuite : visible seulement si un prix est sponsorisé cette semaine.
export function FreeCrownEntry({ onDone }: { country?: unknown; onDone?: () => void }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [addr, setAddr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.rpc("tubetop_crown_free_offer").then(({ data }) => setOffer((data as Offer[] | null)?.[0] ?? null));
  }, []);
  if (!offer) return null;
  async function go() {
    setBusy(true);
    const { error } = await supabase.rpc("tubetop_request_free_crown_entry", { p_address: addr });
    setBusy(false);
    if (error) { setMsg(ERR[error.message] ?? error.message); return; }
    setMsg("Demande envoyée : TUBETOP la valide avant le classement de la semaine."); onDone?.();
  }
  return (
    <div className="tt-box"><div className="tt-form">
      <b>Participation gratuite</b>
      <small style={{ color: "var(--mut)" }}>Prix de la couronne sponsorisé par {offer.sponsor_name} : {offer.prize_amount.toLocaleString("fr-FR")} {offer.prize_currency === "XOF" ? "FCFA" : offer.prize_currency}. Aucun paiement à effectuer.</small>
      <input placeholder="Numéro Mobile Money ou adresse pour recevoir le gain" value={addr} onChange={(e) => setAddr(e.target.value)} />
      <button className="tt-btn red" disabled={busy} onClick={go}>Participer gratuitement</button>
      {msg && <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>}
    </div></div>
  );
}

// ---------- Section « Sponsorisé cette semaine » + devenir sponsor (paiement Maya-Pay, confirmation automatique) ----------
type Act = Sp & { prize_amount: number; prize_currency: string };
type Order = { id: string; name: string; amount: number; status: string; maya_id: string; created_at: string };
const PAY_BASE = "https://maya-pay.com/#/pay?i=";
const money = (n: number, c: string) => `${n.toLocaleString("fr-FR")} ${c === "XOF" ? "FCFA" : c}`;

async function fnError(error: any): Promise<string> {
  try { const j = await error.context?.json?.(); if (j?.error) return SERR[j.error] ? SERR[j.error](j) : j.error; } catch { /* ignore */ }
  return error?.message ?? "Erreur";
}
const SERR: Record<string, (j: any) => string> = {
  login_required: () => "Connectez-vous pour devenir sponsor.",
  bad_name: () => "Nom ou entreprise : 2 à 80 caractères.",
  bad_amount: (j) => `Montant invalide (minimum ${(j.min ?? 5000).toLocaleString("fr-FR")} FCFA).`,
  bad_link: () => "Le lien doit commencer par https://", bad_logo: () => "Photo invalide.",
  too_many_pending: () => "Vous avez déjà 3 paiements en attente.", maya_not_configured: () => "Le paiement n’est pas encore ouvert. Réessayez plus tard.",
};

export function SponsoredThisWeek(_props: { country?: unknown }) {
  const [list, setList] = useState<Act[]>([]); const [orders, setOrders] = useState<Order[]>([]);
  const [open, setOpen] = useState(false); const [name, setName] = useState(""); const [site, setSite] = useState("");
  const [amount, setAmount] = useState(""); const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [payUrl, setPayUrl] = useState("");

  async function load() {
    const { data } = await supabase.from("crown_sponsors").select("id,name,link_url,logo_url,prize_amount,prize_currency").eq("sponsors_prize", true).eq("is_active", true).order("prize_amount", { ascending: false });
    setList((data ?? []) as Act[]);
    const { data: o } = await supabase.rpc("tubetop_my_sponsor_orders"); setOrders((o ?? []) as Order[]);
  }
  useEffect(() => { load(); }, []);

  // Vérification automatique pendant qu'un paiement est en attente
  const pending = orders.some((o) => o.status === "pending");
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(async () => { await supabase.functions.invoke("crown-sponsor", { body: { action: "sync" } }); load(); }, 6000);
    return () => clearInterval(t);
  }, [pending]);

  async function go() {
    setMsg(""); setBusy(true);
    try {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) { setMsg("Connectez-vous pour devenir sponsor."); return; }
      let logo_url: string | null = null;
      if (file) {
        if (file.size > 2 * 1024 * 1024) { setMsg("Photo trop lourde (2 Mo maximum)."); return; }
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${s.session.user.id}/${Date.now()}.${ext}`;
        const up = await supabase.storage.from("tubetop-sponsors").upload(path, file, { contentType: file.type });
        if (up.error) { setMsg(up.error.message); return; }
        logo_url = supabase.storage.from("tubetop-sponsors").getPublicUrl(path).data.publicUrl;
      }
      const { data, error } = await supabase.functions.invoke("crown-sponsor", { body: { action: "create", name, link_url: site, amount: Number(amount), logo_url } });
      if (error) { setMsg(await fnError(error)); return; }
      setPayUrl(data.pay_url); setMsg("Paiement prêt. Une fois payé, votre sponsoring s’active automatiquement."); setName(""); setSite(""); setAmount(""); setFile(null); load();
    } finally { setBusy(false); }
  }

  const total = list.reduce((t, x) => t + Number(x.prize_amount), 0);
  return (
    <div className="tt-box">
      <h2 style={{ margin: "0 0 8px" }}>Sponsorisé cette semaine</h2>
      {list.length ? <>
        <small style={{ color: "var(--mut)" }}>Prix sponsorisés cette semaine : {money(total, list[0].prize_currency)}</small>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
          {list.map((x) => (
            <a key={x.id} href={x.link_url} target="_blank" rel="sponsored noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, padding: "8px 12px" }}>
              {x.logo_url /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={x.logo_url} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} /> : <div className="tt-av" style={{ width: 40, height: 40 }}>{x.name.slice(0, 2).toUpperCase()}</div>}
              <div style={{ flex: 1 }}><b>{x.name}</b></div>
              <span className="tt-badge">{money(Number(x.prize_amount), x.prize_currency)}</span>
            </a>))}
        </div></> : <p className="tt-msg" style={{ margin: 0 }}>Pas encore de sponsor cette semaine. Soyez le premier !</p>}

      {orders.length > 0 && <div style={{ marginTop: 12 }}>
        <b style={{ fontSize: 13 }}>Mes sponsorings</b>
        {orders.map((o) => (
          <div key={o.id} style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between", padding: "6px 0", flexWrap: "wrap" }}>
            <span>{o.name} · {money(Number(o.amount), "XOF")}</span>
            {o.status === "paid" ? <span className="tt-st approved">Confirmé</span>
              : <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><span className="tt-st pending">En attente</span><a className="tt-btn red" href={PAY_BASE + o.maya_id} target="_blank" rel="noopener noreferrer">Payer</a></span>}
          </div>))}
      </div>}

      <button className="tt-btn" style={{ marginTop: 12 }} onClick={() => setOpen(!open)}>{open ? "Fermer" : "Devenir sponsor"}</button>
      {open && <div className="tt-form" style={{ marginTop: 10 }}>
        <input placeholder="Votre nom ou entreprise" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Photo ou logo (facultatif, 2 Mo max)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        <input placeholder="Lien de votre site ou page (https://…) — facultatif" value={site} onChange={(e) => setSite(e.target.value)} />
        <input type="number" min={1} placeholder="Montant du prix offert en FCFA" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="tt-btn red" disabled={busy} onClick={go}>{busy ? "Création…" : "Créer mon lien de paiement"}</button>
        <small style={{ color: "var(--mut)" }}>Le montant est ajouté au prix des gagnants de la semaine. Après paiement Orange Money / Moov Money, votre nom, votre photo et votre lien apparaissent automatiquement cette semaine.</small>
      </div>}
      {payUrl && <p style={{ margin: "10px 0 0" }}><a className="tt-btn red" href={payUrl} target="_blank" rel="noopener noreferrer">Payer maintenant</a></p>}
      {msg && <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}
