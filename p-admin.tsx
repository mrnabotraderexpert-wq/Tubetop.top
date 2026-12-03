"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Row = Record<string, any>;
const SECTIONS: [string, string][] = [
  ["global_trending", "Global Trending"], ["youtube_popular", "YouTube Popular"], ["tiktok_discover", "TikTok Discover"],
  ["african_creators", "African Creators"], ["new_creators", "New Creators"], ["most_followed", "Most Followed Creators"],
  ["editors_choice", "Editor’s Choice"], ["recently_added", "Recently Added"],
];
const REGIONS = ["africa", "europe", "asia", "america", "oceania"];
const STATUSES = ["pending", "duplicate", "error", "imported", "rejected"];

export default function GlobalContentManager() {
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  const [tab, setTab] = useState<"import" | "candidates" | "catalog" | "selections" | "links" | "logs">("import");
  const [countries, setCountries] = useState<Row[]>([]); const [cats, setCats] = useState<Row[]>([]);
  const [platform, setPlatform] = useState<"youtube" | "tiktok">("youtube");
  const [country, setCountry] = useState("WORLD"); const [category, setCategory] = useState("");
  const [query, setQuery] = useState(""); const [url, setUrl] = useState(""); const [limit, setLimit] = useState(25);
  const [bulkRegion, setBulkRegion] = useState(""); const [direct, setDirect] = useState(false);
  const [busy, setBusy] = useState(false); const [log, setLog] = useState<string[]>([]);
  const [cands, setCands] = useState<Row[]>([]); const [statusF, setStatusF] = useState("pending");
  const [jobF, setJobF] = useState<string | null>(null); const [sel, setSel] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<Row | null>(null);
  const [videos, setVideos] = useState<Row[]>([]); const [selections, setSelections] = useState<Row[]>([]);
  const [syncLogs, setSyncLogs] = useState<Row[]>([]); const [jobs, setJobs] = useState<Row[]>([]);
  const [syncOn, setSyncOn] = useState(true);
  const [pendingLinks, setPendingLinks] = useState<Row[]>([]);
  const [nsSection, setNsSection] = useState(SECTIONS[0][0]); const [nsTitle, setNsTitle] = useState("");
  const [nsCountry, setNsCountry] = useState(""); const [nsStart, setNsStart] = useState(""); const [nsEnd, setNsEnd] = useState("");

  const say = (m: string) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l].slice(0, 40));

  const checkAdmin = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) { setIsAdmin(false); setReady(true); return; }
    const { data } = await supabase.rpc("tubetop_is_admin");
    setIsAdmin(!!data); setReady(true);
  }, []);
  useEffect(() => { checkAdmin(); }, [checkAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const [c, k, st] = await Promise.all([
        supabase.from("countries").select("code,name_fr,region,import_enabled,is_active").eq("is_active", true).order("name_fr"),
        supabase.from("categories").select("slug,name_fr").eq("is_active", true).order("sort_order"),
        supabase.from("admin_settings").select("value").eq("key", "import.sync_enabled").maybeSingle(),
      ]);
      setCountries(c.data ?? []); setCats(k.data ?? []); setSyncOn(st.data?.value !== false);
    })();
  }, [isAdmin]);

  async function login() {
    const { error } = await supabase.auth.signInWithPassword({ email, password: pwd });
    if (error) return say(error.message);
    checkAdmin();
  }

  async function call(body: Row) {
    const { data, error } = await supabase.functions.invoke("global-content-import", { body });
    if (error) {
      const j = await (error as any).context?.json?.().catch(() => null);
      return { error: j?.error ?? error.message } as Row;
    }
    return data as Row;
  }

  const loadCands = useCallback(async (job: string | null = jobF, st: string = statusF) => {
    let q = supabase.from("import_candidates").select("*").eq("status", st).order("created_at", { ascending: false }).limit(300);
    if (job) q = q.eq("job_id", job);
    const { data } = await q; setCands(data ?? []); setSel(new Set());
  }, [jobF, statusF]);
  useEffect(() => { if (isAdmin && tab === "candidates") loadCands(); }, [isAdmin, tab, statusF, jobF, loadCands]);

  function report(r: Row, label: string) {
    if (r.error) { say(`Erreur : ${label} : ${r.error}`); return false; }
    say(`${label} — ${r.pending ?? 0} à valider, ${r.duplicates ?? 0} doublons${r.mode === "search" ? " (recherche par popularité)" : ""}${r.imported ? `, importés : ${JSON.stringify(r.imported)}` : ""}`);
    return true;
  }
  async function run(label: string, body: Row) {
    setBusy(true);
    const r = await call(body);
    if (report(r, label) && r.job_id) { setJobF(r.job_id); setStatusF("pending"); setTab("candidates"); loadCands(r.job_id, "pending"); }
    setBusy(false);
  }
  const runPopular = () => run(`Populaires ${country}${category ? " / " + category : ""}`, { action: "popular", country, category: category || undefined, limit, auto_import: direct });
  const runSearch = () => query.trim().length < 2 ? say("Saisissez au moins 2 caractères") :
    run(`Recherche « ${query} »`, { action: "search_channels", query, country: country === "WORLD" ? undefined : country, limit, auto_import: direct });
  const addUrl = () => !url.trim() ? say("Saisissez une URL") :
    run("Ajout URL", { action: platform === "youtube" ? "add_youtube_url" : "add_tiktok_url", url: url.trim(), country: country === "WORLD" ? undefined : country, category: category || undefined, auto_import: direct });

  async function bulk() {
    if (!confirm("Importer les contenus populaires de TOUS les pays activés (par lots) ?")) return;
    setBusy(true); let offset: number | null = 0; let n = 0;
    while (offset !== null) {
      const r: Row = await call({ action: "import_popular_bulk", offset, batch: 20, per_country: 10, region: bulkRegion || undefined, category: category || undefined, auto_import: direct });
      if (r.error) { say(`Erreur : Import massif : ${r.error}`); break; }
      n += r.countries_processed ?? 0;
      say(`Lot ${n}/${r.countries_total} pays — ${r.pending} à valider, ${r.duplicates} doublons, ${r.units} unités API${r.errors?.length ? `, ${r.errors.length} pays en erreur` : ""}`);
      if (r.quota_reached) { say("Attention : Quota journalier atteint : relancez demain, l’import reprendra avec les nouveaux contenus."); break; }
      offset = r.next_offset ?? null;
    }
    setJobF(null); setStatusF("pending"); setBusy(false); say("Import massif terminé."); setTab("candidates"); loadCands(null, "pending");
  }

  async function validate() {
    const ids = new Set(sel);
    // un profil doit exister avant sa vidéo : on ajoute automatiquement les profils liés
    const chosen = cands.filter((c) => ids.has(c.id));
    for (const v of chosen.filter((c) => c.kind === "video")) {
      const p = cands.find((c) => c.kind === "profile" && c.job_id === v.job_id && c.external_id === v.payload?.creator_external_id);
      if (p) ids.add(p.id);
    }
    if (!ids.size) return say("Sélectionnez au moins un élément");
    setBusy(true);
    const { data, error } = await supabase.rpc("tubetop_import_candidates", { p_candidate_ids: [...ids] });
    say(error ? `Erreur : ${error.message}` : `Importés : ${data.imported}, doublons : ${data.duplicates}, erreurs : ${data.errors}`);
    setBusy(false); loadCands();
  }
  async function reject() {
    if (!sel.size) return;
    await supabase.from("import_candidates").update({ status: "rejected" }).in("id", [...sel]);
    say(`${sel.size} élément(s) rejeté(s)`); loadCands();
  }

  const loadCatalog = useCallback(async () => {
    const [v, s] = await Promise.all([
      supabase.from("videos").select("id,title,platform,country_code,status,is_featured,origin,thumbnail_url,creator_profiles(public_name)").order("created_at", { ascending: false }).limit(60),
      supabase.from("editorial_selections").select("*").order("created_at", { ascending: false }),
    ]);
    setVideos(v.data ?? []); setSelections(s.data ?? []);
  }, []);
  const loadLogs = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("sync_logs").select("*").order("started_at", { ascending: false }).limit(30),
      supabase.from("import_jobs").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    setSyncLogs(a.data ?? []); setJobs(b.data ?? []);
  }, []);
  const loadLinks = useCallback(async () => {
    const { data } = await supabase.from("creator_links").select("id,label,url,kind,created_at,creator_profiles(public_name,handle,listing_status)")
      .eq("status", "pending").order("created_at");
    setPendingLinks(data ?? []);
  }, []);
  async function reviewLink(l: Row, approve: boolean) {
    let reason: string | null = null;
    if (!approve) { reason = prompt("Motif du refus (visible par le créateur) :"); if (reason === null) return; }
    const { error } = await supabase.rpc("tubetop_review_link", { p_link_id: l.id, p_approve: approve, p_reason: reason });
    say(error ? `Erreur : ${error.message}` : approve ? "Lien approuvé" : "Lien refusé"); loadLinks();
  }
  useEffect(() => { if (isAdmin && tab === "links") loadLinks(); }, [isAdmin, tab, loadLinks]);
  useEffect(() => { if (!isAdmin) return; if (tab === "catalog" || tab === "selections") loadCatalog(); if (tab === "logs") loadLogs(); }, [isAdmin, tab, loadCatalog, loadLogs]);

  async function feature(v: Row) {
    const { error } = await supabase.rpc("tubetop_set_featured", { p_video_id: v.id, p_featured: !v.is_featured, p_rank: null });
    say(error ? `Erreur : ${error.message}` : v.is_featured ? "Retiré de la vedette" : "Mis en vedette"); loadCatalog();
  }
  async function remove(v: Row) {
    if (!confirm(`Retirer « ${v.title} » du catalogue ?`)) return;
    const { error } = await supabase.rpc("tubetop_apply_moderation", { p_target_type: "video", p_target_id: v.id, p_action: "remove_video", p_reason: "Retrait par l’administrateur (Global Content Manager)" });
    say(error ? `Erreur : ${error.message}` : "Contenu retiré"); loadCatalog();
  }
  async function addToSelection(videoId: string, selectionId: string) {
    if (!selectionId) return;
    const { error } = await supabase.from("editorial_items").insert({ selection_id: selectionId, video_id: videoId });
    say(error ? `Erreur : ${error.message}` : "Ajouté à la sélection");
  }
  async function createSelection() {
    if (nsTitle.trim().length < 2) return say("Titre requis");
    const { error } = await supabase.from("editorial_selections").insert({
      section: nsSection, title: nsTitle.trim(), country_code: nsCountry || null,
      starts_at: nsStart ? new Date(nsStart).toISOString() : null, ends_at: nsEnd ? new Date(nsEnd).toISOString() : null,
    });
    say(error ? `Erreur : ${error.message}` : "Sélection créée"); setNsTitle(""); loadCatalog();
  }
  async function toggleSync(on: boolean) {
    const { error } = await supabase.from("admin_settings").upsert({ key: "import.sync_enabled", value: on });
    if (!error) setSyncOn(on); say(error ? `Erreur : ${error.message}` : on ? "Synchronisation activée" : "Synchronisation désactivée");
  }
  async function syncNow() {
    setBusy(true); const r = await call({ action: "sync" });
    say(r.error ? `Erreur : Sync : ${r.error}` : r.skipped ? "Sync désactivée" : `Sync : ${r.checked} vérifiés, ${r.updated} à jour, ${r.unavailable} indisponibles, ${r.units} unités`);
    setBusy(false); loadLogs();
  }

  const byRegion = useMemo(() => REGIONS.map((r) => [r, countries.filter((c) => c.region === r)] as [string, Row[]]), [countries]);
  const allSel = cands.length > 0 && sel.size === cands.length;
  const embed = (c: Row) => c.platform === "youtube" ? `https://www.youtube.com/embed/${c.external_id}` : `https://www.tiktok.com/embed/v2/${c.external_id}`;

  if (!ready) return <p style={{ padding: 24, color: "#9aa3b5" }}>Chargement…</p>;
  if (!isAdmin) return (
    <div className="gcm"><Style />
      <div className="card" style={{ maxWidth: 380, margin: "60px auto" }}>
        <h2>Global Content Manager</h2>
        <p className="mut">Accès réservé aux administrateurs TUBETOP.</p>
        <input placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Mot de passe" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <button className="btn red" onClick={login}>Connexion</button>
        {log[0] && <p className="mut">{log[0]}</p>}
      </div>
    </div>
  );

  return (
    <div className="gcm"><Style />
      <header><div className="logo">TUBE<b>TOP</b></div><h1>GLOBAL CONTENT MANAGER</h1><span style={{ flex: 1 }} /><Link className="btn sm" href="/admin">Vue d’ensemble</Link><Link className="btn sm" href="/admin/couronnes">Couronnes et paiements</Link></header>
      <nav>
        {([["import", "Importer"], ["candidates", "À valider"], ["catalog", "Catalogue"], ["selections", "Sélections"], ["links", "Liens promo"], ["logs", "Sync & journal"]] as const).map(([k, l]) =>
          <button key={k} className={"pill" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</button>)}
      </nav>

      {tab === "import" && <section className="card">
        <div className="row">
          <label>Plateforme<select value={platform} onChange={(e) => setPlatform(e.target.value as any)}><option value="youtube">YouTube</option><option value="tiktok">TikTok (URL uniquement)</option></select></label>
          <label>Pays<select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="WORLD">Monde</option>
            {byRegion.map(([r, list]) => <optgroup key={r} label={r.toUpperCase()}>{list.map((c) => <option key={c.code} value={c.code}>{c.name_fr} ({c.code})</option>)}</optgroup>)}
          </select></label>
          <label>Catégorie<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Toutes</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name_fr}</option>)}</select></label>
          <label>Nombre<input type="number" min={5} max={50} value={limit} onChange={(e) => setLimit(+e.target.value)} /></label>
        </div>
        {platform === "youtube" && <div className="row">
          <button className="btn" disabled={busy} onClick={runPopular}>Populaires du pays</button>
          <input placeholder="Rechercher des chaînes publiques…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
          <button className="btn" disabled={busy} onClick={runSearch}>Chercher</button>
        </div>}
        <div className="row">
          <input placeholder={platform === "youtube" ? "URL d’une vidéo ou d’une chaîne YouTube" : "URL d’une publication TikTok publique"} value={url} onChange={(e) => setUrl(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
          <button className="btn" disabled={busy} onClick={addUrl}>Ajouter l’URL</button>
        </div>
        <label className="chk"><input type="checkbox" checked={direct} onChange={(e) => setDirect(e.target.checked)} /> Importer directement, sans étape de validation</label>
        <hr />
        <div className="row">
          <label>Import massif — région<select value={bulkRegion} onChange={(e) => setBulkRegion(e.target.value)}><option value="">Tous les pays activés</option>{REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
          <button className="btn red" disabled={busy} onClick={bulk}>IMPORT POPULAR CONTENT</button>
        </div>
        <p className="mut">Les contenus importés sont référencés gratuitement : ce n’est jamais un partenariat. Pas de téléchargement, lecteurs officiels uniquement.</p>
      </section>}

      {tab === "candidates" && <section className="card">
        <div className="row">
          {STATUSES.map((s) => <button key={s} className={"pill" + (statusF === s ? " on" : "")} onClick={() => setStatusF(s)}>{s}</button>)}
          {jobF && <button className="pill" onClick={() => setJobF(null)}>Dernier import</button>}
        </div>
        <div className="row">
          <label className="chk"><input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(cands.map((c) => c.id)))} /> Tout sélectionner ({sel.size}/{cands.length})</label>
          <button className="btn red" disabled={busy || !sel.size} onClick={validate}>Valider l’importation</button>
          <button className="btn" disabled={!sel.size} onClick={reject}>Rejeter</button>
        </div>
        <div className="list">
          {cands.map((c) => <div className="item" key={c.id}>
            <input type="checkbox" checked={sel.has(c.id)} onChange={() => { const n = new Set(sel); n.has(c.id) ? n.delete(c.id) : n.add(c.id); setSel(n); }} />
            <img src={c.payload?.thumbnail_url || c.payload?.avatar_url || ""} alt="" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
            <div className="grow"><b>{c.title}</b>
              <small>{c.kind === "video" ? "Vidéo" : "Profil"} · {c.platform} · {c.payload?.country ?? "—"}{c.payload?.official_subscriber_count ? ` · ${Number(c.payload.official_subscriber_count).toLocaleString("fr-FR")} abonnés officiels` : ""}</small>
              {c.error && <small className="r">{c.error}</small>}</div>
            {c.kind === "video" && <button className="btn sm" onClick={() => setPreview(c)}>Prévisualiser</button>}
            <a className="btn sm" href={c.url} target="_blank" rel="noopener noreferrer">Original</a>
          </div>)}
          {!cands.length && <p className="mut">Rien dans ce statut.</p>}
        </div>
      </section>}

      {tab === "catalog" && <section className="card"><div className="list">
        {videos.map((v) => <div className="item" key={v.id}>
          <img src={v.thumbnail_url || ""} alt="" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
          <div className="grow"><b>{v.title}</b><small>{v.creator_profiles?.public_name} · {v.platform} · {v.country_code ?? "—"} · {v.origin} · {v.status}</small></div>
          <select defaultValue="" onChange={(e) => { addToSelection(v.id, e.target.value); e.target.value = ""; }}>
            <option value="">Sélection…</option>{selections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <button className="btn sm" onClick={() => feature(v)}>{v.is_featured ? "Retirer la vedette" : "Mettre en vedette"}</button>
          {v.status === "active" && <button className="btn sm" onClick={() => remove(v)}>Retirer</button>}
        </div>)}
        {!videos.length && <p className="mut">Catalogue vide.</p>}
      </div></section>}

      {tab === "selections" && <section className="card">
        <div className="row">
          <label>Rubrique<select value={nsSection} onChange={(e) => setNsSection(e.target.value)}>{SECTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>Titre<input value={nsTitle} onChange={(e) => setNsTitle(e.target.value)} /></label>
          <label>Pays<select value={nsCountry} onChange={(e) => setNsCountry(e.target.value)}><option value="">Tous</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name_fr}</option>)}</select></label>
          <label>Début<input type="datetime-local" value={nsStart} onChange={(e) => setNsStart(e.target.value)} /></label>
          <label>Fin<input type="datetime-local" value={nsEnd} onChange={(e) => setNsEnd(e.target.value)} /></label>
          <button className="btn red" onClick={createSelection}>Programmer</button>
        </div>
        <div className="list">{selections.map((s) => <div className="item" key={s.id}><div className="grow"><b>{s.title}</b>
          <small>{SECTIONS.find(([k]) => k === s.section)?.[1]} · {s.country_code ?? "Monde"} · {s.starts_at ? new Date(s.starts_at).toLocaleString("fr-FR") : "dès maintenant"} → {s.ends_at ? new Date(s.ends_at).toLocaleString("fr-FR") : "sans fin"}</small></div></div>)}</div>
      </section>}

      {tab === "links" && <section className="card">
        <p className="mut">Liens promo envoyés par les créateurs (https uniquement, liens raccourcis refusés). Vérifiez que la destination est sûre et conforme avant d’approuver ; ces liens ne sont pas des campagnes payantes.</p>
        <div className="list">
          {pendingLinks.map((l) => <div className="item" key={l.id}>
            <div className="grow"><b>{l.label}</b><small>{l.creator_profiles?.public_name} (@{l.creator_profiles?.handle}) · {l.kind}</small>
              <small style={{ wordBreak: "break-all" }}>{l.url}</small></div>
            <a className="btn sm" href={l.url} target="_blank" rel="noopener noreferrer nofollow">Ouvrir</a>
            <button className="btn sm red" onClick={() => reviewLink(l, true)}>Approuver</button>
            <button className="btn sm" onClick={() => reviewLink(l, false)}>Refuser</button>
          </div>)}
          {!pendingLinks.length && <p className="mut">Aucun lien en attente.</p>}
        </div>
      </section>}

      {tab === "logs" && <section className="card">
        <div className="row">
          <label className="chk"><input type="checkbox" checked={syncOn} onChange={(e) => toggleSync(e.target.checked)} /> Synchronisation automatique active</label>
          <button className="btn" disabled={busy} onClick={syncNow}>Synchroniser maintenant</button>
        </div>
        <h3>Journal des synchronisations</h3>
        <div className="list">{syncLogs.map((l) => <div className="item" key={l.id}><div className="grow"><b>{l.scope} — {l.status}</b>
          <small>{new Date(l.started_at).toLocaleString("fr-FR")} · {l.items_checked} vérifiés · {l.items_unavailable} indisponibles · {l.api_units_used} unités API</small>{l.error && <small className="r">{l.error}</small>}</div></div>)}</div>
        <h3>Imports récents</h3>
        <div className="list">{jobs.map((j) => <div className="item" key={j.id}><div className="grow"><b>{j.platform} · {j.job_type}{j.country_code ? ` · ${j.country_code}` : ""} — {j.status}</b>
          <small>{new Date(j.created_at).toLocaleString("fr-FR")}</small>{j.error && <small className="r">{j.error}</small>}</div>
          <button className="btn sm" onClick={() => { setJobF(j.id); setStatusF("pending"); setTab("candidates"); }}>Voir</button></div>)}</div>
      </section>}

      {preview && <div className="modal" onClick={() => setPreview(null)}><div className="card" onClick={(e) => e.stopPropagation()}>
        <iframe src={embed(preview)} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={{ width: "100%", aspectRatio: preview.platform === "youtube" ? "16/9" : "9/16", maxHeight: "70vh", border: 0, borderRadius: 12 }} />
        <p><b>{preview.title}</b></p><button className="btn" onClick={() => setPreview(null)}>Fermer</button>
      </div></div>}

      <section className="card"><h3>Journal de session</h3>{log.map((l, i) => <small key={i} className="logline">{l}</small>)}</section>
    </div>
  );
}

function Style() {
  return <style>{`
.gcm{--bg:#030814;--card:#0a1432;--red:#ff1f3d;--cy:#3da0ff;--mut:#9fb0d0;--line:rgba(70,130,255,.28);background:radial-gradient(900px 420px at 85% -8%,rgba(29,107,255,.25),transparent 60%),var(--bg);color:#fff;min-height:100vh;padding:14px;font:15px/1.45 "Segoe UI",system-ui,sans-serif;box-sizing:border-box}
.gcm *{box-sizing:border-box}
.gcm header{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:10px}
.gcm h1{font-size:18px;margin:0;letter-spacing:1px}.gcm h2,.gcm h3{margin:10px 0 8px}
.gcm .logo{font-weight:900;font-style:italic;font-size:26px}.gcm .logo b{color:#f5c542}
.gcm nav{display:flex;gap:8px;overflow-x:auto;padding-bottom:8px}
.gcm .pill{flex:none;border:1px solid var(--line);background:var(--card);color:#fff;border-radius:30px;padding:8px 14px;cursor:pointer}
.gcm .pill.on{background:var(--red);border-color:var(--red);font-weight:700}
.gcm .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:14px}
.gcm .row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px}
.gcm label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut)}
.gcm .chk{flex-direction:row;align-items:center;gap:8px;font-size:14px;color:#fff}
.gcm input,.gcm select{background:#0b0d13;color:#fff;border:1px solid var(--line);border-radius:8px;padding:9px;font:inherit;max-width:100%}
.gcm input[type=checkbox]{width:18px;height:18px;padding:0}
.gcm .btn{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #fff;border-radius:30px;padding:9px 16px;font-weight:700;background:none;color:#fff;cursor:pointer;text-decoration:none;white-space:nowrap}
.gcm .btn.red{background:var(--red);border-color:var(--red)}.gcm .btn.sm{padding:5px 11px;font-size:13px}
.gcm .btn:disabled{opacity:.45;cursor:not-allowed}
.gcm .mut,.gcm small{color:var(--mut)}.gcm small{display:block}.gcm .r{color:var(--red)}
.gcm hr{border:0;border-top:1px solid var(--line);margin:14px 0}
.gcm .list{display:flex;flex-direction:column;gap:8px}
.gcm .item{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;padding:8px}
.gcm .item img{width:84px;height:48px;object-fit:cover;border-radius:6px;background:#0b0d13}
.gcm .grow{flex:1;min-width:160px}
.gcm .logline{font-family:monospace;font-size:12px;margin-bottom:3px}
.gcm .modal{position:fixed;inset:0;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:14px;z-index:100}
.gcm .modal .card{width:min(560px,100%)}

.gcm{background:radial-gradient(900px 420px at 88% -8%,rgba(255,48,79,.16),transparent 60%),radial-gradient(700px 380px at -6% 6%,rgba(32,217,243,.12),transparent 60%),var(--bg);-webkit-font-smoothing:antialiased}
.gcm .btn{min-height:44px;justify-content:center;border:1px solid rgba(255,255,255,.18);border-radius:12px;background:rgba(255,255,255,.05);padding:10px 16px;font-weight:600;letter-spacing:.02em;transition:transform .15s,box-shadow .2s,border-color .2s,background .2s}
.gcm .btn:hover{border-color:var(--cy);background:rgba(32,217,243,.08);box-shadow:0 0 0 1px rgba(32,217,243,.3),0 6px 24px rgba(32,217,243,.16)}
.gcm .btn:active{transform:translateY(1px) scale(.99)}
.gcm .btn:focus-visible,.gcm .pill:focus-visible{outline:2px solid var(--cy);outline-offset:2px}
.gcm .btn.red{border-color:transparent;background:linear-gradient(135deg,#ff304f,#ff5a3c 55%,#ff2e93);box-shadow:0 6px 22px rgba(255,48,79,.35)}
.gcm .btn.red:hover{filter:brightness(1.08);border-color:transparent;background:linear-gradient(135deg,#ff304f,#ff5a3c 55%,#ff2e93)}
.gcm .btn.sm{min-height:36px;padding:6px 12px;font-size:13px}
.gcm .pill{border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);transition:border-color .2s}.gcm .pill:hover{border-color:var(--cy)}
.gcm .pill.on{background:linear-gradient(135deg,#ff304f,#ff2e93);border-color:transparent}
.gcm .card{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.08);border-radius:16px}
.gcm .item{border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.02)}
.gcm input,.gcm select,.gcm textarea{min-height:42px;background:rgba(11,13,19,.9);border:1px solid var(--line);border-radius:12px;padding:10px 12px;transition:border-color .2s,box-shadow .2s}
.gcm input[type=checkbox]{min-height:0}
.gcm input:focus,.gcm select:focus{outline:0;border-color:var(--cy);box-shadow:0 0 0 3px rgba(32,217,243,.18)}
.gcm header{position:sticky;top:0;z-index:20;margin:-14px -14px 10px;padding:12px 14px;background:rgba(8,9,13,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.08)}
`}</style>;
}
