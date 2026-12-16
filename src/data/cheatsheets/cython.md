## Qué es Cython y cuándo usarlo

Cython es un lenguaje parecido a Python que se **compila a C** (o C++) y produce un módulo de extensión importable. Sirve para dos cosas: **acelerar** bucles numéricos y **envolver** bibliotecas C.

La ganancia viene de declarar **tipos C**: sin ellos, el código compilado sigue usando objetos de Python y apenas mejora. Antes, perfila: optimiza solo lo que pesa.

```bash
pip install cython setuptools
cythonize -i -a hello.pyx      # compila en el sitio y genera hello.html
python -c "import hello; print(hello.greet('Ada'))"
```

En el HTML de `-a`, las líneas amarillas usan la API de Python: cuanto más amarillo, más lento.


**Qué ocurre por debajo.** Cada operación con un objeto de Python se convierte en una llamada a la **API de C de Python** que comprueba el tipo y ajusta contadores de referencias. Con tipos C, `a + b` es una sola instrucción de máquina.

| Alternativa | Cuándo conviene más |
| --- | --- |
| NumPy | La operación ya existe vectorizada |
| Numba | Bucles numéricos sueltos, sin paso de compilación |
| Cython | Bucles con lógica compleja, envolver C o C++, distribuir un paquete compilado |
| C con `ctypes` o `cffi` | Ya tienes la biblioteca y solo la llamas |

```python
import timeit

def py_total(n):
    s = 0
    for i in range(n):
        s += i
    return s

print(timeit.timeit(lambda: py_total(1_000_000), number=10))
# import fast; print(timeit.timeit(lambda: fast.total(1_000_000), number=10))
```

## Archivos y compilación

- `.pyx`: código Cython. `.pxd`: declaraciones compartidas (como una cabecera). `.py`: admite el modo Python puro.
- Se necesita un compilador C.

```cython
# hello.pyx
def greet(str name):
    return f"Hola, {name}"
```

```python
# setup.py  ->  python setup.py build_ext --inplace
from setuptools import Extension, setup
from Cython.Build import cythonize
import numpy

ext = [Extension("fast", ["fast.pyx"], include_dirs=[numpy.get_include()])]
setup(ext_modules=cythonize(ext, annotate=True,
                            compiler_directives={"language_level": "3"}))
```

```python
# alternativa para pruebas rápidas
import pyximport
pyximport.install()
import hello
```

## Tipos C

`cdef` declara variables C: `int`, `long long`, `double`, `Py_ssize_t` (índices), `bint` (booleano), punteros, structs. Los enteros C **desbordan** sin avisar, al contrario que los `int` de Python.

```cython
def total(int n):
    cdef long long s = 0
    cdef int i
    for i in range(n):          # se traduce a un bucle C
        s += i
    return s

cdef struct Point:
    double x
    double y

def demo():
    cdef Point p = Point(1.0, 2.0)
    cdef double *px = &p.x
    cdef bint ok = px[0] > 0    # no existe *px: se usa px[0]
    cdef int[10] v
    v[0] = 3
    return ok, p, v[0]
```


| Tipo C | Python | Cuidado |
| --- | --- | --- |
| `int`, `long long` | `int` | Desbordan; al convertir desde Python sí se comprueba |
| `Py_ssize_t` | `int` | El adecuado para índices y tamaños |
| `double`, `float` | `float` | `float` de C tiene 32 bits |
| `bint` | `bool` | Es un `int` de C |
| `char *` | `bytes` | Apunta **dentro** del objeto: no lo dejes morir |
| `object`, `list`, `str` | Igual | Tipos de Python: admiten `None` |

**División**: con operandos C, Cython conserva la semántica de Python (redondea hacia abajo y comprueba el cero) salvo que actives `cdivision`.

```cython
cimport cython

def py_style(int a, int b):
    return a // b, a % b              # -7, 2  ->  (-4, 1), como en Python

@cython.cdivision(True)
def c_style(int a, int b):
    return a // b, a % b              # -7, 2  ->  (-3, -1), como en C; b = 0 es un fallo grave
```

## def, cdef y cpdef

- `def`: visible desde Python; convierte los argumentos en cada llamada.
- `cdef`: solo desde Cython; llamada C, la más rápida.
- `cpdef`: ambas cosas.

Las excepciones en funciones `cdef` se propagan. Con `except? -1` indicas qué valor puede señalar error; `noexcept` declara que nunca propaga.

```cython
cdef int square(int x):
    return x * x

cpdef int cube(int x):
    return x * x * x

def run(int x):
    return square(x) + cube(x)

cdef int parse(object s) except? -1:
    return int(s)

cdef void log_it(int x) noexcept:
    print(x)
```

## Modo Python puro

Permite escribir `.py` normal con anotaciones `cython.*`: se ejecuta sin compilar (más fácil de depurar) y se acelera al compilarlo.

```python
import cython

def total(n: cython.int) -> cython.longlong:
    s: cython.longlong = 0
    i: cython.int
    for i in range(n):
        s += i
    return s

@cython.cfunc
def square(x: cython.double) -> cython.double:
    return x * x

print(cython.compiled)     # True si se está ejecutando compilado
```

## Memoryviews y NumPy

Una **memoryview tipada** accede a un buffer (array de NumPy, `array.array`, memoria C) sin pasar por Python. `[::1]` exige memoria contigua y permite más optimización. Desactivar `boundscheck` acelera, pero un índice erróneo puede tumbar el proceso.

```cython
# cython: boundscheck=False, wraparound=False
import numpy as np

def dot(const double[::1] a, const double[::1] b):
    if a.shape[0] != b.shape[0]:
        raise ValueError("tamaños distintos")
    cdef Py_ssize_t i
    cdef double s = 0
    for i in range(a.shape[0]):
        s += a[i] * b[i]
    return s

def row_sums(const double[:, ::1] m):      # matriz contigua por filas
    out = np.zeros(m.shape[0])
    cdef double[::1] o = out
    cdef Py_ssize_t i, j
    for i in range(m.shape[0]):
        for j in range(m.shape[1]):
            o[i] += m[i, j]
    return out
```

```python
import numpy as np, fast
a = np.ascontiguousarray([1, 2, 3], dtype=np.float64)   # tipo exacto
print(fast.dot(a, a))
```


| Declaración | Acepta |
| --- | --- |
| `double[:]` | Cualquier vector, también con saltos (`a[::2]`) |
| `double[::1]` | Solo contiguo: el compilador puede vectorizar |
| `double[:, ::1]` | Matriz contigua por filas (orden C) |
| `double[::1, :]` | Matriz contigua por columnas (orden Fortran) |
| `const double[:]` | También arrays de solo lectura |

- Crear una porción (`m[i]`) dentro de un bucle interno tiene un coste: indexa con `m[i, j]`.
- Una función `cdef` con memoryviews se puede llamar sin el GIL; con arrays de NumPy, no.
- Si pasas `int64` donde se espera `double`, da `ValueError`: los tipos deben coincidir.

```cython
# cython: boundscheck=False, wraparound=False
import numpy as np

def matmul(const double[:, ::1] a, const double[:, ::1] b):
    if a.shape[1] != b.shape[0]:
        raise ValueError("dimensiones incompatibles")
    out = np.zeros((a.shape[0], b.shape[1]))
    cdef double[:, ::1] c = out
    cdef Py_ssize_t i, j, k
    cdef double x
    for i in range(a.shape[0]):
        for k in range(a.shape[1]):           # orden i-k-j: recorre filas contiguas
            x = a[i, k]
            for j in range(b.shape[1]):
                c[i, j] += x * b[k, j]
    return out
```

## Usar bibliotecas C

`cimport` trae declaraciones C. `libc` y `libcpp` ya vienen declaradas; para otras, `cdef extern from`. Hay que enlazar la biblioteca en `Extension(libraries=[...])`.

```cython
from libc.math cimport sqrt
from libc.stdio cimport printf

cdef extern from "stdlib.h":
    int abs(int x)

cdef extern from "mylib.h":
    ctypedef struct Handle:
        pass
    Handle *open_handle(const char *name)
    void close_handle(Handle *h)

def norm(double x, double y):
    return sqrt(x * x + y * y)

def open_it(str name):
    cdef bytes raw = name.encode()         # mantener viva la referencia
    cdef Handle *h = open_handle(raw)
    if h is NULL:
        raise OSError("no se pudo abrir")
    close_handle(h)
```

## Memoria manual

`malloc` no lo libera Python: usa `try/finally`, o ata la memoria a la vida de un objeto con `__dealloc__`. `PyMem_Malloc` usa el asignador de Python.

```cython
from libc.stdlib cimport malloc, free

def use_buffer(Py_ssize_t n):
    cdef int *buf = <int *> malloc(n * sizeof(int))
    if buf == NULL:
        raise MemoryError()
    cdef Py_ssize_t i
    try:
        for i in range(n):
            buf[i] = i
        return buf[n - 1] if n else 0
    finally:
        free(buf)
```

## Clases de extensión

Una `cdef class` guarda sus atributos en un struct C: más rápida y compacta. Los atributos son privados salvo `public` o `readonly`. `__cinit__` se ejecuta siempre una vez; úsalo para reservar.

```cython
from libc.stdlib cimport calloc, free

cdef class Buffer:
    cdef double *data
    cdef readonly Py_ssize_t size

    def __cinit__(self, Py_ssize_t size):
        self.data = <double *> calloc(size, sizeof(double))
        if self.data == NULL:
            raise MemoryError()
        self.size = size

    def __dealloc__(self):
        free(self.data)

    def __len__(self):
        return self.size

    def __getitem__(self, Py_ssize_t i):
        if not 0 <= i < self.size:
            raise IndexError(i)
        return self.data[i]

    @property
    def total(self):
        cdef Py_ssize_t i
        cdef double s = 0
        for i in range(self.size):
            s += self.data[i]
        return s
```

## Envolver C++

Con `language = c++` Cython genera C++ y puede usar clases, plantillas y la biblioteca estándar (`libcpp`). `except +` traduce las excepciones de C++ a Python; sin él, una excepción **tumba el proceso**. Lo creado con `new` se libera con `del`.

```cython
# distutils: language = c++
from libcpp.string cimport string
from libcpp.unordered_map cimport unordered_map
from libcpp.vector cimport vector

cdef extern from *:
    """
    #include <stdexcept>
    class Stack {
        std::vector<int> v;
    public:
        void push(int x) { v.push_back(x); }
        int pop() {
            if (v.empty()) throw std::out_of_range("pila vacía");
            int x = v.back(); v.pop_back(); return x;
        }
    };
    """
    cdef cppclass Stack:
        Stack() except +
        void push(int)
        int pop() except +

cdef class PyStack:
    cdef Stack *s

    def __cinit__(self):
        self.s = new Stack()

    def __dealloc__(self):
        del self.s

    def push(self, int x):
        self.s.push(x)

    def pop(self):
        return self.s.pop()               # std::out_of_range llega como IndexError

def count_words(list words):
    cdef unordered_map[string, int] seen
    cdef str w
    for w in words:
        seen[w.encode()] += 1
    return {k.decode(): n for k, n in dict(seen).items()}
```

## Tipos fusionados y archivos .pxd

Un **tipo fusionado** genera una versión especializada para cada tipo (como plantillas). Un `.pxd` declara lo que otros módulos pueden hacer `cimport`.

```cython
ctypedef fused number:
    int
    long long
    double

def maximum(number[::1] a):
    if a.shape[0] == 0:
        raise ValueError("vacío")
    cdef number best = a[0]
    cdef Py_ssize_t i
    for i in range(1, a.shape[0]):
        if a[i] > best:
            best = a[i]
    return best
```

```cython
# geometry.pxd
cdef class Vector:
    cdef double x, y

cdef double dot(Vector a, Vector b) noexcept

# otro.pyx
from geometry cimport Vector, dot
```

## El GIL y el paralelismo

El **GIL** impide que dos hilos ejecuten Python a la vez. En código que solo toca datos C puedes soltarlo con `nogil`, y entonces otros hilos avanzan. `prange` reparte un bucle entre hilos con **OpenMP**.

- Dentro de `nogil` no se pueden crear ni usar objetos Python (salvo con `with gil`).
- `s += x` en un `prange` se convierte en **reducción**; las variables asignadas dentro son privadas.
- `schedule="static"` para coste uniforme; `"dynamic"` o `"guided"` si varía.
- Sin OpenMP al compilar, el bucle se ejecuta en serie.
- En macOS el clang de Apple necesita `libomp` aparte.

```cython
# distutils: extra_compile_args=-fopenmp
# distutils: extra_link_args=-fopenmp
# cython: boundscheck=False, wraparound=False
from cython.parallel import prange, parallel
cimport openmp
from libc.stdlib cimport malloc, free

def total(const double[::1] a):
    cdef Py_ssize_t i
    cdef double s = 0
    for i in prange(a.shape[0], nogil=True, schedule="static"):
        s += a[i]
    return s

def count_pairs(const long long[::1] v, long long target):
    cdef Py_ssize_t i, j, n = v.shape[0]
    cdef long long found = 0
    for i in prange(n, nogil=True, schedule="dynamic", chunksize=16):
        for j in range(i + 1, n):        # coste triangular
            if v[i] + v[j] == target:
                found += 1
    return found

def with_buffers(int n):
    cdef int i
    cdef double *tmp
    with nogil, parallel(num_threads=4):
        tmp = <double *> malloc(n * sizeof(double))   # uno por hilo
        if tmp != NULL:
            for i in prange(n):
                tmp[i] = openmp.omp_get_thread_num()
            free(tmp)
```


### Cómo reparte prange las variables

Cython decide el papel de cada variable según cómo la usas, sin cláusulas como en OpenMP:

| Uso dentro de `prange` | Papel |
| --- | --- |
| `x = ...` | Privada (`lastprivate`): al acabar tiene el valor de la última iteración |
| `x += ...` (también `-=`, `*=`) | Reducción: **no se puede leer** dentro del bucle |
| Solo se lee | Compartida |
| `a[i] = ...` en una memoryview | Compartida: es tuya la responsabilidad de no repetir `i` |

**Trampa**: `s = s + x` no es una reducción para Cython. Y `a[b[i]] += 1` es una **carrera** si `b` repite valores: usa un array por hilo.

```cython
# distutils: extra_compile_args=-fopenmp
# distutils: extra_link_args=-fopenmp
# cython: boundscheck=False, wraparound=False
import numpy as np
from cython.parallel import prange, threadid
cimport openmp

def histogram(const double[::1] x, int bins):
    cdef int threads = openmp.omp_get_max_threads()
    # Relleno hasta un múltiplo de 16 enteros de 64 bits: filas en líneas de caché distintas
    cdef Py_ssize_t width = (bins + 15) // 16 * 16
    local = np.zeros((threads, width), dtype=np.int64)
    cdef long long[:, ::1] h = local
    cdef Py_ssize_t i
    cdef int b
    for i in prange(x.shape[0], nogil=True, schedule="static", num_threads=threads):
        b = <int> (x[i] * bins)
        if b >= bins:
            b = bins - 1
        h[threadid(), b] += 1
    return local.sum(axis=0)[:bins]
```

```bash
# macOS con Homebrew: compilar con OpenMP
export CFLAGS="-Xpreprocessor -fopenmp -I$(brew --prefix libomp)/include"
export LDFLAGS="-L$(brew --prefix libomp)/lib -lomp"
# con esas variables, quita los -fopenmp de las líneas "distutils"
```

## nogil y free-threading

Marca con `nogil` las funciones C que pueden llamarse sin el GIL. En el Python **sin GIL**, la directiva `freethreading_compatible` declara que el módulo es seguro, pero la sincronización es responsabilidad tuya.

```cython
# cython: freethreading_compatible=True
cimport cython

cdef double square(double x) noexcept nogil:
    return x * x

def apply(double[::1] a):
    cdef Py_ssize_t i
    with nogil:
        for i in range(a.shape[0]):
            a[i] = square(a[i])

cdef class Counter:
    cdef long value

    def add(self):
        with cython.critical_section(self):
            self.value += 1
```

## Hilos de Python y locks desde Cython

No hace falta OpenMP: si tu función **suelta el GIL**, un `ThreadPoolExecutor` normal la ejecuta en paralelo. Es la opción más portable, sin opciones especiales del compilador.

- Una excepción no puede salir de un bloque `nogil` sin recuperar el GIL: devuelve un código de error, o usa `with gil: raise ...`.
- Tomar un lock de Python con el GIL cogido y esperar a otro hilo que necesita el GIL es un **interbloqueo**. Suelta el GIL antes de esperar un lock de C.
- `cython.critical_section(obj)` protege un objeto en Python sin GIL; con GIL no cuesta nada. `cython.pymutex` (Cython 3.1+) es un mutex ligero.

```cython
# cython: boundscheck=False, wraparound=False
cimport cython

cdef double _part(const double[::1] a, Py_ssize_t lo, Py_ssize_t hi) noexcept nogil:
    cdef double s = 0
    cdef Py_ssize_t i
    for i in range(lo, hi):
        s += a[i] * a[i]
    return s

def part(const double[::1] a, Py_ssize_t lo, Py_ssize_t hi):
    if not 0 <= lo <= hi <= a.shape[0]:
        raise IndexError("rango no válido")       # comprobar antes: no hay boundscheck
    cdef double r
    with nogil:
        r = _part(a, lo, hi)
    return r

cdef class Stats:
    cdef cython.pymutex lock
    cdef double total
    cdef long long n

    def add(self, double x):
        with self.lock:                           # las dos variables cambian juntas
            self.total += x
            self.n += 1

    def mean(self):
        with self.lock:
            return self.total / self.n if self.n else 0.0
```

```python
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import fast                                   # el módulo compilado de arriba

a = np.random.default_rng(0).random(8_000_000)
cuts = np.linspace(0, len(a), 9, dtype=int).tolist()
with ThreadPoolExecutor(8) as pool:
    total = sum(pool.map(lambda r: fast.part(a, *r), zip(cuts, cuts[1:])))
print(np.isclose(total, (a * a).sum()))       # True
```

## Memoria distribuida con MPI

`mpi4py` incluye sus declaraciones para Cython: con `cimport` llamas a la **API de C de MPI** sin pasar por Python, útil en bucles con muchos mensajes pequeños. Se compila con `mpicc`. El reparto habitual es un proceso por nodo o zócalo, y `prange` dentro de cada uno.

```cython
# compilar: CC=mpicc cythonize -i pi_mpi.pyx
# ejecutar: mpiexec -n 4 python -c "import pi_mpi; pi_mpi.run(10**7)"
from mpi4py cimport MPI
from mpi4py cimport libmpi as mpi
from mpi4py import MPI

def run(long long n):
    cdef MPI.Comm comm = MPI.COMM_WORLD
    cdef mpi.MPI_Comm c = comm.ob_mpi
    cdef int rank, size
    mpi.MPI_Comm_rank(c, &rank)
    mpi.MPI_Comm_size(c, &size)

    cdef double h = 1.0 / n, local = 0, pi = 0, x
    cdef long long i
    with nogil:
        i = rank
        while i < n:                  # range con paso variable no se traduce a un bucle C
            x = h * (i + 0.5)
            local += 4.0 / (1.0 + x * x)
            i += size
        local *= h
        mpi.MPI_Reduce(&local, &pi, 1, mpi.MPI_DOUBLE, mpi.MPI_SUM, 0, c)
    if rank == 0:
        print(f"{pi:.10f}")
    return pi
```

## Optimizar y depurar

Método: perfila, compila, mira el HTML, añade tipos a lo amarillo y **mide de nuevo**. Directivas útiles: `boundscheck`, `wraparound`, `cdivision` (división como en C, sin comprobar el cero), `profile`.

```cython
# cython: cdivision=True, profile=True
cimport cython

@cython.boundscheck(False)
@cython.wraparound(False)
def normalize(double[::1] a):
    cdef Py_ssize_t i
    cdef double m = 0
    for i in range(a.shape[0]):
        if a[i] > m:
            m = a[i]
    if m == 0:
        return
    for i in range(a.shape[0]):
        a[i] /= m
```

```bash
CFLAGS="-O3 -march=native" python setup.py build_ext --inplace
python -m timeit -s "import fast, numpy as np; a=np.random.rand(10**6)" "fast.dot(a, a)"
```


| Síntoma | Causa habitual | Solución |
| --- | --- | --- |
| Compilado y apenas más rápido | Variables sin tipo en el bucle | Revisar las líneas amarillas de `-a` |
| `Segmentation fault` | Índice fuera de rango sin `boundscheck` | Compilar con `boundscheck=True` y repetir |
| `Buffer dtype mismatch` | Tipo distinto del declarado | `astype` o un tipo fusionado |
| Resultado negativo enorme | Desbordamiento de `int` | `long long`, u `overflowcheck=True` al depurar |
| `prange` no acelera | Falta `-fopenmp` o poco trabajo | Comprobar `openmp.omp_get_max_threads()` |
| `ImportError` tras actualizar | Compilado para otra versión de Python | Recompilar |

### Publicar un paquete

Declara Cython como dependencia de **construcción**. Los usuarios instalan wheels ya compilados, que se generan para cada sistema con `cibuildwheel`.

```toml
# pyproject.toml
[build-system]
requires = ["setuptools>=77", "cython>=3.1", "numpy>=2"]
build-backend = "setuptools.build_meta"

[project]
name = "fast"
version = "0.1.0"
dependencies = ["numpy"]
```
