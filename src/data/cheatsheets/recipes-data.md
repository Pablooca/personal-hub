## Cola de trabajos en PostgreSQL

`SKIP LOCKED` reparte trabajos entre varios procesos sin que dos cojan el mismo. El trabajo se **reserva** con un plazo: si el proceso muere, otro lo retoma al vencer.

```sql
CREATE TABLE jobs (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind       text        NOT NULL,
    payload    jsonb       NOT NULL DEFAULT '{}',
    run_at     timestamptz NOT NULL DEFAULT now(),
    attempts   int         NOT NULL DEFAULT 0,
    done_at    timestamptz,
    last_error text
);
CREATE INDEX jobs_pending_idx ON jobs (run_at) WHERE done_at IS NULL AND attempts < 5;

INSERT INTO jobs (kind, payload) VALUES ('email', '{"to": "a@x.es"}');

-- Reservar uno durante 5 minutos
UPDATE jobs SET attempts = attempts + 1, run_at = now() + interval '5 minutes'
WHERE id = (
    SELECT id FROM jobs
    WHERE done_at IS NULL AND attempts < 5 AND run_at <= now()
    ORDER BY run_at
    LIMIT 1
    FOR UPDATE SKIP LOCKED
)
RETURNING id, kind, payload, attempts;

-- Terminar, o reintentar más tarde con espera creciente
UPDATE jobs SET done_at = now() WHERE id = 1;
UPDATE jobs SET last_error = 'timeout', run_at = now() + interval '30 seconds' * 2 ^ attempts WHERE id = 1;

-- Agotados: los que hay que mirar a mano
SELECT id, kind, last_error FROM jobs WHERE done_at IS NULL AND attempts >= 5;
```

## Cargar un CSV sin duplicar

Primero a una tabla temporal con `COPY`, que es lo más rápido. Después se valida y se combina en una sola sentencia.

```sql
CREATE TABLE readings (
    sensor text, ts timestamptz, value double precision NOT NULL, PRIMARY KEY (sensor, ts)
);

BEGIN;
CREATE TEMP TABLE staging (sensor text, ts text, value text) ON COMMIT DROP;
-- En psql: \copy staging FROM 'datos.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO staging VALUES ('s1', '2026-01-01T00:00Z', '1.5'), ('s1', '2026-01-01T00:00Z', '1.7'), ('', 'x', 'y');

INSERT INTO readings AS r (sensor, ts, value)
SELECT DISTINCT ON (sensor, ts::timestamptz) sensor, ts::timestamptz, value::double precision
FROM staging
WHERE sensor <> '' AND ts ~ '^\d{4}-\d\d-\d\dT' AND value ~ '^-?\d+(\.\d+)?$'
ORDER BY sensor, ts::timestamptz, value DESC          -- entre repetidos, el mayor
ON CONFLICT (sensor, ts) DO UPDATE SET value = EXCLUDED.value
WHERE r.value IS DISTINCT FROM EXCLUDED.value;        -- no reescribe lo que no cambia
COMMIT;
```

## Paginar sin OFFSET

`OFFSET 100000` lee y descarta 100 000 filas. Pagina por la última clave vista, con un desempate único.

```sql
CREATE TABLE posts (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, created_at timestamptz NOT NULL, title text);
CREATE INDEX posts_page_idx ON posts (created_at DESC, id DESC);

SELECT id, created_at, title FROM posts
ORDER BY created_at DESC, id DESC LIMIT 20;

-- Página siguiente: con los valores de la última fila recibida
SELECT id, created_at, title FROM posts
WHERE (created_at, id) < ('2026-01-01T10:00Z', 345)
ORDER BY created_at DESC, id DESC LIMIT 20;
```

## Migrar sin parar el servicio

Durante el despliegue conviven la versión vieja y la nueva. Por eso se **amplía** primero y se **recorta** en otra versión posterior.

| Paso | Qué se hace | Código compatible |
| --- | --- | --- |
| 1. Ampliar | Columna nueva que admite NULL | Viejo y nuevo |
| 2. Escribir en las dos | El código nuevo rellena ambas | Viejo y nuevo |
| 3. Rellenar | Por lotes pequeños | Viejo y nuevo |
| 4. Leer de la nueva | Otro despliegue | Nuevo |
| 5. Recortar | Borrar la antigua | Nuevo |

```sql
CREATE TABLE customers (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text, full_name text);

SET lock_timeout = '2s';                       -- mejor fallar que bloquear a todos en la cola
ALTER TABLE customers ADD COLUMN email text;   -- instantáneo

-- NOT NULL sin recorrer la tabla con un bloqueo fuerte
ALTER TABLE customers ADD CONSTRAINT email_present CHECK (email IS NOT NULL) NOT VALID;
UPDATE customers SET email = 'desconocido' WHERE id BETWEEN 1 AND 5000 AND email IS NULL;   -- y así por lotes
ALTER TABLE customers VALIDATE CONSTRAINT email_present;
ALTER TABLE customers ALTER COLUMN email SET NOT NULL;
ALTER TABLE customers DROP CONSTRAINT email_present;

-- Fuera de una transacción. Si falla, deja un índice INVALID que hay que borrar
CREATE INDEX CONCURRENTLY customers_email_idx ON customers (email);
SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;
```

## Clave de idempotencia en una API

El cliente manda `Idempotency-Key` y la repite al reintentar. La fila se inserta **antes** de hacer el trabajo y en la misma transacción.

```sql
CREATE TABLE idempotency_keys (
    key          text PRIMARY KEY,
    request_hash text NOT NULL,          -- misma clave con otro cuerpo: 422
    status       int,
    response     jsonb,
    created_at   timestamptz NOT NULL DEFAULT now()
);

BEGIN;
-- Una petición simultánea con la misma clave espera aquí a que termine la primera
INSERT INTO idempotency_keys (key, request_hash) VALUES ('k-1', 'abc') ON CONFLICT DO NOTHING;
-- 1 fila: hacer el trabajo y guardar la respuesta
UPDATE idempotency_keys SET status = 201, response = '{"id": 7}' WHERE key = 'k-1';
COMMIT;
-- 0 filas: devolver la respuesta guardada
SELECT request_hash, status, response FROM idempotency_keys WHERE key = 'k-1';

DELETE FROM idempotency_keys WHERE created_at < now() - interval '7 days';
```

## Encontrar qué va lento

Activa `pg_stat_statements` y ordena por tiempo **total**: una consulta de 5 ms ejecutada un millón de veces pesa más que una de 10 s al día.

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;    -- exige shared_preload_libraries

SELECT calls, round(total_exec_time) AS total_ms, round(mean_exec_time::numeric, 1) AS mean_ms, left(query, 80)
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;

-- Tablas leídas enteras muchas veces: posible índice que falta
SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables
WHERE n_live_tup > 10000 ORDER BY seq_tup_read DESC LIMIT 10;

-- Índices que nadie usa (compruébalo también en las réplicas)
SELECT indexrelname, pg_size_pretty(pg_relation_size(indexrelid)) FROM pg_stat_user_indexes
WHERE idx_scan = 0 ORDER BY pg_relation_size(indexrelid) DESC LIMIT 10;

-- Quién bloquea a quién
SELECT pid, pg_blocking_pids(pid) AS blocked_by, state, left(query, 60) FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

## Copia de seguridad que se comprueba

Una copia que nunca se ha restaurado no es una copia. Este script la crea, la **restaura** en una base temporal y borra las antiguas.

```bash
#!/usr/bin/env bash
# backup.sh <base> <carpeta>
set -euo pipefail

db=${1:?uso: backup.sh base carpeta}
dir=${2:?uso: backup.sh base carpeta}
keep_days=14
file="$dir/$db-$(date +%Y%m%d-%H%M%S).dump"
check="restore_check_$$"

cleanup() {
  dropdb --if-exists "$check" 2>/dev/null || true
  rm -f "$file.part"
}
trap cleanup EXIT

mkdir -p "$dir"
umask 077
pg_dump --format=custom --no-owner --file="$file.part" "$db"

createdb "$check"
pg_restore --no-owner --exit-on-error --dbname="$check" "$file.part"
tables=$(psql -XAtq -d "$check" -c "SELECT count(*) FROM pg_stat_user_tables")
[ "$tables" -gt 0 ] || { echo "la copia no tiene tablas" >&2; exit 1; }

mv "$file.part" "$file"                         # solo las copias comprobadas tienen nombre final
find "$dir" -name "$db-*.dump" -mtime +"$keep_days" -delete
echo "$file: $tables tablas"
```

## Vista materializada para informes

Precalcula lo caro y acepta que el dato tenga unos minutos. Con `CONCURRENTLY` se puede leer mientras se refresca; exige un índice único.

```sql
CREATE TABLE sales (day date NOT NULL, product text NOT NULL, amount numeric(12, 2) NOT NULL);

CREATE MATERIALIZED VIEW sales_monthly AS
SELECT date_trunc('month', day)::date AS month, product, sum(amount) AS total, count(*) AS orders
FROM sales
GROUP BY 1, 2;

CREATE UNIQUE INDEX sales_monthly_key ON sales_monthly (month, product);
REFRESH MATERIALIZED VIEW CONCURRENTLY sales_monthly;
```
