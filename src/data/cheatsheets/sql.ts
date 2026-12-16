import source from './sql.md?raw'
import type { CheatSheet } from './types.ts'

export const SQL: CheatSheet = {
  id: 'sql',
  pillar: 'reference',
  name: 'SQL',
  version: 'PostgreSQL 19',
  refs: [
    ['Manual de PostgreSQL 19', 'https://www.postgresql.org/docs/19/'],
    ['Aislamiento de transacciones', 'https://www.postgresql.org/docs/19/transaction-iso.html'],
    ['Bloqueos explícitos', 'https://www.postgresql.org/docs/19/explicit-locking.html'],
    ['Consultas en paralelo', 'https://www.postgresql.org/docs/19/parallel-query.html'],
    ['Particionado', 'https://www.postgresql.org/docs/19/ddl-partitioning.html'],
    ['Use The Index, Luke', 'https://use-the-index-luke.com/'],
  ],
  source,
}
