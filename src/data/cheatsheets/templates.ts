import source from './templates.md?raw'
import type { CheatSheet } from './types.ts'

export const TEMPLATES: CheatSheet = {
  id: 'templates',
  pillar: 'checklists',
  name: 'Plantillas',
  title: 'Repositorios plantilla',
  refs: [
    ['template-python-hpc', 'https://github.com/Pablooca/template-python-hpc'],
    ['template-java-microservice', 'https://github.com/Pablooca/template-java-microservice'],
    ['template-data-fullstack', 'https://github.com/Pablooca/template-data-fullstack'],
    ['Plantillas en GitHub', 'https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template'],
    ['gh repo create', 'https://cli.github.com/manual/gh_repo_create'],
  ],
  source,
}
