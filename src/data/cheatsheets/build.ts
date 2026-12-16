import source from './build.md?raw'
import type { CheatSheet } from './types.ts'

export const BUILD: CheatSheet = {
  id: 'build',
  pillar: 'reference',
  name: 'Build',
  title: 'Build y dependencias',
  refs: [
    ['uv', 'https://docs.astral.sh/uv/'],
    ['Guía de empaquetado de Python', 'https://packaging.python.org/en/latest/guides/writing-pyproject-toml/'],
    ['CMake', 'https://cmake.org/cmake/help/latest/'],
    ['scikit-build-core', 'https://scikit-build-core.readthedocs.io/en/latest/'],
    ['Maven', 'https://maven.apache.org/guides/'],
    ['Gradle', 'https://docs.gradle.org/current/userguide/userguide.html'],
  ],
  source,
}
