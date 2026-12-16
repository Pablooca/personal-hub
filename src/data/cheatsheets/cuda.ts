import source from './cuda.md?raw'
import type { CheatSheet } from './types.ts'

export const CUDA: CheatSheet = {
  id: 'cuda',
  pillar: 'reference',
  name: 'CUDA',
  version: '13.5',
  refs: [
    ['Guía de programación', 'https://docs.nvidia.com/cuda/cuda-programming-guide/'],
    ['API del runtime', 'https://docs.nvidia.com/cuda/cuda-runtime-api/'],
    ['Compilador nvcc', 'https://docs.nvidia.com/cuda/cuda-compiler-driver-nvcc/'],
    ['Bibliotecas CCCL (Thrust, CUB)', 'https://nvidia.github.io/cccl/'],
    ['NCCL', 'https://docs.nvidia.com/deeplearning/nccl/'],
    ['Nsight Compute', 'https://docs.nvidia.com/nsight-compute/'],
  ],
  source,
}
