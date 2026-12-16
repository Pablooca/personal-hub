## Elegir una arquitectura

Empieza por lo más simple que separe las reglas de negocio del resto. Pasar de un monolito ordenado a servicios es fácil; volver atrás, no.

| Arquitectura | Encaja cuando | No compensa si |
| --- | --- | --- |
| Script o capas sencillas | CRUD, herramienta interna, prototipo | Hay reglas complejas |
| Hexagonal | Reglas propias, varias entradas o proveedores | Solo mueves datos de un formulario a una tabla |
| Monolito modular | Varios dominios y un equipo pequeño | Los módulos necesitan escalar por separado |
| Microservicios | Equipos independientes, escalado muy distinto | Es un proyecto personal o un solo equipo |
| Eventos | Muchos consumidores, picos, trabajo diferido | Necesitas la respuesta al momento |
| Pipeline de datos | Transformaciones por lotes o en flujo | Hay mucha interacción con el usuario |

```text
¿Hay reglas de negocio de verdad?  no -> capas sencillas
  sí -> ¿más de un equipo o escalado muy distinto por partes?
          no -> monolito modular, hexagonal en los módulos complejos
          sí -> servicios, uno por dominio, cada uno con su base de datos
```

## Hexagonal y Clean Architecture

El núcleo define **puertos** (interfaces) y no conoce ni HTTP ni SQL. Los **adaptadores** dependen del núcleo, nunca al revés.

| Capa | Contiene | Puede importar |
| --- | --- | --- |
| `domain` | Entidades, reglas, errores de negocio | Nada |
| `application` | Casos de uso y puertos | `domain` |
| `adapter.in` | HTTP, CLI, consumidores de cola | `application`, `domain` |
| `adapter.out` | Base de datos, APIs externas | `application`, `domain` |
| `config` | Composición | Todo |

```text
# Java: Spring Boot (template-java-microservice)
src/main/java/com/acme/billing/
  domain/                 Order.java, OrderNotFoundException.java
  application/            OrderService.java
    port/                 OrderRepository.java
  adapter/in/web/         OrderController.java, ApiExceptionHandler.java
  adapter/out/persistence/  JdbcOrderRepository.java
  config/                 ApplicationConfig.java
src/main/resources/db/migration/   V1__orders.sql

# Python: FastAPI
src/billing/
  domain/                 orders.py, errors.py
  application/            place_order.py, ports.py
  adapters/               http.py, postgres.py
  settings.py
  main.py                 composición y arranque
tests/unit/  tests/integration/
```

Señales de que se ha roto: anotaciones del ORM en `domain`, un controlador que llama al repositorio, o un caso de uso que devuelve códigos HTTP.

## Hacer cumplir las reglas

Una regla que nadie comprueba dura dos semanas. Ponla en los tests o en el linter.

| Lenguaje | Herramienta |
| --- | --- |
| Java | ArchUnit, en un test más |
| Python | `import-linter`, en el CI y en `pre-commit` |
| C | Carpetas `include/` públicas y objetivos de CMake con `PRIVATE` |

```java
@AnalyzeClasses(packages = "com.acme.billing", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {
    @ArchTest
    static final ArchRule LAYERS = onionArchitecture()
            .domainModels("..domain..")
            .domainServices("..domain..")
            .applicationServices("..application..", "..config..")
            .adapter("web", "..adapter.in.web..")
            .adapter("persistence", "..adapter.out.persistence..");

    @ArchTest
    static final ArchRule CORE_WITHOUT_FRAMEWORKS = noClasses()
            .that().resideInAnyPackage("..domain..", "..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("org.springframework..", "jakarta..", "java.sql..");
}
```

```toml
# pyproject.toml; se ejecuta con: uv run lint-imports
[tool.importlinter]
root_package = "billing"

[[tool.importlinter.contracts]]
name = "capas"
type = "layers"
layers = ["billing.main", "billing.adapters", "billing.application", "billing.domain"]
```

## Pipeline de datos, ML y HPC

Cuatro etapas con un contrato de datos entre ellas. Cada una se puede repetir sola, y el cálculo nativo no sabe de dónde vienen los datos.

| Etapa | Responsabilidad | Regla |
| --- | --- | --- |
| Ingesta | Traer y guardar lo original | Inmutable: nunca se corrige lo recibido |
| Proceso | Validar, limpiar, calcular (C, Cython, CUDA) | Funciones puras sobre arrays |
| Inferencia | Modelo versionado y sus predicciones | Guarda versión de datos y de modelo |
| API | Servir resultados | No calcula nada pesado |

```text
native/                   C y CUDA con una interfaz común; sin Python
  include/kernels.h
  src/cpu.c  src/gpu.cu
  tests/
src/motor/
  _core.pyx               enlace: tipos, GIL y errores
  api.py                  valida y elige CPU o GPU
  ingest/                 lectores; única etapa con red
  features/               array -> array
  inference/              carga del modelo y predicción por lotes
  serving/                FastAPI
data/                     fuera de git: raw/ -> clean/ -> features/
models/                   fuera de git: nombre/versión/
benchmarks/
```

```python
from pathlib import Path


def stage_output(root: Path, stage: str, version: str, key: str) -> Path:
    """Ruta determinista: repetir la etapa sobrescribe lo mismo y nunca duplica."""
    return root / stage / f"v={version}" / f"{key}.parquet"


assert str(stage_output(Path("data"), "clean", "3", "2026-01-01")) == "data/clean/v=3/2026-01-01.parquet"
```

## Monorepo de datos y API

Un repositorio cuando las piezas **se despliegan juntas** o comparten esquema. Las aplicaciones no se importan entre sí: lo común baja a `packages/`.

```text
# template-data-fullstack
apps/api/                 HTTP
apps/web/                 frontend, si lo hay
pipelines/ingest/         cargas
packages/core/            configuración, modelos y repositorios
migrations/               un solo historial para toda la base
compose.yaml  uv.lock  .github/workflows/ci.yml
```

| Monorepo | Varios repositorios |
| --- | --- |
| Un cambio atómico en API, carga y esquema | Permisos y ritmos independientes |
| Un CI, que hay que filtrar por rutas al crecer | Publicar y versionar lo común |

```toml
# pyproject.toml de la raíz
[tool.uv.workspace]
members = ["apps/*", "packages/*", "pipelines/*"]

[tool.uv.sources]
hub-core = { workspace = true }
```

## Fiabilidad entre servicios

La red falla, se repite y llega tarde. Elige según lo que puedas permitirte perder.

| Patrón | Resuelve | Coste |
| --- | --- | --- |
| Timeout | Esperas infinitas | Elegir bien el valor |
| Reintento con espera exponencial y azar | Fallos pasajeros | Solo en operaciones idempotentes |
| Clave de idempotencia | Peticiones repetidas | Guardar claves y respuestas |
| Circuit breaker | Insistir a un servicio caído | Un estado más que vigilar |
| Outbox | Guardar y publicar sin perder el evento | Una tabla y un publicador |
| Saga | Transacción entre varios servicios | Operaciones de compensación |
| Cola de descartes (DLQ) | Un mensaje malo que bloquea al resto | Alguien debe revisarla |

Entrega **exactamente una vez** no existe de extremo a extremo: se entrega al menos una vez y el consumidor descarta repetidos.

```sql
-- Consumidor idempotente: el registro y el efecto, en la misma transacción
BEGIN;
INSERT INTO processed_messages (id) VALUES ('evt-42') ON CONFLICT DO NOTHING;
-- 0 filas: ya se procesó; termina sin repetir el efecto
UPDATE stock SET units = units - 1 WHERE sku = 'A1';
COMMIT;
```

## Concurrencia: qué usar

Primero la naturaleza del trabajo: **esperar** (E/S) o **calcular** (CPU).

| Trabajo | Python | Java | C |
| --- | --- | --- | --- |
| Muchas esperas | `asyncio` | Hilos virtuales | `epoll` |
| Pocas esperas | `ThreadPoolExecutor` | Hilos virtuales | Hilos |
| Cálculo en un equipo | Numba, C con OpenMP, procesos | `ForkJoinPool`, streams paralelos | OpenMP |
| Cálculo masivo y regular | CUDA | CUDA por FFM | CUDA |
| Varios equipos | Dask, Ray, mpi4py | Kafka, Spark | MPI |

```python
def amdahl(parallel: float, workers: int) -> float:
    """Aceleración máxima: con un 90 % paralelo, 16 núcleos dan 6,4x y no 16x."""
    return 1 / ((1 - parallel) + parallel / workers)


assert round(amdahl(0.9, 16), 1) == 6.4
```

## Dónde guardar los datos

PostgreSQL por defecto. Añade otra pieza cuando una medida lo justifique, no por si acaso.

| Necesito | Primera opción | Cambia a |
| --- | --- | --- |
| Datos de la aplicación | PostgreSQL | |
| Aplicación local, un solo escritor | SQLite | PostgreSQL con varios escritores |
| Análisis sobre archivos | Parquet con DuckDB o Polars | Spark si no cabe en un equipo |
| Cola de trabajos | Tabla con `SKIP LOCKED` | Kafka o RabbitMQ con muchos consumidores |
| Caché | En memoria del proceso | Redis si hay varias instancias |
| Búsqueda de texto | `tsvector` o `pg_trgm` | OpenSearch |
| Vectores | `pgvector` | Base especializada con cientos de millones |
| Archivos grandes | Almacenamiento de objetos | |

```sql
-- Analizar Parquet sin cargar nada (DuckDB)
SELECT sensor, avg(value) AS mean
FROM read_parquet('data/clean/*.parquet', hive_partitioning = true)
GROUP BY sensor;
```

## ADR: registrar decisiones

Un ADR explica **por qué**, que es lo que el código no cuenta. Uno por decisión costosa de revertir, en `docs/adr/NNNN-titulo.md`. No se edita: si cambia la decisión, se escribe otro que lo sustituye.

| Merece un ADR | No lo merece |
| --- | --- |
| Base de datos, arquitectura, protocolo, licencia | Nombre de una variable |
| Descartar la opción evidente | Versión menor de una biblioteca |

```text
# 0003. Cola de trabajos en PostgreSQL

- Estado: aceptada            (propuesta | aceptada | sustituida por 0007)
- Fecha: 2026-12-16

## Contexto
Hay que enviar unos 200 informes al día fuera de la petición HTTP.
Ya operamos PostgreSQL y no hay nadie de guardia.

## Opciones
| Opción                  | A favor                      | En contra              |
| Tabla con SKIP LOCKED   | Sin piezas nuevas; atómica   | No escala a miles/s    |
| RabbitMQ                | Reintentos y DLQ incluidos   | Otro servicio que operar |

## Decisión
Tabla `jobs` con SKIP LOCKED, porque el volumen es bajo y el alta
del trabajo va en la misma transacción que el pedido.

## Consecuencias
Reintentos y limpieza son nuestros. Se revisa si pasamos de 50 trabajos/s.
```
