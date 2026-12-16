## Limpieza única con goto

Cada recurso empieza vacío y un solo bloque libera lo que se llegó a abrir. `free(NULL)` es correcto; `fclose(NULL)`, no.

```c
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

/* Devuelve 0 y cede *out (libéralo con free), o un código errno. */
int read_file(const char *path, char **out, size_t *len) {
    int rc = 0;
    char *buf = NULL;
    size_t used = 0, cap = 4096;
    FILE *f = fopen(path, "rb");
    if (!f) return errno;

    buf = malloc(cap);
    if (!buf) { rc = ENOMEM; goto done; }
    for (size_t n; (n = fread(buf + used, 1, cap - used - 1, f)) > 0;) {
        used += n;
        if (cap - used > 1) continue;
        if (cap > SIZE_MAX / 2) { rc = EOVERFLOW; goto done; }
        char *bigger = realloc(buf, cap *= 2);
        if (!bigger) { rc = ENOMEM; goto done; }
        buf = bigger;
    }
    if (ferror(f)) { rc = EIO; goto done; }

    buf[used] = '\0';
    *out = buf;
    *len = used;
    buf = NULL;                     /* ya no es nuestro */
done:
    free(buf);
    fclose(f);
    return rc;
}

int main(int argc, char **argv) {
    char *text;
    size_t len;
    int rc = read_file(argc > 1 ? argv[1] : __FILE__, &text, &len);
    if (rc) { errno = rc; perror("read_file"); return 1; }
    printf("%zu bytes\n", len);
    free(text);
}
```

## Arena: reservar mucho y liberar de una vez

Para datos que nacen y mueren juntos: una petición, un fotograma, un árbol sintáctico. Reservar es sumar a un puntero y no hay fugas individuales.

```c
#include <assert.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef struct { unsigned char *base; size_t cap, used; } Arena;

int arena_init(Arena *a, size_t cap) {
    a->base = malloc(cap);
    a->cap = a->base ? cap : 0;
    a->used = 0;
    return a->base ? 0 : -1;
}

/* NULL si no cabe. `align` debe ser potencia de 2. */
void *arena_alloc(Arena *a, size_t count, size_t size, size_t align) {
    uintptr_t at = (uintptr_t)a->base + a->used;
    size_t pad = (size_t)(-at & (align - 1));
    if (size && count > SIZE_MAX / size) return NULL;
    size_t bytes = count * size, left = a->cap - a->used;
    if (pad > left || bytes > left - pad) return NULL;
    void *p = a->base + a->used + pad;
    a->used += pad + bytes;
    return memset(p, 0, bytes);
}
#define NEW(arena, T, n) ((T *)arena_alloc((arena), (n), sizeof(T), alignof(T)))

void arena_reset(Arena *a) { a->used = 0; }
void arena_free(Arena *a) { free(a->base); *a = (Arena){0}; }

int main(void) {
    Arena a;
    assert(arena_init(&a, 1024) == 0);
    assert(NEW(&a, char, 3));
    double *d = NEW(&a, double, 10);
    assert(d && (uintptr_t)d % alignof(double) == 0 && d[9] == 0.0);
    assert(!NEW(&a, double, 1000) && !NEW(&a, double, SIZE_MAX / 2));
    arena_reset(&a);
    arena_free(&a);
}
```

## Cola limitada entre hilos

Una cola circular con un mutex y dos condiciones. `close` despierta a todos: los consumidores acaban lo pendiente y salen.

```c
#include <assert.h>
#include <pthread.h>
#include <stdbool.h>
#include <stdio.h>

enum { CAP = 64 };
typedef struct {
    void *items[CAP];
    size_t head, len;
    bool closed;
    pthread_mutex_t lock;
    pthread_cond_t not_empty, not_full;
} Queue;
#define QUEUE_INIT \
    { .lock = PTHREAD_MUTEX_INITIALIZER, .not_empty = PTHREAD_COND_INITIALIZER, .not_full = PTHREAD_COND_INITIALIZER }

bool queue_push(Queue *q, void *item) {
    pthread_mutex_lock(&q->lock);
    while (q->len == CAP && !q->closed) pthread_cond_wait(&q->not_full, &q->lock);
    bool ok = !q->closed;
    if (ok) {
        q->items[(q->head + q->len++) % CAP] = item;
        pthread_cond_signal(&q->not_empty);
    }
    pthread_mutex_unlock(&q->lock);
    return ok;
}

bool queue_pop(Queue *q, void **item) {            /* false: cerrada y vacía */
    pthread_mutex_lock(&q->lock);
    while (q->len == 0 && !q->closed) pthread_cond_wait(&q->not_empty, &q->lock);
    bool ok = q->len > 0;
    if (ok) {
        *item = q->items[q->head];
        q->head = (q->head + 1) % CAP;
        q->len--;
        pthread_cond_signal(&q->not_full);
    }
    pthread_mutex_unlock(&q->lock);
    return ok;
}

void queue_close(Queue *q) {
    pthread_mutex_lock(&q->lock);
    q->closed = true;
    pthread_cond_broadcast(&q->not_empty);
    pthread_cond_broadcast(&q->not_full);
    pthread_mutex_unlock(&q->lock);
}

static Queue queue = QUEUE_INIT;
static void *worker(void *sum) {
    for (void *item; queue_pop(&queue, &item);) *(long *)sum += *(int *)item;
    return NULL;
}

int main(void) {
    enum { THREADS = 4, N = 10000 };
    static int data[N];
    pthread_t threads[THREADS];
    long sums[THREADS] = {0}, total = 0;
    for (int i = 0; i < THREADS; i++) pthread_create(&threads[i], NULL, worker, &sums[i]);
    for (int i = 0; i < N; i++) { data[i] = i; queue_push(&queue, &data[i]); }
    queue_close(&queue);
    for (int i = 0; i < THREADS; i++) { pthread_join(threads[i], NULL); total += sums[i]; }
    assert(total == (long)N * (N - 1) / 2);
    printf("%ld\n", total);
}
```

## Servidor TCP con epoll

Un hilo atiende miles de conexiones (solo Linux). Sockets no bloqueantes, y en cada aviso se lee hasta `EAGAIN`.

```c
#define _GNU_SOURCE
#include <errno.h>
#include <netinet/in.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/epoll.h>
#include <sys/socket.h>
#include <unistd.h>

static int die(const char *what) { perror(what); exit(1); }

/* Eco. Cierra si el cliente no lee: guardar lo pendiente exige un buffer por conexión y EPOLLOUT. */
static void serve(int fd) {
    char buf[4096];
    for (;;) {
        ssize_t n = read(fd, buf, sizeof buf);
        if (n < 0 && errno == EINTR) continue;
        if (n < 0 && errno == EAGAIN) return;        /* nada más por ahora */
        if (n <= 0 || send(fd, buf, (size_t)n, MSG_NOSIGNAL) != n) { close(fd); return; }
    }
}

int main(void) {
    int listener = socket(AF_INET, SOCK_STREAM | SOCK_NONBLOCK | SOCK_CLOEXEC, 0), on = 1;
    if (listener < 0) die("socket");
    setsockopt(listener, SOL_SOCKET, SO_REUSEADDR, &on, sizeof on);
    struct sockaddr_in addr = { .sin_family = AF_INET, .sin_port = htons(7000), .sin_addr.s_addr = htonl(INADDR_ANY) };
    if (bind(listener, (struct sockaddr *)&addr, sizeof addr) || listen(listener, SOMAXCONN)) die("listen");

    int ep = epoll_create1(EPOLL_CLOEXEC);
    if (ep < 0) die("epoll");
    struct epoll_event ev = { .events = EPOLLIN, .data.fd = listener }, events[256];
    if (epoll_ctl(ep, EPOLL_CTL_ADD, listener, &ev)) die("epoll_ctl");

    for (;;) {
        int n = epoll_wait(ep, events, 256, -1);
        if (n < 0 && errno != EINTR) die("epoll_wait");
        for (int i = 0; i < n; i++) {
            if (events[i].data.fd != listener) { serve(events[i].data.fd); continue; }
            for (int c; (c = accept4(listener, NULL, NULL, SOCK_NONBLOCK | SOCK_CLOEXEC)) >= 0;) {
                ev = (struct epoll_event){ .events = EPOLLIN | EPOLLRDHUP, .data.fd = c };
                if (epoll_ctl(ep, EPOLL_CTL_ADD, c, &ev)) close(c);
            }
        }
    }
}
```

## Medir tiempos en C

`CLOCK_MONOTONIC` no salta si cambia la hora. Descarta la primera vuelta y usa la mediana.

```c
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

static double now_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e3 + (double)t.tv_nsec / 1e6;
}
static int by_value(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    enum { RUNS = 21, N = 1000000 };
    double times[RUNS];
    volatile double sink = 0;                /* impide que el compilador borre el cálculo */
    for (int r = -1; r < RUNS; r++) {
        double start = now_ms(), sum = 0;
        for (int i = 1; i <= N; i++) sum += 1.0 / i;
        sink = sum;
        if (r >= 0) times[r] = now_ms() - start;
    }
    qsort(times, RUNS, sizeof *times, by_value);
    printf("mediana %.3f ms, mínimo %.3f ms (%g)\n", times[RUNS / 2], times[0], sink);
}
```

## Enlace de C a NumPy con Cython

El `.pyx` solo valida, suelta el GIL y traduce errores. `const double[::1]` exige memoria contigua y acepta arrays de solo lectura.

```cython
# cython: language_level=3, boundscheck=False, wraparound=False
import numpy as np

cdef extern from "kernels.h" nogil:
    int axpy(double a, const double *x, const double *y, double *out, size_t n)


def py_axpy(double a, const double[::1] x, const double[::1] y):
    if x.shape[0] != y.shape[0]:
        raise ValueError("tamaños distintos")
    result = np.empty(x.shape[0])
    cdef double[::1] out = result
    cdef size_t n = x.shape[0]
    cdef int rc = 0
    if n:                                    # &x[0] no es válido si está vacío
        with nogil:
            rc = axpy(a, &x[0], &y[0], &out[0], n)
    if rc:
        raise RuntimeError(f"axpy: error {rc}")
    return result
```

```c
/* kernels.h */
#ifndef KERNELS_H
#define KERNELS_H
#include <stddef.h>
int axpy(double a, const double *x, const double *y, double *out, size_t n);
#endif
```

## CUDA: memoria con RAII y errores comprobados

`Buffer` libera la memoria en todos los caminos. La macro convierte cualquier fallo en excepción, con el archivo y la línea.

```cuda
#include <cuda_runtime.h>
#include <cstdio>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

#define CHECK(call)                                                                      \
    do {                                                                                 \
        cudaError_t e_ = (call);                                                         \
        if (e_ != cudaSuccess)                                                           \
            throw std::runtime_error(std::string(__FILE__) + ":" +                       \
                                     std::to_string(__LINE__) + " " + cudaGetErrorString(e_)); \
    } while (0)

template <typename T>
class Buffer {
public:
    explicit Buffer(size_t n) : size_(n) { CHECK(cudaMalloc(&data_, n * sizeof(T))); }
    explicit Buffer(const std::vector<T> &v) : Buffer(v.size()) {
        CHECK(cudaMemcpy(data_, v.data(), bytes(), cudaMemcpyHostToDevice));
    }
    ~Buffer() { cudaFree(data_); }                       // un destructor no debe lanzar
    Buffer(Buffer &&o) noexcept : data_(std::exchange(o.data_, nullptr)), size_(o.size_) {}
    Buffer(const Buffer &) = delete;
    Buffer &operator=(const Buffer &) = delete;

    std::vector<T> host() const {
        std::vector<T> v(size_);
        CHECK(cudaMemcpy(v.data(), data_, bytes(), cudaMemcpyDeviceToHost));
        return v;
    }
    T *get() const { return data_; }
    size_t bytes() const { return size_ * sizeof(T); }

private:
    T *data_ = nullptr;
    size_t size_;
};

__global__ void square(const float *in, float *out, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) out[i] = in[i] * in[i];
}

int main() try {
    std::vector<float> x(1000, 3.0f);
    Buffer<float> in(x), out(x.size());
    int n = static_cast<int>(x.size());
    square<<<(n + 255) / 256, 256>>>(in.get(), out.get(), n);
    CHECK(cudaGetLastError());                           // error al lanzar
    std::printf("%g\n", out.host()[999]);                // 9; la copia espera al kernel
} catch (const std::exception &e) {
    std::fprintf(stderr, "%s\n", e.what());
    return 1;
}
```

## CUDA: datos más grandes que la GPU

Dos buffers alternos: mientras uno se calcula, el otro se copia. La memoria del host debe estar **fijada** para que la copia sea asíncrona.

```cuda
#include <cuda_runtime.h>
#include <algorithm>
#include <cstddef>

#define CHECK(call) do { if ((call) != cudaSuccess) return false; } while (0)

__global__ void scale(float *x, size_t n, float k) {
    size_t i = static_cast<size_t>(blockIdx.x) * blockDim.x + threadIdx.x;
    if (i < n) x[i] *= k;
}

/* `host` reservada con cudaMallocHost. Escribe el resultado encima. */
bool scale_in_chunks(float *host, size_t total, size_t chunk, float k) {
    cudaStream_t stream[2];
    float *device[2];
    for (int i = 0; i < 2; i++) {                        // en producción, con RAII
        CHECK(cudaStreamCreate(&stream[i]));
        CHECK(cudaMalloc(&device[i], chunk * sizeof(float)));
    }
    int slot = 0;
    for (size_t at = 0; at < total; at += chunk, slot ^= 1) {
        size_t n = std::min(chunk, total - at);
        // Cada stream va en orden: copiar, calcular, devolver. Los dos se solapan.
        CHECK(cudaMemcpyAsync(device[slot], host + at, n * sizeof(float), cudaMemcpyHostToDevice, stream[slot]));
        scale<<<static_cast<unsigned>((n + 255) / 256), 256, 0, stream[slot]>>>(device[slot], n, k);
        CHECK(cudaGetLastError());
        CHECK(cudaMemcpyAsync(host + at, device[slot], n * sizeof(float), cudaMemcpyDeviceToHost, stream[slot]));
    }
    for (int i = 0; i < 2; i++) {
        CHECK(cudaStreamSynchronize(stream[i]));
        CHECK(cudaFree(device[i]));
        CHECK(cudaStreamDestroy(stream[i]));
    }
    return true;
}
```
