## Cómo funciona C

C es un lenguaje **compilado**, de tipado estático y cercano a la máquina: tú gestionas la memoria. La compilación tiene cuatro fases: **preprocesado** (`#include`, `#define`), **compilación** a ensamblador, **ensamblado** a código objeto y **enlazado** de objetos y bibliotecas.

El **comportamiento indefinido** (salirse de un array, usar memoria liberada, desbordar un entero con signo) no garantiza ningún error: el programa puede parecer correcto y fallar después. Compila siempre con avisos.

```bash
gcc -std=c23 -Wall -Wextra -Wpedantic -g main.c -o main
gcc -std=c23 -O2 -c util.c              # solo objeto: util.o
gcc main.o util.o -o app -lm            # enlazar (libm)
gcc -E main.c                           # ver el preprocesado
```

## Estructura, tipos y entrada/salida

Todo programa empieza en `main`, que devuelve 0 si todo fue bien. Cada variable tiene un tipo y **hay que inicializarla**: una local sin valor contiene basura. Para tamaños exactos usa `<stdint.h>`; para tamaños e índices, `size_t` (sin signo).

```c
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    int32_t a = -5;
    uint64_t b = 1'000'000;            // separador de dígitos (C23)
    double d = 7 / 2;                  // 3.0: división entera
    double e = 7 / 2.0;                // 3.5
    bool ok = true;                    // palabra clave en C23
    char c = 'A';

    printf("%" PRId32 " %" PRIu64 " %.2f %.2f %d %c\n", a, b, d, e, ok, c);
    printf("int ocupa %zu bytes\n", sizeof(int));

    if (argc > 1) {
        char *end;
        long n = strtol(argv[1], &end, 10);   // mejor que atoi: detecta errores
        if (*end != '\0') { fputs("no es un número\n", stderr); return EXIT_FAILURE; }
        printf("%ld\n", n);
    }

    char line[128];
    int x;
    if (fgets(line, sizeof line, stdin) && sscanf(line, "%d", &x) == 1)
        printf("leído %d\n", x);
    return EXIT_SUCCESS;
}
```

## Operadores, conversiones y comportamiento indefinido

Antes de operar, los tipos más pequeños que `int` **promocionan** a `int`. Si se mezclan con signo y sin signo del mismo tamaño, gana el **sin signo**: `-1 < 1u` es falso. Los enteros sin signo dan la vuelta (aritmética módulo 2^n); los enteros con signo que desbordan son comportamiento indefinido.

| Código | Problema | Alternativa |
| --- | --- | --- |
| `i = i++` | Dos modificaciones sin orden | Sepáralo en dos sentencias |
| `INT_MAX + 1` | Desbordamiento con signo | `ckd_add` (C23) o un tipo mayor |
| `1 << 31` | Cambia el bit de signo | `1u << 31` |
| `x << 32` con `x` de 32 bits | Desplazar el ancho completo | Comprobar antes |
| `v[n]` en un array de `n` | Fuera de rango | Índices de 0 a `n - 1` |
| `if (a = b)` | Asigna en vez de comparar | `a == b`, y `-Wall` avisa |
| `a & 1 == 0` | `==` va antes que `&` | `(a & 1) == 0` |

El compilador **supone que nunca hay comportamiento indefinido** y optimiza en consecuencia: puede borrar una comprobación que solo tendría sentido si lo hubiera. `&&` y `||` sí garantizan el orden y se detienen en cuanto conocen el resultado.

```c
#include <limits.h>
#include <stdio.h>

int main(void) {
    printf("%d\n", -1 < 1u);                 // 0: -1 se convierte a un valor enorme
    unsigned u = 0;
    printf("%u\n", u - 1);                   // 4294967295: da la vuelta, es legal

    unsigned char c = 200;
    printf("%d\n", c + c);                   // 400: se opera como int

    size_t n = 3;
    for (size_t i = n; i-- > 0; )            // recorrer hacia atrás sin signo
        printf("%zu ", i);
    puts("");

    int a = INT_MAX, b = 1;
    if (a > INT_MAX - b) puts("desbordaría");  // comprobar ANTES de sumar
    int *p = nullptr;
    if (p != nullptr && *p > 0) puts("no llega a leer *p");
}
```

## Control de flujo y funciones

En C, 0 es falso y cualquier otro valor es verdadero. En `switch`, sin `break` la ejecución **sigue** en el caso siguiente. Los argumentos se pasan **por valor**: la función recibe una copia. Declara las funciones antes de usarlas (prototipo).

```c
#include <stdio.h>

static int gcd(int a, int b);                 // prototipo

int main(void) {
    for (int i = 0; i < 10; i++) {
        if (i == 2) continue;
        if (i == 5) break;
        printf("%d ", i);
    }
    int n = 3;
    while (n > 0) n--;
    do { n++; } while (n < 3);

    switch (n) {
    case 1:
        puts("uno");
        break;
    case 2:
    case 3:
        puts("dos o tres");
        break;
    default:
        puts("otro");
    }
    printf("%d\n", gcd(48, 18));
    return 0;
}

static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
}
```

## Punteros

Un puntero guarda una **dirección de memoria**. `&x` obtiene la dirección y `*p` accede a lo apuntado. Con punteros una función puede modificar variables del llamante. Sumar 1 a un puntero avanza un elemento entero, no un byte.

- `const int *p`: no se puede cambiar el dato. `int *const p`: no se puede cambiar el puntero.
- `nullptr` indica «no apunta a nada»; desreferenciarlo es un error.
- Nunca devuelvas la dirección de una variable local.

```c
#include <stdio.h>

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int sum(const int *v, size_t n) {
    int s = 0;
    for (const int *p = v; p < v + n; p++) s += *p;
    return s;
}

int main(void) {
    int x = 1, y = 2;
    swap(&x, &y);
    int v[] = {10, 20, 30};
    int *p = v;                      // el array decae a puntero
    printf("%d %d %d %d\n", x, y, *(p + 1), sum(v, 3));
    printf("%p\n", (void *)p);
}
```

## Arrays y cadenas

Un array es un bloque contiguo de tamaño fijo, **sin comprobación de límites**. Al pasarlo a una función se convierte en puntero, así que pasa también su tamaño. Una cadena es un array de `char` terminado en `'\0'`; hay que reservar sitio para ese byte.

```c
#include <stdio.h>
#include <string.h>

#define LEN(a) (sizeof(a) / sizeof((a)[0]))   // no sirve con punteros

int main(void) {
    int m[2][3] = {{1, 2, 3}, {4, 5, 6}};
    printf("%d %zu\n", m[1][2], LEN(m));

    char name[16];
    snprintf(name, sizeof name, "%s", "Ada");  // nunca desborda
    size_t used = strlen(name);
    snprintf(name + used, sizeof name - used, " %s", "Byron");

    if (strcmp(name, "Ada Byron") == 0) puts("igual");   // no uses ==
    if (strchr(name, 'B')) puts("tiene B");
    if (strstr(name, "yro")) puts("contiene yro");

    char csv[] = "a,b,c";                      // strtok modifica la cadena
    for (char *t = strtok(csv, ","); t; t = strtok(nullptr, ","))
        puts(t);
}
```

## Memoria dinámica

La **pila** (stack) guarda variables locales y se libera sola al salir de la función; es pequeña. El **montón** (heap) se pide con `malloc`/`calloc`/`realloc` y **hay que liberarlo** con `free`.

Errores típicos: fuga (no liberar), uso tras liberar, doble liberación y no comprobar si la reserva falló. Decide siempre quién es el **dueño** de cada bloque.

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int *data;
    size_t len, cap;
} Vec;

bool vec_push(Vec *v, int x) {
    if (v->len == v->cap) {
        size_t cap = v->cap ? v->cap * 2 : 8;
        int *tmp = realloc(v->data, cap * sizeof *tmp);
        if (!tmp) return false;          // v->data sigue siendo válido
        v->data = tmp;
        v->cap = cap;
    }
    v->data[v->len++] = x;
    return true;
}

void vec_free(Vec *v) {
    free(v->data);
    *v = (Vec){};
}

int main(void) {
    Vec v = {};
    for (int i = 0; i < 100; i++)
        if (!vec_push(&v, i)) { vec_free(&v); return 1; }
    printf("%zu\n", v.len);
    vec_free(&v);

    size_t rows = 3, cols = 4;
    int *m = calloc(rows * cols, sizeof *m);   // matriz contigua, a ceros
    if (!m) return 1;
    m[1 * cols + 2] = 7;
    free(m);
}
```


### Dónde vive cada cosa

| Zona | Contenido | Vida |
| --- | --- | --- |
| Código | Instrucciones, constantes de texto | Todo el programa, solo lectura |
| Datos y BSS | Globales y `static` (BSS: a cero) | Todo el programa |
| Montón | `malloc`, `calloc`, `realloc` | Hasta `free` |
| Pila | Locales, argumentos, retorno | Hasta salir del bloque |

Los campos de un `struct` se **alinean**: el compilador inserta relleno. Ordénalos de mayor a menor para ahorrar memoria. La CPU lee en **líneas de caché** (64 bytes, o 128 en Apple Silicon): recorrer una matriz por filas aprovecha cada línea; por columnas, casi la desperdicia.

```c
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>

struct Bad  { char a; double b; char c; };   // 24 bytes habitualmente
struct Good { double b; char a; char c; };   // 16 bytes

int main(void) {
    printf("%zu %zu %zu\n", sizeof(struct Bad), sizeof(struct Good), offsetof(struct Bad, b));

    // Memoria alineada a 64 bytes; el tamaño debe ser múltiplo de la alineación
    double *v = aligned_alloc(64, 1024 * sizeof *v);
    if (!v) return 1;

    enum { N = 1000 };
    double (*m)[N] = calloc(N, sizeof *m);   // matriz 2D contigua: m[i][j]
    if (!m) { free(v); return 1; }
    double s = 0;
    for (int i = 0; i < N; i++)              // filas fuera, columnas dentro
        for (int j = 0; j < N; j++) s += m[i][j];
    printf("%.0f\n", s);
    free(m);
    free(v);
}
```

## struct, enum, union y estructuras de datos

`struct` agrupa campos; `union` hace que compartan la misma memoria (solo uno es válido a la vez); `enum` da nombre a constantes. Con `p->campo` se accede a través de un puntero. Las listas, árboles y tablas hash se construyen con structs enlazados.

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct { double x, y; } Point;
enum Kind : unsigned char { INT, REAL };          // tipo fijo (C23)
typedef struct {
    enum Kind kind;
    union { int i; double d; } as;                // unión etiquetada
} Value;

typedef struct Node {
    int value;
    struct Node *next;
} Node;

Node *push(Node *head, int value) {
    Node *n = malloc(sizeof *n);
    if (!n) return head;
    *n = (Node){.value = value, .next = head};
    return n;
}

void list_free(Node *head) {
    while (head) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int main(void) {
    Point p = {.x = 1.0, .y = 2.0};
    Value v = {.kind = REAL, .as.d = 2.5};
    if (v.kind == REAL) printf("%.1f %.1f\n", v.as.d, p.x);

    Node *list = nullptr;
    for (int i = 0; i < 3; i++) list = push(list, i);
    for (Node *n = list; n; n = n->next) printf("%d ", n->value);
    list_free(list);
}
```

## Archivos y errores

C no tiene excepciones: las funciones devuelven un valor de error y muchas dejan la causa en `errno`. Comprueba cada retorno y libera los recursos en todos los caminos; `goto` a un único punto de limpieza es un patrón habitual y legítimo.

```c
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int copy_file(const char *src, const char *dst) {
    int result = -1;
    FILE *in = nullptr, *out = nullptr;

    in = fopen(src, "rb");
    if (!in) { fprintf(stderr, "%s: %s\n", src, strerror(errno)); goto done; }
    out = fopen(dst, "wb");
    if (!out) { perror(dst); goto done; }

    char buf[4096];
    size_t n;
    while ((n = fread(buf, 1, sizeof buf, in)) > 0)
        if (fwrite(buf, 1, n, out) != n) goto done;
    if (ferror(in)) goto done;
    result = 0;
done:
    if (in) fclose(in);
    if (out && fclose(out) != 0) result = -1;   // cerrar puede fallar
    return result;
}
```

## Preprocesador y proyectos con varios archivos

Las **cabeceras** (`.h`) declaran; los `.c` definen. La guarda evita incluir dos veces. `static` en una función o variable global la hace privada a su archivo; `extern` declara algo definido en otro. `make` recompila solo lo que cambió.

```c
// stack.h
#ifndef STACK_H
#define STACK_H
typedef struct Stack Stack;          // tipo opaco: oculta los campos
Stack *stack_new(void);
bool stack_push(Stack *s, int x);
void stack_free(Stack *s);
#endif

// macros: paréntesis siempre, y cuidado con la doble evaluación
#define SQUARE(x) ((x) * (x))
#define LOG(fmt, ...) \
    fprintf(stderr, "%s:%d " fmt "\n", __FILE__, __LINE__ __VA_OPT__(,) __VA_ARGS__)
#ifdef DEBUG
#  define TRACE(msg) LOG("%s", msg)
#else
#  define TRACE(msg) ((void)0)
#endif
```

```make
CC = gcc
CFLAGS = -std=c23 -Wall -Wextra -O2
app: main.o stack.o
	$(CC) $^ -o $@
%.o: %.c stack.h
	$(CC) $(CFLAGS) -c $<
clean:
	rm -f app *.o
```

## Punteros a función, bits y genéricos

Un puntero a función permite pasar comportamiento (**callbacks**), como el comparador de `qsort`. Las operaciones de bits (`& | ^ ~ << >>`) empaquetan banderas. `_Generic` elige una expresión según el tipo.

```c
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

static int cmp_int(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);              // x - y puede desbordar
}

typedef int (*BinOp)(int, int);
static int add(int a, int b) { return a + b; }
static int apply(BinOp f, int a, int b) { return f(a, b); }

static uint32_t set(uint32_t m, int i)    { return m |  (1u << i); }
static uint32_t clear(uint32_t m, int i)  { return m & ~(1u << i); }
static bool     test(uint32_t m, int i)   { return (m >> i) & 1u; }

#define TYPE_NAME(x) _Generic((x), int: "int", double: "double", default: "otro")

int main(void) {
    int v[] = {3, 1, 2};
    qsort(v, 3, sizeof v[0], cmp_int);
    int key = 2;
    int *found = bsearch(&key, v, 3, sizeof v[0], cmp_int);
    printf("%d %d %d %s\n", apply(add, 2, 3), *found,
           test(clear(set(0, 3), 0), 3), TYPE_NAME(1.0));
}
```

## C23, seguridad y depuración

C23 añade `nullptr`, `bool` como palabra clave, `constexpr`, `auto` con inferencia, `typeof`, atributos y aritmética comprobada. Usa los **sanitizadores** durante el desarrollo.

```c
#include <assert.h>
#include <stdckdint.h>
#include <stdio.h>

constexpr int SIZE = 64;
static_assert(SIZE % 8 == 0);

[[nodiscard]] static bool pairs(long long n, long long *out) {
    long long prod;
    if (ckd_mul(&prod, n, n - 1)) return false;   // desbordamiento
    *out = prod / 2;
    return true;
}

int main(void) {
    auto n = 100'000LL;
    long long r;
    assert(n > 0);
    if (pairs(n, &r)) printf("%lld\n", r);
}
```

```bash
gcc -std=c23 -g -fsanitize=address,undefined main.c && ./a.out
valgrind --leak-check=full ./a.out        # Linux
gdb ./a.out                               # break main, run, next, print x, bt
lldb ./a.out                              # macOS
gcc -O2 -pg main.c && ./a.out && gprof a.out gmon.out   # perfilado
```

## Paralelismo y distribución: la teoría

| Modelo | Memoria | Herramienta | Escala |
| --- | --- | --- | --- |
| SIMD | Registros vectoriales | Autovectorización, `omp simd`, intrínsecos | Un núcleo |
| Hilos | Compartida | pthreads, `<threads.h>`, OpenMP | Una máquina |
| Procesos | Separada | `fork`, tuberías, memoria compartida | Una máquina |
| Paso de mensajes | Distribuida | MPI, sockets | Miles de nodos |
| Acelerador | Propia de la GPU | CUDA, OpenMP `target` | Una o varias GPU |

Una **carrera de datos** (dos hilos acceden a la misma posición a la vez, al menos uno escribe y no hay sincronización) es comportamiento **indefinido**, no un simple valor erróneo. `volatile` **no** sincroniza hilos.

- **Interbloqueo**: toma los mutex siempre en el mismo orden global.
- **Falso compartido**: dos hilos escriben datos distintos de la misma línea de caché y se frenan. Sepáralos con `alignas(64)` (128 en Apple Silicon) o acumula en una variable local.
- **Aceleración** `T1 / Tp`; **eficiencia**, aceleración entre `p`. **Amdahl**: con una fracción secuencial `s`, el máximo es `1 / s`. **Gustafson**: si el problema crece con la máquina, la parte paralela pesa cada vez más.
- **Granularidad**: crear un hilo cuesta decenas de microsegundos. El trabajo de cada uno debe ser mucho mayor.

```c
// gcc -std=gnu23 -O2 -pthread reparto.c
#include <pthread.h>
#include <stdio.h>

enum { P = 4, N = 1000003 };
static int v[N];

typedef struct {
    alignas(128) long sum;                   // cada resultado en su línea de caché
    int lo, hi;
} Part;

static void *sum_part(void *arg) {
    Part *p = arg;
    long s = 0;                              // acumular en local, escribir una vez
    for (int i = p->lo; i < p->hi; i++) s += v[i];
    p->sum = s;
    return nullptr;
}

int main(void) {
    for (int i = 0; i < N; i++) v[i] = 1;
    pthread_t t[P];
    Part part[P];
    for (int k = 0; k < P; k++) {            // reparto por bloques, sin perder el resto
        part[k] = (Part){.lo = (int)((long)N * k / P), .hi = (int)((long)N * (k + 1) / P)};
        if (pthread_create(&t[k], nullptr, sum_part, &part[k]) != 0) return 1;
    }
    long total = 0;
    for (int k = 0; k < P; k++) {
        pthread_join(t[k], nullptr);
        total += part[k].sum;
    }
    printf("%ld\n", total);                  // 1000003
}
```

## Hilos POSIX: crear, mutex y condiciones

`pthread_create` lanza un hilo y `pthread_join` lo espera. Un **mutex** protege una sección crítica. Una **variable de condición** duerme un hilo hasta que otro avise; se espera siempre dentro de un `while`, porque puede despertar sin motivo.

```c
// gcc -std=gnu23 -pthread colas.c
#include <pthread.h>
#include <stdio.h>

#define CAP 8
typedef struct {
    int items[CAP];
    int head, tail, count;
    pthread_mutex_t lock;
    pthread_cond_t not_empty, not_full;
} Queue;

static Queue q = {.lock = PTHREAD_MUTEX_INITIALIZER,
                  .not_empty = PTHREAD_COND_INITIALIZER,
                  .not_full = PTHREAD_COND_INITIALIZER};

static void put(int x) {
    pthread_mutex_lock(&q.lock);
    while (q.count == CAP) pthread_cond_wait(&q.not_full, &q.lock);
    q.items[q.tail] = x;
    q.tail = (q.tail + 1) % CAP;
    q.count++;
    pthread_cond_signal(&q.not_empty);
    pthread_mutex_unlock(&q.lock);
}

static int get(void) {
    pthread_mutex_lock(&q.lock);
    while (q.count == 0) pthread_cond_wait(&q.not_empty, &q.lock);
    int x = q.items[q.head];
    q.head = (q.head + 1) % CAP;
    q.count--;
    pthread_cond_signal(&q.not_full);
    pthread_mutex_unlock(&q.lock);
    return x;
}

static void *consumer(void *arg) {
    long *sum = arg;
    for (int x; (x = get()) >= 0; ) *sum += x;
    return nullptr;
}

int main(void) {
    pthread_t t;
    long sum = 0;
    if (pthread_create(&t, nullptr, consumer, &sum) != 0) return 1;
    for (int i = 0; i < 100; i++) put(i);
    put(-1);                               // señal de fin
    pthread_join(t, nullptr);
    printf("%ld\n", sum);                  // 4950
}
```


### Reglas que evitan casi todos los fallos

- Nunca pases `&i` del bucle a `pthread_create`: todos los hilos verían la misma variable cambiando. Pasa un struct por hilo.
- Haz `pthread_join` o `pthread_detach` de **cada** hilo; si no, pierdes sus recursos.
- Las funciones `pthread_*` **devuelven** el código de error; no usan `errno`.
- Mantén corta la sección crítica: nada de E/S ni de esperas con el mutex tomado.
- `signal` despierta a un hilo; `broadcast`, a todos. Si esperan condiciones distintas en la misma variable, usa `broadcast`.
- Compila las pruebas con `-fsanitize=thread`: detecta carreras de verdad.

```c
// gcc -std=gnu23 -pthread orden.c        transferir sin interbloqueo
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>

typedef struct { pthread_mutex_t lock; long cents; } Account;
static Account acc[2] = {{PTHREAD_MUTEX_INITIALIZER, 1000}, {PTHREAD_MUTEX_INITIALIZER, 1000}};

static bool transfer(Account *from, Account *to, long n) {
    // Orden global por dirección: A->B y B->A toman los mutex en el mismo orden
    Account *first  = (uintptr_t)from < (uintptr_t)to ? from : to;
    Account *second = first == from ? to : from;
    pthread_mutex_lock(&first->lock);
    pthread_mutex_lock(&second->lock);
    bool ok = from->cents >= n;
    if (ok) { from->cents -= n; to->cents += n; }
    pthread_mutex_unlock(&second->lock);
    pthread_mutex_unlock(&first->lock);
    return ok;
}

static void *there(void *) { for (int i = 0; i < 10000; i++) transfer(&acc[0], &acc[1], 1); return nullptr; }
static void *back(void *)  { for (int i = 0; i < 10000; i++) transfer(&acc[1], &acc[0], 1); return nullptr; }

int main(void) {
    pthread_t a, b;
    if (pthread_create(&a, nullptr, there, nullptr) || pthread_create(&b, nullptr, back, nullptr)) return 1;
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    printf("%ld\n", acc[0].cents + acc[1].cents);    // siempre 2000
}
```

## Atómicos, semáforos, barreras y rwlock

Las operaciones **atómicas** (`<stdatomic.h>`) se completan sin que otro hilo vea un estado intermedio; sirven para contadores y banderas sin mutex. Un **rwlock** permite muchos lectores o un escritor. Una **barrera** hace que todos esperen al último.

```c
// gcc -std=gnu23 -pthread sync.c       (Linux: macOS no tiene pthread_barrier)
#include <pthread.h>
#include <semaphore.h>
#include <stdatomic.h>
#include <stdio.h>

static atomic_long hits;
static sem_t slots;
static pthread_barrier_t barrier;
static pthread_rwlock_t rw = PTHREAD_RWLOCK_INITIALIZER;
static int config = 1;

static void *worker(void *arg) {
    sem_wait(&slots);                      // como mucho 2 a la vez
    atomic_fetch_add(&hits, 1);
    sem_post(&slots);

    pthread_rwlock_rdlock(&rw);
    int c = config;
    pthread_rwlock_unlock(&rw);

    pthread_barrier_wait(&barrier);        // fase 1 terminada por todos
    return (void *)(long)c;
}

int main(void) {
    pthread_t t[4];
    sem_init(&slots, 0, 2);
    pthread_barrier_init(&barrier, nullptr, 4);
    for (int i = 0; i < 4; i++) pthread_create(&t[i], nullptr, worker, nullptr);
    for (int i = 0; i < 4; i++) pthread_join(t[i], nullptr);
    printf("%ld\n", atomic_load(&hits));
    pthread_barrier_destroy(&barrier);
    sem_destroy(&slots);
}
```

C11 tiene además una API portable en `<threads.h>` (`thrd_create`, `mtx_lock`, `cnd_wait`), disponible en glibc pero no en todas las plataformas.

## Modelo de memoria de C11 y C23

El compilador y la CPU **reordenan** lecturas y escrituras. Las operaciones atómicas, además de ser indivisibles, fijan qué ven los demás hilos mediante el **orden de memoria**:

| Orden | Garantía | Uso |
| --- | --- | --- |
| `memory_order_relaxed` | Solo atomicidad | Contadores y estadísticas |
| `memory_order_release` (al escribir) | Lo anterior es visible para quien lea con acquire | Publicar datos |
| `memory_order_acquire` (al leer) | Ve lo que publicó el release | Consumir datos |
| `memory_order_acq_rel` | Ambas, en leer-modificar-escribir | Locks, contadores de referencias |
| `memory_order_seq_cst` | Un orden global único; es el valor por defecto | Si dudas |

**Comparar e intercambiar** (CAS) es la base de los algoritmos sin bloqueos: escribe solo si el valor sigue siendo el esperado; si no, actualiza `expected` y se reintenta. La versión `weak` puede fallar sin motivo, así que va en bucle. Cuidado con el **problema ABA**: el valor cambió y volvió al original entre medias.

```c
// gcc -std=gnu23 -O2 -pthread memoria.c
#include <pthread.h>
#include <stdatomic.h>
#include <stdio.h>

static int payload;                          // dato normal, protegido por la bandera
static atomic_bool ready;
static atomic_int top;

static void *producer(void *) {
    payload = 42;
    atomic_store_explicit(&ready, true, memory_order_release);   // publica payload
    return nullptr;
}

static void update_max(int x) {
    int cur = atomic_load_explicit(&top, memory_order_relaxed);
    while (cur < x && !atomic_compare_exchange_weak(&top, &cur, x)) {}
}

static atomic_flag spin = ATOMIC_FLAG_INIT;
static long shared;

static void *worker(void *arg) {
    update_max(*(int *)arg);
    for (int i = 0; i < 1000; i++) {
        while (atomic_flag_test_and_set_explicit(&spin, memory_order_acquire)) {}
        shared++;                            // sección crítica muy corta
        atomic_flag_clear_explicit(&spin, memory_order_release);
    }
    return nullptr;
}

int main(void) {
    pthread_t p, w[4];
    if (pthread_create(&p, nullptr, producer, nullptr)) return 1;
    while (!atomic_load_explicit(&ready, memory_order_acquire)) {}
    printf("%d\n", payload);                 // 42, garantizado
    pthread_join(p, nullptr);

    int ids[4] = {3, 9, 1, 7};
    for (int i = 0; i < 4; i++) if (pthread_create(&w[i], nullptr, worker, &ids[i])) return 1;
    for (int i = 0; i < 4; i++) pthread_join(w[i], nullptr);
    printf("%d %ld\n", atomic_load(&top), shared);    // 9 4000
}
```

En la práctica, empieza con un mutex. Un spinlock solo compensa con secciones de pocos nanosegundos y menos hilos que núcleos.

## OpenMP: regiones paralelas y datos

OpenMP paraleliza con directivas `#pragma`: sin `-fopenmp` se ignoran y el programa sigue funcionando en serie. El modelo es **fork-join**: `parallel` crea un equipo de hilos, todos ejecutan el bloque y al final hay una **barrera implícita**.

- `for` reparte las iteraciones; `sections`, bloques distintos; `single` lo hace un hilo cualquiera y los demás esperan; `masked`, el hilo 0 y sin espera.
- `for`, `single` y `sections` acaban en barrera; `nowait` la quita.
- Variables: `shared` (por defecto las externas), `private` (sin inicializar), `firstprivate` (copia del valor inicial), `lastprivate` (se lleva el valor de la última iteración).
- Pon `default(none)`: obliga a declarar cada variable y destapa carreras.
- Declarar las variables **dentro** del bloque las hace privadas: es lo más seguro.

```c
// gcc -std=c23 -O2 -fopenmp omp.c        OMP_NUM_THREADS=4 ./a.out
// macOS: clang -Xpreprocessor -fopenmp -I$(brew --prefix libomp)/include
//              -L$(brew --prefix libomp)/lib -lomp omp.c
#include <omp.h>
#include <stdio.h>

int main(void) {
    enum { N = 1000 };
    static double a[N], b[N];
    int threads = 0;
    double start = omp_get_wtime();

    #pragma omp parallel default(none) shared(a, b, threads)
    {
        int id = omp_get_thread_num();       // privada: declarada dentro
        #pragma omp single
        threads = omp_get_num_threads();

        #pragma omp for
        for (int i = 0; i < N; i++) a[i] = i;
        // barrera implícita: a está completo antes de leerlo

        #pragma omp for nowait
        for (int i = 1; i < N; i++) b[i] = (a[i] + a[i - 1]) / 2;

        #pragma omp critical(print)          // sección crítica con nombre
        printf("hilo %d\n", id);
    }

    #pragma omp parallel sections
    {
        #pragma omp section
        a[0] = -1;
        #pragma omp section
        b[0] = -1;
    }
    printf("%d hilos, b[10] = %.1f, %.6f s\n", threads, b[10], omp_get_wtime() - start);
}
```

## OpenMP: schedule, reduction y sincronización

`schedule` decide cómo se reparten las iteraciones:

| Reparto | Cómo | Cuándo |
| --- | --- | --- |
| `static` | Bloques iguales, fijados de antemano | Coste uniforme; el más barato |
| `static, k` | Bloques de `k` por turnos | Coste que crece con el índice |
| `dynamic, k` | Cada hilo pide `k` al acabar | Coste muy variable |
| `guided, k` | Bloques decrecientes, mínimo `k` | Variable, con menos peticiones |
| `runtime` | Lo fija `OMP_SCHEDULE` | Experimentar sin recompilar |

`reduction(op:var)` da a cada hilo una copia iniciada al neutro y las combina al final: `+`, `*`, `-`, `min`, `max`, `&&`, `||`, operadores de bits, y también trozos de array (`h[:N]`). La suma en coma flotante no es asociativa: el resultado puede variar en los últimos decimales.

De más rápido a más lento: reducción, `atomic` (una sola operación de memoria), `critical` (cualquier bloque). `collapse(2)` une dos bucles perfectamente anidados para tener más iteraciones que repartir.

```c
// gcc -std=c23 -O2 -fopenmp reduccion.c -lm
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    enum { N = 200000, BINS = 10, M = 300 };
    long primes = 0;
    #pragma omp parallel for schedule(dynamic, 256) reduction(+:primes)
    for (int i = 2; i < N; i++) {
        bool is = true;
        for (int d = 2; (long)d * d <= i; d++)
            if (i % d == 0) { is = false; break; }
        primes += is;
    }

    long hist[BINS] = {};
    #pragma omp parallel for reduction(+:hist[:BINS])
    for (int i = 0; i < N; i++) hist[i % BINS]++;

    double (*c)[M] = malloc(M * sizeof *c), top = -1;
    if (!c) return 1;
    #pragma omp parallel for collapse(2) reduction(max:top)
    for (int i = 0; i < M; i++)
        for (int j = 0; j < M; j++) {
            c[i][j] = sin(i) * cos(j);
            if (c[i][j] > top) top = c[i][j];
        }

    long hits = 0;
    #pragma omp parallel for
    for (int i = 0; i < N; i++)
        if (i % 1000 == 0) {
            #pragma omp atomic
            hits++;
        }
    printf("%ld %ld %.3f %ld\n", primes, hist[3], top, hits);   // 17984 20000 1.000 200
    free(c);
}
```

## OpenMP: SIMD, tareas y rendimiento

**SIMD** aplica una instrucción a varios datos en un registro: 4 `float` con 128 bits, 8 con AVX2, 16 con AVX-512. El compilador vectoriza solo muchos bucles con `-O3`; `#pragma omp simd` le **promete** que es seguro. `declare simd` genera versiones vectoriales de una función. `restrict` indica que dos punteros no se solapan.

**`task`** crea trabajo que ejecutará cualquier hilo libre: ideal para recursión, listas y árboles. Se crean desde un `single` y se esperan con `taskwait` o `taskgroup`. Pon un **umbral** para no crear millones de tareas diminutas. `depend` ordena tareas según los datos que leen y escriben, y `taskloop` reparte un bucle en tareas.

```c
// gcc -std=c23 -O3 -march=native -fopenmp tareas.c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#pragma omp declare simd
static float poly(float x) { return x * x + 2 * x + 1; }

static float dot(const float *restrict a, const float *restrict b, int n) {
    float s = 0;
    #pragma omp parallel for simd reduction(+:s)     // hilos y SIMD a la vez
    for (int i = 0; i < n; i++) s += poly(a[i]) * b[i];
    return s;
}

static void merge_sort(int *v, int *tmp, int n) {
    if (n < 2) return;
    int m = n / 2;
    #pragma omp task if(n > 10000)                   // umbral
    merge_sort(v, tmp, m);
    merge_sort(v + m, tmp + m, n - m);
    #pragma omp taskwait
    for (int i = 0, j = m, k = 0; k < n; k++)
        tmp[k] = j >= n || (i < m && v[i] <= v[j]) ? v[i++] : v[j++];
    memcpy(v, tmp, n * sizeof *v);
}

int main(void) {
    enum { N = 1000000 };
    float *a = malloc(N * sizeof *a), *b = malloc(N * sizeof *b);
    int *v = malloc(N * sizeof *v), *tmp = malloc(N * sizeof *tmp);
    if (!a || !b || !v || !tmp) return 1;
    for (int i = 0; i < N; i++) { a[i] = 1; b[i] = 0.5f; v[i] = (int)((i * 7919L) % N); }
    printf("%.0f\n", dot(a, b, N));                  // 2000000

    #pragma omp parallel
    #pragma omp single
    merge_sort(v, tmp, N);
    for (int i = 1; i < N; i++) if (v[i - 1] > v[i]) return 1;
    puts("ordenado");

    int x = 0, y = 0;
    #pragma omp parallel
    #pragma omp single
    {
        #pragma omp task depend(out: x) shared(x)
        x = 20;
        #pragma omp task depend(in: x) depend(out: y) shared(x, y)
        y = x + 1;                                   // espera a la primera
        #pragma omp taskwait
        printf("%d\n", x + y);                       // 41
    }
    free(a); free(b); free(v); free(tmp);
}
```

```bash
export OMP_NUM_THREADS=8 OMP_SCHEDULE="dynamic,64"
export OMP_PROC_BIND=close OMP_PLACES=cores   # fijar hilos a núcleos
gcc -O3 -march=native -fopt-info-vec-missed main.c   # qué bucles no se vectorizan, y por qué
```

- **Región grande**: abre un `parallel` con varios `for` dentro, no un `parallel for` por bucle.
- **NUMA**: la memoria queda en el nodo del hilo que la toca **primero**. Inicializa en paralelo, con el mismo reparto con el que calcularás.
- No se puede salir con `break` de un `omp for`.
- Si añadir hilos no mejora, suele mandar el ancho de banda de la memoria, no la CPU.

## Procesos, tuberías y memoria compartida

`fork` duplica el proceso: devuelve 0 en el hijo y el PID del hijo en el padre. `exec` sustituye el programa. `waitpid` recoge el resultado y evita procesos zombi. Cierra los extremos de tubería que no uses, o la lectura nunca verá el fin.

```c
// gcc -std=gnu23 procesos.c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>

int main(void) {
    int fd[2];
    long *shared = mmap(nullptr, sizeof *shared, PROT_READ | PROT_WRITE,
                        MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    if (shared == MAP_FAILED || pipe(fd) != 0) return 1;

    pid_t pid = fork();
    if (pid < 0) return 1;
    if (pid == 0) {                       // hijo
        close(fd[0]);
        *shared = 42;
        const char *msg = "hola del hijo";
        write(fd[1], msg, strlen(msg) + 1);
        _exit(0);
    }
    close(fd[1]);                         // padre
    char buf[64] = {};
    read(fd[0], buf, sizeof buf - 1);
    int status;
    waitpid(pid, &status, 0);
    printf("%s, %ld, salida %d\n", buf, *shared, WEXITSTATUS(status));
    munmap(shared, sizeof *shared);
}
```

## Sockets TCP

Servidor: `socket`, `bind`, `listen`, `accept`. Cliente: `socket`, `connect`. TCP es un flujo: `send` y `recv` pueden transferir **menos** de lo pedido, así que hay que repetir en bucle. Para muchos clientes se usa un hilo por conexión o `poll`/`epoll`.

```c
// servidor de eco: gcc -std=gnu23 -pthread server.c
#include <arpa/inet.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/socket.h>
#include <unistd.h>

static void *serve(void *arg) {
    int c = (int)(long)arg;
    char buf[1024];
    ssize_t n;
    while ((n = recv(c, buf, sizeof buf, 0)) > 0)
        for (ssize_t off = 0, k; off < n; off += k)
            if ((k = send(c, buf + off, n - off, 0)) <= 0) goto done;
done:
    close(c);
    return nullptr;
}

int main(void) {
    int s = socket(AF_INET, SOCK_STREAM, 0), yes = 1;
    setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    struct sockaddr_in a = {.sin_family = AF_INET, .sin_port = htons(9000),
                            .sin_addr.s_addr = htonl(INADDR_LOOPBACK)};
    if (s < 0 || bind(s, (struct sockaddr *)&a, sizeof a) || listen(s, 64)) {
        perror("servidor");
        return 1;
    }
    for (;;) {
        int c = accept(s, nullptr, nullptr);
        if (c < 0) continue;
        pthread_t t;
        if (pthread_create(&t, nullptr, serve, (void *)(long)c) == 0) pthread_detach(t);
        else close(c);
    }
}
```

```c
// cliente
#include <netdb.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>

int main(void) {
    struct addrinfo hints = {.ai_socktype = SOCK_STREAM}, *res;
    if (getaddrinfo("127.0.0.1", "9000", &hints, &res)) return 1;
    int s = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
    if (s < 0 || connect(s, res->ai_addr, res->ai_addrlen)) { perror("connect"); return 1; }
    freeaddrinfo(res);
    send(s, "hola", 4, 0);
    char buf[64];
    ssize_t n = recv(s, buf, sizeof buf, 0);
    if (n > 0) printf("%.*s\n", (int)n, buf);
    close(s);
}
```

## MPI: procesos, Send y Recv

Con MPI se lanzan `p` procesos del mismo programa, en una o en miles de máquinas (**SPMD**). Cada uno tiene su número (**rank**) y **su propia memoria**: todo dato ajeno llega por mensaje.

- `MPI_Init` antes de nada y `MPI_Finalize` al final. Un **comunicador** es un grupo de procesos: `MPI_COMM_WORLD` son todos.
- Un mensaje lleva buffer, número de elementos, tipo, destino, **etiqueta** y comunicador. Los mensajes entre dos procesos con la misma etiqueta llegan en orden.
- `MPI_Recv` bloquea hasta recibir. `MPI_ANY_SOURCE` y `MPI_ANY_TAG` aceptan cualquiera; `MPI_Status` dice de quién era.
- `MPI_Send` **puede** bloquear hasta que el otro reciba. Suele copiar los mensajes pequeños y volver enseguida, así que un interbloqueo puede aparecer solo con datos grandes.
- Dos procesos que se envían a la vez: `MPI_Sendrecv` o las versiones no bloqueantes.

```bash
mpicc -std=c2x -O2 ping.c -o ping
mpiexec -n 4 ./ping
mpiexec -n 64 --hostfile nodos.txt ./ping     # varias máquinas (Open MPI)
```

```c
#include <mpi.h>
#include <stdio.h>

int main(int argc, char **argv) {
    MPI_Init(&argc, &argv);
    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    // Maestro y trabajadores: cada uno devuelve su resultado al 0
    if (rank == 0) {
        for (int i = 1; i < size; i++) {
            double r;
            MPI_Status st;
            MPI_Recv(&r, 1, MPI_DOUBLE, MPI_ANY_SOURCE, 1, MPI_COMM_WORLD, &st);
            printf("de %d: %.1f\n", st.MPI_SOURCE, r);
        }
    } else {
        double r = rank * 1.5;
        MPI_Send(&r, 1, MPI_DOUBLE, 0, 1, MPI_COMM_WORLD);
    }

    // Anillo: enviar al siguiente y recibir del anterior sin bloquearse
    int next = (rank + 1) % size, prev = (rank - 1 + size) % size, got;
    MPI_Sendrecv(&rank, 1, MPI_INT, next, 2, &got, 1, MPI_INT, prev, 2,
                 MPI_COMM_WORLD, MPI_STATUS_IGNORE);

    // No bloqueante: permite calcular mientras viajan los datos
    MPI_Request req[2];
    int got2;
    MPI_Irecv(&got2, 1, MPI_INT, prev, 3, MPI_COMM_WORLD, &req[0]);
    MPI_Isend(&rank, 1, MPI_INT, next, 3, MPI_COMM_WORLD, &req[1]);
    /* ... cálculo que no toque got2 ni modifique rank ... */
    MPI_Waitall(2, req, MPI_STATUSES_IGNORE);

    if (got != prev || got2 != prev) MPI_Abort(MPI_COMM_WORLD, 1);
    MPI_Finalize();
}
```

## MPI: operaciones colectivas

Participan **todos** los procesos del comunicador, en el mismo orden. Usan árboles por dentro (coste en torno a `log p`), así que son mucho mejores que un bucle de `MPI_Send`.

| Función | Qué hace |
| --- | --- |
| `MPI_Bcast` | El raíz envía lo mismo a todos |
| `MPI_Scatter` / `MPI_Scatterv` | Reparte trozos iguales / de tamaño distinto |
| `MPI_Gather` / `MPI_Gatherv` | Recoge los trozos en el raíz |
| `MPI_Allgather` | Recoge y deja el resultado en todos |
| `MPI_Reduce` / `MPI_Allreduce` | Combina con `MPI_SUM`, `MPI_MAX`... en el raíz / en todos |
| `MPI_Alltoall` | Cada uno envía un trozo a cada otro |
| `MPI_Barrier` | Espera a todos; solo suele hacer falta para medir |

**Error típico**: en `Scatter` y `Gather` los tamaños son **por proceso**, no el total. Y llamar a una colectiva solo desde el rank 0 deja el programa colgado.

```c
// mpicc -std=c2x -O2 colectivas.c -lm -o colectivas && mpiexec -n 4 ./colectivas
#include <math.h>
#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char **argv) {
    MPI_Init(&argc, &argv);
    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    int n = rank == 0 ? 1003 : 0;                    // no divisible entre p
    MPI_Bcast(&n, 1, MPI_INT, 0, MPI_COMM_WORLD);

    int *counts = malloc(size * sizeof *counts), *displs = malloc(size * sizeof *displs);
    for (int r = 0, off = 0; r < size; r++) {
        counts[r] = n / size + (r < n % size);       // reparte el resto
        displs[r] = off;
        off += counts[r];
    }
    int mine = counts[rank];
    double *part = malloc(mine * sizeof *part), *all = nullptr;
    if (rank == 0) {
        all = malloc(n * sizeof *all);
        for (int i = 0; i < n; i++) all[i] = i;
    }

    double t0 = MPI_Wtime();
    MPI_Scatterv(all, counts, displs, MPI_DOUBLE, part, mine, MPI_DOUBLE, 0, MPI_COMM_WORLD);

    double local[2] = {0, 0}, global[2];             // suma y suma de cuadrados
    for (int i = 0; i < mine; i++) {
        local[0] += part[i];
        local[1] += part[i] * part[i];
    }
    MPI_Allreduce(local, global, 2, MPI_DOUBLE, MPI_SUM, MPI_COMM_WORLD);
    double mean = global[0] / n, std = sqrt(global[1] / n - mean * mean);
    for (int i = 0; i < mine; i++) part[i] = (part[i] - mean) / std;

    MPI_Gatherv(part, mine, MPI_DOUBLE, all, counts, displs, MPI_DOUBLE, 0, MPI_COMM_WORLD);

    // Trozos iguales: Scatter y Gather simples
    int *ids = nullptr, id, *back = nullptr;
    if (rank == 0) {
        ids = malloc(size * sizeof *ids);
        back = malloc(size * sizeof *back);
        for (int r = 0; r < size; r++) ids[r] = r * 10;
    }
    MPI_Scatter(ids, 1, MPI_INT, &id, 1, MPI_INT, 0, MPI_COMM_WORLD);
    id += rank;
    MPI_Gather(&id, 1, MPI_INT, back, 1, MPI_INT, 0, MPI_COMM_WORLD);

    double took = MPI_Wtime() - t0, slowest;
    MPI_Reduce(&took, &slowest, 1, MPI_DOUBLE, MPI_MAX, 0, MPI_COMM_WORLD);
    if (rank == 0) {
        printf("media %.1f, z[0] = %.3f, z[n-1] = %.3f\n", mean, all[0], all[n - 1]);
        printf("último id %d, %.6f s\n", back[size - 1], slowest);
    }
    free(all); free(ids); free(back);
    free(part); free(counts); free(displs);
    MPI_Finalize();
}
```

## MPI: dominios, híbrido y rendimiento

En simulaciones se parte el dominio y cada proceso guarda una copia de los bordes vecinos, las **celdas fantasma** (halo), que se intercambian en cada paso. Conviene calcular el interior mientras viajan los halos.

Lo habitual en un clúster es **híbrido**: MPI entre nodos y OpenMP dentro de cada uno. Se inicializa con `MPI_Init_thread`; `MPI_THREAD_FUNNELED` significa que solo el hilo principal llama a MPI.

- Cada mensaje cuesta **latencia + tamaño / ancho de banda**: envía pocos y grandes.
- `MPI_PROC_NULL` como vecino convierte el envío en una operación vacía: evita casos especiales en los extremos.
- `MPI_Type_vector` describe datos no contiguos (una columna) sin copiarlos a mano.
- Escritura paralela en un mismo archivo: `MPI_File_write_at_all`.

```c
// mpicc -std=c2x -O2 -fopenmp calor.c -o calor && OMP_NUM_THREADS=2 mpiexec -n 4 ./calor
#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char **argv) {
    int provided, rank, size;
    MPI_Init_thread(&argc, &argv, MPI_THREAD_FUNNELED, &provided);
    if (provided < MPI_THREAD_FUNNELED) MPI_Abort(MPI_COMM_WORLD, 1);
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    enum { LOCAL = 1000, STEPS = 500 };
    double *u = calloc(LOCAL + 2, sizeof *u);        // u[0] y u[LOCAL+1]: fantasmas
    double *next = calloc(LOCAL + 2, sizeof *next);
    if (!u || !next) MPI_Abort(MPI_COMM_WORLD, 1);
    if (rank == 0) u[1] = 100;                       // foco de calor
    int left  = rank > 0 ? rank - 1 : MPI_PROC_NULL;
    int right = rank < size - 1 ? rank + 1 : MPI_PROC_NULL;

    for (int s = 0; s < STEPS; s++) {
        MPI_Request r[4];
        MPI_Irecv(&u[0],         1, MPI_DOUBLE, left,  0, MPI_COMM_WORLD, &r[0]);
        MPI_Irecv(&u[LOCAL + 1], 1, MPI_DOUBLE, right, 1, MPI_COMM_WORLD, &r[1]);
        MPI_Isend(&u[LOCAL],     1, MPI_DOUBLE, right, 0, MPI_COMM_WORLD, &r[2]);
        MPI_Isend(&u[1],         1, MPI_DOUBLE, left,  1, MPI_COMM_WORLD, &r[3]);

        #pragma omp parallel for                     // interior, mientras viajan los bordes
        for (int i = 2; i < LOCAL; i++) next[i] = u[i] + 0.25 * (u[i - 1] - 2 * u[i] + u[i + 1]);

        MPI_Waitall(4, r, MPI_STATUSES_IGNORE);
        next[1]     = u[1]     + 0.25 * (u[0] - 2 * u[1] + u[2]);
        next[LOCAL] = u[LOCAL] + 0.25 * (u[LOCAL - 1] - 2 * u[LOCAL] + u[LOCAL + 1]);
        double *tmp = u; u = next; next = tmp;
    }

    double local = 0, total;
    for (int i = 1; i <= LOCAL; i++) local += u[i];
    MPI_Reduce(&local, &total, 1, MPI_DOUBLE, MPI_SUM, 0, MPI_COMM_WORLD);
    if (rank == 0) printf("calor total %.4f\n", total);
    free(u); free(next);
    MPI_Finalize();
}
```
