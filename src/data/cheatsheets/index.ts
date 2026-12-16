import { BASH } from './bash.ts'
import { C } from './c.ts'
import { CUDA } from './cuda.ts'
import { CYTHON } from './cython.ts'
import { JAVA } from './java.ts'
import { PYTHON } from './python.ts'
import { SQL } from './sql.ts'
import type { CheatSheet } from './types.ts'

export type { CheatSheet } from './types.ts'
export { parseSheet, inline, splitComment, type Block, type Section } from './parse.ts'

export const CHEATSHEETS: CheatSheet[] = [PYTHON, JAVA, C, SQL, BASH, CYTHON, CUDA]
