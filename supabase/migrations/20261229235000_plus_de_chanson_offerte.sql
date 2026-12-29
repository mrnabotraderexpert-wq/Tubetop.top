create or replace function public.gratuit_dispo(p_user uuid) returns boolean language sql stable set search_path='' as $$ select false $$;
