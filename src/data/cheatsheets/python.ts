import type { CheatSheet } from './types.ts'

export const PYTHON: CheatSheet = {
  id: 'python',
  name: 'Python',
  version: '3.15',
  docs: 'https://docs.python.org/3/',
  levels: {
    basico: [
      {
        title: 'Variables, tipos y f-strings',
        code: String.raw`n: int = 42
pi = 3.14159
name = "Ada"
print(f"{name}: {n:05d} {pi:.2f}")  # Ada: 00042 3.14
print(f"{n = }")                    # n = 42`,
      },
      {
        title: 'Listas, tuplas, diccionarios y conjuntos',
        code: String.raw`nums = [3, 1, 2]
nums.append(4)
print(sorted(nums), nums[-1], nums[1:3])

point = (1, 2)
x, y = point

ages = {"ana": 30}
ages["luis"] = 25
print(ages.get("eva", 0))

unique = {1, 2, 2, 3}  # {1, 2, 3}`,
      },
      {
        title: 'Control de flujo',
        code: String.raw`for i, v in enumerate(["a", "b"], start=1):
    print(i, v)

n = 5
while n > 0:
    n -= 1

label = "par" if n % 2 == 0 else "impar"`,
      },
      {
        title: 'Funciones',
        code: String.raw`def greet(name: str, /, *, punct: str = "!") -> str:
    """name solo posicional, punct solo por nombre."""
    return f"Hola, {name}{punct}"

greet("Ada", punct="?")`,
        note: 'No uses valores mutables como defecto (def f(x=[])): se comparten entre llamadas.',
      },
      {
        title: 'Archivos y excepciones',
        code: String.raw`from pathlib import Path

try:
    text = Path("datos.txt").read_text(encoding="utf-8")
except FileNotFoundError as e:
    print(f"No existe: {e.filename}")
else:
    print(len(text.splitlines()))
finally:
    print("fin")`,
        note: 'En 3.15 UTF-8 pasa a ser la codificación por defecto; indicarla sigue siendo lo portable.',
      },
    ],
    intermedio: [
      {
        title: 'Comprensiones y desempaquetado',
        code: String.raw`squares = [x * x for x in range(10) if x % 2 == 0]
index = {w: i for i, w in enumerate(["a", "b"])}

# Python 3.15: * y ** dentro de comprensiones
lists = [[1, 2], [3], [4, 5]]
flat = [*sub for sub in lists]          # [1, 2, 3, 4, 5]
merged = {**d for d in [{"a": 1}, {"b": 2}]}`,
      },
      {
        title: 'Dataclasses',
        code: String.raw`from dataclasses import dataclass, field

@dataclass(slots=True, order=True)
class Task:
    priority: int
    title: str = field(compare=False)
    tags: list[str] = field(default_factory=list, compare=False)

tasks = sorted([Task(2, "b"), Task(1, "a")])`,
      },
      {
        title: 'Generadores',
        code: String.raw`def chunks(seq, size):
    for i in range(0, len(seq), size):
        yield seq[i:i + size]

total = sum(len(c) for c in chunks(range(100), 8))`,
      },
      {
        title: 'Decoradores y gestores de contexto',
        code: String.raw`from contextlib import contextmanager
from functools import wraps
from time import perf_counter

def logged(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        print(f"-> {fn.__name__}")
        return fn(*args, **kwargs)
    return wrapper

@contextmanager
def timer(label):
    start = perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {perf_counter() - start:.3f}s")`,
      },
      {
        title: 'Pattern matching',
        code: String.raw`def describe(obj):
    match obj:
        case {"type": "point", "x": x, "y": y}:
            return f"punto {x},{y}"
        case [first, *rest]:
            return f"lista que empieza en {first}"
        case int() | float() if obj > 0:
            return "positivo"
        case _:
            return "otro"`,
      },
    ],
    avanzado: [
      {
        title: 'asyncio con TaskGroup y timeout',
        code: String.raw`import asyncio

async def fetch(i: int) -> int:
    await asyncio.sleep(0.1)
    return i * 2

async def main():
    async with asyncio.timeout(5):
        async with asyncio.TaskGroup() as tg:
            tasks = [tg.create_task(fetch(i)) for i in range(3)]
    print([t.result() for t in tasks])

asyncio.run(main())`,
        note: 'Si una tarea falla, el grupo cancela las demás y lanza un ExceptionGroup (se captura con except*).',
      },
      {
        title: 'Genéricos y protocolos',
        code: String.raw`from typing import Protocol

class Closable(Protocol):
    def close(self) -> None: ...

def first[T](items: list[T]) -> T:
    return items[0]

class Stack[T]:
    def __init__(self) -> None:
        self.items: list[T] = []

    def push(self, item: T) -> None:
        self.items.append(item)`,
        note: 'La sintaxis [T] existe desde 3.12.',
      },
      {
        title: 'Paralelismo con procesos',
        code: String.raw`from concurrent.futures import ProcessPoolExecutor

def work(n: int) -> int:
    return sum(i * i for i in range(n))

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(work, [10_000] * 8, chunksize=2)))`,
      },
      {
        title: 'Imports perezosos y frozendict (3.15)',
        code: String.raw`lazy import json
lazy from pathlib import Path

config = frozendict(host="localhost", port=5432)
cache = {config: "conexión"}   # hashable si sus valores lo son
data = json.loads('{"k": 1}')  # json se carga aquí`,
        note: 'lazy solo se permite a nivel de módulo. Antes de 3.15 es un error de sintaxis.',
      },
      {
        title: 'Perfilado y memoización',
        code: String.raw`from functools import cache

@cache
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)

# En la terminal:
#   python -m cProfile -s cumulative script.py
#   python -m timeit "sum(range(1000))"`,
      },
    ],
  },
}
