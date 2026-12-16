import { BASH } from './bash.ts'
import { C } from './c.ts'
import { CUDA } from './cuda.ts'
import { CYTHON } from './cython.ts'
import { JAVA } from './java.ts'
import { PYTHON } from './python.ts'
import { SQL } from './sql.ts'
import type { CheatSheet } from './types.ts'

export { CHEAT_LEVELS, type CheatLevel, type CheatSheet, type Snippet } from './types.ts'

export const CHEATSHEETS: CheatSheet[] = [PYTHON, JAVA, C, SQL, BASH, CYTHON, CUDA]
