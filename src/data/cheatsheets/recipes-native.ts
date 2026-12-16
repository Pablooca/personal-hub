import source from './recipes-native.md?raw'
import type { CheatSheet } from './types.ts'

export const RECIPES_NATIVE: CheatSheet = {
  id: 'recipes-native',
  pillar: 'recipes',
  name: 'C, Cython y CUDA',
  title: 'Recetas de C, Cython y CUDA',
  version: 'C23, Cython 3.3 y CUDA 13.5',
  refs: [
    ['Referencia de C', 'https://en.cppreference.com/w/c'],
    ['epoll', 'https://man7.org/linux/man-pages/man7/epoll.7.html'],
    ['Hilos POSIX', 'https://man7.org/linux/man-pages/man7/pthreads.7.html'],
    ['Cython', 'https://docs.cython.org/en/latest/'],
    ['CUDA', 'https://docs.nvidia.com/cuda/cuda-programming-guide/index.html'],
  ],
  source,
}
