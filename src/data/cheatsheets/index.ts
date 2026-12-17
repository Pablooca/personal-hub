import { ACTIONS } from './actions.ts'
import { ARCHITECTURE } from './architecture.ts'
import { BASH } from './bash.ts'
import { BUILD } from './build.ts'
import { C } from './c.ts'
import { CUDA } from './cuda.ts'
import { CYTHON } from './cython.ts'
import { DATA_ENGINEERING } from './data-engineering.ts'
import { DOCKER } from './docker.ts'
import { GIT } from './git.ts'
import { GITHUB_PORTFOLIO_STANDARDS } from './github-portfolio-standards.ts'
import { JAVA } from './java.ts'
import { KICKOFF } from './kickoff.ts'
import { PATTERNS } from './patterns.ts'
import { PRODUCTION } from './production.ts'
import { PYTHON } from './python.ts'
import { RECIPES_DATA } from './recipes-data.ts'
import { RECIPES_JAVA } from './recipes-java.ts'
import { RECIPES_NATIVE } from './recipes-native.ts'
import { RECIPES_PYTHON } from './recipes-python.ts'
import { RECIPES_SPORTS } from './recipes-sports.ts'
import { REVIEW } from './review.ts'
import { SQL } from './sql.ts'
import { TEMPLATES } from './templates.ts'
import { TESTING } from './testing.ts'
import type { CheatSheet } from './types.ts'

export { PILLARS, PILLAR_LABELS, type CheatSheet, type Pillar } from './types.ts'
export { parseSheet, inline, splitComment, type Block, type Section } from './parse.ts'

export const CHEATSHEETS: CheatSheet[] = [
  PYTHON, JAVA, C, SQL, BASH, CYTHON, CUDA, GIT, DOCKER, ACTIONS, BUILD, TESTING,
  PATTERNS, ARCHITECTURE, DATA_ENGINEERING,
  RECIPES_PYTHON, RECIPES_JAVA, RECIPES_NATIVE, RECIPES_DATA, RECIPES_SPORTS,
  KICKOFF, REVIEW, PRODUCTION, GITHUB_PORTFOLIO_STANDARDS, TEMPLATES,
]
