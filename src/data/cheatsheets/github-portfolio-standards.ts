import source from './github-portfolio-standards.md?raw'
import type { CheatSheet } from './types.ts'

export const GITHUB_PORTFOLIO_STANDARDS: CheatSheet = {
  id: 'github-portfolio-standards',
  pillar: 'checklists',
  name: 'Portfolio',
  title: 'Presentación de repositorios',
  refs: [
    ['README en GitHub', 'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes'],
    ['Diagramas en GitHub', 'https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams'],
    ['Shields.io', 'https://shields.io/'],
    ['VHS: grabar la terminal', 'https://github.com/charmbracelet/vhs'],
    ['Keep a Changelog', 'https://keepachangelog.com/es-ES/1.1.0/'],
    ['Versionado semántico', 'https://semver.org/lang/es/'],
    ['Elegir una licencia', 'https://choosealicense.com/'],
  ],
  source,
}
