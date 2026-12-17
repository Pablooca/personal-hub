import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inline, parseSheet, splitComment, type Block } from './cheatsheets/parse.ts'

const LANGUAGES = ['python', 'java', 'c', 'sql', 'bash', 'cython', 'cuda']
const TOOLING = ['git', 'docker', 'actions', 'build', 'testing']
const GUIDES = ['patterns', 'architecture', 'data-engineering']
const RECIPES = ['recipes-python', 'recipes-java', 'recipes-native', 'recipes-data', 'recipes-sports']
const CHECKLISTS = ['kickoff', 'review', 'production', 'github-portfolio-standards', 'templates']
const IDS = [...LANGUAGES, ...TOOLING, ...GUIDES, ...RECIPES, ...CHECKLISTS]
const read = (id: string, ext: string) => readFileSync(new URL(`./cheatsheets/${id}.${ext}`, import.meta.url), 'utf8')
const isTheory = (b: Block) => b.type === 'paragraph' || b.type === 'list' || b.type === 'table'

/** Parallel and distributed topics every sheet must explain and show in code. */
const PARALLEL: Record<string, string[]> = {
  python: ['GIL', 'free-threaded', 'ThreadPoolExecutor', 'ProcessPoolExecutor', 'shared_memory', 'asyncio.TaskGroup', 'prange', 'dask', 'ray.remote', 'mpi4py'],
  java: ['ExecutorService', 'CompletableFuture', 'ForkJoinPool', 'parallelStream()', 'happens-before', 'volatile', 'AtomicReference', 'newVirtualThreadPerTaskExecutor', 'StructuredTaskScope', 'HttpClient', 'ServerSocket'],
  c: ['pthread_create', 'pthread_mutex_lock', 'pthread_barrier_wait', 'memory_order_acquire', 'omp parallel', 'schedule(', 'reduction(', 'omp simd', 'omp task', 'MPI_Init', 'MPI_Send', 'MPI_Recv', 'MPI_Bcast', 'MPI_Scatter', 'MPI_Gather', 'MPI_Reduce'],
  sql: ['SERIALIZABLE', 'REPEATABLE READ', 'FOR UPDATE', 'SKIP LOCKED', 'pg_blocking_pids', 'max_parallel_workers_per_gather', 'PARTITION BY RANGE'],
  bash: ['wait "$', 'xargs -0 -n 1 -P', 'parallel -j', '#SBATCH', 'srun', 'flock'],
  cython: ['nogil', 'prange', 'critical_section', 'pymutex', 'MPI_Reduce', 'double[:, ::1]'],
  cuda: ['__syncthreads', '__shared__', 'atomicAdd', '__shfl_down_sync', '__threadfence', 'cudaStreamSynchronize', 'cudaSetDevice', 'MPI_Allreduce'],
}

for (const id of IDS) {
  const source = read(id, 'md')
  const sections = parseSheet(source)

  test(`cheat sheet ${id}: is registered and its code blocks are closed`, () => {
    assert.equal((source.match(/^```/gm) ?? []).length % 2, 0, 'unclosed code block')
    assert.match(read(id, 'ts'), new RegExp(`id: '${id}',`))
    assert.match(read('index', 'ts'), new RegExp(`\\b${id.toUpperCase().replaceAll('-', '_')},`))
  })

  if (CHECKLISTS.includes(id))
    test(`cheat sheet ${id}: has actionable checklists`, () => {
      for (const s of sections) {
        const items = s.blocks.flatMap((b) => (b.type === 'check' ? b.items : []))
        assert.equal(new Set(items).size, items.length, `${s.title}: repeated item`)
      }
      assert.ok(sections.filter((s) => s.blocks.some((b) => b.type === 'check')).length >= 4)
    })
  else test(`cheat sheet ${id}: every section has theory followed by examples`, () => {
    if (LANGUAGES.includes(id)) assert.ok(sections.length >= 14, 'too few sections')
    for (const s of sections) {
      const theory = s.blocks.findIndex(isTheory)
      const example = s.blocks.findIndex((b) => b.type === 'code')
      assert.ok(theory >= 0, `${s.title}: no theory`)
      assert.ok(example > theory, `${s.title}: no example after the theory`)
    }
  })

  test(`cheat sheet ${id}: unique ids and no levels`, () => {
    assert.ok(sections.every((s) => s.id), 'empty id')
    assert.equal(new Set(sections.map((s) => s.id)).size, sections.length, 'repeated id')
    for (const s of sections) assert.doesNotMatch(s.title, /b[aá]sico|intermedio|avanzado/i)
  })

  if (PARALLEL[id]) test(`cheat sheet ${id}: covers parallelism and concurrency`, () => {
    for (const term of PARALLEL[id]) assert.ok(source.includes(term), `missing ${term}`)
  })

  test(`cheat sheet ${id}: tables are regular and the text fits the PDF fonts`, () => {
    for (const s of sections)
      for (const b of s.blocks)
        if (b.type === 'table') for (const row of b.rows) assert.equal(row.length, b.head.length, `${s.title}: ${row.join(' | ')}`)
    const odd = source.match(/[^\x09\x0a\x20-\x7e\xa0-\xff]/)
    assert.equal(odd, null, `character outside Latin-1: ${odd?.[0]}`)
  })

  test(`cheat sheet ${id}: has reference links`, () => {
    assert.ok((read(id, 'ts').match(/'https:\/\//g) ?? []).length >= 5)
  })
}

test('cheat sheets: inline code and bold', () => {
  assert.deepEqual(inline('usa `**kwargs` y **esto**'), [
    { style: 'text', text: 'usa ' },
    { style: 'code', text: '**kwargs' },
    { style: 'text', text: ' y ' },
    { style: 'bold', text: 'esto' },
  ])
})

test('cheat sheets: tables', () => {
  const [s] = parseSheet('## Áreas y más\n\ntexto\n| a | b |\n| --- | --- |\n| `1` | |\n\nfin')
  assert.equal(s.id, 'areas-y-mas')
  assert.deepEqual(s.blocks[1], { type: 'table', head: ['a', 'b'], rows: [['`1`', '']] })
  assert.equal(s.blocks.length, 3)
})

test('cheat sheets: checklists', () => {
  const [s] = parseSheet('## X\n\n- [ ] uno\n- [ ] dos\n  sigue\n- normal')
  assert.deepEqual(s.blocks, [
    { type: 'check', items: ['uno', 'dos sigue'] },
    { type: 'list', items: ['normal'] },
  ])
})

/** What the request asked for, so a later edit can't drop it unnoticed. */
const REQUIRED: Record<string, string[]> = {
  git: ['Trunk-Based', 'GitFlow', 'Conventional Commits', 'rebase -i', 'git bisect', '.pre-commit-config.yaml'],
  docker: ['--mount=type=cache', 'compose.yaml', 'nvidia-ctk', 'AS build'],
  actions: ['ruff check', 'pytest', './mvnw', 'codeql', 'build-push-action'],
  build: ['pyproject.toml', 'uv sync', 'cmake_minimum_required', 'scikit_build_core', './mvnw', 'build.gradle.kts'],
  testing: ['@pytest.fixture', 'parametrize', 'create_autospec', '@ParameterizedTest', 'gdb', 'valgrind', 'nsys', 'ncu'],
  patterns: ['## Strategy', '## Factory', '## Repository', '## Adapter', '## Decorator', '## Singleton e inyección', '## Observer'],
  architecture: ['## Hexagonal', '## Pipeline de datos, ML y HPC', '## ADR'],
  templates: ['template-python-hpc', 'template-java-microservice', 'template-data-fullstack'],
}
for (const [id, terms] of Object.entries(REQUIRED))
  test(`cheat sheet ${id}: covers what was asked`, () => {
    for (const term of terms) assert.ok(read(id, 'md').includes(term), `missing ${term}`)
  })

test('cheat sheets: comments', () => {
  assert.deepEqual(splitComment('python', 'x = 1  # uno'), ['x = 1  ', '# uno'])
  assert.deepEqual(splitComment('c', '#include <stdio.h>'), ['#include <stdio.h>', ''])
  assert.deepEqual(splitComment('bash', 'rm -- "$f"'), ['rm -- "$f"', ''])
  assert.deepEqual(splitComment('sql', 'SELECT 1; -- uno'), ['SELECT 1; ', '-- uno'])
})
