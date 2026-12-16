## Cómo funciona Python

Python es un lenguaje **interpretado**, de **tipado dinámico** (el tipo pertenece al valor, no a la variable) y **fuerte** (no convierte `"1" + 1` por su cuenta). CPython compila el código a bytecode y lo ejecuta en una máquina virtual. La memoria se libera sola mediante conteo de referencias y un recolector de ciclos.

La indentación define los bloques (4 espacios). Cada proyecto debe tener su **entorno virtual**, para que sus dependencias no choquen con las de otros.

```bash
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
python -m pip install requests
python main.py
python -i main.py              # ejecuta y deja la consola abierta
```


**Qué ocurre por debajo.** Todo valor es un objeto en el montón con un contador de referencias y un puntero a su tipo. Un nombre es una entrada en un diccionario (o en un array, si es local) que apunta al objeto. Cuando el contador llega a cero, el objeto se libera en ese instante; el recolector solo hace falta para los **ciclos** (A apunta a B y B a A).

- El bytecode se guarda en `__pycache__` para no recompilar los módulos importados.
- Las variables **locales** son más rápidas que las globales: se accede a ellas por índice.
- Desde 3.11 el intérprete se **especializa** según los tipos que ve, y desde 3.13 existe un JIT experimental.

```python
import dis
import sys
import weakref

def add(a, b):
    return a + b

dis.dis(add)                         # LOAD_FAST..., BINARY_OP, RETURN_VALUE

class Node: ...
n = Node()
print(sys.getrefcount(n))            # incluye la referencia temporal del argumento
alive = weakref.ref(n)               # no cuenta como referencia
del n
print(alive())                       # None: se liberó al momento
```

## Variables, tipos y operadores

Una variable es un **nombre que apunta a un objeto**. Asignar no copia: dos nombres pueden apuntar al mismo objeto. Los objetos **inmutables** (`int`, `float`, `bool`, `str`, `tuple`, `frozenset`, `bytes`) no cambian; los **mutables** (`list`, `dict`, `set`) sí, y el cambio se ve desde todos sus nombres.

- `==` compara valores; `is` compara identidad (úsalo para `None`).
- `/` divide con decimales, `//` división entera, `%` resto, `**` potencia.
- Son falsos: `False`, `None`, `0`, `0.0`, `""` y las colecciones vacías.
- Los `int` no desbordan; los `float` son IEEE 754 y tienen error de redondeo.

```python
import copy
import math

a = [1, [2, 3]]
b = a                    # mismo objeto
c = a.copy()             # copia superficial
d = copy.deepcopy(a)     # copia completa
print(a is b, a == c, a is c)        # True True False

print(7 / 2, 7 // 2, -7 // 2, 7 % 3, 2 ** 10)   # 3.5 3 -4 1 1024
print(0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3))  # False True
print(int("42"), float("2.5"), str(10), bool([]))

x = 5
print(0 < x <= 10)       # comparaciones encadenadas
if (n := len(a)) > 1:    # operador morsa: asigna y devuelve
    print(n)
```

## Cadenas y formato

`str` es una secuencia inmutable de caracteres Unicode. `bytes` es una secuencia de octetos: se pasa de una a otra con `encode` y `decode`. Las **f-strings** insertan expresiones dentro del texto.

```python
s = "  Hola, Mundo  "
t = s.strip()
print(t.lower(), t.upper(), t.replace("Mundo", "Ada"))
print(t.split(", "))                  # ['Hola', 'Mundo']
print("-".join(["a", "b", "c"]))      # a-b-c
print(t.startswith("Hola"), t.find("Mundo"), "Mun" in t)
print(t[0], t[-1], t[0:4], t[::-1])

n, pi, name = 42, 3.14159, "Ada"
print(f"{name:>8}|{n:05d}|{pi:.2f}|{1234567:,}|{0.25:.0%}")
print(f"{n = }")                      # n = 42
data = "año".encode("utf-8")          # b'a\xc3\xb1o'
print(data.decode("utf-8"))
```

## Colecciones

- **list**: ordenada y mutable. Añadir al final es O(1); buscar o insertar al principio es O(n).
- **tuple**: ordenada e inmutable. Sirve de registro ligero y de clave.
- **dict**: pares clave-valor, búsqueda O(1) de media, conserva el orden de inserción.
- **set**: elementos únicos, pertenencia O(1), operaciones de conjuntos.
- Las claves de `dict` y los elementos de `set` deben ser **hashables** (en general, inmutables).

```python
nums = [3, 1, 2]
nums.append(4); nums.extend([5, 6]); nums.insert(0, 0)
last = nums.pop()
nums.remove(3)                    # primera aparición
nums.sort(reverse=True)           # en el sitio
ordered = sorted(nums)            # copia nueva
print(nums[1:4], nums[::2], len(nums), sum(nums), max(nums))

x, *rest = (1, 2, 3)              # desempaquetado

ages = {"ana": 30}
ages["luis"] = 25
print(ages.get("eva", 0))         # sin KeyError
for name, age in ages.items():
    print(name, age)
merged = ages | {"eva": 41}

a, b = {1, 2, 3}, {3, 4}
print(a | b, a & b, a - b, a ^ b)

from collections import Counter, defaultdict, deque
print(Counter("banana").most_common(1))     # [('a', 3)]
groups = defaultdict(list)
groups["par"].append(2)
q = deque([1, 2])
q.appendleft(0); q.popleft()                # O(1) por ambos extremos

import heapq
h = []
heapq.heappush(h, 5); heapq.heappush(h, 1)
print(heapq.heappop(h))                     # 1: el menor
```


| Operación | list | deque | dict / set |
| --- | --- | --- | --- |
| Acceso por índice o clave | O(1) | O(n) en el centro | O(1) de media |
| Añadir al final | O(1) amortizado | O(1) | O(1) de media |
| Insertar o quitar al principio | O(n) | O(1) | no aplica |
| `x in c` | O(n) | O(n) | O(1) de media |
| Ordenar | O(n log n), estable | no tiene `sort` | no aplica |

**Trampa**: `[[0] * 3] * 2` repite la **misma** fila dos veces. Y modificar una lista mientras la recorres se salta elementos: recorre una copia o construye otra.

```python
bad = [[0] * 3] * 2
bad[0][0] = 1
print(bad)                                  # [[1, 0, 0], [1, 0, 0]]
good = [[0] * 3 for _ in range(2)]
good[0][0] = 1
print(good)                                 # [[1, 0, 0], [0, 0, 0]]

nums = [1, 2, 2, 3]
nums = [x for x in nums if x != 2]          # filtrar: construir otra
print(nums)
```

## Control de flujo y comprensiones

`for` recorre cualquier **iterable**. `break` sale del bucle, `continue` salta a la siguiente vuelta y el `else` de un bucle se ejecuta si no hubo `break`. Las **comprensiones** construyen colecciones de forma declarativa.

```python
for i, v in enumerate(["a", "b"], start=1):
    print(i, v)
for name, age in zip(["ana", "luis"], [30, 25], strict=True):
    print(name, age)
for i in range(10, 0, -2):
    print(i)

for d in range(2, 7):
    if 7 % d == 0:
        break
else:
    print("7 es primo")

squares = [x * x for x in range(10) if x % 2 == 0]
index = {w: i for i, w in enumerate(["a", "b"])}
letters = {c for c in "banana"}
lazy_sum = sum(x * x for x in range(1_000_000))   # generador, sin lista

def describe(obj):
    match obj:
        case {"type": "point", "x": x, "y": y}:
            return f"punto {x},{y}"
        case [first, *rest]:
            return f"empieza en {first}"
        case int() | float() if obj > 0:
            return "positivo"
        case _:
            return "otro"
```

## Funciones, ámbitos y cierres

Las funciones son objetos: se pasan como argumentos y se devuelven. Los argumentos se pasan **por referencia al objeto**: mutar una lista recibida afecta al llamante; reasignar el parámetro no.

Los nombres se buscan en orden **LEGB**: local, función envolvente, global, incorporados. Un **cierre** es una función que recuerda variables del ámbito donde se creó.

- `*args` recoge posicionales sobrantes; `**kwargs`, los nombrados.
- `/` marca el fin de los solo posicionales; `*`, el inicio de los solo nombrados.
- Nunca uses un mutable como valor por defecto: se comparte entre llamadas.

```python
def greet(name: str, /, greeting: str = "Hola", *, punct: str = "!") -> str:
    """Devuelve un saludo."""
    return f"{greeting}, {name}{punct}"

def total(*args, **kwargs):
    return sum(args) + sum(kwargs.values())

def append(x, items=None):
    items = [] if items is None else items
    items.append(x)
    return items

def counter():
    n = 0
    def step():
        nonlocal n
        n += 1
        return n
    return step

words = ["bb", "a", "ccc"]
words.sort(key=len)                      # función como argumento
evens = list(filter(lambda x: x % 2 == 0, range(10)))
```

## Clases y objetos

Una **clase** define datos (atributos) y comportamiento (métodos). `self` es la instancia. La **herencia** reutiliza y especializa; `super()` llama a la clase base. Python prefiere el **duck typing**: importa lo que un objeto sabe hacer, no su tipo. Un nombre que empieza por `_` es interno por convención.

Los métodos especiales (`__init__`, `__repr__`, `__eq__`, `__len__`, `__iter__`...) integran tus objetos con la sintaxis del lenguaje. Las `dataclass` generan el código repetitivo.

```python
from abc import ABC, abstractmethod
from dataclasses import dataclass, field

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

    def __lt__(self, other: "Shape") -> bool:
        return self.area() < other.area()

class Square(Shape):
    count = 0                              # atributo de clase

    def __init__(self, side: float):
        self.side = side                   # atributo de instancia
        Square.count += 1

    def area(self) -> float:
        return self.side ** 2

    @property
    def side(self) -> float:
        return self._side

    @side.setter
    def side(self, value: float) -> None:
        if value < 0:
            raise ValueError("lado negativo")
        self._side = value

    @classmethod
    def unit(cls) -> "Square":
        return cls(1)

    def __repr__(self) -> str:
        return f"Square({self.side})"

@dataclass(order=True, slots=True)
class Task:
    priority: int
    title: str = field(compare=False)
    tags: list[str] = field(default_factory=list, compare=False)
```

## Excepciones y archivos

Los errores se señalan con **excepciones**, que suben por la pila hasta que alguien las captura. Captura solo las que sabes tratar; un `except:` desnudo oculta fallos. `with` usa un **gestor de contexto** que libera el recurso aunque haya error.

```python
import csv
import json
from pathlib import Path

class ConfigError(Exception):
    pass

def load(path: str) -> dict:
    try:
        text = Path(path).read_text(encoding="utf-8")
        return json.loads(text)
    except FileNotFoundError:
        return {}
    except json.JSONDecodeError as e:
        raise ConfigError(f"JSON inválido en {path}") from e
    finally:
        print("intento terminado")

with open("datos.txt", "w", encoding="utf-8") as f:
    f.write("uno\ndos\n")

with open("datos.txt", encoding="utf-8") as f:
    for line in f:                      # línea a línea, sin cargar todo
        print(line.rstrip())

with open("t.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["name", "age"])
    w.writeheader()
    w.writerow({"name": "Ada", "age": 36})

for p in Path(".").rglob("*.py"):
    print(p.name, p.stat().st_size)
```

## Módulos, paquetes y biblioteca estándar

Cada archivo `.py` es un **módulo**; una carpeta con módulos es un **paquete**. El código bajo `if __name__ == "__main__":` solo se ejecuta al lanzar el archivo, no al importarlo. Las dependencias de un proyecto se declaran en `pyproject.toml`.

```python
# app/__init__.py, app/core.py, app/__main__.py  ->  python -m app
import argparse
import logging
import subprocess
from datetime import datetime, timedelta, timezone

def main() -> None:
    ap = argparse.ArgumentParser(description="Demo")
    ap.add_argument("path")
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args()

    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    logging.info("procesando %s", args.path)

    now = datetime.now(timezone.utc)
    print((now + timedelta(days=1)).isoformat())

    out = subprocess.run(["git", "status"], capture_output=True, text=True, check=True)
    print(out.stdout)

if __name__ == "__main__":
    main()
```

## Expresiones regulares y texto

El módulo `re` busca patrones. Usa siempre cadenas crudas (`r"..."`) para que `\` llegue intacta. Los cuantificadores son **codiciosos**: `.*` toma lo máximo y `.*?` lo mínimo.

| Patrón | Significado |
| --- | --- |
| `\d` `\w` `\s` | dígito, carácter de palabra, espacio (en mayúscula, lo contrario) |
| `^` `$` `\b` | inicio, fin, límite de palabra |
| `*` `+` `?` `{2,4}` | cero o más, uno o más, opcional, de 2 a 4 |
| `(...)` `(?P<n>...)` `(?:...)` | grupo, grupo con nombre, grupo sin captura |
| `(?=...)` `(?!...)` | mirar adelante sin consumir: positivo y negativo |

- `search` busca en cualquier sitio, `match` solo al principio y `fullmatch` exige que encaje todo.
- No uses regex para HTML o JSON: hay analizadores para eso.

```python
import re

LOG = re.compile(r"(?P<day>\d{4}-\d{2}-\d{2}) (?P<level>\w+): (?P<msg>.*)")

line = "2026-12-16 ERROR: disco lleno (sda1)"
if m := LOG.fullmatch(line):
    print(m["day"], m["level"], m.group("msg"))

print(re.findall(r"\b\w{5}\b", "disco lleno hoy"))        # ['disco', 'lleno']
print(re.sub(r"(\w+)@(\w+)", r"\2 de \1", "ana@casa"))    # casa de ana
print(re.split(r"[;,]\s*", "a, b;c"))                     # ['a', 'b', 'c']
```

## Iteradores, generadores y decoradores

Un **iterador** produce elementos de uno en uno (`__next__`). Un **generador** es una función con `yield`: se pausa y continúa, y permite procesar datos enormes con poca memoria. Un **decorador** es una función que recibe otra y la envuelve.

```python
from contextlib import contextmanager
from functools import cache, wraps
from itertools import batched, combinations, groupby
from time import perf_counter

def read_numbers(n):
    for i in range(n):
        yield i

squares = (x * x for x in read_numbers(10))
print(next(squares), sum(squares))

def retry(times):
    def decorate(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except OSError:
                    if attempt == times:
                        raise
        return wrapper
    return decorate

@retry(3)
def fetch(): ...

@cache
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)

@contextmanager
def timer(label):
    start = perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {perf_counter() - start:.3f}s")

print(list(batched(range(7), 3)))          # [(0, 1, 2), (3, 4, 5), (6,)]
print(list(combinations("abc", 2)))
data = sorted(["bb", "a", "cc"], key=len)
for size, group in groupby(data, key=len): # exige datos ordenados
    print(size, list(group))
```

## Tipado estático y pruebas

Las anotaciones **no se comprueban al ejecutar**: las revisan herramientas como mypy o pyright. Los `Protocol` describen tipado estructural. Las pruebas automáticas se escriben con `pytest` (externo) o `unittest`.

```python
from typing import Protocol

class Closable(Protocol):
    def close(self) -> None: ...

def first[T](items: list[T]) -> T | None:      # genéricos: 3.12+
    return items[0] if items else None

def close_all(things: list[Closable]) -> None:
    for t in things:
        t.close()

# test_math.py  ->  pytest -q
import pytest

@pytest.mark.parametrize("items, expected", [([1, 2], 1), ([], None)])
def test_first(items, expected):
    assert first(items) == expected

def test_error():
    with pytest.raises(ZeroDivisionError):
        1 / 0
```

## Rendimiento y depuración

Primero **mide**, luego optimiza. Lo que más pesa suele ser el algoritmo y la estructura de datos. Después: usar funciones incorporadas, vectorizar con NumPy, o pasar el bucle crítico a Cython o C.

```bash
python -m cProfile -s cumulative script.py
python -m timeit "sum(range(1000))"
python -m pdb script.py        # o escribe breakpoint() en el código
python -X dev script.py        # avisos de desarrollo
```

```python
import numpy as np            # pip install numpy

a = np.arange(1_000_000, dtype=np.float64)
print((a * a).sum())          # el bucle corre en C
m = a.reshape(1000, 1000)
print(m.mean(axis=0).shape)   # (1000,)
```

## Concurrencia y paralelismo: la teoría

**Concurrencia** es gestionar varias tareas que avanzan solapadas. **Paralelismo** es ejecutarlas a la vez en varios núcleos. **Distribución** es repartirlas entre máquinas que se comunican por red.

El **GIL** (bloqueo global del intérprete) hace que en el CPython habitual solo un hilo ejecute bytecode a la vez. Protege los contadores de referencias, no tus datos: el intérprete puede cambiar de hilo entre dos instrucciones. Se suelta durante la E/S y dentro de mucho código nativo (NumPy, `hashlib`, `zlib`).

| Herramienta | Paralelismo real | Memoria | Úsala para |
| --- | --- | --- | --- |
| `asyncio` | No, un hilo | Compartida | Miles de esperas de red |
| Hilos | Solo si se suelta el GIL o en free-threaded | Compartida | E/S con librerías bloqueantes |
| Procesos | Sí | Separada, pickle | Cálculo en Python puro |
| Subintérpretes (3.14) | Sí | Separada | Cálculo, con arranque más ligero |
| Numba, Cython, NumPy | Sí, sueltan el GIL | Compartida | Cálculo numérico |
| Dask, Ray, MPI | Sí, varias máquinas | Distribuida | Datos o cálculo que no caben en una |

La aceleración la limita la **ley de Amdahl**: si una fracción `s` es secuencial, con `p` procesadores no se pasa de `1 / (s + (1 - s) / p)`. Además, crear tareas y mover datos cuesta: con tareas muy pequeñas, paralelizar **empeora**. Agrúpalas en lotes.

Peligros: **condición de carrera** (el resultado depende del orden), **interbloqueo** (dos tareas se esperan mutuamente), **inanición** (una nunca consigue el recurso) y **sobresuscripción** (más hilos activos que núcleos).

```python
import os

def amdahl(serial: float, p: int) -> float:
    return 1 / (serial + (1 - serial) / p)

for p in (2, 8, 64, 10_000):
    print(p, round(amdahl(0.05, p), 1))     # con un 5 % secuencial, nunca pasa de 20

print(os.cpu_count())                       # núcleos lógicos de la máquina
print(os.process_cpu_count())               # los que puede usar este proceso (3.13+)
```

## Hilos y sincronización

Los hilos comparten la memoria del proceso. `contador += 1` **no es atómico**: protégelo con un `Lock`. Para repartir trabajo es más seguro comunicar por `queue.Queue` que compartir estado.

- `Lock` exclusión mutua; `RLock` reentrante; `Semaphore(n)` limita a n a la vez.
- `Event` avisa a otros hilos; `Condition` espera a que se cumpla una condición; `Barrier(n)` espera a n hilos.
- Para evitar interbloqueos, toma los locks siempre en el mismo orden.

```python
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from queue import Queue
from urllib.request import urlopen

total, lock = 0, threading.Lock()

def add(n):
    global total
    for _ in range(n):
        with lock:
            total += 1

threads = [threading.Thread(target=add, args=(100_000,)) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(total)                      # 400000

# Productor y consumidor
q: Queue = Queue(maxsize=10)
def consumer():
    while (item := q.get()) is not None:
        print(item)

c = threading.Thread(target=consumer); c.start()
for i in range(5): q.put(i)
q.put(None)                       # señal de fin
c.join()

# Pool de hilos: la opción habitual para E/S
def size(url):
    with urlopen(url, timeout=10) as r:
        return len(r.read())

with ThreadPoolExecutor(max_workers=8) as pool:
    futures = {pool.submit(size, u): u for u in ["https://example.com"]}
    for f in as_completed(futures):
        print(futures[f], f.result())   # result() relanza la excepción
```


### Condiciones, barreras y datos por hilo

Una `Condition` une un lock con una espera: `wait_for` suelta el lock, duerme y lo recupera cuando la condición se cumple. `threading.local()` da a cada hilo su propia copia de un dato. Los hilos `daemon=True` mueren de golpe al salir el programa: no los uses para escribir archivos.

```python
import threading

class BoundedBuffer:
    def __init__(self, size: int):
        self.items: list[int] = []
        self.size = size
        self.cond = threading.Condition()

    def put(self, x: int) -> None:
        with self.cond:
            self.cond.wait_for(lambda: len(self.items) < self.size)
            self.items.append(x)
            self.cond.notify_all()

    def get(self) -> int:
        with self.cond:
            self.cond.wait_for(lambda: self.items)
            x = self.items.pop(0)
            self.cond.notify_all()
            return x

buf = BoundedBuffer(2)
out: list[int] = []
reader = threading.Thread(target=lambda: out.extend(buf.get() for _ in range(5)))
reader.start()
for i in range(5):
    buf.put(i)
reader.join()
print(out)                                  # [0, 1, 2, 3, 4]

# Barrera: nadie empieza la fase 2 hasta que todos acaban la 1
barrier = threading.Barrier(3)
def phases(i: int) -> None:
    print("fase 1", i)
    barrier.wait()
    print("fase 2", i)
ts = [threading.Thread(target=phases, args=(i,)) for i in range(3)]
for t in ts: t.start()
for t in ts: t.join()
```

## Procesos

Cada proceso tiene su intérprete y su memoria, así que hay paralelismo real. A cambio, arrancarlos cuesta y los argumentos y resultados viajan **serializados con pickle**.

Desde 3.14 el método de arranque por defecto es `spawn` en Windows y macOS y `forkserver` en Linux; `fork` hay que pedirlo. Por eso las funciones deben estar a nivel de módulo y el arranque dentro de `if __name__ == "__main__":`.

```python
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import Lock, Pipe, Process, Queue, Value, shared_memory
import os

def work(n: int) -> int:
    return sum(i * i for i in range(n))

def child(q, counter, lock, conn):
    with lock:
        counter.value += 1            # memoria compartida
    q.put(os.getpid())
    conn.send("hola")
    conn.close()

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(work, [100_000] * 8, chunksize=2)))

    q, counter, lock = Queue(), Value("i", 0), Lock()
    parent_end, child_end = Pipe()
    p = Process(target=child, args=(q, counter, lock, child_end))
    p.start()
    print(q.get(), parent_end.recv())  # leer antes de join
    p.join()
    print(counter.value, p.exitcode)

    # Bloque de memoria compartida sin copiar datos grandes
    shm = shared_memory.SharedMemory(create=True, size=1024)
    shm.buf[0] = 42
    shm.close(); shm.unlink()
```


### Compartir arrays de NumPy sin copiarlos

Enviar un array grande a otro proceso lo serializa y lo copia. Con `shared_memory` todos ven el mismo bloque: solo viajan el nombre, la forma y el tipo. **No hay locks automáticos**: reparte zonas que no se solapen. Cada proceso llama a `close()` y solo uno, el dueño, a `unlink()`.

```python
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import shared_memory
import numpy as np

def square_part(name: str, shape: tuple[int, ...], lo: int, hi: int) -> None:
    shm = shared_memory.SharedMemory(name=name)
    try:
        a = np.ndarray(shape, dtype=np.float64, buffer=shm.buf)
        a[lo:hi] **= 2                      # escribe directamente en el bloque
        del a                               # suelta el buffer antes de cerrar
    finally:
        shm.close()

if __name__ == "__main__":
    data = np.arange(1_000_000, dtype=np.float64)
    shm = shared_memory.SharedMemory(create=True, size=data.nbytes)
    try:
        a = np.ndarray(data.shape, data.dtype, buffer=shm.buf)
        a[:] = data
        cuts = np.linspace(0, len(a), 5, dtype=int).tolist()
        with ProcessPoolExecutor(4) as pool:
            jobs = [pool.submit(square_part, shm.name, a.shape, lo, hi)
                    for lo, hi in zip(cuts, cuts[1:])]
            for j in jobs:
                j.result()                  # relanza cualquier error del proceso hijo
        print(np.array_equal(a, data ** 2)) # True
        del a
    finally:
        shm.close()
        shm.unlink()
```

Si una tarea muere de forma abrupta (por ejemplo, por falta de memoria), el pool queda inservible y lanza `BrokenProcessPool`: hay que crear otro. Los procesos se cuelgan si haces `join()` con datos aún sin leer en una `Queue`.

## asyncio

Un solo hilo con un **bucle de eventos**. Una **corrutina** (`async def`) cede el control en cada `await`, y mientras espera avanzan otras. Si una corrutina hace cálculo largo o llama a algo bloqueante, **para todo**: llévalo a un hilo con `asyncio.to_thread`.

```python
import asyncio
import time

async def fetch(i: int, limit: asyncio.Semaphore) -> int:
    async with limit:                        # como mucho 5 a la vez
        await asyncio.sleep(0.1)
        return i * 2

async def producer(q: asyncio.Queue):
    for i in range(3):
        await q.put(i)
    await q.put(None)

async def consumer(q: asyncio.Queue):
    while (item := await q.get()) is not None:
        print(item)

async def main():
    limit = asyncio.Semaphore(5)
    async with asyncio.timeout(5):
        async with asyncio.TaskGroup() as tg:   # si una falla, cancela el resto
            tasks = [tg.create_task(fetch(i, limit)) for i in range(20)]
    print([t.result() for t in tasks])

    q = asyncio.Queue(maxsize=2)
    await asyncio.gather(producer(q), consumer(q))
    await asyncio.to_thread(time.sleep, 1)      # código bloqueante

asyncio.run(main())
```


### Cómo funciona por dentro

Llamar a una corrutina **no la ejecuta**: crea un objeto. Avanza al hacer `await` o al envolverla en una **tarea** (`create_task`), que el bucle programa por su cuenta. El bucle mira qué sockets y temporizadores están listos y reanuda las corrutinas que los esperaban. Solo se cambia de tarea en un `await`, así que entre dos `await` no hay carreras.

- Guarda una referencia a cada tarea creada: el bucle solo guarda una débil y podría perderse. `TaskGroup` ya lo hace.
- **Cancelar** lanza `CancelledError` dentro de la tarea en su siguiente `await`. Limpia en `finally` y no te la tragues.
- `gather` devuelve resultados en orden; con `return_exceptions=True` no aborta al primer fallo. `TaskGroup` cancela al resto y lanza un `ExceptionGroup`.
- Hay locks propios (`asyncio.Lock`, `Event`, `Semaphore`): no mezcles los de `threading`.

```python
import asyncio
import random

async def flaky(i: int) -> int:
    await asyncio.sleep(0.01)
    if random.random() < 0.3:
        raise ConnectionError(f"fallo {i}")
    return i

async def retry(i: int, attempts: int = 5) -> int:
    for n in range(attempts):
        try:
            async with asyncio.timeout(1):
                return await flaky(i)
        except (ConnectionError, TimeoutError):
            if n == attempts - 1:
                raise
            # espera exponencial con aleatoriedad: evita que todos reintenten a la vez
            await asyncio.sleep(0.01 * 2 ** n * random.uniform(0.5, 1.5))
    raise AssertionError("inalcanzable")

async def ticks(n: int):                    # generador asíncrono
    for i in range(n):
        await asyncio.sleep(0.001)
        yield i

async def worker() -> None:
    try:
        await asyncio.sleep(3600)
    except asyncio.CancelledError:
        print("cancelado: limpio y salgo")
        raise                               # siempre relanzar

async def main() -> None:
    results = await asyncio.gather(*(retry(i) for i in range(10)), return_exceptions=True)
    print(sum(isinstance(r, int) for r in results), "correctos")

    print([i async for i in ticks(3)])

    t = asyncio.create_task(worker())
    await asyncio.sleep(0)                  # deja que arranque
    t.cancel()
    try:
        await t
    except asyncio.CancelledError:
        print("tarea terminada:", t.cancelled())

    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(asyncio.sleep(1))
            tg.create_task(asyncio.to_thread(int, "x"))
    except* ValueError as group:            # captura dentro de un ExceptionGroup
        print("error:", group.exceptions)

asyncio.run(main())
```

## Subintérpretes y Python sin GIL

**Free-threaded.** Desde 3.13 CPython se puede instalar sin GIL (el ejecutable acaba en `t`, como `python3.14t`); en 3.14 dejó de ser experimental, aunque sigue siendo opcional. Los hilos normales ejecutan Python en paralelo.

- El código de un solo hilo va algo más lento que en la versión con GIL.
- Las operaciones internas de `list` y `dict` llevan su propio lock, pero `x += 1` o «comprobar y luego escribir» **siguen siendo carreras**.
- Importar una extensión C que no declare compatibilidad **vuelve a activar el GIL** y muestra un aviso.

**Subintérpretes.** `InterpreterPoolExecutor` (3.14) ejecuta tareas en intérpretes aislados del mismo proceso, cada uno con su GIL: van en paralelo con menos coste que un proceso. No comparten objetos; los datos se copian. Algunas extensiones C todavía no los admiten.

```bash
uv python install 3.14t                # o el instalador oficial, opción free-threaded
python3.14t -c "import sys; print(sys._is_gil_enabled())"     # False
PYTHON_GIL=0 python3.14t app.py        # no reactivarlo aunque lo pida una extensión
```

```python
import sys
import sysconfig
from concurrent.futures import InterpreterPoolExecutor, ThreadPoolExecutor
from time import perf_counter

def work(n: int) -> int:
    total = 0
    for i in range(n):
        total += i * i
    return total

def measure(pool_class) -> float:
    start = perf_counter()
    with pool_class(4) as pool:
        list(pool.map(work, [2_000_000] * 4))
    return perf_counter() - start

if __name__ == "__main__":
    print("compilado sin GIL:", bool(sysconfig.get_config_var("Py_GIL_DISABLED")))
    print("GIL activo:", sys._is_gil_enabled())
    print(f"hilos         {measure(ThreadPoolExecutor):.2f} s")     # en paralelo solo sin GIL
    print(f"subintérpretes {measure(InterpreterPoolExecutor):.2f} s")  # en paralelo siempre
```

## Numba: compilar y paralelizar bucles

Numba compila una función a **código máquina** con LLVM la primera vez que se llama, según los tipos de los argumentos. Entiende números, arrays de NumPy y bucles; no clases arbitrarias ni pandas. Con `parallel=True` reparte los bucles `prange` entre hilos **sin el GIL**.

- La primera llamada incluye la compilación: no la midas. `cache=True` la guarda en disco.
- `s += x` dentro de `prange` se reconoce como **reducción**. Escribir en la misma posición desde varias iteraciones es una carrera que Numba **no detecta**.
- `fastmath=True` permite reordenar sumas: más rápido, con un resultado ligeramente distinto.
- No comprueba los índices por defecto: depura con `boundscheck=True`.
- `set_num_threads(n)` limita los hilos, útil si además usas procesos.

```python
import numpy as np
from numba import get_num_threads, get_thread_id, njit, prange

@njit(parallel=True, fastmath=True, cache=True)
def mean_distance(p: np.ndarray) -> float:
    n = p.shape[0]
    total = 0.0
    for i in prange(n):                     # se reparte entre hilos
        for j in range(i + 1, n):           # el interior va en serie
            d = 0.0
            for k in range(p.shape[1]):
                d += (p[i, k] - p[j, k]) ** 2
            total += np.sqrt(d)             # reducción automática
    return total / (n * (n - 1) / 2)

@njit(parallel=True)
def histogram(x: np.ndarray, bins: int) -> np.ndarray:
    # Una fila por hilo evita la carrera de hacer h[b] += 1 en un array común
    local = np.zeros((get_num_threads(), bins), dtype=np.int64)
    for i in prange(x.size):
        b = min(int(x[i] * bins), bins - 1)
        local[get_thread_id(), b] += 1
    return local.sum(axis=0)

rng = np.random.default_rng(0)
pts = rng.random((2000, 3))
mean_distance(pts[:2])                      # calentar: compila
print(round(mean_distance(pts), 3))
print(histogram(rng.random(100_000), 4).sum())   # 100000
```

## Programación distribuida: sockets y HTTP

En un sistema distribuido no hay memoria compartida: se **envían mensajes** y la red puede fallar, retrasar o duplicar. Pon siempre **tiempos límite**, reintenta con espera creciente y haz que las operaciones sean **idempotentes** (repetirlas no cambia el resultado).

TCP entrega un **flujo de bytes**, no mensajes: hay que delimitarlos (por líneas o con la longitud delante).

```python
# servidor.py: atiende muchos clientes con asyncio
import asyncio, json

async def handle(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    while line := await reader.readline():
        req = json.loads(line)
        res = {"id": req["id"], "result": sum(req["numbers"])}
        writer.write(json.dumps(res).encode() + b"\n")
        await writer.drain()
    writer.close()

async def main():
    server = await asyncio.start_server(handle, "127.0.0.1", 9000)
    async with server:
        await server.serve_forever()

asyncio.run(main())
```

```python
# cliente.py, con reintentos
import json, socket, time

def call(numbers, attempts=3):
    for n in range(attempts):
        try:
            with socket.create_connection(("127.0.0.1", 9000), timeout=5) as s:
                s.sendall(json.dumps({"id": 1, "numbers": numbers}).encode() + b"\n")
                return json.loads(s.makefile("rb").readline())
        except OSError:
            if n == attempts - 1:
                raise
            time.sleep(2 ** n)

print(call([1, 2, 3]))
```

Para repartir trabajo entre máquinas sin escribir el protocolo, `multiprocessing.managers` publica colas en red. Usa pickle: **solo en redes de confianza** y con clave.

```python
import os
from multiprocessing.managers import BaseManager
from queue import Queue

tasks: Queue = Queue()

def get_tasks():
    return tasks

class Manager(BaseManager):
    pass

Manager.register("tasks", callable=get_tasks)

if __name__ == "__main__":
    key = os.environ["CLUSTER_KEY"].encode()
    m = Manager(address=("127.0.0.1", 50000), authkey=key)
    m.get_server().serve_forever()
    # En cada trabajador: Manager.register("tasks"); m.connect(); m.tasks().get()
```

## Dask: datos y tareas en un clúster

Dask parte arrays, tablas y funciones en trozos y construye un **grafo de tareas**. Nada se calcula hasta llamar a `compute()`: entonces un **planificador** reparte el grafo entre trabajadores, en tu equipo o en un clúster. Sirve cuando los datos no caben en memoria o hay muchas tareas independientes.

- Ajusta el tamaño del trozo: decenas o cientos de MB. Con trozos diminutos manda el coste del planificador, de en torno a un milisegundo por tarea.
- Calcula varios resultados en **un solo** `compute(a, b)`, para compartir el trabajo común.
- `persist()` deja el resultado en la memoria del clúster.
- Evita las mezclas completas (`shuffle`, `merge` por columnas sin índice): mueven todos los datos por la red.

```python
import dask
import dask.array as da
from dask.distributed import Client, as_completed

def slow_square(x: int) -> int:
    return x * x

if __name__ == "__main__":
    # Local: 4 procesos. En un clúster: Client("tcp://planificador:8786")
    with Client(n_workers=4, threads_per_worker=1) as client:
        x = da.random.random((4000, 4000), chunks=(1000, 1000))
        mean, std = dask.compute(x.mean(), x.std())        # un único recorrido
        print(round(float(mean), 2), round(float(std), 2))

        futures = client.map(slow_square, range(20))       # empieza ya, sin compute()
        print(sum(f.result() for f in as_completed(futures)))

        # Grafo a medida con dependencias
        load = dask.delayed(lambda i: list(range(i)))
        total = dask.delayed(sum)([dask.delayed(len)(load(i)) for i in range(5)])
        print(total.compute())                             # 10
```

```bash
dask scheduler                              # en una máquina; puerto 8786, panel en el 8787
dask worker tcp://planificador:8786 --nworkers 4     # en cada nodo
```

## Ray: tareas y actores distribuidos

Ray convierte funciones en **tareas** remotas y clases en **actores**, procesos con estado que atienden sus llamadas de una en una. Los resultados van a un almacén de objetos compartido: `remote()` devuelve una **referencia** al momento y `ray.get` espera el valor. Es habitual en aprendizaje automático.

- Pasa los datos grandes una sola vez con `ray.put` y reparte la referencia.
- No llames a `ray.get` dentro del bucle que lanza las tareas: las pondrías en serie.
- Si un nodo cae, Ray repite sus tareas: hazlas **idempotentes**. El estado de un actor se pierde salvo que lo guardes.

```python
import numpy as np
import ray

@ray.remote
def part_sum(data: np.ndarray, lo: int, hi: int) -> float:
    return float(data[lo:hi].sum())         # lee el objeto compartido sin copiarlo

@ray.remote
class Counter:
    def __init__(self) -> None:
        self.n = 0

    def add(self, k: int) -> int:
        self.n += k                         # sin locks: una llamada cada vez
        return self.n

if __name__ == "__main__":
    ray.init(num_cpus=4)                    # en un clúster: ray.init(address="auto")
    ref = ray.put(np.ones(1_000_000))
    parts = [part_sum.remote(ref, i, i + 250_000) for i in range(0, 1_000_000, 250_000)]
    print(sum(ray.get(parts)))              # 1000000.0

    counter = Counter.remote()
    print(ray.get([counter.add.remote(1) for _ in range(3)]))    # [1, 2, 3]

    pending = [part_sum.remote(ref, 0, n) for n in (10, 20, 30)]
    while pending:                          # procesar según terminan
        done, pending = ray.wait(pending, num_returns=1)
        print(ray.get(done[0]))
    ray.shutdown()
```

**Cuál elegir.** Tablas y arrays más grandes que la memoria: Dask. Tareas heterogéneas, servicios con estado o entrenamiento: Ray. Cálculo científico muy acoplado, con comunicación constante entre procesos: MPI.

## MPI con mpi4py

**MPI** es el estándar de computación distribuida en clústeres. Se lanzan `p` procesos del mismo programa; cada uno conoce su número (**rank**) y el total (**size**) y decide qué hacer. Las operaciones **colectivas** las deben llamar todos los procesos.

- Métodos en minúscula (`send`, `bcast`): objetos Python con pickle.
- Métodos en mayúscula (`Send`, `Bcast`): buffers como arrays NumPy, mucho más rápidos.
- `scatter` reparte, `gather` recoge, `reduce` combina, `allreduce` combina y entrega a todos.

```bash
pip install mpi4py numpy       # requiere una implementación MPI (Open MPI o MPICH)
mpiexec -n 4 python pi.py
```

```python
# pi.py: integra 4/(1+x^2) entre 0 y 1
from mpi4py import MPI
import numpy as np

comm = MPI.COMM_WORLD
rank, size = comm.Get_rank(), comm.Get_size()

n = comm.bcast(10_000_000 if rank == 0 else None, root=0)
x = (np.arange(rank, n, size) + 0.5) / n     # reparto cíclico
local = np.sum(4.0 / (1.0 + x * x)) / n

pi = comm.reduce(local, op=MPI.SUM, root=0)
if rank == 0:
    print(pi)

# Punto a punto
if size > 1:
    if rank == 0:
        comm.send({"job": 1}, dest=1, tag=7)
    elif rank == 1:
        print(comm.recv(source=0, tag=7))

# Buffers
data = np.arange(size * 4, dtype="d") if rank == 0 else None
part = np.empty(4, dtype="d")
comm.Scatter(data, part, root=0)
total = np.zeros(1)
comm.Allreduce(np.array([part.sum()]), total, op=MPI.SUM)
```

## Novedades de Python 3.15

- `lazy import` retrasa la carga del módulo hasta su primer uso.
- `frozendict` es un diccionario inmutable.
- `*` y `**` se permiten dentro de comprensiones.
- UTF-8 es la codificación por defecto.

```python
lazy import json

config = frozendict(host="localhost", port=5432)
flat = [*sub for sub in [[1, 2], [3]]]     # [1, 2, 3]
print(json.dumps(flat))
```

## Trampas habituales

| Trampa | Qué pasa | Solución |
| --- | --- | --- |
| `def f(x=[])` | La lista se comparte entre llamadas | `x=None` y crearla dentro |
| `lambda: i` en un bucle | Todas ven el último `i` | `lambda i=i: i` |
| `except:` sin tipo | Captura hasta `Ctrl+C` | `except TipoConcreto` |
| `is` con números o textos | Funciona a veces, por caché | `==` |
| Cambiar la colección que recorres | Se saltan elementos o da error | Recorrer una copia |
| `round(2.5)` | Da 2: redondea al par | `decimal` con `ROUND_HALF_UP` |
| `float` para dinero | Errores de redondeo | `decimal.Decimal` |
| `datetime.now()` sin zona | Comparaciones y sumas erróneas | `datetime.now(timezone.utc)` |
| Bloquear dentro de `asyncio` | Se para todo el bucle | `await asyncio.to_thread(...)` |
| Procesos sin `__main__` | Error o creación en bucle al usar `spawn` | `if __name__ == "__main__":` |

```python
from decimal import ROUND_HALF_UP, Decimal

fs = [lambda: i for i in range(3)]
print([f() for f in fs])                    # [2, 2, 2]
fs = [lambda i=i: i for i in range(3)]
print([f() for f in fs])                    # [0, 1, 2]

print(round(2.5), Decimal("2.5").quantize(Decimal("1"), ROUND_HALF_UP))   # 2 3
print(0.1 + 0.2, Decimal("0.1") + Decimal("0.2"))
```
