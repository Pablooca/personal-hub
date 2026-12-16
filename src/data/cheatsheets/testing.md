## Qué probar y dónde

Prueba **comportamiento**, no implementación: un test que se rompe al refactorizar sin cambiar el resultado estorba.

| Nivel | Qué comprueba | Velocidad | Cuántos |
| --- | --- | --- | --- |
| Unitario | Reglas de negocio, casos límite | Milisegundos | La mayoría |
| Integración | SQL, HTTP, serialización, con dependencias reales | Segundos | Uno por adaptador y camino |
| Extremo a extremo | Que las piezas encajan | Minutos | Muy pocos |
| Propiedades / fuzzing | Entradas que no se te ocurren | Variable | Parsers, formatos, algoritmos |

```bash
uv run pytest -x --lf              # para al primer fallo y empieza por los que fallaron
uv run pytest -k "total and not iva" -vv
uv run pytest --durations=10       # los más lentos
uv run pytest --cov --cov-report=term-missing
```

## pytest: fixtures

Una fixture prepara algo y lo limpia tras el `yield`, también si el test falla. El `scope` decide cuánto se reutiliza.

| Scope | Para |
| --- | --- |
| `function` (por defecto) | Datos que el test modifica |
| `module` / `session` | Recursos caros: contenedores, modelos |

```python
# tests/conftest.py: disponible en todos los tests sin importarlo
import sqlite3
from collections.abc import Iterator
from pathlib import Path

import pytest


@pytest.fixture
def db(tmp_path: Path) -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(tmp_path / "test.db")
    conn.execute("CREATE TABLE users (name TEXT UNIQUE)")
    yield conn
    conn.close()


@pytest.fixture
def make_user(db: sqlite3.Connection):
    """Fábrica: cada test crea justo los datos que necesita."""
    def make(name: str = "ada") -> str:
        db.execute("INSERT INTO users VALUES (?)", (name,))
        return name
    return make


def test_names_are_unique(db, make_user) -> None:
    make_user("ada")
    with pytest.raises(sqlite3.IntegrityError, match="UNIQUE"):
        make_user("ada")
```

## pytest: parametrizar

Un caso por fila, con su nombre. Mejor que un bucle: se ven todos los fallos y no solo el primero.

```python
import pytest


def parse_size(text: str) -> int:
    units = {"": 1, "K": 1024, "M": 1024**2}
    digits = text.rstrip("KM")
    if not digits.isdecimal() or text[len(digits):] not in units:
        raise ValueError(f"tamaño no válido: {text!r}")
    return int(digits) * units[text[len(digits):]]


@pytest.mark.parametrize(
    ("text", "expected"),
    [("0", 0), ("10K", 10_240), pytest.param("2M", 2_097_152, id="megas")],
)
def test_valid(text: str, expected: int) -> None:
    assert parse_size(text) == expected


@pytest.mark.parametrize("text", ["", "K", "-1", "1KM", "1.5M"])
def test_invalid(text: str) -> None:
    with pytest.raises(ValueError, match="no válido"):
        parse_size(text)
```

## pytest: mocks sin abusar

Sustituye solo los **límites** del sistema: red, reloj, azar. Lo demás, real o con un doble sencillo escrito a mano.

| Doble | Cuándo |
| --- | --- |
| Falso en memoria | Repositorios y puertos propios. Primera opción |
| `monkeypatch` | Variables de entorno, atributos, carpeta actual |
| `mock.create_autospec` | Comprobar una llamada; respeta la firma real |
| Servidor o contenedor real | SQL y protocolos: un mock no encuentra errores de SQL |

```python
import os
from unittest import mock

import pytest


class Mailer:
    def send(self, to: str, body: str) -> None: ...


def notify(mailer: Mailer, users: list[str]) -> int:
    for user in users:
        mailer.send(user, body=f"Hola desde {os.environ['APP_NAME']}")
    return len(users)


def test_notify(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_NAME", "hub")
    mailer = mock.create_autospec(Mailer, instance=True)
    assert notify(mailer, ["a@x.es"]) == 1
    mailer.send.assert_called_once_with("a@x.es", body="Hola desde hub")
    # Con mock.patch, parchea donde SE USA: "mi_app.servicio.fetch", no "lib.fetch".
```

## JUnit 5

La API es `org.junit.jupiter`. JUnit 6 la mantiene, así que estos tests sirven en ambas versiones.

| Anotación | Para |
| --- | --- |
| `@BeforeEach` / `@AfterEach` | Preparar y limpiar cada test |
| `@ParameterizedTest` con `@CsvSource`, `@MethodSource` | Un caso por fila |
| `@Nested` | Agrupar por contexto |
| `@TempDir` | Carpeta temporal que se borra sola |
| `@Timeout(5)` | Cortar un bloqueo |

```java
import static org.assertj.core.api.Assertions.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PriceTest {
    static BigDecimal withVat(BigDecimal net, int vat) {
        if (vat < 0) throw new IllegalArgumentException("IVA negativo");
        return net.multiply(BigDecimal.valueOf(100 + vat)).movePointLeft(2);
    }

    @ParameterizedTest(name = "{0} con {1} % = {2}")
    @CsvSource({"100, 21, 121.00", "10, 0, 10.00"})
    void addsVat(BigDecimal net, int vat, BigDecimal expected) {
        assertThat(withVat(net, vat)).isEqualByComparingTo(expected);
    }

    @Test
    void rejectsNegativeVat() {
        assertThatIllegalArgumentException().isThrownBy(() -> withVat(BigDecimal.ONE, -1));
    }
}
```

## Testcontainers

Levanta la dependencia real en Docker, la misma versión que en producción. Un contenedor por sesión y datos limpios por test.

```python
import pytest
from alembic import command
from alembic.config import Config
from testcontainers.community.postgres import PostgresContainer


@pytest.fixture(scope="session")
def database():
    with PostgresContainer("postgres:18-alpine") as pg, pytest.MonkeyPatch.context() as env:
        env.setenv("DB_HOST", pg.get_container_host_ip())
        env.setenv("DB_PORT", str(pg.get_exposed_port(5432)))
        command.upgrade(Config("alembic.ini"), "head")     # prueba también las migraciones
        yield
```

```java
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class OrderApiIT {
    @Container
    @ServiceConnection                       // configura el datasource solo
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18-alpine");

    @Autowired MockMvcTester mvc;

    @Test
    void readiness() {
        assertThat(mvc.get().uri("/actuator/health/readiness")).hasStatusOk();
    }
}
```

## gdb

Compila con `-g -Og`. Para un fallo ya ocurrido, abre el volcado (core): tiene la pila y las variables del momento.

| Orden | Efecto |
| --- | --- |
| `b archivo.c:42 if n > 10` | Punto de parada con condición |
| `watch v->len` | Parar cuando cambie ese valor |
| `bt full` | Pila con variables locales |
| `frame 2`, `info locals` | Moverse por la pila |
| `p *v@10`, `p/x flags` | Array de 10 elementos; en hexadecimal |
| `thread apply all bt` | Pilas de todos los hilos: interbloqueos |

```bash
gdb --args ./app datos.csv
gdb -batch -ex run -ex "bt full" --args ./app datos.csv      # en un script o en el CI

ulimit -c unlimited && ./app; coredumpctl gdb                # Linux con systemd
gdb -p "$(pgrep -n app)" -batch -ex "thread apply all bt"    # proceso colgado
```

## valgrind y sanitizers

Los **sanitizers** son la primera opción: unas 2 veces más lentos, frente a las 20 o más de valgrind. Valgrind sirve cuando no puedes recompilar y para leer memoria sin inicializar.

| Error | Herramienta |
| --- | --- |
| Fuera de rango, uso tras `free`, fugas | ASan (`-fsanitize=address`) |
| Desbordamiento con signo, desplazamientos | UBSan (`-fsanitize=undefined`) |
| Carreras de datos | TSan (`-fsanitize=thread`) o `valgrind --tool=helgrind` |
| Memoria sin inicializar | Valgrind, o MSan con Clang |

```bash
gcc -g -O1 -fsanitize=address,undefined -fno-omit-frame-pointer app.c -o app
ASAN_OPTIONS=detect_leaks=1 UBSAN_OPTIONS=halt_on_error=1:print_stacktrace=1 ./app

valgrind --leak-check=full --track-origins=yes --error-exitcode=1 ./app
valgrind --tool=massif ./app && ms_print massif.out.*      # memoria a lo largo del tiempo
```

## Perfilar Python, C y Java

Mide antes de tocar nada, con datos reales y en modo optimizado. Un perfil por **muestreo** apenas altera el resultado.

| Lenguaje | CPU | Memoria |
| --- | --- | --- |
| Python | `py-spy`, `cProfile` | `tracemalloc`, `memray` |
| C | `perf` | `massif`, `heaptrack` |
| Java | JFR, async-profiler | `jcmd GC.class_histogram`, volcado con `jmap` |

```bash
uvx py-spy record -o perfil.svg --native -- python app.py    # incluye extensiones en C
uvx py-spy dump --pid 1234                                   # qué hace ahora mismo
python -m cProfile -s cumtime app.py | head -30

perf record -g ./app && perf report
perf stat -e cycles,instructions,cache-misses,branch-misses ./app

java -XX:StartFlightRecording=duration=60s,filename=rec.jfr -jar app.jar
jfr summary rec.jfr
jcmd <pid> Thread.print
```

## CUDA: Nsight Systems y Nsight Compute

Empieza siempre por **Systems**: enseña la línea de tiempo entera. Solo cuando sepas qué kernel domina, ábrelo con **Compute**.

| | Nsight Systems (`nsys`) | Nsight Compute (`ncu`) |
| --- | --- | --- |
| Pregunta | Dónde se va el tiempo | Por qué este kernel es lento |
| Mira | GPU parada, copias, CPU, varias GPU | Ocupación, ancho de banda, esperas por línea |
| Coste | Bajo | Alto: repite el kernel varias veces |
| Síntoma y arreglo | Huecos entre kernels: copias asíncronas, más trabajo por lote | Muchas esperas de memoria: acceso coalescente, SoA |

```bash
nsys profile -t cuda,nvtx,osrt --stats=true -o informe ./app
nsys stats informe.nsys-rep

nvcc -O3 --generate-line-info app.cu -o app          # relaciona métricas y líneas
ncu --set full --kernel-name axpy --launch-count 3 -o kernel ./app
ncu-ui kernel.ncu-rep

compute-sanitizer --tool memcheck ./app              # fuera de rango en la GPU
compute-sanitizer --tool racecheck ./app             # carreras en memoria compartida
```

```cpp
#include <nvtx3/nvToolsExt.h>

void epoch() {
    nvtxRangePushA("carga");       // aparece con su nombre en la línea de tiempo
    // leer y copiar datos
    nvtxRangePop();
}
```
