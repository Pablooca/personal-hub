import source from './c.md?raw'
import type { CheatSheet } from './types.ts'

export const C: CheatSheet = {
  id: 'c',
  pillar: 'reference',
  name: 'C',
  version: 'C23',
  refs: [
    ['Referencia de C', 'https://en.cppreference.com/w/c'],
    ['Reglas de seguridad SEI CERT C', 'https://cmu-sei.github.io/secure-coding-standards/sei-cert-c-coding-standard/'],
    ['Opciones de GCC', 'https://gcc.gnu.org/onlinedocs/gcc/'],
    ['Páginas de manual de Linux', 'https://man7.org/linux/man-pages/'],
    ['Especificación de OpenMP', 'https://www.openmp.org/specifications/'],
    ['Estándar MPI', 'https://www.mpi-forum.org/docs/'],
    ['Open MPI', 'https://docs.open-mpi.org/'],
  ],
  source,
}
