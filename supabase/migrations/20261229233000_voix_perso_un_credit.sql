create or replace function voix_perso_gratuite() returns trigger language plpgsql set search_path='' as $$
begin
  -- L'artiste paie la génération (1 crédit), pas le supplément de sa propre voix.
  if new.voice_artist_id = new.user_id then new.cout := 1; end if;
  return new;
end $$;
