import source from './architecture.md?raw'
import type { CheatSheet } from './types.ts'

export const ARCHITECTURE: CheatSheet = {
  id: 'architecture',
  pillar: 'guides',
  name: 'Arquitectura',
  refs: [
    ['Arquitectura hexagonal', 'https://alistair.cockburn.us/hexagonal-architecture'],
    ['Clean Architecture', 'https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html'],
    ['Patrones de microservicios', 'https://microservices.io/patterns/'],
    ['Registros de decisiones (ADR)', 'https://adr.github.io/'],
    ['ArchUnit', 'https://www.archunit.org/userguide/html/000_Index.html'],
    ['import-linter', 'https://import-linter.readthedocs.io/en/stable/'],
  ],
  source,
}
