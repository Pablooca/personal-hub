import type { CheatSheet } from './types.ts'

export const SQL: CheatSheet = {
  id: 'sql',
  name: 'SQL',
  version: 'PostgreSQL 19',
  docs: 'https://www.postgresql.org/docs/19/',
  levels: {
    basico: [
      {
        title: 'Crear tablas',
        code: String.raw`CREATE TABLE authors (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE books (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id bigint NOT NULL REFERENCES authors ON DELETE CASCADE,
  title     text NOT NULL,
  price     numeric(8,2) CHECK (price >= 0),
  published date
);`,
      },
      {
        title: 'SELECT, filtros y orden',
        code: String.raw`SELECT title, price
FROM books
WHERE price BETWEEN 10 AND 30
  AND title ILIKE '%data%'
  AND published IS NOT NULL
ORDER BY price DESC, title
LIMIT 10 OFFSET 20;`,
        note: 'NULL no es igual a nada: usa IS NULL, nunca = NULL.',
      },
      {
        title: 'Insertar, actualizar y borrar',
        code: String.raw`INSERT INTO authors (name) VALUES ('Ada'), ('Alan')
RETURNING id, name;

UPDATE books SET price = price * 1.10 WHERE author_id = 1;

DELETE FROM books WHERE published < DATE '2000-01-01';`,
        note: 'Sin WHERE, UPDATE y DELETE afectan a toda la tabla.',
      },
      {
        title: 'JOIN',
        code: String.raw`-- solo autores con libros
SELECT a.name, b.title
FROM authors a
JOIN books b ON b.author_id = a.id;

-- todos los autores, con o sin libros
SELECT a.name, b.title
FROM authors a
LEFT JOIN books b ON b.author_id = a.id;`,
      },
      {
        title: 'Agregados',
        code: String.raw`SELECT author_id,
       count(*)                              AS total,
       count(*) FILTER (WHERE price > 20)    AS caros,
       round(avg(price), 2)                  AS media
FROM books
GROUP BY author_id
HAVING count(*) > 1;`,
      },
    ],
    intermedio: [
      {
        title: 'CTE y subconsultas',
        code: String.raw`WITH totals AS (
  SELECT author_id, sum(price) AS total
  FROM books
  GROUP BY author_id
)
SELECT a.name, t.total
FROM authors a
JOIN totals t ON t.author_id = a.id
WHERE t.total > (SELECT avg(total) FROM totals);

-- autores sin libros
SELECT name FROM authors a
WHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.id);`,
      },
      {
        title: 'Funciones de ventana',
        code: String.raw`SELECT author_id, title, price,
       row_number() OVER w AS puesto,
       sum(price) OVER (PARTITION BY author_id) AS total_autor,
       lag(price) OVER w AS anterior
FROM books
WINDOW w AS (PARTITION BY author_id ORDER BY price DESC);`,
      },
      {
        title: 'Upsert',
        code: String.raw`INSERT INTO authors (name) VALUES ('Ada')
ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
RETURNING id;

-- PostgreSQL 19: devolver la fila existente sin modificarla
INSERT INTO authors (name) VALUES ('Ada')
ON CONFLICT (name) DO SELECT
RETURNING *;`,
      },
      {
        title: 'Índices y EXPLAIN',
        code: String.raw`CREATE INDEX ON books (author_id, published DESC);
CREATE INDEX ON books (lower(title));              -- por expresión
CREATE INDEX ON books (price) WHERE price > 100;   -- parcial

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM books WHERE author_id = 1;`,
        note: 'EXPLAIN ANALYZE ejecuta la consulta: en un UPDATE o DELETE, hazlo dentro de BEGIN ... ROLLBACK.',
      },
      {
        title: 'Transacciones',
        code: String.raw`BEGIN;
SELECT * FROM books WHERE id = 1 FOR UPDATE;
UPDATE books SET price = price - 1 WHERE id = 1;
SAVEPOINT antes;
DELETE FROM books WHERE id = 2;
ROLLBACK TO SAVEPOINT antes;
COMMIT;`,
      },
    ],
    avanzado: [
      {
        title: 'CTE recursiva',
        code: String.raw`WITH RECURSIVE tree AS (
  SELECT id, parent_id, name, 1 AS depth
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.parent_id, c.name, t.depth + 1
  FROM categories c
  JOIN tree t ON c.parent_id = t.id
)
SELECT repeat('  ', depth - 1) || name FROM tree;`,
      },
      {
        title: 'MERGE',
        code: String.raw`MERGE INTO stock s
USING incoming i ON s.sku = i.sku
WHEN MATCHED AND s.qty <> i.qty THEN
  UPDATE SET qty = i.qty
WHEN NOT MATCHED THEN
  INSERT (sku, qty) VALUES (i.sku, i.qty)
WHEN NOT MATCHED BY SOURCE THEN
  DELETE
RETURNING merge_action(), s.sku, old.qty AS antes, new.qty AS despues;`,
      },
      {
        title: 'JSONB',
        code: String.raw`CREATE TABLE events (id bigint GENERATED ALWAYS AS IDENTITY, data jsonb NOT NULL);
CREATE INDEX ON events USING gin (data);

SELECT data->>'type', data#>>'{user,name}'
FROM events
WHERE data @> '{"type": "login"}';

SELECT j.*
FROM events,
     JSON_TABLE(data, '$.items[*]'
       COLUMNS (sku text PATH '$.sku', qty int PATH '$.qty')) AS j;`,
      },
      {
        title: 'Seguridad por filas (RLS)',
        code: String.raw`ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY own_notes ON notes
  USING      (owner = current_user)
  WITH CHECK (owner = current_user);`,
        note: 'El dueño de la tabla y los superusuarios se la saltan (salvo FORCE para el dueño).',
      },
      {
        title: 'Particiones, IGNORE NULLS y REPACK',
        code: String.raw`CREATE TABLE logs (at timestamptz NOT NULL, msg text) PARTITION BY RANGE (at);
CREATE TABLE logs_2026 PARTITION OF logs
  FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

-- PostgreSQL 19
SELECT ts, lag(price) IGNORE NULLS OVER (ORDER BY ts) AS ultimo_conocido
FROM quotes;

REPACK (CONCURRENTLY) books;   -- reescribe la tabla sin bloquearla`,
      },
    ],
  },
}
