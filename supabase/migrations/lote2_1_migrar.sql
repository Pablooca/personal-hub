-- =============================================================================
--  LOTE 2 · MIGRACIÓN (solo añade)
--  Añade: projects.roadmap_id, project_checklists y user_settings.
--  No borra ni cambia ninguna tabla, columna o fila que ya exista. Se puede ejecutar
--  varias veces. Va en una transacción: o entra entera o no entra nada.
--  Si antes se ejecutó lote2_2_deshacer.sql, recupera lo que este dejó apartado.
-- =============================================================================
begin;
set local lock_timeout = '10s';

-- Recuperar lo apartado por una marcha atrás anterior (con sus datos).
do $$
begin
  if to_regclass('public.user_settings') is null and to_regclass('public.user_settings_lote2_off') is not null then
    alter table public.user_settings_lote2_off rename to user_settings;
  end if;
  if to_regclass('public.project_checklists') is null and to_regclass('public.project_checklists_lote2_off') is not null then
    alter table public.project_checklists_lote2_off rename to project_checklists;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'roadmap_id_lote2_off')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'roadmap_id') then
    alter table public.projects rename column roadmap_id_lote2_off to roadmap_id;
  end if;
end;
$$;

-- >>> lote2 (este bloque está igual en schema.sql)
-- Roadmap project it was created from: the link survives a change of title. Null = none, or not linked yet.
alter table public.projects add column if not exists roadmap_id text;

-- Ticked items of a cheat-sheet checklist, per project.
create table if not exists public.project_checklists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id  uuid not null references public.projects (id) on delete cascade,
  sheet_id    text not null check (char_length(sheet_id) between 1 and 80),
  ticked      jsonb not null default '[]'::jsonb check (jsonb_typeof(ticked) = 'array'),
  created_at  timestamptz not null default now()
);
create index if not exists project_checklists_project_idx on public.project_checklists (project_id, sheet_id);
create index if not exists project_checklists_user_idx on public.project_checklists (user_id);

-- Preferences that used to live only in one browser. The value is the browser's text as it was; null = cleared.
create table if not exists public.user_settings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key         text not null check (char_length(key) between 1 and 120),
  value       text check (char_length(value) <= 20000),
  created_at  timestamptz not null default now()
);
create index if not exists user_settings_user_idx on public.user_settings (user_id, key);

alter table public.project_checklists enable row level security;
alter table public.user_settings      enable row level security;
grant select, insert, update, delete on public.project_checklists, public.user_settings to authenticated, service_role;

do $$
declare
  spec record;
  own constant text := '(select auth.uid()) = user_id';
  guard text;
  act record;
begin
  for spec in
    select * from (values
      ('user_settings', 'true'),
      ('project_checklists', 'exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))')
    ) as v(tbl, extra)
  loop
    guard := own || ' and ' || spec.extra;
    for act in
      select * from (values
        ('select', format('using (%s)', own)),
        ('insert', format('with check (%s)', guard)),
        ('update', format('using (%s) with check (%s)', own, guard)),
        ('delete', format('using (%s)', own))
      ) as a(cmd, rule)
    loop
      if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = spec.tbl and policyname = spec.tbl || '_' || act.cmd || '_own') then
        execute format('create policy %I on public.%I for %s to authenticated %s', spec.tbl || '_' || act.cmd || '_own', spec.tbl, act.cmd, act.rule);
      end if;
    end loop;
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
       and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = spec.tbl) then
      execute format('alter publication supabase_realtime add table public.%I', spec.tbl);
    end if;
  end loop;
end;
$$;
-- <<< lote2

-- La API ve las tablas nuevas al momento.
notify pgrst, 'reload schema';
commit;
