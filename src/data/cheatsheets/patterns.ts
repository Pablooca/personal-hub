import source from './patterns.md?raw'
import type { CheatSheet } from './types.ts'

export const PATTERNS: CheatSheet = {
  id: 'patterns',
  pillar: 'guides',
  name: 'Patrones de diseño',
  refs: [
    ['Catálogo de patrones', 'https://refactoring.guru/es/design-patterns'],
    ['Cosmic Python', 'https://www.cosmicpython.com/book/preface.html'],
    ['Patrones en Python', 'https://python-patterns.guide/'],
    ['Catálogo de Martin Fowler', 'https://martinfowler.com/eaaCatalog/'],
    ['Inyección en Spring', 'https://docs.spring.io/spring-framework/reference/core/beans/dependencies.html'],
  ],
  source,
}
