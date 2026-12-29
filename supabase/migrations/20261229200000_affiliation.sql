create table affiliate_settings(id boolean primary key default true check(id), actif boolean not null default true, taux numeric not null default 10 check(taux between 0 and 30), delai_jours int not null default 7, minimum int not null default 1000);
insert into affiliate_settings default values;
create table affiliates(user_id uuid primary key references auth.users, code text unique not null, suspendu boolean not null default false, created_at timestamptz default now());
create table affiliate_clicks(id bigserial primary key, affiliate uuid not null references affiliates, created_at timestamptz default now());
create table affiliate_referrals(filleul uuid primary key references auth.users, affiliate uuid not null references affiliates, created_at timestamptz default now(), check(filleul<>affiliate));
create table affiliate_commissions(payment_id text primary key, affiliate uuid not null references affiliates, montant int not null, annulee boolean not null default false, dispo_le timestamptz not null, created_at timestamptz default now());
create table affiliate_withdrawals(id bigserial primary key, affiliate uuid not null references affiliates, montant int not null check(montant>0), operateur text not null, numero text not null, statut text not null default 'en attente', created_at timestamptz default now());
create table affiliate_audit_logs(id bigserial primary key, auteur uuid, action text not null, detail text, created_at timestamptz default now());
do $$ declare t text; begin foreach t in array array['settings','clicks','referrals','commissions','withdrawals','audit_logs'] loop execute format('alter table affiliate_%s enable row level security', t); end loop; end $$;
alter table affiliates enable row level security;

create function affi_paiement() returns trigger language plpgsql security definer set search_path=public as $$
begin
  begin
    if new.paid and (tg_op='INSERT' or not old.paid) then
      insert into affiliate_commissions(payment_id,affiliate,montant,dispo_le)
      select new.sira_id::text, r.affiliate, floor(1000*s.taux/100), now()+make_interval(days=>s.delai_jours)
      from affiliate_referrals r join affiliates a on a.user_id=r.affiliate, affiliate_settings s
      where r.filleul=new.user_id and s.actif and not a.suspendu
      on conflict do nothing;
    elsif tg_op='UPDATE' and old.paid and not new.paid then
      update affiliate_commissions set annulee=true where payment_id=new.sira_id::text;
    end if;
  exception when others then raise warning 'affiliation: %', sqlerrm; -- ne bloque jamais un paiement
  end;
  return new;
end $$;
create trigger affi_paiement after insert or update of paid on music_payments for each row execute function affi_paiement();

create function affi_solde(p uuid) returns int language sql security definer set search_path=public as $$
  select (coalesce((select sum(montant) from affiliate_commissions where affiliate=p and not annulee and dispo_le<=now()),0)
   - coalesce((select sum(montant) from affiliate_withdrawals where affiliate=p and statut<>'refuse'),0))::int $$;

create function affi_clic(p_code text) returns void language sql security definer set search_path=public as $$
  insert into affiliate_clicks(affiliate) select user_id from affiliates where code=p_code and not suspendu $$;

-- Premier affilié enregistré, uniquement pour un compte créé depuis moins de 30 jours et sans achat.
create function affi_lier(p_code text) returns void language sql security definer set search_path=public as $$
  insert into affiliate_referrals(filleul,affiliate)
  select u.id, a.user_id from auth.users u, affiliates a
  where u.id=auth.uid() and a.code=p_code and a.user_id<>u.id and not a.suspendu and u.created_at>now()-interval '30 days' and not exists(select 1 from music_payments m where m.user_id=u.id and m.paid)
  on conflict do nothing $$;

create function affi_activer() returns void language sql security definer set search_path=public as $$
  insert into affiliates(user_id,code) select auth.uid(), upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)) where auth.uid() is not null on conflict do nothing $$;

create function affi_retrait(p_montant int, p_operateur text, p_numero text) returns void language plpgsql security definer set search_path=public as $$
begin
  perform 1 from affiliates where user_id=auth.uid() and not suspendu for update;
  if not found then raise exception 'Compte affilié indisponible'; end if;
  if p_operateur not in ('Orange Money','Moov Money') or length(trim(p_numero)) not between 8 and 20 then raise exception 'Numéro ou opérateur invalide'; end if;
  if p_montant is null or p_montant < (select minimum from affiliate_settings) or p_montant > affi_solde(auth.uid()) then raise exception 'Montant refusé : vérifiez le minimum et votre solde'; end if;
  insert into affiliate_withdrawals(affiliate,montant,operateur,numero) values(auth.uid(),p_montant,p_operateur,trim(p_numero));
  insert into affiliate_audit_logs(auteur,action,detail) values(auth.uid(),'demande retrait',p_montant::text);
end $$;

create function affi_admin(p_action text, p_cible text, p_valeur text) returns void language plpgsql security definer set search_path=public as $$
begin
  if coalesce(auth.jwt()->'app_metadata'->>'admin','')<>'true' then raise exception 'Réservé à l''administrateur'; end if;
  if p_action='retrait' and p_valeur in ('paye','refuse') then update affiliate_withdrawals set statut=p_valeur where id=p_cible::bigint and statut='en attente';
  elsif p_action='taux' then update affiliate_settings set taux=p_valeur::numeric where id;
  elsif p_action='programme' then update affiliate_settings set actif=p_valeur::boolean where id;
  elsif p_action='suspendre' then update affiliates set suspendu=p_valeur::boolean where code=p_cible;
  else raise exception 'Action inconnue'; end if;
  insert into affiliate_audit_logs(auteur,action,detail) values(auth.uid(),p_action,concat(p_cible,' ',p_valeur));
end $$;

create function affi_tableau() returns jsonb language sql security definer set search_path=public as $$
  select jsonb_build_object(
    'taux',s.taux,'actif',s.actif,'minimum',s.minimum,'code',a.code,
    'clics',(select count(*) from affiliate_clicks where affiliate=a.user_id),
    'inscrits',(select count(*) from affiliate_referrals where affiliate=a.user_id),
    'achats',(select count(*) from affiliate_commissions where affiliate=a.user_id and not annulee),
    'attente',(select coalesce(sum(montant),0) from affiliate_commissions where affiliate=a.user_id and not annulee and dispo_le>now()),
    'dispo',affi_solde(a.user_id),
    'paye',(select coalesce(sum(montant),0) from affiliate_withdrawals where affiliate=a.user_id and statut='paye'),
    'retraits',(select coalesce(jsonb_agg(w order by w.id desc),'[]') from affiliate_withdrawals w where w.affiliate=a.user_id),
    'admin', case when auth.jwt()->'app_metadata'->>'admin'='true' then (select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'montant',w.montant,'operateur',w.operateur,'numero',w.numero,'code',f.code)),'[]') from affiliate_withdrawals w join affiliates f on f.user_id=w.affiliate where w.statut='en attente') end)
  from affiliate_settings s left join affiliates a on a.user_id=auth.uid() $$;

revoke execute on function affi_solde(uuid), affi_paiement() from public, anon, authenticated;
revoke execute on function affi_lier(text), affi_activer(), affi_retrait(int,text,text), affi_admin(text,text,text), affi_tableau() from public, anon;
