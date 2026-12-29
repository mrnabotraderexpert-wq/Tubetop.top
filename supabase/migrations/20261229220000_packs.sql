alter table music_payments add column if not exists montant int not null default 1000, add column if not exists chansons int not null default 3;
-- La commission d'affiliation suit le prix du pack.
do $$ begin execute replace(pg_get_functiondef('affi_paiement()'::regprocedure), 'floor(1000*', 'floor(new.montant*'); end $$;
