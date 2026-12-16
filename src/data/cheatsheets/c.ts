import type { CheatSheet } from './types.ts'

export const C: CheatSheet = {
  id: 'c',
  name: 'C',
  version: 'C23',
  docs: 'https://en.cppreference.com/w/c',
  levels: {
    basico: [
      {
        title: 'Programa y compilación',
        code: String.raw`// gcc -std=c23 -Wall -Wextra -O2 main.c -o main
#include <stdio.h>

int main(void) {
    int n = 0;
    printf("Número: ");
    if (scanf("%d", &n) != 1) return 1;
    printf("Doble: %d\n", n * 2);
    return 0;
}`,
      },
      {
        title: 'Tipos y formatos',
        code: String.raw`#include <inttypes.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

int32_t a = -5;
uint64_t b = 1'000'000;        // separador de dígitos (C23)
size_t len = sizeof(a);
bool ok = true;                // bool es palabra clave en C23

void show(void) {
    printf("%" PRId32 " %" PRIu64 " %zu %d\n", a, b, len, ok);
}`,
      },
      {
        title: 'Funciones y punteros',
        code: String.raw`void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int x = 1, y = 2;
// swap(&x, &y);`,
      },
      {
        title: 'Arrays y cadenas',
        code: String.raw`#include <stdio.h>
#include <string.h>

int v[] = {1, 2, 3};
#define LEN(a) (sizeof(a) / sizeof((a)[0]))   // no sirve con punteros

void demo(void) {
    char name[16];
    snprintf(name, sizeof name, "%s", "Ada");  // no desborda
    if (strcmp(name, "Ada") == 0) puts("igual");
    printf("%zu %zu\n", LEN(v), strlen(name));
}`,
      },
      {
        title: 'struct y enum',
        code: String.raw`typedef struct {
    double x, y;
} Point;

enum Color : unsigned char { RED, GREEN, BLUE };  // tipo fijo (C23)

Point p = {.x = 1.0, .y = 2.0};
Point zero = {};                                  // vacío (C23)`,
      },
    ],
    intermedio: [
      {
        title: 'Memoria dinámica',
        code: String.raw`#include <stdlib.h>

int *grow(int *v, size_t n) {
    int *tmp = realloc(v, n * sizeof *tmp);
    if (!tmp) {
        free(v);       // realloc falló: v seguía siendo válido
        return nullptr;
    }
    return tmp;
}`,
        note: 'Cada malloc/calloc/realloc necesita su free. realloc(p, 0) es comportamiento indefinido en C23.',
      },
      {
        title: 'Matriz contigua',
        code: String.raw`#include <stdlib.h>

void demo(size_t rows, size_t cols) {
    int *m = calloc(rows, cols * sizeof *m);
    if (!m) return;
    for (size_t i = 0; i < rows; i++)
        for (size_t j = 0; j < cols; j++)
            m[i * cols + j] = (int)(i + j);
    free(m);
}`,
      },
      {
        title: 'Archivos y errores',
        code: String.raw`#include <errno.h>
#include <stdio.h>
#include <string.h>

int count_lines(const char *path) {
    FILE *f = fopen(path, "r");
    if (!f) {
        fprintf(stderr, "%s: %s\n", path, strerror(errno));
        return -1;
    }
    int n = 0, c;
    while ((c = fgetc(f)) != EOF)
        if (c == '\n') n++;
    fclose(f);
    return n;
}`,
      },
      {
        title: 'Punteros a función y qsort',
        code: String.raw`#include <stdlib.h>

static int cmp_int(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);   // x - y puede desbordar
}

void sort(int *v, size_t n) {
    qsort(v, n, sizeof *v, cmp_int);
}`,
      },
      {
        title: 'Operaciones de bits',
        code: String.raw`#include <stdint.h>

uint32_t set(uint32_t m, int i)    { return m |  (1u << i); }
uint32_t clear(uint32_t m, int i)  { return m & ~(1u << i); }
uint32_t toggle(uint32_t m, int i) { return m ^  (1u << i); }
bool     test(uint32_t m, int i)   { return (m >> i) & 1u; }`,
      },
    ],
    avanzado: [
      {
        title: 'Aritmética comprobada',
        code: String.raw`#include <stdckdint.h>
#include <stdio.h>

void pairs(long long n) {
    long long prod;
    if (ckd_mul(&prod, n, n - 1)) {
        puts("desbordamiento");
        return;
    }
    printf("%lld pares\n", prod / 2);
}`,
        note: '<stdckdint.h> es C23 (GCC 14+, Clang 18+).',
      },
      {
        title: 'constexpr, auto, typeof y atributos',
        code: String.raw`constexpr int SIZE = 64;
static_assert(SIZE % 8 == 0);

auto ratio = 0.5;            // double
typeof(ratio) other = 1.0;

[[nodiscard]] int open_device(void);
[[deprecated("usa open_device")]] int old_open(void);`,
      },
      {
        title: '_Generic y macros variádicas',
        code: String.raw`#include <stdio.h>

#define TYPE_NAME(x) _Generic((x), \
    int: "int",                    \
    double: "double",              \
    char *: "char*",               \
    default: "otro")

#define LOG(fmt, ...) \
    fprintf(stderr, "%s:%d " fmt "\n", __FILE__, __LINE__ __VA_OPT__(,) __VA_ARGS__)`,
      },
      {
        title: 'Hilos POSIX con mutex',
        code: String.raw`// gcc -std=c23 -pthread main.c
#include <pthread.h>
#include <stdio.h>

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static long total = 0;

static void *worker(void *arg) {
    for (int i = 0; i < 100000; i++) {
        pthread_mutex_lock(&lock);
        total++;
        pthread_mutex_unlock(&lock);
    }
    return nullptr;
}

int main(void) {
    pthread_t t[4];
    for (int i = 0; i < 4; i++)
        if (pthread_create(&t[i], nullptr, worker, nullptr) != 0) return 1;
    for (int i = 0; i < 4; i++) pthread_join(t[i], nullptr);
    printf("%ld\n", total);
}`,
      },
      {
        title: 'OpenMP y depuración',
        code: String.raw`// gcc -std=c23 -O2 -fopenmp sum.c
#include <stddef.h>

double sum(const double *v, size_t n) {
    double s = 0;
    #pragma omp parallel for reduction(+:s)
    for (size_t i = 0; i < n; i++)
        s += v[i];
    return s;
}

// Errores de memoria y comportamiento indefinido:
//   gcc -g -fsanitize=address,undefined main.c`,
      },
    ],
  },
}
