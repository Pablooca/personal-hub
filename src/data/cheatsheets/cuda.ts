import type { CheatSheet } from './types.ts'

export const CUDA: CheatSheet = {
  id: 'cuda',
  name: 'CUDA',
  version: '13.5',
  docs: 'https://docs.nvidia.com/cuda/cuda-programming-guide/',
  levels: {
    basico: [
      {
        title: 'Primer kernel',
        code: String.raw`// nvcc -O2 add.cu -o add
__global__ void add(const float *a, const float *b, float *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}

// bloques de 256 hilos, redondeando hacia arriba
// add<<<(n + 255) / 256, 256>>>(dA, dB, dC, n);`,
        note: '__global__ se ejecuta en la GPU y se lanza desde la CPU; __device__ se llama desde la GPU.',
      },
      {
        title: 'Comprobar errores',
        code: String.raw`#include <cstdio>
#include <cstdlib>

#define CHECK(call) do {                                   \
    cudaError_t e = (call);                                \
    if (e != cudaSuccess) {                                \
        fprintf(stderr, "%s:%d %s\n", __FILE__, __LINE__,  \
                cudaGetErrorString(e));                    \
        exit(EXIT_FAILURE);                                \
    }                                                      \
} while (0)

// Tras lanzar un kernel:
//   CHECK(cudaGetLastError());       // error de lanzamiento
//   CHECK(cudaDeviceSynchronize());  // error de ejecución`,
      },
      {
        title: 'Reservar y copiar memoria',
        code: String.raw`float *dA = nullptr;
size_t bytes = n * sizeof(float);

CHECK(cudaMalloc(&dA, bytes));
CHECK(cudaMemcpy(dA, hostA, bytes, cudaMemcpyHostToDevice));
// ... kernels ...
CHECK(cudaMemcpy(hostA, dA, bytes, cudaMemcpyDeviceToHost));
CHECK(cudaFree(dA));`,
      },
      {
        title: 'Consultar la GPU',
        code: String.raw`int count = 0;
CHECK(cudaGetDeviceCount(&count));

cudaDeviceProp p;
CHECK(cudaGetDeviceProperties(&p, 0));
printf("%s, CC %d.%d, %zu MiB\n",
       p.name, p.major, p.minor, p.totalGlobalMem >> 20);`,
      },
    ],
    intermedio: [
      {
        title: 'Malla 2D',
        code: String.raw`__global__ void scale(float *m, int rows, int cols, float k) {
    int x = blockIdx.x * blockDim.x + threadIdx.x;
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    if (x < cols && y < rows)
        m[(size_t)y * cols + x] *= k;
}

// dim3 block(16, 16);
// dim3 grid((cols + 15) / 16, (rows + 15) / 16);
// scale<<<grid, block>>>(dM, rows, cols, 2.0f);`,
      },
      {
        title: 'Memoria compartida y reducción',
        code: String.raw`__global__ void sum(const int *in, int *out, int n) {
    __shared__ int s[256];                 // blockDim.x == 256
    int t = threadIdx.x;
    int i = blockIdx.x * blockDim.x + t;
    s[t] = i < n ? in[i] : 0;
    __syncthreads();

    for (int step = 128; step > 0; step /= 2) {
        if (t < step) s[t] += s[t + step];
        __syncthreads();
    }
    if (t == 0) atomicAdd(out, s[0]);      // *out empieza en 0
}`,
      },
      {
        title: 'Contar bits entre pares de filas',
        code: String.raw`__global__ void pairs(const unsigned *bits, int rows, int words,
                      int *result) {
    size_t idx = blockIdx.x * (size_t)blockDim.x + threadIdx.x;
    size_t total = (size_t)rows * (rows - 1) / 2;   // en size_t
    if (idx >= total) return;

    size_t k = idx;          // índice lineal -> par (i, j)
    int i = 0;
    while (k >= (size_t)(rows - 1 - i)) k -= rows - 1 - i++;
    int j = i + 1 + (int)k;

    int common = 0;
    for (int w = 0; w < words; w++)
        common += __popc(bits[(size_t)i * words + w] &
                         bits[(size_t)j * words + w]);
    result[idx] = common;
}`,
        note: 'En int, rows * (rows - 1) desborda a partir de 46 342 filas. La búsqueda lineal de i es didáctica, no óptima.',
      },
      {
        title: 'Streams y eventos',
        code: String.raw`cudaStream_t s;
cudaEvent_t start, stop;
CHECK(cudaStreamCreate(&s));
CHECK(cudaEventCreate(&start));
CHECK(cudaEventCreate(&stop));

CHECK(cudaEventRecord(start, s));
add<<<grid, 256, 0, s>>>(dA, dB, dC, n);
CHECK(cudaEventRecord(stop, s));
CHECK(cudaEventSynchronize(stop));

float ms = 0;
CHECK(cudaEventElapsedTime(&ms, start, stop));

CHECK(cudaEventDestroy(start));
CHECK(cudaEventDestroy(stop));
CHECK(cudaStreamDestroy(s));`,
      },
    ],
    avanzado: [
      {
        title: 'Copias asíncronas con memoria fijada',
        code: String.raw`float *host = nullptr;
CHECK(cudaMallocHost(&host, bytes));
CHECK(cudaMemcpyAsync(dA, host, bytes, cudaMemcpyHostToDevice, s));
kernel<<<grid, block, 0, s>>>(dA, n);
CHECK(cudaMemcpyAsync(host, dA, bytes, cudaMemcpyDeviceToHost, s));
CHECK(cudaStreamSynchronize(s));
CHECK(cudaFreeHost(host));`,
      },
      {
        title: 'Reserva ordenada por stream y memoria unificada',
        code: String.raw`float *tmp = nullptr;
CHECK(cudaMallocAsync(&tmp, bytes, s));
kernel<<<grid, block, 0, s>>>(tmp, n);
CHECK(cudaFreeAsync(tmp, s));

float *u = nullptr;                    // visible desde CPU y GPU
CHECK(cudaMallocManaged(&u, bytes));
kernel<<<grid, block>>>(u, n);
CHECK(cudaDeviceSynchronize());        // antes de leer u en la CPU
CHECK(cudaFree(u));`,
      },
      {
        title: 'CUDA Graphs',
        code: String.raw`cudaGraph_t graph;
cudaGraphExec_t exec;

CHECK(cudaStreamBeginCapture(s, cudaStreamCaptureModeGlobal));
kernel<<<grid, block, 0, s>>>(dA, n);
CHECK(cudaStreamEndCapture(s, &graph));

CHECK(cudaGraphInstantiate(&exec, graph, NULL, NULL, 0));
for (int it = 0; it < 1000; it++) CHECK(cudaGraphLaunch(exec, s));
CHECK(cudaStreamSynchronize(s));

CHECK(cudaGraphExecDestroy(exec));
CHECK(cudaGraphDestroy(graph));`,
        note: 'Útil cuando se repite muchas veces la misma secuencia de kernels cortos.',
      },
      {
        title: 'cuda::atomic_ref',
        code: String.raw`#include <cuda/atomic>

__global__ void count_even(const int *v, int n, int *result) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n && v[i] % 2 == 0) {
        cuda::atomic_ref<int, cuda::thread_scope_device> r(*result);
        r.fetch_add(1, cuda::memory_order_relaxed);
    }
}`,
      },
      {
        title: 'Varias GPU',
        code: String.raw`int count = 0;
CHECK(cudaGetDeviceCount(&count));
for (int d = 0; d < count; d++) {
    CHECK(cudaSetDevice(d));      // afecta a las siguientes llamadas
    // reservar, copiar y lanzar la parte d en streams propios
}
for (int d = 0; d < count; d++) {
    CHECK(cudaSetDevice(d));
    CHECK(cudaDeviceSynchronize());
}`,
      },
    ],
  },
}
