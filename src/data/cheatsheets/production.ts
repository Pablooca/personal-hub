import source from './production.md?raw'
import type { CheatSheet } from './types.ts'

export const PRODUCTION: CheatSheet = {
  id: 'production',
  pillar: 'checklists',
  name: 'Production Readiness',
  refs: [
    ['The Twelve-Factor App', 'https://12factor.net/es/'],
    ['Libro SRE de Google', 'https://sre.google/sre-book/table-of-contents/'],
    ['Seguridad en Docker (OWASP)', 'https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html'],
    ['OpenTelemetry', 'https://opentelemetry.io/docs/'],
    ['k6', 'https://grafana.com/docs/k6/latest/'],
  ],
  source,
}
