## Qué plantilla elegir

Tres repositorios de GitHub marcados como plantilla. Son privados: solo funcionan con tu cuenta.

| Proyecto | Plantilla |
| --- | --- |
| Cálculo en Python con C, Cython o CUDA; bibliotecas y CLI | `template-python-hpc` |
| Solo C | `template-python-hpc`, quedándote con `native/` |
| Análisis o CLI de datos solo en Python | `template-python-hpc`, sin la parte nativa |
| Servicio en Java | `template-java-microservice` |
| API con base de datos y cargas de datos | `template-data-fullstack` |

```bash
gh repo list --json name,isTemplate -q '.[] | select(.isTemplate) | .name'
```

## template-python-hpc

Núcleo en C con interfaz común para CPU y GPU, enlace en Cython y API en Python que valida y elige el dispositivo. Incluye `uv`, `scikit-build-core`, `ruff`, `mypy`, `pytest`, sanitizers, Docker (CPU y CUDA) y CI.

- [ ] Crear el repositorio y ponerle nombre
- [ ] `make setup` y `make check` en verde
- [ ] Cambiar el kernel de ejemplo (`axpy`) por el tuyo: `.h`, `.c`, `.cu`, `.pyx` y `api.py`
- [ ] Medir con `make bench` antes de activar CUDA

```bash
gh repo create mi-motor --private --clone --template Pablooca/template-python-hpc
cd mi-motor && python3 scripts/rename.py mi-motor
uv lock && make setup && make check && make native

# Con GPU
docker build -t mi-motor:cuda --target cuda .
docker run --rm --gpus all mi-motor:cuda --device cuda
```

## template-java-microservice

Spring Boot hexagonal: pedidos de ejemplo con `JdbcClient`, Flyway y errores RFC 9457. ArchUnit comprueba las dependencias, Testcontainers prueba con PostgreSQL y el CI exige un 80 % de cobertura.

- [ ] Crear el repositorio y cambiar el paquete
- [ ] `./mvnw verify` en verde, con Docker en marcha
- [ ] Sustituir `Order` por tu agregado, empezando por sus tests
- [ ] Añadir autenticación antes de exponerlo

```bash
gh repo create billing --private --clone --template Pablooca/template-java-microservice
cd billing && scripts/rename.sh com.acme.billing
cp .env.example .env                       # y cambia la contraseña
./mvnw spotless:apply verify
docker compose up -d --build --wait db && docker compose up --build app
```

## template-data-fullstack

Monorepo con `uv workspace`: FastAPI, ingesta de CSV idempotente, SQLAlchemy, Alembic y Compose. Un test falla si los modelos y las migraciones no coinciden. No incluye frontend.

- [ ] Crear el repositorio y poner una contraseña en `.env`
- [ ] `make up`, `make ingest` y abrir `/docs`
- [ ] Cambiar `Measurement` por tu modelo y generar la migración
- [ ] Añadir autenticación antes de exponerlo

```bash
gh repo create mi-plataforma --private --clone --template Pablooca/template-data-fullstack
cd mi-plataforma && cp .env.example .env
make setup && make up && make ingest
curl -s localhost:8000/api/v1/measurements/summary
make revision m="añade unidad"
```

## Mantener las plantillas

Un proyecto creado desde una plantilla **no** recibe sus mejoras después. Si arreglas algo útil en un proyecto, llévalo también a la plantilla.

- [ ] Unir las actualizaciones mensuales de Dependabot con el CI en verde
- [ ] Probar el script de renombrado tras cambiar nombres o carpetas
- [ ] Añadir a la plantilla lo que se repita en dos proyectos

```bash
# Hacer pública una plantilla, o crear otra
gh repo edit Pablooca/template-python-hpc --visibility public --accept-visibility-change-consequences
gh repo edit Pablooca/otra --template
```
