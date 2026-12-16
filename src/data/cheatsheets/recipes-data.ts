import source from './recipes-data.md?raw'
import type { CheatSheet } from './types.ts'

export const RECIPES_DATA: CheatSheet = {
  id: 'recipes-data',
  pillar: 'recipes',
  name: 'SQL y datos',
  title: 'Recetas de SQL y datos',
  version: 'PostgreSQL 18',
  refs: [
    ['PostgreSQL', 'https://www.postgresql.org/docs/current/'],
    ['Bloqueos de cada ALTER TABLE', 'https://www.postgresql.org/docs/current/sql-altertable.html'],
    ['pg_stat_statements', 'https://www.postgresql.org/docs/current/pgstatstatements.html'],
    ['Paginar sin OFFSET', 'https://use-the-index-luke.com/no-offset'],
    ['pg_dump', 'https://www.postgresql.org/docs/current/app-pgdump.html'],
  ],
  source,
}
