import source from './bash.md?raw'
import type { CheatSheet } from './types.ts'

export const BASH: CheatSheet = {
  id: 'bash',
  pillar: 'reference',
  name: 'Bash',
  version: '5.3',
  refs: [
    ['Manual de Bash', 'https://www.gnu.org/software/bash/manual/'],
    ['ShellCheck', 'https://www.shellcheck.net/'],
    ['Errores habituales (Greg\'s Wiki)', 'https://mywiki.wooledge.org/BashPitfalls'],
    ['GNU parallel', 'https://www.gnu.org/software/parallel/parallel_tutorial.html'],
    ['Slurm: sbatch', 'https://slurm.schedmd.com/sbatch.html'],
    ['Slurm: guía rápida', 'https://slurm.schedmd.com/quickstart.html'],
  ],
  source,
}
