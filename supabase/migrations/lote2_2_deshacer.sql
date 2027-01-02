-- =============================================================================
--  LOTE 2 · MARCHA ATRÁS
--  Deja la base de datos como la espera el Lote 1 SIN borrar nada: lo que se haya
--  guardado en lo nuevo se aparta con el sufijo «_lote2_off». Para recuperarlo,
--  vuelve a ejecutar lote2_1_migrar.sql. Se puede ejecutar varias veces.
--
--  Si solo falla la web, no hace falta: el Lote 1 funciona igual con la migración
--  puesta. Basta con revertir el pull request.
-- =============================================================================
begin;
set local lock_timeout = '10s';

do $$
begin
  if to_regclass('public.user_settings') is not null then
    alter table public.user_settings rename to user_settings_lote2_off;
  end if;
  if to_regclass('public.project_checklists') is not null then
    alter table public.project_checklists rename to project_checklists_lote2_off;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'roadmap_id') then
    alter table public.projects rename column roadmap_id to roadmap_id_lote2_off;
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;
