create or replace function voix_perso_gratuite() returns trigger language plpgsql set search_path='' as $$
begin
  if new.voice_artist_id = new.user_id then
    perform pg_advisory_xact_lock(hashtext('voix_perso'));
    if (select count(*) from public.music_generations g where g.user_id=new.user_id and g.voice_artist_id=new.user_id and g.gratuit and g.status is distinct from 'FAILURE' and g.created_at >= date_trunc('day', now(), 'UTC')) < 1 then
      new.gratuit := true;
    end if;
  end if;
  return new;
end $$;
create trigger voix_perso_gratuite before insert on public.music_generations for each row execute function voix_perso_gratuite();
create or replace function public.gratuit_dispo(p_user uuid) returns boolean language sql stable set search_path='' as $$
  select not exists (select 1 from public.music_generations where user_id = p_user and gratuit and voice_artist_id is distinct from user_id and status is distinct from 'FAILURE')
     and (select count(*) from public.music_generations where gratuit and voice_artist_id is distinct from user_id and status is distinct from 'FAILURE' and created_at >= date_trunc('day', now(), 'UTC')) < 5
$$;
