import source from './testing.md?raw'
import type { CheatSheet } from './types.ts'

export const TESTING: CheatSheet = {
  id: 'testing',
  pillar: 'reference',
  name: 'Testing',
  title: 'Testing, profiling y debugging',
  refs: [
    ['pytest', 'https://docs.pytest.org/en/stable/'],
    ['JUnit', 'https://docs.junit.org/current/user-guide/'],
    ['Testcontainers', 'https://testcontainers.com/'],
    ['gdb', 'https://sourceware.org/gdb/current/onlinedocs/gdb.html/'],
    ['Valgrind', 'https://valgrind.org/docs/manual/manual.html'],
    ['Nsight Systems', 'https://docs.nvidia.com/nsight-systems/UserGuide/index.html'],
    ['Nsight Compute', 'https://docs.nvidia.com/nsight-compute/index.html'],
  ],
  source,
}
