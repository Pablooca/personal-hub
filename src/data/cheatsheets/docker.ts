import source from './docker.md?raw'
import type { CheatSheet } from './types.ts'

export const DOCKER: CheatSheet = {
  id: 'docker',
  pillar: 'reference',
  name: 'Docker',
  version: '29',
  refs: [
    ['Referencia de Dockerfile', 'https://docs.docker.com/reference/dockerfile/'],
    ['Buenas prácticas de build', 'https://docs.docker.com/build/building/best-practices/'],
    ['Archivo Compose', 'https://docs.docker.com/reference/compose-file/'],
    ['uv en Docker', 'https://docs.astral.sh/uv/guides/integration/docker/'],
    ['NVIDIA Container Toolkit', 'https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html'],
  ],
  source,
}
