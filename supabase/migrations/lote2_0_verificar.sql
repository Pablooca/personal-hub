-- =============================================================================
--  LOTE 2 · VERIFICACIÓN (solo lee)
--  Ejecútala ANTES y DESPUÉS de la migración y compara. «filas» es el número de filas de
--  cada tabla y «huella» un resumen de todo su contenido (sin contar la columna nueva).
--  Filas y huella deben salir iguales, salvo en tablas que hayas tocado tú, el bot o
--  Apple Pay entre una y otra. Después de migrar aparecen además project_checklists y
--  user_settings, y la primera fila pasa de «pendiente» a «aplicada».
-- =============================================================================
with tablas as (
  select c.relname::text as tabla
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
conteo as (
  select tabla, query_to_xml(format(
    $q$select count(*) as filas, coalesce(md5(string_agg(h, '' order by h)), '-') as huella
       from (select md5((to_jsonb(t) - 'roadmap_id' - 'roadmap_id_lote2_off')::text) as h from public.%I t) x$q$, tabla), false, true, '') as x
  from tablas
)
select
  ' migración del Lote 2' as tabla,
  null::bigint as filas,
  case when to_regclass('public.user_settings') is not null
        and to_regclass('public.project_checklists') is not null
        and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'roadmap_id')
       then 'aplicada' else 'pendiente' end as huella
union all
select tabla, (xpath('/row/filas/text()', x))[1]::text::bigint, (xpath('/row/huella/text()', x))[1]::text
from conteo
order by tabla;
