## El modelo relacional

SQL es un lenguaje **declarativo**: dices qué quieres y el optimizador decide cómo. Los datos viven en **tablas** (filas y columnas). La **clave primaria** identifica cada fila; una **clave foránea** apunta a otra tabla. Aquí se usa PostgreSQL; otros motores cambian detalles.

Se divide en DDL (definir), DML (consultar y modificar), DCL (permisos) y TCL (transacciones).

```bash
createdb tienda
psql tienda
psql "postgresql://usuario@host:5432/tienda" -f esquema.sql
# dentro de psql: \dt tablas, \d books detalle, \x vista vertical, \q salir
```


**Qué ocurre por debajo.** PostgreSQL guarda cada tabla en **páginas** de 8 KB. Una consulta pasa por análisis, reescritura, **planificación** (estima el coste de varias estrategias según las estadísticas) y ejecución. Los cambios se escriben primero en el registro **WAL**: si el servidor se cae, al arrancar los recupera.

```sql
SELECT version();
SHOW shared_buffers;                                      -- caché de páginas
SELECT pg_size_pretty(pg_database_size(current_database()));
SELECT relname, n_live_tup, n_dead_tup FROM pg_stat_user_tables;
```

## Crear tablas, tipos y restricciones

Elige el tipo correcto: `bigint` para identificadores, `numeric` para dinero (no `float`), `text`, `boolean`, `date`, `timestamptz` para instantes, `uuid`, `jsonb`. Las **restricciones** hacen que la base rechace datos inválidos.

```sql
CREATE TABLE authors (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE books (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id  bigint NOT NULL REFERENCES authors ON DELETE CASCADE,
  title      text NOT NULL,
  price      numeric(8,2) CHECK (price >= 0),
  published  date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE books ADD COLUMN pages int;
ALTER TABLE books RENAME COLUMN pages TO page_count;
ALTER TABLE books DROP COLUMN page_count;
-- DROP TABLE books;    borra tabla y datos
```


| Dato | Tipo | Evita |
| --- | --- | --- |
| Identificador | `bigint ... AS IDENTITY` o `uuid` | `serial` (antiguo), `int` si puede crecer |
| Dinero | `numeric(12,2)` o céntimos en `bigint` | `float`, `money` |
| Texto | `text` con `CHECK` de longitud | `char(n)`: rellena con espacios |
| Instante | `timestamptz` | `timestamp`: pierde la zona |
| Estado | `text` con `CHECK`, o `ENUM` | Números sin significado |
| Documento variable | `jsonb` | `json`, salvo que importe el texto exacto |

PostgreSQL crea un índice para cada clave primaria y `UNIQUE`, pero **no** para las claves foráneas: créalo tú.

```sql
CREATE TABLE rooms (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  state text NOT NULL DEFAULT 'libre' CHECK (state IN ('libre', 'ocupada')),
  area  numeric(8,2),
  price numeric(8,2),
  per_m numeric GENERATED ALWAYS AS (price / nullif(area, 0)) STORED   -- columna calculada
);

-- Dos reservas de la misma sala no pueden solaparse: lo garantiza la base
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE bookings (
  room_id bigint NOT NULL REFERENCES rooms,
  during  tstzrange NOT NULL,
  EXCLUDE USING gist (room_id WITH =, during WITH &&)
);
CREATE INDEX ON bookings (room_id);
```

## Diseño y normalización

Cada dato debe guardarse **una sola vez**.

- **1FN**: un valor por celda, sin listas.
- **2FN**: cada columna depende de toda la clave.
- **3FN**: nada depende de otra columna que no sea clave.
- Relación 1:N: clave foránea en el lado N. Relación N:M: tabla intermedia.

```sql
CREATE TABLE tags (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE book_tags (
  book_id bigint REFERENCES books ON DELETE CASCADE,
  tag_id  bigint REFERENCES tags  ON DELETE CASCADE,
  PRIMARY KEY (book_id, tag_id)
);
```

## SELECT, filtros y orden

El orden lógico de evaluación es: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, ventanas, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. Por eso un alias del `SELECT` no sirve en `WHERE`. Sin `ORDER BY` no hay orden garantizado.

```sql
SELECT title, price, price * 1.21 AS con_iva
FROM books
WHERE price BETWEEN 10 AND 30
  AND title ILIKE '%data%'
  AND author_id IN (1, 2)
ORDER BY price DESC NULLS LAST, title
LIMIT 10 OFFSET 20;

SELECT DISTINCT author_id FROM books;

SELECT title,
       CASE WHEN price > 20 THEN 'caro' ELSE 'barato' END AS tramo,
       coalesce(published::text, 'sin fecha')           AS fecha
FROM books;
```

## NULL y lógica de tres valores

`NULL` significa desconocido. Cualquier comparación con él da **desconocido**, ni verdadero ni falso, y `WHERE` solo deja pasar lo verdadero.

```sql
SELECT * FROM books WHERE published IS NULL;          -- nunca "= NULL"
SELECT * FROM books WHERE price IS DISTINCT FROM 10;  -- incluye los NULL
SELECT count(*), count(price) FROM books;             -- count(col) ignora NULL
SELECT 10 / nullif(0, 0);                             -- NULL en vez de error
-- NOT IN con un NULL en la lista no devuelve filas: usa NOT EXISTS
```

## Insertar, actualizar y borrar

`RETURNING` devuelve las filas afectadas. Sin `WHERE`, `UPDATE` y `DELETE` afectan a **toda** la tabla: prueba antes el filtro con un `SELECT`.

```sql
INSERT INTO authors (name) VALUES ('Ada'), ('Alan')
RETURNING id, name;

INSERT INTO books (author_id, title, price)
SELECT id, 'Sin título', 0 FROM authors;

UPDATE books SET price = price * 1.10 WHERE author_id = 1;

UPDATE books b SET title = a.name || ': ' || b.title
FROM authors a WHERE a.id = b.author_id;

DELETE FROM books WHERE published < DATE '2000-01-01';
TRUNCATE book_tags;              -- vacía la tabla entera

\copy books (author_id, title, price) FROM 'books.csv' CSV HEADER
```

## JOIN

Combina filas de varias tablas.

- `INNER`: solo coincidencias. `LEFT`: todo lo de la izquierda. `FULL`: todo de ambas.
- `CROSS`: todas las combinaciones. Un self join une una tabla consigo misma.
- En un `LEFT JOIN`, una condición sobre la tabla derecha va en `ON`; en `WHERE` lo convierte en `INNER`.

```sql
SELECT a.name, b.title
FROM authors a
JOIN books b ON b.author_id = a.id;

SELECT a.name, count(b.id) AS libros
FROM authors a
LEFT JOIN books b ON b.author_id = a.id AND b.price > 10
GROUP BY a.id;

-- anti join: autores sin libros
SELECT a.name FROM authors a
WHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.id);

-- LATERAL: los 3 libros más caros de cada autor
SELECT a.name, t.title, t.price
FROM authors a
CROSS JOIN LATERAL (
  SELECT title, price FROM books b
  WHERE b.author_id = a.id
  ORDER BY price DESC NULLS LAST LIMIT 3
) t;
```

## Agregados y agrupación

`GROUP BY` resume filas. `WHERE` filtra antes de agrupar y `HAVING` después.

```sql
SELECT author_id,
       count(*)                            AS total,
       count(*) FILTER (WHERE price > 20)  AS caros,
       round(avg(price), 2)                AS media,
       min(published), max(published),
       string_agg(title, ', ' ORDER BY title)
FROM books
GROUP BY author_id
HAVING count(*) > 1;

SELECT author_id, extract(year FROM published) AS anio, sum(price)
FROM books
GROUP BY ROLLUP (author_id, anio);        -- añade subtotales

SELECT date_trunc('month', created_at) AS mes, count(*)
FROM books GROUP BY mes ORDER BY mes;
```

## Conjuntos, subconsultas y CTE

Una **CTE** (`WITH`) da nombre a una subconsulta y hace la consulta legible. `UNION` elimina duplicados; `UNION ALL` no, y es más rápido.

```sql
WITH totals AS (
  SELECT author_id, sum(price) AS total
  FROM books GROUP BY author_id
)
SELECT a.name, t.total
FROM authors a
JOIN totals t ON t.author_id = a.id
WHERE t.total > (SELECT avg(total) FROM totals);

SELECT name FROM authors
UNION
SELECT name FROM tags;
-- también INTERSECT y EXCEPT
```

## Funciones de ventana

Calculan sobre un grupo de filas **sin agruparlas**. `PARTITION BY` define el grupo y `ORDER BY` el orden dentro de él.

```sql
SELECT author_id, title, price,
       row_number()  OVER w AS puesto,
       rank()        OVER w AS ranking,
       lag(price)    OVER w AS anterior,
       sum(price)    OVER (PARTITION BY author_id) AS total_autor,
       sum(price)    OVER (w ROWS UNBOUNDED PRECEDING) AS acumulado
FROM books
WINDOW w AS (PARTITION BY author_id ORDER BY price DESC);
```

## Transacciones y niveles de aislamiento

Una transacción es **ACID**: atómica (todo o nada), consistente, aislada y duradera. Fuera de `BEGIN`, cada sentencia es su propia transacción. Tras un error, la transacción queda **abortada**: solo se puede hacer `ROLLBACK`, o volver a un `SAVEPOINT`.

PostgreSQL usa **MVCC**: `UPDATE` no sobrescribe, crea una versión nueva de la fila, y cada transacción ve las versiones de su **instantánea**. Por eso los lectores no bloquean a los escritores ni al revés. Las versiones viejas las limpia `VACUUM`.

| Nivel | Lectura no repetible | Fantasmas | Anomalía de serialización |
| --- | --- | --- | --- |
| `READ COMMITTED` (por defecto) | Posible | Posible | Posible |
| `REPEATABLE READ` | No | No en PostgreSQL | Posible |
| `SERIALIZABLE` | No | No | No |

PostgreSQL nunca permite lecturas sucias: `READ UNCOMMITTED` se comporta como `READ COMMITTED`.

- En los dos niveles superiores una transacción puede fallar con el error `40001`: la aplicación debe **repetirla entera**.
- **Actualización perdida**: leer un saldo, calcular en la aplicación y escribirlo machaca el cambio de otro. Usa `SET saldo = saldo - 10`, `FOR UPDATE` o una columna de versión.
- Una transacción abierta mucho tiempo impide limpiar versiones viejas: mantenlas cortas.

```sql
CREATE TABLE accounts (
  id bigint PRIMARY KEY, balance numeric NOT NULL CHECK (balance >= 0), version int NOT NULL DEFAULT 0
);
INSERT INTO accounts VALUES (1, 100), (2, 50);

BEGIN;
UPDATE accounts SET balance = balance - 30 WHERE id = 1;
UPDATE accounts SET balance = balance + 30 WHERE id = 2;
SAVEPOINT antes;
DELETE FROM accounts WHERE id = 2;
ROLLBACK TO SAVEPOINT antes;                 -- deshace solo el DELETE
COMMIT;

-- Bloqueo optimista: si otro la cambió, actualiza 0 filas y la aplicación reintenta
UPDATE accounts SET balance = 60, version = version + 1
WHERE id = 1 AND version = 0
RETURNING version;

BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;   -- informe con una foto coherente
SELECT sum(balance) FROM accounts;
SELECT count(*) FROM accounts;
COMMIT;
```

```python
# Reintentar ante fallos de serialización (40001) e interbloqueos (40P01)
import random, time
import psycopg
from psycopg import errors

def transfer(url: str, src: int, dst: int, amount: int, attempts: int = 5) -> None:
    with psycopg.connect(url) as conn:
        conn.isolation_level = psycopg.IsolationLevel.SERIALIZABLE
        for n in range(attempts):
            try:
                with conn.transaction():
                    conn.execute("UPDATE accounts SET balance = balance - %s WHERE id = %s", (amount, src))
                    conn.execute("UPDATE accounts SET balance = balance + %s WHERE id = %s", (amount, dst))
                return
            except (errors.SerializationFailure, errors.DeadlockDetected):
                if n == attempts - 1:
                    raise
                time.sleep(random.uniform(0, 0.05 * 2 ** n))
```

## Bloqueos

Los escritores de la **misma fila** sí se esperan entre ellos. Además de los bloqueos automáticos, puedes pedirlos:

| Petición | Bloquea | Uso |
| --- | --- | --- |
| `FOR UPDATE` | Otras escrituras y bloqueos de la fila | Leer para modificar |
| `FOR NO KEY UPDATE` | Igual, pero permite `FOR KEY SHARE` | El que toma un `UPDATE` normal |
| `FOR SHARE` | Las escrituras | Asegurar que no cambia |
| `FOR KEY SHARE` | El borrado y el cambio de clave | Lo usan las claves foráneas |
| `NOWAIT` | No espera: da error | Responder ya al usuario |
| `SKIP LOCKED` | No espera: se salta la fila | Colas de trabajo |

A nivel de tabla, cada orden toma un modo. `SELECT` es compatible con casi todo, pero `ALTER TABLE`, `DROP`, `TRUNCATE` y `VACUUM FULL` suelen tomar `ACCESS EXCLUSIVE`, que bloquea **hasta las lecturas**. Y mientras esperan, hacen cola también las consultas que llegan después: pon siempre `lock_timeout` en las migraciones.

- **Interbloqueo**: A espera a B y B a A. PostgreSQL lo detecta (tras 1 s por defecto) y aborta una. Evítalo modificando las filas siempre en el mismo orden.
- **Bloqueos consultivos**: un candado con un número que eliges tú, para que una tarea no se ejecute dos veces.
- `CREATE INDEX CONCURRENTLY` no bloquea las escrituras; no puede ir dentro de una transacción.

```sql
CREATE TABLE jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload text NOT NULL, state text NOT NULL DEFAULT 'pendiente', taken_at timestamptz
);
INSERT INTO jobs (payload) SELECT 'tarea ' || g FROM generate_series(1, 100) g;

-- Cola: muchos trabajadores a la vez, cada uno toma tareas distintas sin esperar
UPDATE jobs SET state = 'en curso', taken_at = now()
WHERE id IN (
  SELECT id FROM jobs WHERE state = 'pendiente'
  ORDER BY id LIMIT 5 FOR UPDATE SKIP LOCKED
)
RETURNING id, payload;

BEGIN;                                              -- mismo orden: sin interbloqueos
SELECT id FROM accounts WHERE id IN (2, 1) ORDER BY id FOR UPDATE;
COMMIT;

BEGIN;                                              -- migración prudente
SET LOCAL lock_timeout = '2s';
ALTER TABLE jobs ADD COLUMN attempts int NOT NULL DEFAULT 0;
COMMIT;

SELECT pg_try_advisory_lock(42);                    -- false si otro proceso lo tiene
SELECT pg_advisory_unlock(42);

-- Quién bloquea a quién
SELECT pid, pg_blocking_pids(pid) AS bloqueado_por, state, left(query, 60) AS consulta
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
-- SELECT pg_cancel_backend(pid);      cancela la consulta
-- SELECT pg_terminate_backend(pid);   cierra la conexión
```

## Índices y rendimiento

Un **índice** (B-tree por defecto) acelera búsquedas y ordenaciones, a cambio de escrituras más lentas. Indexa las claves foráneas y las columnas que filtras. En un índice de varias columnas importa el orden. `GIN` sirve para `jsonb`, arrays y texto.

```sql
CREATE INDEX ON books (author_id, published DESC);
CREATE INDEX ON books (lower(title));               -- por expresión
CREATE INDEX ON books (price) WHERE price > 100;    -- parcial

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM books WHERE author_id = 1;

ANALYZE books;            -- actualiza estadísticas
```

`EXPLAIN ANALYZE` **ejecuta** la consulta: en un `UPDATE` o `DELETE`, hazlo dentro de `BEGIN ... ROLLBACK`. Un `Seq Scan` en una tabla grande con un filtro muy selectivo suele indicar un índice que falta.


### Leer un plan

Se lee **de dentro hacia fuera**. Compara `rows` estimadas con las reales: si difieren mucho, faltan estadísticas (`ANALYZE`) o las columnas están correlacionadas (`CREATE STATISTICS`).

| Nodo | Cómo funciona | Cuándo es bueno |
| --- | --- | --- |
| `Seq Scan` | Lee toda la tabla | Tablas pequeñas o se quiere gran parte |
| `Index Scan` | Busca en el índice y visita la tabla | Pocas filas |
| `Index Only Scan` | Todo sale del índice | Índice que cubre la consulta (`INCLUDE`) |
| `Bitmap Heap Scan` | Reúne páginas y las lee en orden | Cantidad intermedia de filas |
| `Nested Loop` | Por cada fila, busca en la otra tabla | Lado externo pequeño con índice |
| `Hash Join` | Crea una tabla hash con el lado pequeño | Grandes volúmenes e igualdad |
| `Merge Join` | Recorre dos entradas ordenadas | Ambas ya ordenadas |

Un índice **no se usa** si aplicas una función a la columna (`lower(title) = ...` sin índice por expresión), con `LIKE '%x'`, o si en un índice `(a, b)` filtras solo por `b` (salvo casos concretos).

```sql
CREATE INDEX books_cover ON books (author_id) INCLUDE (title, price);

-- Paginación: OFFSET lee y descarta; por clave va directo
SELECT id, title FROM books WHERE id > 1000 ORDER BY id LIMIT 20;

-- Índices que no usa nadie (ocupan sitio y frenan las escrituras)
SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes ORDER BY idx_scan LIMIT 10;
```

## Consultas en paralelo

PostgreSQL puede repartir **una** consulta entre varios procesos. El proceso principal lanza workers, cada uno lee parte de las páginas y un nodo `Gather` (o `Gather Merge`, si hay orden) reúne los resultados. Los agregados se hacen en dos fases: `Partial Aggregate` en cada uno y `Finalize Aggregate` al final.

- `max_parallel_workers_per_gather`: cuántos por nodo `Gather` (2 por defecto). Los totales los limitan `max_parallel_workers` y `max_worker_processes`.
- `min_parallel_table_scan_size` (8 MB): por debajo, ni lo intenta.
- `work_mem` se aplica **por operación y por proceso**: subirlo mucho con paralelismo puede agotar la memoria.
- No hay plan paralelo si la consulta escribe o bloquea filas (`FOR UPDATE`), ni si usa funciones `PARALLEL UNSAFE`, que es el valor **por defecto** de las tuyas. Sí en `CREATE TABLE AS` y al crear índices B-tree.
- En aplicaciones con muchas consultas cortas no ayuda: el paralelismo útil es el de las conexiones.

```sql
CREATE TABLE measures AS
SELECT g AS id, g % 100 AS sensor, random() * 100 AS value
FROM generate_series(1, 1000000) g;
ANALYZE measures;

SET max_parallel_workers_per_gather = 4;
EXPLAIN (ANALYZE, COSTS OFF)
SELECT sensor, avg(value) FROM measures GROUP BY sensor;
-- Finalize GroupAggregate > Gather Merge > Sort > Partial HashAggregate > Parallel Seq Scan

CREATE FUNCTION fahrenheit(c float8) RETURNS float8
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT c * 9 / 5 + 32 $$;

SET max_parallel_maintenance_workers = 4;           -- para crear índices
CREATE INDEX ON measures (sensor);
```

```bash
pg_dump -Fd -j 4 tienda -f copia/          # copia en paralelo: formato directorio
pg_restore -j 4 -d tienda_nueva copia/
vacuumdb -j 4 --analyze tienda
```

## Particionado

Divide una tabla enorme en varias físicas que se consultan como una. El planificador **descarta** las particiones que no encajan con el filtro, y borrar un mes entero es instantáneo: se elimina su partición.

- `RANGE` para fechas, `LIST` para categorías y `HASH` para repartir de forma uniforme.
- La clave primaria y los `UNIQUE` deben **incluir** la columna de partición.
- Solo ayuda si las consultas filtran por esa columna. Compensa con decenas de GB, no antes.
- Crea una partición `DEFAULT` o prepara las futuras: sin sitio, el `INSERT` falla.

```sql
CREATE TABLE visits (
  at      timestamptz NOT NULL,
  user_id bigint NOT NULL,
  url     text NOT NULL
) PARTITION BY RANGE (at);

CREATE TABLE visits_2026_11 PARTITION OF visits FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE visits_2026_12 PARTITION OF visits FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
CREATE TABLE visits_rest    PARTITION OF visits DEFAULT;
CREATE INDEX ON visits (user_id, at);               -- se crea en todas

INSERT INTO visits VALUES ('2026-12-16', 1, '/'), ('2026-11-02', 1, '/a');

EXPLAIN (COSTS OFF)
SELECT count(*) FROM visits WHERE at >= '2026-12-01' AND at < '2027-01-01';   -- solo lee una

-- Archivar un mes: pasa a ser una tabla independiente
ALTER TABLE visits DETACH PARTITION visits_2026_11;

CREATE TABLE carts (user_id bigint NOT NULL, item text) PARTITION BY HASH (user_id);
CREATE TABLE carts_0 PARTITION OF carts FOR VALUES WITH (MODULUS 2, REMAINDER 0);
CREATE TABLE carts_1 PARTITION OF carts FOR VALUES WITH (MODULUS 2, REMAINDER 1);
```

`DETACH` bloquea la tabla un instante. `DETACH ... CONCURRENTLY` (14+) lo evita, pero no funciona dentro de una transacción ni si hay partición `DEFAULT`.

## Bases de datos distribuidas

Cuando una máquina no basta hay dos caminos, y se combinan:

| Técnica | Qué hace | Coste |
| --- | --- | --- |
| Réplicas de lectura | Copias que aplican el WAL del primario | Van con retraso: puedes no leer lo que acabas de escribir |
| Replicación síncrona | `COMMIT` espera a una réplica | Más latencia; sin pérdida de datos si cae el primario |
| Fragmentación (sharding) | Cada nodo guarda parte de las filas | `JOIN` y transacciones entre nodos son caros |
| SQL distribuido | Reparte y replica solo, con consenso | Latencia de red en cada escritura |

- Elige una **clave de reparto** que esté en casi todas las consultas (por ejemplo, el cliente) y que no concentre la carga.
- Una transacción entre varios nodos necesita **confirmación en dos fases**: todos preparan y después todos confirman.
- Con muchas conexiones, pon delante un **agrupador** como PgBouncer: cada conexión de PostgreSQL es un proceso.

```sql
-- Réplica: ¿cuánto retraso lleva?
SELECT pg_is_in_recovery(), now() - pg_last_xact_replay_timestamp() AS retraso;

-- Consultar otra base PostgreSQL como si fuera local
CREATE EXTENSION IF NOT EXISTS postgres_fdw;
CREATE SERVER madrid FOREIGN DATA WRAPPER postgres_fdw OPTIONS (host 'madrid.interno', dbname 'tienda');
CREATE USER MAPPING FOR CURRENT_USER SERVER madrid OPTIONS (user 'lector', password_required 'true');
CREATE FOREIGN TABLE books_madrid (id bigint, title text) SERVER madrid OPTIONS (table_name 'books');

-- Replicación lógica de tablas concretas (exige wal_level = logical)
-- en el origen:   CREATE PUBLICATION ventas FOR TABLE books;
-- en el destino:  CREATE SUBSCRIPTION ventas CONNECTION 'host=...' PUBLICATION ventas;
```

## Vistas, funciones y disparadores

Una **vista** es una consulta con nombre; la **materializada** guarda el resultado. Las funciones PL/pgSQL llevan lógica dentro de la base; un **disparador** la ejecuta ante cambios.

```sql
CREATE VIEW caros AS SELECT * FROM books WHERE price > 20;

CREATE MATERIALIZED VIEW resumen AS
SELECT author_id, count(*) FROM books GROUP BY author_id;
REFRESH MATERIALIZED VIEW resumen;

ALTER TABLE books ADD COLUMN updated_at timestamptz;

CREATE FUNCTION touch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER books_touch BEFORE UPDATE ON books
FOR EACH ROW EXECUTE FUNCTION touch();
```

## Seguridad y permisos

Da el **mínimo privilegio**. Para evitar la **inyección SQL**, nunca construyas consultas concatenando texto del usuario: usa parámetros. La seguridad por filas (RLS) limita qué filas ve cada rol.

```sql
CREATE ROLE lector LOGIN;
GRANT SELECT ON books, authors TO lector;
REVOKE SELECT ON authors FROM lector;

CREATE TABLE notes (owner text NOT NULL, body text);
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_notes ON notes
  USING      (owner = current_user)
  WITH CHECK (owner = current_user);
```

```python
# parámetros desde Python (psycopg)
cur.execute("SELECT * FROM books WHERE title = %s", (title,))
```

El dueño de la tabla y los superusuarios se saltan RLS (salvo `FORCE` para el dueño).

## Upsert, MERGE y CTE recursiva

`ON CONFLICT` inserta o actualiza. `MERGE` sincroniza una tabla con otra. Una CTE recursiva recorre jerarquías.

```sql
INSERT INTO authors (name) VALUES ('Ada')
ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
RETURNING id;

-- PostgreSQL 19: devolver la existente sin modificarla
INSERT INTO authors (name) VALUES ('Ada')
ON CONFLICT (name) DO SELECT
RETURNING *;

MERGE INTO stock s
USING incoming i ON s.sku = i.sku
WHEN MATCHED AND s.qty <> i.qty THEN UPDATE SET qty = i.qty
WHEN NOT MATCHED THEN INSERT (sku, qty) VALUES (i.sku, i.qty)
WHEN NOT MATCHED BY SOURCE THEN DELETE
RETURNING merge_action(), s.sku, old.qty AS antes, new.qty AS despues;

WITH RECURSIVE tree AS (
  SELECT id, parent_id, name, 1 AS depth
  FROM categories WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.parent_id, c.name, t.depth + 1
  FROM categories c JOIN tree t ON c.parent_id = t.id
)
SELECT repeat('  ', depth - 1) || name FROM tree;
```


Versión mínima de PostgreSQL: `MERGE`, 15; su `RETURNING` y `NOT MATCHED BY SOURCE`, 17; `old` y `new` en `RETURNING`, 18; `ON CONFLICT DO SELECT`, 19. En una CTE recursiva sobre un grafo con ciclos, usa `UNION` o la cláusula `CYCLE`: con `UNION ALL` no terminaría.

```sql
WITH RECURSIVE path(node) AS (
  SELECT 1
  UNION                                      -- descarta nodos ya vistos
  SELECT e.dst FROM path p
  JOIN (VALUES (1, 2), (2, 3), (3, 1)) AS e(src, dst) ON e.src = p.node
)
SELECT * FROM path;                          -- 1, 2, 3
```

## JSONB, particiones y mantenimiento

`jsonb` guarda documentos consultables. El **particionado** divide una tabla grande. `VACUUM` recupera espacio y las copias se hacen con `pg_dump`.

```sql
CREATE TABLE events (id bigint GENERATED ALWAYS AS IDENTITY, data jsonb NOT NULL);
CREATE INDEX ON events USING gin (data);

SELECT data->>'type', data#>>'{user,name}'
FROM events WHERE data @> '{"type": "login"}';

SELECT j.* FROM events,
  JSON_TABLE(data, '$.items[*]'
    COLUMNS (sku text PATH '$.sku', qty int PATH '$.qty')) AS j;

CREATE TABLE logs (at timestamptz NOT NULL, msg text) PARTITION BY RANGE (at);
CREATE TABLE logs_2026 PARTITION OF logs
  FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

-- PostgreSQL 19
SELECT ts, lag(price) IGNORE NULLS OVER (ORDER BY ts) FROM quotes;
REPACK (CONCURRENTLY) books;
```

```bash
pg_dump -Fc tienda > tienda.dump
pg_restore -d tienda_nueva tienda.dump
```
