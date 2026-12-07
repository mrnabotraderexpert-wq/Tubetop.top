"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, fmt, ImageUpload } from "@/components/ui";

type Row = Record<string, any>;
const ERR: Record<string, string> = {
  login_required: "Connectez-vous d’abord.", bad_name: "Le nom doit faire entre 2 et 80 caractères.",
  bad_url: "Le logo et le lien doivent commencer par https://.", amount_too_low: "Montant inférieur au minimum.", amount_too_high: "Montant trop élevé.",
  bad_challenge: "Ce défi n’est plus ouvert.", too_many_pending: "Vous avez déjà 3 demandes en attente.",
  maya_bad_response: "Le service de paiement ne répond pas correctement. Réessayez dans un instant.", maya_not_configured: "Le paiement automatique n’est pas encore ouvert. Réessayez plus tard.", request_closed: "Cette demande est clôturée.",
};

const ST: Record<string, string> = { pending: "En attente du paiement", approved: "Payé — sponsor affiché", rejected: "Refusée" };

export default function Sponsoriser() {
  const [logged, setLogged] = useState<boolean | undefined>(undefined);
  const [name, setName] = useState(""); const [logo, setLogo] = useState(""); const [link, setLink] = useState(""); const [amount, setAmount] = useState("");
  const [ch, setCh] = useState(""); const [chs, setChs] = useState<Row[]>([]); const [pay, setPay] = useState<Row>({});
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [mine, setMine] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); setLogged(!!s.session); if (!s.session) return;
    const { data: p } = await supabase.rpc("tubetop_payment_info"); setPay((p ?? {}) as Row);
    const { data: c } = await supabase.from("challenges").select("id,title,ends_at").eq("status", "active").gt("ends_at", new Date().toISOString()); setChs((c ?? []) as Row[]);
    const { data: m } = await supabase.from("sponsor_requests").select("id,name,amount,status,created_at").eq("user_id", s.session.user.id).order("created_at", { ascending: false }).limit(10); setMine((m ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);
  const min = Number(pay["crown.sponsor_min_amount"] ?? 5000);

  // Crée (ou récupère) le lien Maya-Pay d'une demande de sponsoring
  async function payRequest(id: string) {
    const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "sponsor_create", request_id: id } });
    if (error || data?.error) {
      const code = data?.error ?? (await (error as any)?.context?.json?.().catch(() => null))?.error;
      setMsg(ERR[code] ?? "Paiement indisponible pour le moment."); return;
    }
    if (data?.status === "approved") { load(); return; }
    if (data?.pay_url) window.location.href = data.pay_url;
  }

  async function submit() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("tubetop_submit_sponsor", { p_name: name, p_logo: logo, p_link: link, p_amount: Number(amount), p_challenge: ch || null });
    if (error) { setBusy(false); return setMsg(ERR[error.message] ?? "Demande impossible pour le moment."); }
    setName(""); setLogo(""); setLink(""); setAmount(""); load();
    await payRequest((data as Row).id);
    setBusy(false);
  }

  // Confirmation automatique : vérifie les paiements Maya-Pay tant qu'une demande attend son paiement
  const hasPending = mine.some((r) => r.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(async () => { await supabase.functions.invoke("crown-maya", { body: { action: "sync" } }); load(); }, 6000);
    return () => clearInterval(t);
  }, [hasPending, load]);

  if (logged === false) return <Shell><h2>Devenir sponsor</h2><div className="tt-box"><p>Connectez-vous pour sponsoriser.</p><a className="tt-btn red" href="/dashboard/profil/">Connexion</a></div></Shell>;
  return (
    <Shell>
      <h2>Devenir sponsor</h2>
      <div className="tt-box"><small style={{ color: "var(--mut)" }}>
        Tout le monde peut sponsoriser : vous choisissez votre montant (minimum {fmt(min)} FCFA). Votre logo et votre lien apparaissent dans l’espace sponsors du site pendant 7 jours après confirmation automatique du paiement. Si vous choisissez un défi, votre montant s’ajoute à sa cagnotte.
      </small></div>
        <div className="tt-box"><div className="tt-form">
          <input placeholder="Nom du sponsor" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <ImageUpload bucket="tubetop-sponsors" value={logo} onChange={setLogo} label="Envoyer mon logo" />
          <input placeholder="… ou adresse du logo (https://…)" maxLength={500} value={logo} onChange={(e) => setLogo(e.target.value)} />
          <input placeholder="Lien du site (https://…)" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} />
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Montant en FCFA (minimum {fmt(min)})<input type="number" min={min} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <select value={ch} onChange={(e) => setCh(e.target.value)}><option value="">Sponsoring général du site</option>{chs.map((c) => <option key={c.id} value={c.id}>Ajouter à la cagnotte : {c.title}</option>)}</select>
          <button className="tt-btn red" disabled={busy} onClick={submit}>{busy ? "Redirection…" : "Payer et devenir sponsor"}</button>
          <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        </div></div>
      {mine.length > 0 && <div className="tt-box"><b>Mes demandes</b>
        {mine.map((r) => (
          <p key={r.id} style={{ margin: "8px 0" }}>{r.name} — {fmt(Number(r.amount))} FCFA · {ST[r.status] ?? r.status}
            {r.status === "pending" && <> · <a href="#" onClick={(e) => { e.preventDefault(); payRequest(r.id); }}>Payer</a></>}</p>))}
      </div>}
    </Shell>
  );
}
