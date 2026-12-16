import source from './actions.md?raw'
import type { CheatSheet } from './types.ts'

export const ACTIONS: CheatSheet = {
  id: 'actions',
  pillar: 'reference',
  name: 'GitHub Actions',
  refs: [
    ['Sintaxis de workflows', 'https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax'],
    ['Uso seguro', 'https://docs.github.com/en/actions/reference/security/secure-use'],
    ['setup-uv', 'https://github.com/astral-sh/setup-uv'],
    ['build-push-action', 'https://github.com/docker/build-push-action'],
    ['actionlint', 'https://github.com/rhysd/actionlint'],
  ],
  source,
}
