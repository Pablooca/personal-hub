import type { CheatSheet } from './types.ts'

export const CYTHON: CheatSheet = {
  id: 'cython',
  name: 'Cython',
  version: '3.3',
  docs: 'https://cython.readthedocs.io/en/latest/',
  levels: {
    basico: [
      {
        title: 'Primer módulo y compilación',
        code: String.raw`# hello.pyx
def greet(str name):
    return f"Hola, {name}"

# Compilar en el sitio (con anotaciones HTML):
#   cythonize -i -a hello.pyx
# Usar:
#   python -c "import hello; print(hello.greet('Ada'))"`,
        note: 'El HTML que genera -a marca en amarillo las líneas que aún usan la API de Python.',
      },
      {
        title: 'setup.py',
        code: String.raw`from setuptools import setup
from Cython.Build import cythonize

setup(ext_modules=cythonize("hello.pyx", language_level=3))

#   python setup.py build_ext --inplace`,
      },
      {
        title: 'Tipos C con cdef',
        code: String.raw`def total(int n):
    cdef long long s = 0
    cdef int i
    for i in range(n):      # se traduce a un bucle C
        s += i
    return s`,
      },
      {
        title: 'def, cdef y cpdef',
        code: String.raw`cdef int square(int x):      # solo desde Cython
    return x * x

cpdef int cube(int x):       # desde Cython y desde Python
    return x * x * x

def run(int x):              # función Python normal
    return square(x) + cube(x)`,
      },
      {
        title: 'Modo Python puro',
        code: String.raw`# mod.py: se ejecuta sin compilar y se acelera al compilarlo
import cython

def total(n: cython.int) -> cython.longlong:
    s: cython.longlong = 0
    i: cython.int
    for i in range(n):
        s += i
    return s`,
      },
    ],
    intermedio: [
      {
        title: 'Memoryviews tipadas',
        code: String.raw`# cython: boundscheck=False, wraparound=False

def dot(const double[::1] a, const double[::1] b):
    if a.shape[0] != b.shape[0]:
        raise ValueError("tamaños distintos")
    cdef Py_ssize_t i
    cdef double s = 0
    for i in range(a.shape[0]):
        s += a[i] * b[i]
    return s`,
        note: '[::1] exige memoria contigua. Sin boundscheck, un índice erróneo puede tumbar el proceso.',
      },
      {
        title: 'Librerías C',
        code: String.raw`from libc.math cimport sqrt

cdef extern from "stdlib.h":
    int abs(int x)

def norm(double x, double y):
    return sqrt(x * x + y * y)`,
      },
      {
        title: 'Memoria manual',
        code: String.raw`from libc.stdlib cimport malloc, free

def use_buffer(Py_ssize_t n):
    cdef int *buf = <int *> malloc(n * sizeof(int))
    if buf == NULL:
        raise MemoryError()
    try:
        for i in range(n):
            buf[i] = i
        return buf[n - 1] if n else 0
    finally:
        free(buf)`,
      },
      {
        title: 'Clases de extensión',
        code: String.raw`cdef class Vector:
    cdef double x, y
    cdef readonly int id

    def __init__(self, double x, double y):
        self.x, self.y = x, y

    @property
    def length(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5`,
      },
      {
        title: 'Excepciones en funciones cdef',
        code: String.raw`cdef int parse(object s) except? -1:   # -1 puede ser error
    return int(s)

cdef void log_it(int x) noexcept:      # nunca propaga excepciones
    print(x)`,
      },
    ],
    avanzado: [
      {
        title: 'nogil y prange',
        code: String.raw`# distutils: extra_compile_args=-fopenmp
# distutils: extra_link_args=-fopenmp
# cython: boundscheck=False, wraparound=False
from cython.parallel import prange

def total(const double[::1] a):
    cdef Py_ssize_t i
    cdef double s = 0
    for i in prange(a.shape[0], nogil=True, schedule="static"):
        s += a[i]            # += se convierte en reducción
    return s`,
        note: 'En macOS, el clang de Apple necesita libomp aparte.',
      },
      {
        title: 'Reparto irregular (triangular)',
        code: String.raw`from cython.parallel import prange

def count_pairs(const long long[::1] v, long long target):
    cdef Py_ssize_t i, j, n = v.shape[0]
    cdef long long found = 0
    for i in prange(n, nogil=True, schedule="dynamic", chunksize=16):
        for j in range(i + 1, n):
            if v[i] + v[j] == target:
                found += 1
    return found`,
      },
      {
        title: 'Tipos fusionados',
        code: String.raw`ctypedef fused number:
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
    return best`,
      },
      {
        title: 'Declaraciones .pxd',
        code: String.raw`# geometry.pxd
cdef class Vector:
    cdef double x, y

cdef double dot(Vector a, Vector b) noexcept

# otro.pyx
from geometry cimport Vector, dot`,
        note: 'geometry.pyx implementa lo declarado sin repetir los atributos.',
      },
      {
        title: 'Python sin GIL (free-threading)',
        code: String.raw`# cython: freethreading_compatible=True
cimport cython

cdef class Counter:
    cdef long value

    def add(self):
        with cython.critical_section(self):
            self.value += 1`,
        note: 'La directiva solo declara que el módulo es seguro sin GIL: la sincronización es cosa tuya.',
      },
    ],
  },
}
