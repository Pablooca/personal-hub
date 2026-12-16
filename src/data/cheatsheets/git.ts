import source from './git.md?raw'
import type { CheatSheet } from './types.ts'

export const GIT: CheatSheet = {
  id: 'git',
  pillar: 'reference',
  name: 'Git',
  version: '2.50 o posterior',
  refs: [
    ['Documentación de Git', 'https://git-scm.com/docs'],
    ['Libro Pro Git en español', 'https://git-scm.com/book/es/v2'],
    ['Trunk-Based Development', 'https://trunkbaseddevelopment.com/'],
    ['Conventional Commits', 'https://www.conventionalcommits.org/es/v1.0.0/'],
    ['pre-commit', 'https://pre-commit.com/'],
  ],
  source,
}
