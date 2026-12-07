"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, AdminNav, PayRef, GrowthAlerts, ImageUpload, CategoryPicker } from "@/components/ui";

type Row = Record<string, any>;
const VIDEO_RX = /^https:\/\/([a-z0-9-]+\.)?(tiktok\.com|youtube\.com|youtu\.be)\/\S{2,300}$/i;

// Image, vidéo de présentation et logo du sponsor d’un challenge existant
function MediaEditor({ c, onSaved }: { c: Row; onSaved: () => void }) {
  const [open, setOpen] = useState(false); const [m, setM] = useState("");
  const [cat, setCat] = useState<string>(c.category_id ?? ""); const [img, setImg] = useState<string>(c.image_url ?? ""); const [vid, setVid] = useState<string>(c.video_url ?? ""); const [lg, setLg] = useState<string>(c.sponsor_logo_url ?? "");
  async function save() {
    if (vid.trim() && !VIDEO_RX.test(vid.trim())) return setM("Lien de vidéo invalide : utilisez une adresse https TikTok ou YouTube.");
    const { error } = await supabase.from("challenges").update({ category_id: cat || null, image_url: img || null, video_url: vid.trim() || null, sponsor_logo_url: lg || null }).eq("id", c.id);
    setM(error ? error.message : "Enregistré."); if (!error) onSaved();
  }
  if (!open) return <button className="tt-btn" onClick={() => setOpen(true)}>Catégorie, image, vidéo et logo</button>;
  return (
    <div className="tt-form" style={{ flexBasis: "100%" }}>
      <CategoryPicker value={cat} onChange={setCat} />
      <ImageUpload value={img} onChange={setImg} label="Image du challenge" />
      <input placeholder="Lien d’une vidéo TikTok ou YouTube du challenge" maxLength={300} value={vid} onChange={(e) => setVid(e.target.value)} />
      <ImageUpload bucket="tubetop-sponsors" value={lg} onChange={setLg} label="Logo du sponsor" />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="tt-btn red" onClick={save}>Enregistrer</button><button className="tt-btn" onClick={() => setOpen(false)}>Fermer</button></div>
      {m && <small className="tt-msg" style={{ margin: 0 }}>{m}</small>}
    </div>
  );
}
// Gestion des catégories : renommer, activer / désactiver, supprimer (les défis concernés passent « sans catégorie »)
function CategoriesAdmin() {
  const [rows, setRows] = useState<Row[]>([]); const [m, setM] = useState(""); const [names, setNames] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const { data } = await supabase.from("challenge_categories").select("*").order("sort_order").order("name");
    setRows((data ?? []) as Row[]); setNames(Object.fromEntries((data ?? []).map((r: Row) => [r.id, r.name])));
  }, []);
  useEffect(() => { load(); }, [load]);
  async function rename(r: Row) {
    const n = (names[r.id] ?? "").trim();
    if (n.length < 2 || n.length > 30) return setM("Nom : 2 à 30 caractères.");
    const { error } = await supabase.from("challenge_categories").update({ name: n }).eq("id", r.id); setM(error ? error.message : "Catégorie renommée."); load();
  }
  async function toggle(r: Row) { const { error } = await supabase.from("challenge_categories").update({ is_active: !r.is_active }).eq("id", r.id); setM(error ? error.message : ""); load(); }
  async function remove(r: Row) {
    if (!confirm(`Supprimer la catégorie « ${r.name} » ? Les challenges concernés n’auront plus de catégorie.`)) return;
    const { error } = await supabase.from("challenge_categories").delete().eq("id", r.id); setM(error ? error.message : "Catégorie supprimée."); load();
  }
  return (
    <>
      <h2>Catégories</h2>
      <div className="tt-box" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <small style={{ color: "var(--mut)" }}>Les utilisateurs peuvent proposer une catégorie avec le bouton + (3 par jour au maximum). Désactivez ou supprimez celles qui ne conviennent pas.</small>
        {rows.map((r) => (
          <div key={r.id} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input style={{ flex: "1 1 160px" }} maxLength={30} value={names[r.id] ?? ""} onChange={(e) => setNames({ ...names, [r.id]: e.target.value })} aria-label={`Nom de la catégorie ${r.name}`} />
            {r.created_by && <span className="tt-st pending">Proposée</span>}
            <span className={"tt-st " + (r.is_active ? "approved" : "rejected")}>{r.is_active ? "Active" : "Désactivée"}</span>
            <button className="tt-btn" disabled={(names[r.id] ?? "").trim() === r.name} onClick={() => rename(r)}>Renommer</button>
            <button className="tt-btn" onClick={() => toggle(r)}>{r.is_active ? "Désactiver" : "Activer"}</button>
            <button className="tt-btn" onClick={() => remove(r)}>Supprimer</button>
          </div>
        ))}
        {m && <small className="tt-msg" style={{ margin: 0 }}>{m}</small>}
      </div>
    </>
  );
}

export default function AdminChallenges() {
  const [ok, setOk] = useState<boolean | undefined>(undefined);
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState(""); const [msg, setMsg] = useState("");
  const [list, setList] = useState<Row[]>([]); const [pending, setPending] = useState<Row[]>([]); const [pays, setPays] = useState<Row[]>([]); const [spN, setSpN] = useState(""); const [spA, setSpA] = useState("0");
  const [cCat, setCCat] = useState(""); const [cImg, setCImg] = useState(""); const [cVid, setCVid] = useState(""); const [cLogo, setCLogo] = useState("");
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [prize, setPrize] = useState("");
  const [sa, setSa] = useState(""); const [ea, setEa] = useState(""); const [feeV, setFeeV] = useState("0"); const [status, setStatus] = useState("active");

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); if (!s.session) return setOk(false);
    const { data: adm } = await supabase.rpc("tubetop_is_admin"); if (!adm) return setOk(false);
    setOk(true);
    const { data } = await supabase.from("challenges").select("id,title,description,prize_text,starts_at,ends_at,entry_fee,status,created_at,sponsor_name,sponsor_amount,creator_user_id,launch_fee,launch_paid,image_url,links,video_url,sponsor_logo_url,category_id").order("starts_at", { ascending: false }); setList((data ?? []) as Row[]);
    const { data: po } = await supabase.from("challenge_payouts").select("*").order("created_at", { ascending: false }).limit(60);
    const pl = (po ?? []) as Row[];
    const pc = [...new Set(pl.map((r) => r.creator_id))]; const pn: Record<string, string> = {};
    if (pc.length) (await supabase.from("creator_profiles").select("id,public_name").in("id", pc)).data?.forEach((x: any) => (pn[x.id] = x.public_name));
    const ct: Record<string, string> = {}; ((data ?? []) as Row[]).forEach((x) => (ct[x.id] = x.title));
    setPays(pl.map((r) => ({ ...r, who: pn[r.creator_id] ?? "Créateur", ctitle: ct[r.challenge_id] ?? "Challenge" })));
    const { data: e } = await supabase.from("challenge_entries").select("id,challenge_id,creator_id,video_id,reference,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100);
    const rows = (e ?? []) as Row[];
    const cids = [...new Set(rows.map((r) => r.creator_id))]; const vids = [...new Set(rows.map((r) => r.video_id))];
    const cn: Record<string, string> = {}; const vt: Record<string, string> = {};
    if (cids.length) (await supabase.from("creator_profiles").select("id,public_name").in("id", cids)).data?.forEach((x: any) => (cn[x.id] = x.public_name));
    if (vids.length) (await supabase.from("videos").select("id,title").in("id", vids)).data?.forEach((x: any) => (vt[x.id] = x.title));
    setPending(rows.map((r) => ({ ...r, who: cn[r.creator_id] ?? "Créateur", vtitle: vt[r.video_id] ?? "Vidéo" })));
  }, []);
  useEffect(() => { load(); }, [load]);
  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }

  async function create() {
    if (title.trim().length < 3) return setMsg("Titre : 3 caractères minimum.");
    if (!sa || !ea) return setMsg("Renseignez le début et la fin.");
    const s = new Date(sa), e = new Date(ea);
    if (!(e > s)) return setMsg("La fin doit être après le début.");
    if (cVid.trim() && !VIDEO_RX.test(cVid.trim())) return setMsg("Lien de vidéo invalide : utilisez une adresse https TikTok ou YouTube.");
    const { error } = await supabase.from("challenges").insert({ title: title.trim(), description: desc.trim() || null, prize_text: prize.trim() || null, starts_at: s.toISOString(), ends_at: e.toISOString(), entry_fee: Math.max(0, parseInt(feeV || "0", 10) || 0), sponsor_name: spN.trim() || null, sponsor_amount: Math.max(0, parseInt(spA || "0", 10) || 0), status, category_id: cCat || null, image_url: cImg || null, video_url: cVid.trim() || null, sponsor_logo_url: cLogo || null });
    if (error) return setMsg(error.message);
    setTitle(""); setDesc(""); setPrize(""); setSa(""); setEa(""); setFeeV("0"); setSpN(""); setSpA("0"); setCCat(""); setCImg(""); setCVid(""); setCLogo(""); setMsg("Challenge créé."); load();
  }
  async function setSt(id: string, st: string) { const { error } = await supabase.from("challenges").update({ status: st }).eq("id", id); setMsg(error ? error.message : ""); load(); }
  async function del(c: Row) { if (!confirm(`Supprimer le challenge « ${c.title} » et ses participations ?`)) return; const { error } = await supabase.from("challenges").delete().eq("id", c.id); setMsg(error ? error.message : "Challenge supprimé."); load(); }
  async function verify(id: string) { const { error } = await supabase.rpc("tubetop_verify_challenge_payout", { p_id: id }); setMsg(error ? error.message : "Propriété vérifiée."); load(); }
  async function paid(id: string, r: string) { const { error } = await supabase.rpc("tubetop_mark_challenge_payout_paid", { p_id: id, p_reference: r }); setMsg(error ? error.message : "Marqué payé."); load(); }
  async function review(id: string, a: boolean) { const { error } = await supabase.rpc("tubetop_review_challenge_entry", { p_id: id, p_approve: a }); setMsg(error ? error.message : a ? "Participation validée." : "Participation refusée."); load(); }

  if (ok === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!ok) return (
    <Shell><h2>Admin — Challenges</h2>
      <div className="tt-box"><div className="tt-form">
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Mot de passe" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="tt-btn red" onClick={login}>Connexion</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg || "Réservé aux administrateurs."}</p></div></div></Shell>
  );
  return (
    <Shell><AdminNav active="/admin/challenges" />
      <GrowthAlerts /><h2>Challenges</h2>
      <div className="tt-box"><div className="tt-form">
        <b>Créer un challenge</b>
        <input placeholder="Titre du challenge" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea rows={3} placeholder="Description, règles, instructions de paiement si payant" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} />
        <input placeholder="Récompense (ex. 50 000 FCFA pour le 1er)" maxLength={500} value={prize} onChange={(e) => setPrize(e.target.value)} />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Début<input type="datetime-local" value={sa} onChange={(e) => setSa(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin<input type="datetime-local" value={ea} onChange={(e) => setEa(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Frais de participation en FCFA (0 = gratuit)<input type="number" min={0} value={feeV} onChange={(e) => setFeeV(e.target.value)} /></label>
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Catégorie du challenge</label>
        <CategoryPicker value={cCat} onChange={setCCat} />
        <ImageUpload value={cImg} onChange={setCImg} label="Ajouter une image du challenge" />
        <input placeholder="Lien d’une vidéo TikTok ou YouTube du challenge (facultatif)" maxLength={300} value={cVid} onChange={(e) => setCVid(e.target.value)} />
        <input placeholder="Nom du sponsor (facultatif)" maxLength={80} value={spN} onChange={(e) => setSpN(e.target.value)} />
        <ImageUpload bucket="tubetop-sponsors" value={cLogo} onChange={setCLogo} label="Ajouter le logo du sponsor" />
        <label style={{ fontSize: 12, color: "var(--mut)" }}>Montant sponsorisé ajouté à la cagnotte en FCFA (0 = aucun)<input type="number" min={0} value={spA} onChange={(e) => setSpA(e.target.value)} /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="active">Publier maintenant</option><option value="draft">Brouillon (non visible)</option></select>
        <button className="tt-btn red" onClick={create}>Créer le challenge</button>
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
      </div></div>
      {pending.length > 0 && <><h2>Participations à valider</h2>{pending.map((r) => (
        <div className="tt-box" key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 180 }}><b>{r.who}</b><div style={{ color: "var(--mut)", fontSize: 12 }}>{r.vtitle}</div><div style={{ fontSize: 12, wordBreak: "break-all" }}>Réf. : {r.reference ?? "—"}</div></div>
          <button className="tt-btn red" onClick={() => review(r.id, true)}>Valider</button><button className="tt-btn" onClick={() => review(r.id, false)}>Refuser</button>
        </div>))}</>}
      {pays.length > 0 && <><h2>Gains des gagnants</h2>{pays.map((p) => (
        <div className="tt-box" key={p.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}><b>Place {p.rank} : {p.who} — {Number(p.amount).toLocaleString("fr-FR")} FCFA</b>
            <div style={{ color: "var(--mut)", fontSize: 12 }}>{p.ctitle}</div><div style={{ fontSize: 12, wordBreak: "break-all" }}>À payer à : {p.payout_address ?? "—"}</div>
            {p.paid_reference && <div style={{ fontSize: 12 }}>Réf. paiement : {p.paid_reference}</div>}</div>
          <span className={"tt-st " + (p.status === "paid" ? "approved" : "pending")}>{p.status === "paid" ? "Payé" : p.status === "to_pay" ? "À payer" : "Vérifier la propriété"}</span>
          {p.status === "verification" && <button className="tt-btn red" onClick={() => verify(p.id)}>Propriété vérifiée</button>}
          {p.status === "to_pay" && <PayRef onConfirm={(r) => paid(p.id, r)} />}
        </div>))}</>}
      <CategoriesAdmin />
      <h2>Tous les challenges</h2>
      {list.map((c) => (
        <div className="tt-box" key={c.id} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}><b>{c.title}</b>
            <div style={{ color: "var(--mut)", fontSize: 12 }}>{new Date(c.starts_at).toLocaleString("fr-FR")} au {new Date(c.ends_at).toLocaleString("fr-FR")} · {c.entry_fee > 0 ? `${c.entry_fee} FCFA` : "Gratuit"}</div></div>
          <span className={"tt-st " + (c.status === "active" ? "approved" : c.status === "closed" ? "rejected" : "pending")}>{c.status === "active" ? "En cours" : c.status === "closed" ? "Terminé" : "Brouillon"}</span>
          {c.status !== "active" && <button className="tt-btn" onClick={() => setSt(c.id, "active")}>Publier</button>}
          {c.status === "active" && <button className="tt-btn" onClick={() => setSt(c.id, "closed")}>Clôturer</button>}
          <button className="tt-btn" onClick={() => del(c)}>Supprimer</button>
          <MediaEditor c={c} onSaved={load} />
        </div>))}
      {list.length === 0 && <p className="tt-msg">Aucun challenge créé.</p>}
    </Shell>
  );
}
