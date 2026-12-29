create table if not exists voice_artists (
  user_id uuid primary key references auth.users(id),
  nom text not null, presentation text default '', langues text default '', genres text default '', type_voix text default '',
  tarif int not null default 2 check (tarif between 2 and 5),
  original text not null, traite text not null, demo text not null,
  actif boolean not null default true, suspendu_admin boolean not null default false,
  expire_le timestamptz not null default now() + interval '1 year'
);
create table if not exists voice_consents (id bigint generated always as identity primary key, user_id uuid not null, texte text not null, fichier text not null, created_at timestamptz default now());
create table if not exists voice_withdrawals (id bigint generated always as identity primary key, user_id uuid not null, montant int not null, numero text not null, statut text not null default 'demande', created_at timestamptz default now());
alter table voice_artists enable row level security;
alter table voice_consents enable row level security;
alter table voice_withdrawals enable row level security;
-- Aucune politique : seul le serveur (service role) lit et écrit.
alter table music_generations add column if not exists voice_artist_id uuid, add column if not exists gain int not null default 0;
alter table music_generations drop constraint if exists music_generations_cout_check;
revoke insert, update, delete on music_generations from anon, authenticated;
insert into storage.buckets (id, name, public) values ('voix', 'voix', false) on conflict do nothing;

create or replace function voice_solde(p_user uuid) returns json language sql security definer set search_path = public as $$
  select json_build_object('chansons', count(*), 'gagne', coalesce(sum(gain),0),
    'solde', coalesce(sum(gain),0) - (select coalesce(sum(montant),0) from voice_withdrawals where user_id = p_user and statut <> 'refuse'))
  from music_generations where voice_artist_id = p_user and status = 'SUCCESS' $$;
create or replace function voice_retrait(p_user uuid, p_montant int, p_numero text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform 1 from voice_artists where user_id = p_user for update;
  if not found or p_montant is null or p_montant < 1000 or p_montant > (voice_solde(p_user)->>'solde')::int then return false; end if;
  insert into voice_withdrawals (user_id, montant, numero) values (p_user, p_montant, p_numero);
  return true;
end $$;
revoke execute on function voice_solde(uuid), voice_retrait(uuid,int,text) from public, anon, authenticated;
grant execute on function voice_solde(uuid), voice_retrait(uuid,int,text) to service_role;
