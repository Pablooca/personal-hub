import source from './review.md?raw'
import type { CheatSheet } from './types.ts'

export const REVIEW: CheatSheet = {
  id: 'review',
  pillar: 'checklists',
  name: 'Revisión de PR',
  refs: [
    ['Guía de revisión de Google', 'https://google.github.io/eng-practices/review/'],
    ['Conventional Comments', 'https://conventionalcomments.org/'],
    ['OWASP Top 10', 'https://owasp.org/www-project-top-ten/'],
    ['Chuletas de OWASP', 'https://cheatsheetseries.owasp.org/'],
    ['Usar EXPLAIN', 'https://www.postgresql.org/docs/current/using-explain.html'],
  ],
  source,
}
