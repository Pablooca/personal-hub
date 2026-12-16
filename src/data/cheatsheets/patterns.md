## Elegir un patrón

Parte del síntoma, no del patrón. Si una función o un `dict` lo resuelve, no hace falta una jerarquía de clases.

| Síntoma en el código | Patrón |
| --- | --- |
| `if tipo == ...` repetido para elegir un cálculo | Strategy |
| Crear el objeto correcto exige conocer detalles o configuración | Factory |
| SQL repartido por la lógica de negocio | Repository |
| Una API externa impone sus nombres y errores a tu código | Adapter |
| Reintentos, métricas o caché copiados en varias funciones | Decorator |
| Clases que crean sus propias dependencias y no se pueden probar | Inyección de dependencias |
| Una acción dispara cada vez más efectos secundarios | Observer o eventos |

Cuándo **no**: una interfaz con una sola implementación y sin doble en los tests, o una abstracción para un segundo caso que aún no existe.

```python
# A menudo basta con un diccionario
SHIPPING = {"standard": 4.99, "express": 9.99}

def shipping(kind: str) -> float:
    try:
        return SHIPPING[kind]
    except KeyError:
        raise ValueError(f"envío desconocido: {kind}") from None
```

## Strategy

- **Problema:** un algoritmo cambia según el caso y los `if` se multiplican.
- **Úsalo cuando:** hay varias formas de hacer lo mismo y se eligen al ejecutar: precios, compresión, CPU o GPU.
- **Evítalo si:** solo hay dos casos estables.
- **Coste:** hay que buscar qué estrategia está activa para entender el flujo.

```python
from collections.abc import Callable
from decimal import Decimal

# En Python, una estrategia es una función. Sin clases.
type Discount = Callable[[Decimal], Decimal]


def percentage(pct: int) -> Discount:
    return lambda total: total * (100 - pct) / 100


def fixed(amount: Decimal) -> Discount:
    return lambda total: max(total - amount, Decimal(0))


def checkout(total: Decimal, discount: Discount = lambda t: t) -> Decimal:
    return discount(total).quantize(Decimal("0.01"))


assert checkout(Decimal(80), percentage(10)) == Decimal("72.00")
assert checkout(Decimal(5), fixed(Decimal(8))) == Decimal("0.00")
```

## Factory

- **Problema:** quien usa el objeto no debería saber qué clase concreta toca ni cómo se construye.
- **Úsalo cuando:** la elección depende de configuración, del equipo o de un tipo que llega de fuera.
- **Evítalo si:** solo envuelve un constructor.
- **Coste:** un registro global puede depender del orden de las importaciones.

```python
from collections.abc import Callable
from pathlib import Path
from typing import Protocol
import csv
import json


class Reader(Protocol):
    def read(self, path: Path) -> list[dict[str, str]]: ...


READERS: dict[str, Callable[[], Reader]] = {}


def reader(suffix: str) -> Callable[[type], type]:
    def register(cls: type) -> type:
        READERS[suffix] = cls
        return cls
    return register


@reader(".csv")
class CsvReader:
    def read(self, path: Path) -> list[dict[str, str]]:
        with path.open(newline="", encoding="utf-8") as f:
            return list(csv.DictReader(f))


@reader(".json")
class JsonReader:
    def read(self, path: Path) -> list[dict[str, str]]:
        return json.loads(path.read_text(encoding="utf-8"))


def reader_for(path: Path) -> Reader:
    if path.suffix not in READERS:
        raise ValueError(f"formato no admitido: {path.suffix}; opciones: {sorted(READERS)}")
    return READERS[path.suffix]()


assert isinstance(reader_for(Path("datos.csv")), CsvReader)
```

## Repository

- **Problema:** la lógica de negocio depende de SQL o del ORM y no se prueba sin base de datos.
- **Úsalo cuando:** hay reglas de negocio que merecen tests rápidos.
- **Evítalo si:** es un CRUD sin reglas: usa el ORM directamente.
- **Coste:** un método por consulta. No lo conviertas en un repositorio genérico con `save`, `find_all` y filtros libres.

La transacción la controla el **caso de uso**, no el repositorio: así puede abarcar varios.

```python
from dataclasses import dataclass, replace
from typing import Protocol


@dataclass(frozen=True)
class Account:
    id: str
    balance: int

    def withdraw(self, amount: int) -> "Account":
        if amount > self.balance:
            raise ValueError("saldo insuficiente")
        return replace(self, balance=self.balance - amount)


class Accounts(Protocol):                       # lo define el negocio
    def get(self, id: str) -> Account: ...
    def save(self, account: Account) -> None: ...


class InMemoryAccounts:                         # para los tests
    def __init__(self, *accounts: Account) -> None:
        self.rows = {a.id: a for a in accounts}

    def get(self, id: str) -> Account:
        return self.rows[id]

    def save(self, account: Account) -> None:
        self.rows[account.id] = account


def withdraw(accounts: Accounts, id: str, amount: int) -> Account:
    account = accounts.get(id).withdraw(amount)
    accounts.save(account)
    return account


repo = InMemoryAccounts(Account("a", 100))
assert withdraw(repo, "a", 30).balance == 70
```

## Adapter

- **Problema:** un servicio externo tiene su propio vocabulario, sus unidades y sus errores.
- **Úsalo cuando:** integras un SDK o una API que podría cambiar o caerse.
- **Evítalo si:** ya es una interfaz estándar que controlas.
- **Coste:** una capa de conversión que mantener.

Traduce en los dos sentidos: datos **y errores**. Nada del SDK debe cruzar el adaptador.

```java
import java.math.BigDecimal;
import java.util.Currency;

record Money(BigDecimal amount, Currency currency) {}

interface PaymentGateway {                                   // tu interfaz, tu lenguaje
    String charge(Money money, String token) throws PaymentException;
}

class PaymentException extends Exception {
    final boolean retryable;
    PaymentException(String message, boolean retryable, Throwable cause) {
        super(message, cause);
        this.retryable = retryable;
    }
}

class AcmeClient {                                           // SDK externo
    static class AcmeError extends RuntimeException { int code = 503; }
    String createCharge(long cents, String iso, String src) { return "ch_1"; }
}

class AcmeGateway implements PaymentGateway {
    private final AcmeClient client;
    AcmeGateway(AcmeClient client) { this.client = client; }

    @Override
    public String charge(Money money, String token) throws PaymentException {
        long cents = money.amount()
                .movePointRight(money.currency().getDefaultFractionDigits())
                .longValueExact();                           // falla si sobran decimales
        try {
            return client.createCharge(cents, money.currency().getCurrencyCode(), token);
        } catch (AcmeClient.AcmeError e) {
            throw new PaymentException("Acme rechazó el cobro", e.code >= 500, e);
        }
    }
}
```

## Decorator

- **Problema:** el mismo comportamiento técnico se repite alrededor de muchas operaciones.
- **Úsalo cuando:** añades reintentos, caché, métricas o permisos sin tocar la lógica.
- **Evítalo si:** altera el resultado de negocio: escóndelo y nadie sabrá de dónde sale.
- **Coste:** el **orden** importa. Caché fuera de reintentos no es lo mismo que al revés.

```python
import functools
import logging
import time
from collections.abc import Callable

log = logging.getLogger(__name__)


def timed[**P, R](fn: Callable[P, R]) -> Callable[P, R]:
    @functools.wraps(fn)                   # conserva nombre, firma y docstring
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            log.info("%s: %.1f ms", fn.__qualname__, (time.perf_counter() - start) * 1e3)
    return wrapper


@functools.lru_cache(maxsize=1024)         # fuera: un acierto de caché ni se mide
@timed
def rate(currency: str) -> float:
    return {"EUR": 1.0, "USD": 1.08}[currency]


assert rate("USD") == rate("USD") and rate.cache_info().hits == 1
```

En Java es una clase que implementa la misma interfaz y recibe otra: `new CachedGateway(new AcmeGateway(client))`.

## Singleton e inyección de dependencias

- **Problema:** hace falta **una** instancia compartida (pool, configuración), pero un acceso global esconde dependencias y complica los tests.
- **Solución:** crea una sola instancia en el arranque y **pásala por el constructor**. Única por composición, no por código.
- **Evita:** `getInstance()` y variables globales que cambian.
- **Coste:** un sitio, la raíz de composición, que conoce todas las clases.

| | Singleton clásico | Inyección |
| --- | --- | --- |
| Dependencias | Ocultas | En el constructor |
| En los tests | Estado compartido entre ellos | Un doble nuevo en cada uno |
| Cambiar la implementación | Tocar cada uso | Una línea en `main` |

```java
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

interface Notifier { void send(String message); }

class InvoiceService {
    private final Notifier notifier;
    private final Clock clock;                       // el reloj también se inyecta

    InvoiceService(Notifier notifier, Clock clock) {
        this.notifier = notifier;
        this.clock = clock;
    }

    void issue(String number) { notifier.send(number + " emitida el " + clock.instant()); }
}

class Main {
    public static void main(String[] args) {
        // Raíz de composición: en Spring, una clase @Configuration con @Bean
        new InvoiceService(System.out::println, Clock.systemUTC()).issue("F-1");

        // En un test: sin frameworks ni mocks
        List<String> sent = new ArrayList<>();
        new InvoiceService(sent::add, Clock.fixed(Instant.EPOCH, ZoneOffset.UTC)).issue("F-2");
        if (!sent.equals(List.of("F-2 emitida el 1970-01-01T00:00:00Z"))) throw new AssertionError(sent);
    }
}
```

## Observer y eventos

- **Problema:** al confirmar un pedido hay que avisar, facturar y actualizar métricas, y cada novedad toca el mismo método.
- **Úsalo cuando:** los efectos son secundarios y pueden crecer.
- **Evítalo si:** necesitas el resultado o un orden fijo: llama directamente.
- **Coste:** el flujo deja de leerse de arriba abajo.

| Variante | Si el proceso muere a mitad |
| --- | --- |
| Observer en memoria | Se pierde el evento |
| Evento tras el commit (`@TransactionalEventListener`) | Se pierde entre el commit y el envío |
| Tabla outbox y cola | No se pierde; puede repetirse: el consumidor debe ser idempotente |

```python
import logging
from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class OrderPlaced:
    order_id: int


class EventBus:
    def __init__(self) -> None:
        self._handlers: dict[type, list[Callable]] = defaultdict(list)

    def on[E](self, event: type[E], handler: Callable[[E], None]) -> None:
        self._handlers[event].append(handler)

    def publish(self, event: object) -> None:
        for handler in self._handlers[type(event)]:
            try:
                handler(event)
            except Exception:      # un observador roto no impide los demás
                log.exception("falló %r con %r", handler, event)


bus, seen = EventBus(), []
bus.on(OrderPlaced, lambda e: 1 / 0)
bus.on(OrderPlaced, lambda e: seen.append(e.order_id))
bus.publish(OrderPlaced(7))
assert seen == [7]
```
