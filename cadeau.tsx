"use client";
import { useEffect, useState } from "react";
type Api = (body: object, fn?: string) => Promise<any>;

async function photo(f: File) {
  const img = await createImageBitmap(f), c = document.createElement("canvas"), m = Math.min(img.width, img.height);
  c.width = c.height = 500;
  c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 500, 500);
  return c.toDataURL("image/jpeg", 0.8).split(",")[1];
}

export function Offrir({ api, task, pour }: { api: Api; task: string; pour?: string }) {
  const [ouvert, setOuvert] = useState(false), [busy, setBusy] = useState(false), [lien, setLien] = useState(""), [msg, setMsg] = useState("");
  async function creer(e: any) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), img = f.get("image") as File;
    setBusy(true); setMsg("Préparation du cadeau…");
    try {
      const d = await api({ pour: f.get("pour"), de: f.get("de"), message: f.get("message"), task_id: task, photo: img?.size ? await photo(img) : "" }, "cadeau");
      if (d?.id) { setLien(`https://tubetop.top/c/?cadeau=${d.id}`); setMsg("Votre cadeau est prêt."); }
      else setMsg(d?.error || "Cadeau non créé. Réessayez.");
    } catch (x: any) { setMsg(x?.message || "Cadeau non créé. Réessayez."); }
    setBusy(false);
  }
  if (!ouvert) return <button type="button" className="ghost" onClick={() => setOuvert(true)}>🎁 Offrir cette chanson</button>;
  return <div className="panel">
    {!lien ? <form onSubmit={creer}>
      <label>Pour qui ?<input name="pour" required maxLength={60} defaultValue={pour} /></label>
      <label>De la part de<input name="de" maxLength={60} /></label>
      <label>Votre message<textarea name="message" maxLength={300} /></label>
      <label>Photo de la personne (facultatif)<input name="image" type="file" accept="image/*" /></label>
      <p className="muted">Toute personne qui a le lien pourra voir la photo et écouter la chanson.</p>
      <button className="primary wide" disabled={busy}>Créer le lien cadeau</button>
    </form> : <>
      <a className="ghost" href={`https://wa.me/?text=${encodeURIComponent("🎁 Une chanson rien que pour toi : " + lien)}`} target="_blank" rel="noopener noreferrer">Envoyer sur WhatsApp</a>
      <p>{lien}</p>
    </>}
    <p className="notice">{msg}</p>
  </div>;
}

export function PageCadeau({ id, sb }: { id: string; sb: any }) {
  const [g, setG] = useState<any>(null), [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    sb.functions.invoke("cadeau", { body: { action: "voir", id } }).then(({ data, error }: any) => setG(error ? { error: "Cadeau introuvable ou connexion coupée." } : data));
  }, [id]);
  if (!g) return <main style={{ padding: 24, textAlign: "center" }}>Ouverture du cadeau…</main>;
  // Les navigateurs exigent un toucher avant de jouer le son.
  if (!ouvert && !g.error) return <main style={{ padding: 24, textAlign: "center" }}>
    <p style={{ fontSize: 72 }}>🎁</p><h1>{g.pour}, un cadeau vous attend</h1>
    <button className="primary wide" onClick={() => setOuvert(true)}>Ouvrir mon cadeau</button>
  </main>;
  return <main style={{ maxWidth: 480, margin: "0 auto", padding: 20, textAlign: "center" }}>
    {g.error ? <p>{g.error}</p> : <div className="panel">
      <p style={{ fontSize: 44, margin: 0 }}>🎁</p>
      <h1>Pour {g.pour}</h1>
      {g.photo && <img src={g.photo} alt="" style={{ width: "100%", borderRadius: 16 }} />}
      {g.message && <p>{g.message}</p>}
      {g.de && <p className="muted">De la part de {g.de}</p>}
      <audio controls autoPlay src={g.audio} style={{ width: "100%" }} />
    </div>}
    <a className="primary wide" style={{ display: "block", textDecoration: "none", marginTop: 16 }} href={g.ref ? `/?ref=${g.ref}` : "/"}>Créer la mienne</a>
  </main>;
}
