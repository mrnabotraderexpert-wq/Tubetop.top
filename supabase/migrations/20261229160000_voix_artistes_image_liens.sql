alter table public.voice_artists add column if not exists image text, add column if not exists tiktok text not null default '', add column if not exists youtube text not null default '';
