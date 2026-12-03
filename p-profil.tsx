"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import TikTokLogin from "@/components/TikTokLogin";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shell, Avatar } from "@/components/ui";

type U = { id: string; email: string | null; display_name: string | null; avatar_url: string | null; country_code: string | null };
type Cr = { id: string; handle: string; public_name: string; bio: string | null; avatar_url: string | null; banner_url: string | null; country_code: string | null };

const OK_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Réduit l'image côté téléphone avant l'envoi (économise la data, reste sous les limites des buckets). */
async function shrink(file: File, maxSide: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d"); if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, w, h);
  return await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("compression"))), "image/jpeg", 0.85));
}

export default function Profil() {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [u, setU] = useState<U | null>(null); const [cr, setCr] = useState<Cr | null>(null);
  const [countries, setCountries] = useState<{ code: string; name_fr: string }[]>([]);
  const [dn, setDn] = useState(""); const [cc, setCc] = useState(""); const [bio, setBio] = useState(""); const [pn, setPn] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const avRef = useRef<HTMLInputElement>(null); const bnRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    const id = s.session?.user.id ?? null; setUid(id); if (!id) return;
    const { data: me } = await supabase.from("users").select("id,email,display_name,avatar_url,country_code").eq("id", id).maybeSingle();
    setU(me as U | null); setDn(me?.display_name ?? ""); setCc(me?.country_code ?? "");
    const { data: c } = await supabase.from("creator_profiles").select("id,handle,public_name,bio,avatar_url,banner_url,country_code").eq("user_id", id).maybeSingle();
    setCr(c as Cr | null); setBio(c?.bio ?? ""); setPn(c?.public_name ?? "");
  }, []);
  useEffect(() => { load(); supabase.from("countries").select("code,name_fr").order("name_fr").then(({ data }) => setCountries((data ?? []) as any)); }, [load]);

  async function login() { const { error } = await supabase.auth.signInWithPassword({ email, password: pwd }); if (error) setMsg(error.message); else { setMsg(""); load(); } }
  async function signup() {
    if (pwd.length < 8) return setMsg("Mot de passe : 8 caractères minimum.");
    const { data, error } = await supabase.auth.signUp({ email, password: pwd });
    if (error) return setMsg(error.message);
    if (data.session) { setMsg(""); load(); } else setMsg("Compte créé. Vérifiez votre e-mail pour confirmer, puis cliquez sur Connexion.");
  }
  async function logout() { await supabase.auth.signOut(); setUid(null); setU(null); setCr(null); }

  async function upload(kind: "avatar" | "banner", file?: File | null) {
    if (!file || !uid) return;
    if (!OK_TYPES.includes(file.type)) return setMsg("Format accepté : JPEG, PNG ou WebP.");
    if (file.size > 12 * 1024 * 1024) return setMsg("Image trop lourde (12 Mo maximum avant compression).");
    setBusy(true); setMsg("Envoi de l’image…");
    try {
      const bucket = kind === "avatar" ? "tubetop-avatars" : "tubetop-banners";
      const blob = await shrink(file, kind === "avatar" ? 512 : 1280);
      const path = `${uid}/${kind}-${Date.now()}.jpg`; // le 1er dossier = id de l'utilisateur (exigé par la politique de sécurité)
      const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw error;
      const url = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
      if (kind === "avatar") {
        const r1 = await supabase.from("users").update({ avatar_url: url }).eq("id", uid); if (r1.error) throw r1.error;
        if (cr) { const r2 = await supabase.from("creator_profiles").update({ avatar_url: url }).eq("id", cr.id); if (r2.error) throw r2.error; }
      } else if (cr) {
        const r = await supabase.from("creator_profiles").update({ banner_url: url }).eq("id", cr.id); if (r.error) throw r.error;
      }
      setMsg(kind === "avatar" ? "Photo de profil mise à jour." : "Bannière mise à jour."); await load();
    } catch (e: any) { setMsg("Échec de l’envoi : " + (e?.message ?? "erreur inconnue")); }
    setBusy(false);
  }

  async function save() {
    if (!uid) return;
    if (cr && (pn.trim().length < 2 || pn.trim().length > 80)) return setMsg("Nom public : 2 à 80 caractères.");
    setBusy(true);
    const r1 = await supabase.from("users").update({ display_name: dn.trim() || null, country_code: cc || null }).eq("id", uid);
    if (r1.error) { setBusy(false); return setMsg(r1.error.message); }
    if (cr) {
      const r2 = await supabase.from("creator_profiles").update({ public_name: pn.trim(), bio: bio.trim() || null, country_code: cc || null }).eq("id", cr.id);
      if (r2.error) { setBusy(false); return setMsg(r2.error.message); }
    }
    setBusy(false); setMsg("Profil enregistré."); load();
  }

  if (uid === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!uid) return (
    <Shell><h2>Connexion</h2>
      <div className="tt-box"><div className="tt-form">
        <input type="email" placeholder="E-mail" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Mot de passe" autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="tt-btn red" onClick={login}>Connexion</button>
        <button className="tt-btn" onClick={signup}>Créer un compte</button>
        <TikTokLogin />
        <p className="tt-msg" style={{ margin: 0 }}>{msg}</p></div></div></Shell>
  );

  const shownAvatar = cr?.avatar_url ?? u?.avatar_url ?? null;
  const shownName = cr?.public_name ?? u?.display_name ?? u?.email ?? "Mon profil";
  return (
    <Shell>
      <section className="pf-card">
        <div className="pf-banner" style={cr?.banner_url ? { backgroundImage: `url(${cr.banner_url})` } : undefined}>
          {cr && <button className="tt-btn pf-bn-btn" disabled={busy} onClick={() => bnRef.current?.click()}>Changer la bannière</button>}
        </div>
        <div className="pf-head">
          <div className="pf-av">
            <Avatar c={{ avatar_url: shownAvatar, public_name: shownName } as any} size={104} />
            <button className="pf-cam" aria-label="Changer la photo de profil" disabled={busy} onClick={() => avRef.current?.click()}>📷</button>
          </div>
          <div style={{ minWidth: 0 }}><h1 style={{ margin: 0, fontSize: 24 }}>{shownName}</h1>
            <small style={{ color: "var(--mut)" }}>{u?.email}{cr ? ` · @${cr.handle}` : ""}</small></div>
        </div>
        <input ref={avRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload("avatar", e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={bnRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { upload("banner", e.target.files?.[0]); e.target.value = ""; }} />
      </section>

      <div className="tt-box"><div className="tt-form">
        <label>Nom affiché<input maxLength={80} value={dn} onChange={(e) => setDn(e.target.value)} /></label>
        {cr && <label>Nom public (créateur)<input maxLength={80} value={pn} onChange={(e) => setPn(e.target.value)} /></label>}
        <label>Pays<select value={cc} onChange={(e) => setCc(e.target.value)}><option value="">Non précisé</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name_fr}</option>)}</select></label>
        {cr && <label>Présentation<textarea rows={4} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} /></label>}
        <button className="tt-btn red" disabled={busy} onClick={save}>Enregistrer mon profil</button>
        {msg && <p className="tt-msg" style={{ margin: 0 }} role="status">{msg}</p>}
      </div></div>

      <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link className="tt-btn" href="/dashboard/contenus">{cr ? "Mes contenus et couronne" : "Devenir créateur"}</Link>
        {cr && <Link className="tt-btn" href="/dashboard/links">Mes liens promo</Link>}
        {cr && <Link className="tt-btn" href={`/creator?h=${encodeURIComponent(cr.handle)}`}>Voir mon profil public</Link>}
        <button className="tt-btn" onClick={logout}>Déconnexion</button>
      </p>
      <style>{`
.pf-card{margin:16px 0;border-radius:22px;border:1px solid var(--line);overflow:hidden;background:linear-gradient(180deg,rgba(14,30,78,.6),rgba(5,12,34,.85));box-shadow:var(--glow)}
.pf-banner{position:relative;height:150px;background:linear-gradient(135deg,#0d2a7a,#071230) center/cover no-repeat}
.pf-bn-btn{position:absolute;right:12px;bottom:12px;min-height:38px;padding:6px 14px;font-size:13px;background:rgba(3,8,20,.7)}
.pf-head{display:flex;align-items:flex-end;gap:16px;padding:0 20px 18px;margin-top:-46px;flex-wrap:wrap}
.pf-av{position:relative;flex:none}.pf-av .tt-av{border:3px solid var(--gold);box-shadow:0 0 20px rgba(245,197,66,.5)}
.pf-cam{position:absolute;right:-4px;bottom:-2px;width:40px;height:40px;border-radius:50%;border:2px solid var(--gold);background:#071230;cursor:pointer;font-size:18px}
@media(max-width:520px){.pf-banner{height:110px}.pf-head{padding:0 14px 14px}}
`}</style>
    </Shell>
  );
}
