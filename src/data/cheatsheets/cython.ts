import source from './cython.md?raw'
import type { CheatSheet } from './types.ts'

export const CYTHON: CheatSheet = {
  id: 'cython',
  pillar: 'reference',
  name: 'Cython',
  version: '3.3',
  refs: [
    ['Documentación de Cython', 'https://cython.readthedocs.io/en/latest/'],
    ['Paralelismo', 'https://cython.readthedocs.io/en/latest/src/userguide/parallelism.html'],
    ['Memoryviews', 'https://cython.readthedocs.io/en/latest/src/userguide/memoryviews.html'],
    ['Python sin GIL', 'https://cython.readthedocs.io/en/latest/src/userguide/freethreading.html'],
    ['Envolver C++', 'https://cython.readthedocs.io/en/latest/src/userguide/wrapping_CPlusPlus.html'],
    ['cibuildwheel', 'https://cibuildwheel.pypa.io/'],
  ],
  source,
}
