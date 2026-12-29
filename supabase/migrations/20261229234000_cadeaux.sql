create table gifts(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users, task_id text not null, pour text not null, de text not null default '', message text not null default '', audio text not null, photo text, ref text, created_at timestamptz default now());
alter table gifts enable row level security;
insert into storage.buckets(id,name,public) values('cadeaux','cadeaux',true) on conflict do nothing;
