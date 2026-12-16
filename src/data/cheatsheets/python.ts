import source from './python.md?raw'
import type { CheatSheet } from './types.ts'

export const PYTHON: CheatSheet = {
  id: 'python',
  pillar: 'reference',
  name: 'Python',
  version: '3.15',
  refs: [
    ['Documentación oficial', 'https://docs.python.org/3/'],
    ['Tutorial oficial en español', 'https://docs.python.org/es/3/tutorial/'],
    ['asyncio', 'https://docs.python.org/3/library/asyncio.html'],
    ['concurrent.futures', 'https://docs.python.org/3/library/concurrent.futures.html'],
    ['multiprocessing', 'https://docs.python.org/3/library/multiprocessing.html'],
    ['Python sin GIL', 'https://docs.python.org/3/howto/free-threading-python.html'],
    ['Numba', 'https://numba.readthedocs.io/en/stable/'],
    ['Dask', 'https://docs.dask.org/en/stable/'],
    ['Ray Core', 'https://docs.ray.io/en/latest/ray-core/walkthrough.html'],
    ['mpi4py', 'https://mpi4py.readthedocs.io/en/stable/'],
  ],
  source,
}
