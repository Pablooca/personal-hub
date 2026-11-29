import type { Course } from '../../lib/languages.ts'
import { FRENCH } from './french.ts'
import { GERMAN } from './german.ts'
import { ITALIAN } from './italian.ts'

/** Built-in reference grammars, in the order of the phases. */
export const COURSES: Course[] = [GERMAN, FRENCH, ITALIAN]
