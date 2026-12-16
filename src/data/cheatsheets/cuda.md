## Qué es CUDA y cómo piensa una GPU

CUDA es la plataforma de NVIDIA para programar sus GPU con extensiones de C/C++. Una CPU tiene pocos núcleos potentes; una GPU, **miles de hilos** sencillos que ejecutan la misma función sobre datos distintos (modelo **SIMT**). Compensa cuando hay muchísimo trabajo independiente.

La CPU (**host**) y la GPU (**device**) tienen memorias separadas. El patrón es: reservar en la GPU, copiar los datos, lanzar el **kernel**, copiar el resultado y liberar.

```bash
nvidia-smi                       # GPU y controlador
nvcc --version
nvcc -O3 main.cu -o main && ./main
```

Se necesita una GPU NVIDIA: en un Mac actual no se puede ejecutar.


### Por dentro

Una GPU tiene decenas o cientos de **SM** (streaming multiprocessors). Cada SM tiene su memoria compartida, sus registros y unidades que ejecutan **un warp de 32 hilos** con la misma instrucción. El planificador cambia de warp en cada ciclo si el actual espera a memoria: la GPU no reduce la latencia, la **oculta** con más hilos.

| | CPU | GPU |
| --- | --- | --- |
| Objetivo | Latencia baja de cada tarea | Caudal total |
| Hilos activos | Decenas | Decenas o cientos de miles |
| Cambio de hilo | Caro | Casi gratis |
| Saltos impredecibles | Los predice bien | Penalizan: divergencia |
| Memoria | Grande y cachés grandes | Menos, con mucho más ancho de banda |

**Cuándo compensa**: miles de elementos independientes, mucho cálculo por byte transferido y pocas ramas. Si el dato viaja a la GPU para una sola suma, gana la CPU.

## Jerarquía de hilos

Los hilos se agrupan en **bloques** y los bloques forman una **malla** (grid), ambos de 1 a 3 dimensiones. Los hilos de un bloque comparten memoria rápida y pueden sincronizarse; entre bloques no hay orden garantizado. El hardware ejecuta en grupos de 32 hilos (**warp**).

- `blockIdx`, `threadIdx`: posición del bloque y del hilo.
- `blockDim`, `gridDim`: tamaños.
- Un bloque admite como máximo 1024 hilos.
- `__global__`: kernel que se lanza desde la CPU y devuelve `void`. `__device__`: función para usar en la GPU. `__host__`: en la CPU.


Elige el tamaño de bloque **múltiplo de 32** (128 o 256 suelen ir bien). La malla sale del tamaño de los datos, redondeando hacia arriba. En memoria compartida por bloque solo cuentan los hilos de ese bloque.

```cuda
#include <cstdio>

__global__ void who() {
    int global = blockIdx.x * blockDim.x + threadIdx.x;   // índice único en la malla
    int warp = threadIdx.x / 32, lane = threadIdx.x % 32;
    if (lane == 0)
        printf("bloque %d de %d, warp %d, hilo global %d\n", blockIdx.x, gridDim.x, warp, global);
}

__host__ __device__ int blocks_for(int n, int size) { return (n + size - 1) / size; }

int main() {
    who<<<2, 64>>>();                // 2 bloques x 64 hilos = 4 warps
    cudaDeviceSynchronize();         // espera y vuelca los printf de la GPU
    printf("%d bloques\n", blocks_for(1000, 256));        // 4
}
```

## Primer programa completo

El número de bloques se redondea hacia arriba y dentro del kernel se descartan los hilos sobrantes.

```cuda
#include <cstdio>
#include <cstdlib>
#include <vector>

#define CHECK(call) do {                                   \
    cudaError_t e = (call);                                \
    if (e != cudaSuccess) {                                \
        fprintf(stderr, "%s:%d %s\n", __FILE__, __LINE__,  \
                cudaGetErrorString(e));                    \
        exit(EXIT_FAILURE);                                \
    }                                                      \
} while (0)

__global__ void add(const float *a, const float *b, float *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}

int main() {
    const int n = 1 << 20;
    const size_t bytes = n * sizeof(float);
    std::vector<float> a(n, 1.0f), b(n, 2.0f), c(n);
    float *dA, *dB, *dC;

    CHECK(cudaMalloc(&dA, bytes));
    CHECK(cudaMalloc(&dB, bytes));
    CHECK(cudaMalloc(&dC, bytes));
    CHECK(cudaMemcpy(dA, a.data(), bytes, cudaMemcpyHostToDevice));
    CHECK(cudaMemcpy(dB, b.data(), bytes, cudaMemcpyHostToDevice));

    add<<<(n + 255) / 256, 256>>>(dA, dB, dC, n);
    CHECK(cudaGetLastError());

    CHECK(cudaMemcpy(c.data(), dC, bytes, cudaMemcpyDeviceToHost));
    printf("%.1f\n", c[0]);
    CHECK(cudaFree(dA));
    CHECK(cudaFree(dB));
    CHECK(cudaFree(dC));
}
```

## Errores y consulta del dispositivo

Los kernels se lanzan de forma **asíncrona**: un error de lanzamiento se ve con `cudaGetLastError`, y uno de ejecución, al sincronizar. Comprueba todas las llamadas.

```cuda
CHECK(cudaGetLastError());          // lanzamiento
CHECK(cudaDeviceSynchronize());     // ejecución

int count = 0;
CHECK(cudaGetDeviceCount(&count));

cudaDeviceProp p;
CHECK(cudaGetDeviceProperties(&p, 0));
printf("%s, CC %d.%d, %zu MiB, %d SM\n", p.name, p.major, p.minor,
       p.totalGlobalMem >> 20, p.multiProcessorCount);
```

## Jerarquía de memoria

- **Global**: grande y lenta (cientos de ciclos); la reserva `cudaMalloc`.
- **Compartida** (`__shared__`): pequeña y rápida, por bloque.
- **Registros**: variables locales, privadas de cada hilo.
- **Constante** (`__constant__`): solo lectura, con caché.

El rendimiento depende sobre todo del **acceso coalescente**: hilos consecutivos deben leer direcciones consecutivas. Por eso conviene la estructura de arrays (SoA) frente al array de estructuras (AoS).

```cuda
__constant__ float coef[4];

__global__ void apply(float *x, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;   // contiguo: coalescente
    if (i < n) x[i] = x[i] * coef[0] + coef[1];
}

struct Particles { float *x, *y, *z; };              // SoA

// desde el host
float c[4] = {2, 1, 0, 0};
CHECK(cudaMemcpyToSymbol(coef, c, sizeof c));
```


| Memoria | Ámbito | Tamaño habitual | Latencia aproximada |
| --- | --- | --- | --- |
| Registros | Hilo | 256 KB por SM | 1 ciclo |
| Compartida / L1 | Bloque / SM | 128-256 KB por SM | Decenas de ciclos |
| L2 | Toda la GPU | De unos MB a más de 100 MB | Unos 200 ciclos |
| Constante y texturas | Toda la GPU, con caché | 64 KB de constante | Como L1 si acierta |
| Global | Toda la GPU y el host | Gigabytes | Cientos de ciclos |
| Local | Hilo, pero **en la global** | Lo que desborda de registros | Como la global |

Las cifras cambian según la arquitectura. «Local» engaña: es memoria global privada, y aparece cuando el kernel usa demasiados registros.

### Multiplicar matrices por bloques

El patrón clásico: cargar un trozo en memoria **compartida**, sincronizar y reutilizarlo muchas veces. Cada dato de la global se lee una vez por bloque y no una vez por hilo.

```cuda
#define T 16                                     // bloque de T x T hilos; n múltiplo de T

__global__ void matmul(const float *A, const float *B, float *C, int n) {
    __shared__ float a[T][T], b[T][T];
    int tx = threadIdx.x, ty = threadIdx.y;
    int row = blockIdx.y * T + ty, col = blockIdx.x * T + tx;
    float sum = 0;

    for (int k = 0; k < n; k += T) {
        a[ty][tx] = A[(size_t)row * n + k + tx];
        b[ty][tx] = B[(size_t)(k + ty) * n + col];
        __syncthreads();                         // el trozo está completo
        for (int i = 0; i < T; i++) sum += a[ty][i] * b[i][tx];
        __syncthreads();                         // todos acabaron antes de sobrescribirlo
    }
    C[(size_t)row * n + col] = sum;
}

// matmul<<<dim3(n / T, n / T), dim3(T, T)>>>(dA, dB, dC, n);
```

En producción, usa `cublasSgemm`: está afinada para cada GPU.

## Mallas 2D

Para imágenes y matrices es natural usar dos dimensiones. Calcula el índice en `size_t` para no desbordar.

```cuda
__global__ void scale(float *m, int rows, int cols, float k) {
    int x = blockIdx.x * blockDim.x + threadIdx.x;
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    if (x < cols && y < rows)
        m[(size_t)y * cols + x] *= k;
}

dim3 block(16, 16);
dim3 grid((cols + 15) / 16, (rows + 15) / 16);
scale<<<grid, block>>>(dM, rows, cols, 2.0f);
CHECK(cudaGetLastError());
```

## Sincronización, atómicos y reducción

`__syncthreads()` es una barrera del **bloque**; deben llegar todos los hilos, así que no la pongas dentro de un `if` que dependa del hilo. Las **atómicas** evitan carreras, pero mucha contención las hace lentas: reduce primero en memoria compartida.

```cuda
__global__ void sum(const int *in, int *out, int n) {
    __shared__ int s[256];                 // exige blockDim.x == 256
    int t = threadIdx.x;
    int i = blockIdx.x * blockDim.x + t;
    s[t] = i < n ? in[i] : 0;
    __syncthreads();

    for (int step = 128; step > 0; step /= 2) {
        if (t < step) s[t] += s[t + step];
        __syncthreads();
    }
    if (t == 0) atomicAdd(out, s[0]);      // *out empieza en 0
}

__global__ void histogram(const unsigned char *d, int n, int *bins) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) atomicAdd(&bins[d[i]], 1);
}
```


### Modelo de memoria: qué ve cada hilo

El orden de las escrituras **no está garantizado** entre hilos sin sincronización.

| Primitiva | Alcance | Garantía |
| --- | --- | --- |
| `__syncthreads()` | Bloque | Todos llegan, y sus escrituras son visibles en el bloque |
| `__syncwarp()` | Warp | Lo mismo para los hilos del warp |
| `__threadfence_block()` | Bloque | Ordena la memoria, sin esperar a nadie |
| `__threadfence()` | GPU | Ordena la memoria para toda la GPU, sin esperar |
| `atomicAdd`, `atomicCAS`... | Posición | Indivisible, pero con orden **relajado** |
| Fin del kernel | Malla | Todo lo escrito es visible para el siguiente |

No hay barrera entre bloques dentro de un kernel: si la necesitas, termina y lanza otro. No intentes fabricar un spinlock entre los hilos de un warp: es fácil que se bloqueen.

### Operaciones de warp

Los hilos de un warp intercambian registros sin usar memoria. Sirven para reducir o compactar deprisa.

```cuda
__global__ void warp_sum(const int *in, int *out, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int v = i < n ? in[i] : 0;
    for (int off = 16; off > 0; off /= 2)
        v += __shfl_down_sync(0xffffffff, v, off);   // lee v del hilo lane + off
    if (threadIdx.x % 32 == 0) atomicAdd(out, v);    // una atómica por warp, no 32
}

// Guardar solo los elementos que cumplen: reservar sitio para todo el warp de una vez
__global__ void compact(const int *in, int *out, int *count, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int lane = threadIdx.x % 32;
    bool keep = i < n && in[i] > 0;
    unsigned mask = __ballot_sync(0xffffffff, keep);         // un bit por hilo
    int base = 0;
    if (lane == 0) base = atomicAdd(count, __popc(mask));
    base = __shfl_sync(0xffffffff, base, 0);                 // el hilo 0 lo comparte
    if (keep) out[base + __popc(mask & ((1u << lane) - 1))] = in[i];
}
```

## Trabajo entre pares de elementos

Recorrer los pares `(i, j)` con `i < j` es un reparto **triangular**. Hay que repartir los pares, no las filas, para equilibrar. El total crece como n al cuadrado: usa 64 bits.

```cuda
__global__ void pairs(const unsigned *bits, int rows, int words, int *result) {
    size_t idx = blockIdx.x * (size_t)blockDim.x + threadIdx.x;
    size_t total = (size_t)rows * (rows - 1) / 2;
    if (idx >= total) return;

    size_t k = idx;                        // índice lineal -> par (i, j)
    int i = 0;
    while (k >= (size_t)(rows - 1 - i)) k -= rows - 1 - i++;
    int j = i + 1 + (int)k;

    int common = 0;
    for (int w = 0; w < words; w++)
        common += __popc(bits[(size_t)i * words + w] &
                         bits[(size_t)j * words + w]);
    result[idx] = common;
}
```

En `int`, `rows * (rows - 1)` desborda a partir de 46 342 filas. La búsqueda lineal de `i` es didáctica, no óptima.

## Rendimiento: warps y ocupación

- **Divergencia**: si los hilos de un warp toman ramas distintas, se ejecutan una tras otra.
- **Ocupación**: cada SM mantiene varios warps y cambia entre ellos para ocultar la latencia de memoria; muchos registros o mucha memoria compartida la reducen.
- Las transferencias CPU-GPU son caras: copia poco y de golpe.
- Usa `float` si basta; `double` es mucho más lento en muchas GPU.
- Antes de escribir un kernel, mira si ya existe en cuBLAS, cuFFT, CUB o Thrust.

```cuda
#include <thrust/device_vector.h>
#include <thrust/reduce.h>
#include <thrust/sort.h>

thrust::device_vector<int> v(host.begin(), host.end());
thrust::sort(v.begin(), v.end());
long long total = thrust::reduce(v.begin(), v.end(), 0LL);
```


| Cuello de botella | Cómo se nota | Qué hacer |
| --- | --- | --- |
| Transferencias | La línea de tiempo está llena de copias | Dejar los datos en la GPU; memoria fijada; solapar |
| Ancho de banda de memoria | Muchos bytes por operación | Acceso coalescente, SoA, memoria compartida, tipos más pequeños |
| Latencia | Warps esperando | Más ocupación: menos registros por hilo |
| Cálculo | SM al 100 % | Menos operaciones, `float`, compilar con `-use_fast_math` |
| Divergencia | Baja eficiencia de warp | Ordenar los datos por tipo de trabajo; quitar ramas |
| Lanzamientos | Kernels de pocos microsegundos | Unirlos o usar CUDA Graphs |

- En C++, `1.0` es `double`: escribe `1.0f` para no pasar a doble precisión sin querer.
- `x < 0 ? -x : x` suele compilarse sin salto: las ramas cortas no son un problema.

```cuda
// Divergente: medio warp espera mientras el otro medio trabaja
__global__ void bad(float *x, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    if (i % 2 == 0) x[i] = expensive_a(x[i]);
    else            x[i] = expensive_b(x[i]);
}

// Coherente: todo el warp toma la misma rama (datos ya agrupados por tipo)
__global__ void good(float *x, int n, int evens) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    x[i] = i < evens ? expensive_a(x[i]) : expensive_b(x[i]);
}
```

## Streams y eventos

Un **stream** es una cola de operaciones que se ejecutan en orden; streams distintos pueden solaparse (copiar mientras se calcula). Los **eventos** marcan puntos para medir o coordinar.

```cuda
cudaStream_t s;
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
CHECK(cudaStreamDestroy(s));
```

## Memoria fijada, asíncrona y unificada

La memoria **fijada** (pinned) permite copias asíncronas por DMA. La **unificada** (managed) es visible desde CPU y GPU y migra sola: cómoda, no siempre la más rápida.

```cuda
float *host = nullptr;
CHECK(cudaMallocHost(&host, bytes));
CHECK(cudaMemcpyAsync(dA, host, bytes, cudaMemcpyHostToDevice, s));
kernel<<<grid, block, 0, s>>>(dA, n);
CHECK(cudaMemcpyAsync(host, dA, bytes, cudaMemcpyDeviceToHost, s));
CHECK(cudaStreamSynchronize(s));
CHECK(cudaFreeHost(host));

float *tmp = nullptr;
CHECK(cudaMallocAsync(&tmp, bytes, s));     // reserva ordenada en el stream
CHECK(cudaFreeAsync(tmp, s));

float *u = nullptr;
CHECK(cudaMallocManaged(&u, bytes));
kernel<<<grid, block>>>(u, n);
CHECK(cudaDeviceSynchronize());             // antes de leer u en la CPU
CHECK(cudaFree(u));
```

## CUDA Graphs y atomic_ref

Un **grafo** captura una secuencia de operaciones y la relanza con muy poco coste, útil con muchos kernels cortos repetidos. `cuda::atomic_ref` ofrece atómicas con orden de memoria explícito.

```cuda
cudaGraph_t graph;
cudaGraphExec_t exec;
CHECK(cudaStreamBeginCapture(s, cudaStreamCaptureModeGlobal));
kernel<<<grid, block, 0, s>>>(dA, n);
CHECK(cudaStreamEndCapture(s, &graph));
CHECK(cudaGraphInstantiate(&exec, graph, 0));
for (int it = 0; it < 1000; it++) CHECK(cudaGraphLaunch(exec, s));
CHECK(cudaStreamSynchronize(s));
CHECK(cudaGraphExecDestroy(exec));
CHECK(cudaGraphDestroy(graph));
```

```cuda
#include <cuda/atomic>

__global__ void count_even(const int *v, int n, int *result) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n && v[i] % 2 == 0) {
        cuda::atomic_ref<int, cuda::thread_scope_device> r(*result);
        r.fetch_add(1, cuda::memory_order_relaxed);
    }
}
```

## Varias GPU y clústeres

`cudaSetDevice` elige la GPU de las siguientes llamadas **de ese hilo de la CPU**. Reparte los datos, lanza en todas y después sincroniza: si sincronizas dentro del mismo bucle, trabajan de una en una.

| Conexión | Herramienta |
| --- | --- |
| GPU a GPU en el mismo nodo | `cudaMemcpyPeer`, por NVLink o PCIe |
| Colectivas entre GPU (`AllReduce`...) | NCCL |
| Entre nodos | MPI, un proceso por GPU |

Un MPI **compatible con CUDA** acepta punteros de la GPU en `MPI_Send` y las colectivas, y evita la copia por la CPU. Si el tuyo no lo es, copia antes a memoria del host. Sincroniza siempre el stream **antes** de enviar: MPI no sabe nada de los kernels pendientes.

```cuda
// Varias GPU desde un solo proceso
int count = 0;
CHECK(cudaGetDeviceCount(&count));
std::vector<float *> part(count);
size_t chunk = (n + count - 1) / count;
for (int d = 0; d < count; d++) {
    size_t lo = d * chunk, len = lo < n ? std::min(chunk, n - lo) : 0;
    CHECK(cudaSetDevice(d));
    CHECK(cudaMalloc(&part[d], chunk * sizeof(float)));
    CHECK(cudaMemcpyAsync(part[d], host + lo, len * sizeof(float), cudaMemcpyHostToDevice, 0));
    apply<<<(len + 255) / 256 + (len == 0), 256>>>(part[d], (int)len);
    CHECK(cudaGetLastError());
    CHECK(cudaMemcpyAsync(host + lo, part[d], len * sizeof(float), cudaMemcpyDeviceToHost, 0));
}
for (int d = 0; d < count; d++) {                // esperar cuando todas ya trabajan
    CHECK(cudaSetDevice(d));
    CHECK(cudaDeviceSynchronize());
    CHECK(cudaFree(part[d]));
}
```

```cuda
// Un proceso MPI por GPU, con MPI compatible con CUDA
#include <mpi.h>

int main(int argc, char **argv) {
    MPI_Init(&argc, &argv);
    int rank, local, gpus;
    MPI_Comm node;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_split_type(MPI_COMM_WORLD, MPI_COMM_TYPE_SHARED, rank, MPI_INFO_NULL, &node);
    MPI_Comm_rank(node, &local);                 // posición dentro del nodo
    CHECK(cudaGetDeviceCount(&gpus));
    CHECK(cudaSetDevice(local % gpus));

    const int n = 1 << 20;
    float *grad;
    CHECK(cudaMalloc(&grad, n * sizeof(float)));
    compute<<<(n + 255) / 256, 256>>>(grad, n, rank);
    CHECK(cudaDeviceSynchronize());              // el kernel debe haber acabado
    MPI_Allreduce(MPI_IN_PLACE, grad, n, MPI_FLOAT, MPI_SUM, MPI_COMM_WORLD);

    CHECK(cudaFree(grad));
    MPI_Finalize();
}
```

```bash
mpicxx -c red.cpp && nvcc -O3 -c kernels.cu
srun --ntasks-per-node=4 --gres=gpu:4 ./entrenar      # en un clúster con Slurm
CUDA_VISIBLE_DEVICES=0,2 ./app                        # elegir GPU sin tocar el código
nvidia-smi topo -m                                    # cómo están conectadas
```

## Depurar y perfilar

Los accesos fuera de rango no siempre fallan. Usa las herramientas antes de optimizar.

```bash
nvcc -G -g main.cu -o main_debug
compute-sanitizer ./main                  # accesos inválidos
compute-sanitizer --tool racecheck ./main # carreras en memoria compartida
cuda-gdb ./main_debug
nsys profile -o informe ./main            # línea de tiempo
ncu ./main                                # métricas por kernel
```


### Compilar un proyecto con CMake

```cmake
cmake_minimum_required(VERSION 3.25)
project(app LANGUAGES CXX CUDA)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CUDA_STANDARD 20)
set(CMAKE_CUDA_ARCHITECTURES native)      # la GPU de esta máquina; all-major para distribuir
add_executable(app main.cpp kernels.cu)
find_package(CUDAToolkit REQUIRED)
target_link_libraries(app PRIVATE CUDA::cublas)
```

### Errores habituales

| Síntoma | Causa probable |
| --- | --- |
| `illegal memory access` | Índice fuera de rango o puntero de la CPU dentro del kernel |
| `out of memory` | Falta `cudaFree`, u otro proceso ocupa la GPU (`nvidia-smi`) |
| Resultado correcto solo a veces | Carrera: falta `__syncthreads` o una atómica |
| El programa se cuelga | `__syncthreads` al que no llegan todos los hilos |
| El error aparece en otra llamada | Es asíncrono: prueba con `CUDA_LAUNCH_BLOCKING=1` |
| Más lento que la CPU | Pocos datos, o mandan las transferencias |
