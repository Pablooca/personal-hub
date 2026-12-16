## Configuración validada al arrancar

Si falta una variable, el proceso debe morir **al arrancar** y con un mensaje claro. `SecretStr` evita que la contraseña salga en un log.

```python
from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="APP_", env_file=".env", extra="ignore")

    db_url: SecretStr                              # obligatoria: APP_DB_URL
    workers: int = Field(default=4, ge=1, le=64)
    debug: bool = False


@lru_cache
def get_settings() -> Settings:
    return Settings()


if __name__ == "__main__":
    print(get_settings())                          # db_url=SecretStr('**********') ...
```

## Logs en JSON con contexto

Un evento por línea y los datos en campos, no dentro del mensaje. El `request_id` viaja en un `ContextVar`, que funciona con hilos y con `asyncio`.

```python
import json
import logging
import sys
from contextvars import ContextVar
from datetime import UTC, datetime

request_id: ContextVar[str | None] = ContextVar("request_id", default=None)
_STANDARD = set(vars(logging.makeLogRecord({}))) | {"message", "asctime"}


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "ts": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
            "request_id": request_id.get(),
            **{k: v for k, v in vars(record).items() if k not in _STANDARD},
        }
        if record.exc_info:
            entry["exc"] = self.formatException(record.exc_info)
        return json.dumps(entry, ensure_ascii=False, default=str)


def setup_logging(level: str = "INFO") -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    logging.basicConfig(level=level, handlers=[handler], force=True)


setup_logging()
request_id.set("a1b2")
logging.getLogger("orders").info("pedido creado", extra={"order_id": 42, "ms": 12.5})
```

## Reintentos con espera exponencial y azar

El azar evita que todos los clientes reintenten a la vez. Reintenta **solo** errores pasajeros y operaciones idempotentes, y con un tope total de tiempo.

```python
import functools
import random
import time
from collections.abc import Callable


def retry[**P, R](
    *errors: type[Exception],
    attempts: int = 5,
    base: float = 0.2,
    cap: float = 10.0,
    deadline: float = 30.0,
) -> Callable[[Callable[P, R]], Callable[P, R]]:
    def decorate(fn: Callable[P, R]) -> Callable[P, R]:
        @functools.wraps(fn)
        def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
            start = time.monotonic()
            for attempt in range(1, attempts + 1):
                try:
                    return fn(*args, **kwargs)
                except errors:
                    wait = random.uniform(0, min(cap, base * 2**attempt))
                    if attempt == attempts or time.monotonic() - start + wait > deadline:
                        raise
                    time.sleep(wait)
            raise AssertionError("inalcanzable")
        return wrapper
    return decorate


calls = 0


@retry(ConnectionError, base=0.001)
def flaky() -> str:
    global calls
    calls += 1
    if calls < 3:
        raise ConnectionError
    return "ok"


assert flaky() == "ok" and calls == 3
```

## Muchas peticiones HTTP a la vez, con límite

Un solo cliente (reutiliza conexiones), tiempos máximos explícitos y un semáforo. `TaskGroup` cancela el resto si una falla; aquí cada tarea captura su error para no perder las demás.

```python
import asyncio

import httpx


async def fetch_all(urls: list[str], limit: int = 20) -> dict[str, bytes | Exception]:
    results: dict[str, bytes | Exception] = {}
    slots = asyncio.Semaphore(limit)
    timeout = httpx.Timeout(10, connect=3)

    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
        async def one(url: str) -> None:
            async with slots:
                try:
                    response = await client.get(url)
                    response.raise_for_status()
                    results[url] = response.content
                except httpx.HTTPError as error:
                    results[url] = error

        async with asyncio.TaskGroup() as group:
            for url in urls:
                group.create_task(one(url))
    return results


if __name__ == "__main__":
    for url, result in asyncio.run(fetch_all(["https://example.com", "https://x.invalid"])).items():
        print(url, result if isinstance(result, Exception) else len(result))
```

## Productor y consumidores con cola limitada

La cola con `maxsize` frena al productor cuando los consumidores no dan abasto: memoria constante. `shutdown()` (Python 3.13) cierra sin valores centinela.

```python
import asyncio
from collections.abc import AsyncIterator, Awaitable, Callable


async def process[T](
    source: AsyncIterator[T], work: Callable[[T], Awaitable[None]], workers: int = 4
) -> None:
    queue: asyncio.Queue[T] = asyncio.Queue(maxsize=workers * 2)

    async def consume() -> None:
        while True:
            try:
                item = await queue.get()
            except asyncio.QueueShutDown:
                return
            await work(item)                   # si falla, TaskGroup lo cancela todo

    async with asyncio.TaskGroup() as group:
        for _ in range(workers):
            group.create_task(consume())
        async for item in source:
            await queue.put(item)
        queue.shutdown()                       # los consumidores terminan lo pendiente


async def main() -> None:
    async def numbers() -> AsyncIterator[int]:
        for n in range(10):
            yield n

    done: list[int] = []

    async def work(n: int) -> None:
        await asyncio.sleep(0.001)
        done.append(n)

    await process(numbers(), work)
    assert sorted(done) == list(range(10))


asyncio.run(main())
```

## Cálculo en varios procesos sin copiar los datos

Los procesos comparten el array por memoria compartida: solo viajan el nombre y los límites de cada trozo.

```python
from concurrent.futures import ProcessPoolExecutor
from multiprocessing.shared_memory import SharedMemory

import numpy as np


def work(name: str, shape: tuple[int, ...], start: int, stop: int) -> float:
    shm = SharedMemory(name=name)
    try:
        data = np.ndarray(shape, dtype=np.float64, buffer=shm.buf)
        result = float(np.sqrt(data[start:stop]).sum())
        del data                               # suelta la vista antes de cerrar
        return result
    finally:
        shm.close()


def parallel_sum(values: np.ndarray, workers: int = 4) -> float:
    shm = SharedMemory(create=True, size=values.nbytes)
    try:
        shared = np.ndarray(values.shape, dtype=np.float64, buffer=shm.buf)
        shared[:] = values
        del shared
        edges = np.linspace(0, len(values), workers + 1, dtype=int).tolist()
        with ProcessPoolExecutor(workers) as pool:
            jobs = [pool.submit(work, shm.name, values.shape, a, b)
                    for a, b in zip(edges, edges[1:], strict=False)]
            return sum(j.result() for j in jobs)
    finally:
        shm.close()
        shm.unlink()


if __name__ == "__main__":                     # obligatorio con spawn y forkserver
    x = np.arange(1_000_000, dtype=np.float64)
    assert np.isclose(parallel_sum(x), np.sqrt(x).sum())
```

## Parada ordenada

Docker y Kubernetes envían SIGTERM y, unos segundos después, SIGKILL. Al recibirla: deja de coger trabajo, termina el actual y sal.

```python
import signal
import threading
import time

stop = threading.Event()


def request_stop(signum: int, _frame: object) -> None:
    stop.set()                                 # nada más: un manejador debe ser mínimo


def run(poll: float = 1.0) -> None:
    signal.signal(signal.SIGTERM, request_stop)
    signal.signal(signal.SIGINT, request_stop)
    while not stop.is_set():
        worked = False                         # worked = take_and_run_one_job()
        if not worked:
            stop.wait(poll)                    # despierta al instante si llega la señal
    print("parada limpia")


if __name__ == "__main__":
    main = threading.main_thread().ident       # Python atiende las señales en el hilo principal
    threading.Timer(0.2, signal.pthread_kill, [main, signal.SIGTERM]).start()
    start = time.monotonic()
    run(poll=30)
    assert time.monotonic() - start < 5
```

## Escribir un archivo sin dejarlo a medias

Escribe en un temporal **de la misma carpeta** y renómbralo: el cambio es atómico. Quien lea verá el archivo viejo o el nuevo, nunca medio.

```python
import os
import tempfile
from pathlib import Path


def write_atomic(path: Path, data: bytes) -> None:
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.")
    try:
        with os.fdopen(fd, "wb") as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())            # sobrevive a un corte de luz
        Path(tmp).replace(path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


target = Path(tempfile.mkdtemp()) / "config.json"
write_atomic(target, b'{"v": 1}')
write_atomic(target, b'{"v": 2}')
assert target.read_bytes() == b'{"v": 2}' and len(list(target.parent.iterdir())) == 1
```

`mkstemp` crea el archivo con permisos 600: si otro usuario debe leerlo, ajústalos con `os.fchmod`.

## Transacción por petición y carga idempotente

El commit ocurre **antes** de responder, para que un 201 signifique «guardado». La clave natural con `ON CONFLICT` permite repetir una carga sin duplicar.

```python
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Engine
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

engine: Engine                                 # create_engine(..., pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    with Session(engine) as session, session.begin():
        yield session                          # commit si todo va bien; rollback si hay error


SessionDep = Annotated[Session, Depends(get_session, scope="function")]


def upsert(session: Session, table, rows: list[dict], key: list[str]) -> None:
    stmt = insert(table).values(rows)          # sin claves repetidas dentro de `rows`
    changes = {c.name: stmt.excluded[c.name] for c in table.columns if c.name not in key}
    session.execute(stmt.on_conflict_do_update(index_elements=key, set_=changes))
```
