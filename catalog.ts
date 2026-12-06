import { supabase } from "./supabase";

export type Creator = {
  id: string; handle: string; public_name: string; avatar_url: string | null; country_code: string | null;
  platform: "youtube" | "tiktok" | null; listing_status: "referenced" | "claimed" | "verified";
  original_url: string | null; official_subscriber_count: number | null; bio?: string | null;
};
export type Video = {
  id: string; creator_id: string; platform: "youtube" | "tiktok"; external_id: string; url: string; title: string;
  country_code: string | null; is_short: boolean; thumbnail_url: string | null; duration_seconds: number | null;
  origin: string; creator?: Creator; views?: number; likes?: number; shares?: number;
  tt?: { views: number; likes: number; comments: number; shares: number; synced_at: string | null };
};

const CREATOR_COLS = "id,handle,public_name,avatar_url,country_code,platform,listing_status,original_url,official_subscriber_count,bio";


export async function withCreators(videos: any[]): Promise<Video[]> {
  const ids = [...new Set(videos.map((v) => v.creator_id))];
  if (!ids.length) return [];
  // un seul aller-retour réseau pour les créateurs + un seul pour les compteurs
  const ttIds = videos.filter((v) => v.platform === "tiktok").map((v) => v.id);
  const [{ data }, { data: st }, { data: tts }] = await Promise.all([
    supabase.from("creator_profiles").select(CREATOR_COLS).in("id", ids),
    supabase.rpc("tubetop_video_stats", { p_video_ids: videos.map((v) => v.id) }),
    ttIds.length ? supabase.rpc("tubetop_tiktok_video_stats", { p_video_ids: ttIds }) : Promise.resolve({ data: [] as any[] }),
  ]);
  const ttMap = new Map((tts ?? []).map((s: any) => [s.video_id, s]));
  const map = new Map((data ?? []).map((c: any) => [c.id, c as Creator]));
  const stats = new Map((st ?? []).map((s: any) => [s.video_id, s]));
  return videos.map((v) => { const s: any = stats.get(v.id); const t: any = ttMap.get(v.id); return { ...v, creator: map.get(v.creator_id), tt: t ? { views: Number(t.views), likes: Number(t.likes), comments: Number(t.comments), shares: Number(t.shares), synced_at: t.synced_at ?? null } : undefined, views: s ? Number(s.views) : undefined, likes: s ? Number(s.likes) : undefined, shares: s ? Number(s.shares) : undefined }; });
}

// Rubriques : global_trending, youtube_popular, tiktok_discover, african_creators, new_creators, editors_choice, recently_added
export async function section(name: string, country: string | null = null, limit = 8) {
  const { data } = await supabase.rpc("tubetop_catalog_section", { p_section: name, p_country: country, p_limit: limit });
  return withCreators(data ?? []);
}
export async function mostFollowed(limit = 8): Promise<Creator[]> {
  const { data } = await supabase.rpc("tubetop_most_followed_creators", { p_limit: limit });
  return (data ?? []) as Creator[];
}
export async function newCreators(limit = 8): Promise<Creator[]> {
  const { data } = await supabase.from("creator_profiles").select(CREATOR_COLS).eq("status", "active")
    .order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as Creator[];
}
export async function getVideo(id: string) {
  const { data } = await supabase.from("videos").select("*").eq("id", id).maybeSingle();
  return data ? (await withCreators([data]))[0] : null;
}
export async function getCreator(handle: string) {
  const { data } = await supabase.from("creator_profiles").select(CREATOR_COLS).eq("handle", handle).maybeSingle();
  return data as Creator | null;
}
export async function creatorVideos(creatorId: string) {
  const { data } = await supabase.from("videos").select("*").eq("creator_id", creatorId).eq("status", "active")
    .order("created_at", { ascending: false }).limit(48);
  return withCreators(data ?? []);
}

export const embedUrl = (v: Pick<Video, "platform" | "external_id">) =>
  v.platform === "youtube" ? `https://www.youtube-nocookie.com/embed/${v.external_id}` : `https://www.tiktok.com/embed/v2/${v.external_id}`;

export function sessionId() {
  try {
    let s = localStorage.getItem("tt_sid");
    if (!s) { s = crypto.randomUUID(); localStorage.setItem("tt_sid", s); }
    return s;
  } catch { return undefined; }
}
export function track(event: string, creatorId?: string, videoId?: string) {
  supabase.rpc("tubetop_track_event", { p_event_type: event, p_creator_id: creatorId ?? null, p_video_id: videoId ?? null, p_session_id: sessionId() ?? null }).then(() => {});
}
