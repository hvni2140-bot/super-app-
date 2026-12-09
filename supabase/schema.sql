-- =========================================================
--  Super app — schéma Supabase
--  À coller dans Supabase > SQL Editor > New query > Run
--  (peut être relancé sans risque)
-- =========================================================

-- ---------- Suivi élèves ----------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now()
);
alter table public.students add column if not exists phone text not null default '';

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  date date not null default current_date,
  errors jsonb not null default '{}'::jsonb,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  ready_n int not null default 3,
  error_list jsonb
);

-- ---------- Calculatrice ----------
create table if not exists public.calc_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  expr text not null,
  result text not null,
  created_at timestamptz not null default now()
);

-- ---------- Fichiers (musique, vidéos, photos) ----------
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('music','video','photo')),
  name text not null,              -- chiffré (base64) quand encrypted = true
  path text not null,
  thumb_path text,
  mime text not null default '',
  size bigint not null default 0,  -- taille stockée (octets)
  encrypted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('mplaylist','vplaylist','album')),
  name text not null,              -- chiffré pour les listes de Data1.0
  item_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- Coffre Data1.0 (vérification du mot de passe) ----------
create table if not exists public.vault (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  salt text not null,
  check_value text not null
);

-- ---------- Sécurité : chacun ne voit que ses propres lignes ----------
do $$
declare t text;
begin
  foreach t in array array['students','lessons','settings','calc_history','media','lists','vault'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------- Stockage privé ----------
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do update set public = false;

drop policy if exists "own files read" on storage.objects;
drop policy if exists "own files insert" on storage.objects;
drop policy if exists "own files update" on storage.objects;
drop policy if exists "own files delete" on storage.objects;

create policy "own files read" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files update" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Droits d'accès à l'API (nécessaire sur les nouveaux projets) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
