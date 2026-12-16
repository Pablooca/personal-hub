import source from './kickoff.md?raw'
import type { CheatSheet } from './types.ts'

export const KICKOFF: CheatSheet = {
  id: 'kickoff',
  pillar: 'checklists',
  name: 'Project Kickoff',
  refs: [
    ['Plantillas de repositorio', 'https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository'],
    ['Reglas de rama', 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets'],
    ['Elegir licencia', 'https://choosealicense.com/'],
    ['pre-commit', 'https://pre-commit.com/'],
    ['EditorConfig', 'https://editorconfig.org/'],
  ],
  source,
}
