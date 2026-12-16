## Órdenes diarias

Una **imagen** es una pila de capas de solo lectura. Un **contenedor** es un proceso con esa imagen y una capa propia que se pierde al borrarlo. Lo que deba durar va en un volumen.

| Quiero | Orden |
| --- | --- |
| Construir | `docker build -t app .` |
| Ejecutar y borrar al salir | `docker run --rm -it app` |
| Publicar un puerto solo en local | `-p 127.0.0.1:8080:8080` |
| Montar la carpeta actual | `-v "$PWD:/work" -w /work` |
| Entrar en uno en marcha | `docker exec -it app sh` |
| Ver qué ocupa cada capa | `docker history app` |

```bash
docker ps -a --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
docker logs -f --tail 100 app
docker stats --no-stream
docker cp app:/tmp/volcado.json .
docker buildx build --platform linux/amd64,linux/arm64 -t ghcr.io/yo/app:1.0 --push .
```

## Caché: ordena de lo que menos cambia a lo que más

Cuando cambia una capa, se repiten **todas las siguientes**. Por eso se copian primero los manifiestos, se instalan las dependencias y solo al final se copia el código.

| Técnica | Qué resuelve |
| --- | --- |
| Copiar `uv.lock` o `pom.xml` antes que el código | No reinstalar en cada cambio |
| `RUN --mount=type=cache` | Conservar las descargas aunque la capa se repita |
| `.dockerignore` con lista blanca | Contexto pequeño y sin secretos por accidente |
| `RUN --mount=type=secret` | Usar un token sin que quede en ninguna capa |
| `cache-from: type=gha` | Reutilizar la caché en GitHub Actions |

```dockerfile
# syntax=docker/dockerfile:1
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=secret,id=npmrc,target=/root/.npmrc \
    npm ci
COPY . .
```

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t app .
```

## Multi-stage con Python y uv

La etapa `build` tiene compiladores; la final, solo el entorno ya instalado. No uses Alpine con paquetes científicos: muchos no publican ruedas para musl y tendrías que compilarlos.

```dockerfile
# syntax=docker/dockerfile:1
FROM ghcr.io/astral-sh/uv:0.13.16 AS uv

FROM python:3.14-slim-trixie AS build
COPY --from=uv /uv /usr/local/bin/uv
ENV UV_LINK_MODE=copy UV_COMPILE_BYTECODE=1 UV_PYTHON_DOWNLOADS=never UV_PROJECT_ENVIRONMENT=/app
WORKDIR /src
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev --no-install-project
COPY . .
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev --no-editable

FROM python:3.14-slim-trixie
RUN useradd --system --uid 10001 app
COPY --from=build /app /app
ENV PATH=/app/bin:$PATH PYTHONUNBUFFERED=1
USER app
CMD ["mi-app"]
```

## Multi-stage con Java y con C

Spring Boot sabe separar el jar en capas: al publicar una versión nueva solo se sube tu código. En C, un binario estático puede ir en una imagen vacía.

```dockerfile
# syntax=docker/dockerfile:1
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q dependency:go-offline
COPY src src
RUN --mount=type=cache,target=/root/.m2 ./mvnw -q package -DskipTests \
    && java -Djarmode=tools -jar target/*.jar extract --layers --launcher --destination /layers

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 app
WORKDIR /app
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
USER app
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
```

```dockerfile
# syntax=docker/dockerfile:1
FROM gcc:15 AS build
WORKDIR /src
COPY . .
RUN gcc -std=c23 -O2 -static -o /server server.c -pthread

FROM scratch
COPY --from=build /server /server
USER 10001
ENTRYPOINT ["/server"]
```

## Compose para el entorno local

`depends_on` solo espera de verdad si el otro servicio tiene un `healthcheck`. Las variables obligatorias se marcan con `:?`, para que falle con un mensaje claro.

```yaml
# compose.yaml
name: mi-app
services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD:?copia .env.example a .env}
    ports: ["127.0.0.1:5433:5432"]
    volumes: ["db:/var/lib/postgresql"]      # desde la 18, sin /data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 3s
      retries: 20

  migrate:
    build: .
    command: ["alembic", "upgrade", "head"]
    depends_on:
      db: { condition: service_healthy }

  api:
    build: .
    ports: ["127.0.0.1:8000:8000"]
    depends_on:
      migrate: { condition: service_completed_successfully }
    develop:
      watch:
        - { action: sync+restart, path: ./src, target: /app/src }

volumes:
  db:
```

```bash
docker compose up -d --build --wait
docker compose watch                     # sincroniza los cambios al guardar
docker compose exec db psql -U app
docker compose down                      # con -v borra también los datos
```

## GPU: nvidia-container-toolkit

El **controlador** está en el host y el toolkit lo presta al contenedor. El CUDA Toolkit va en la imagen solo para compilar. Regla: el controlador debe admitir la versión de CUDA de la imagen.

| Imagen | Contiene | Para |
| --- | --- | --- |
| `nvidia/cuda:*-devel` | `nvcc` y cabeceras | Compilar |
| `nvidia/cuda:*-runtime` | Bibliotecas de CUDA | Ejecutar con enlace dinámico |
| `nvidia/cuda:*-base` | Solo `cudart` | Ejecutar lo mínimo |
| `python:slim` o `debian:slim` | Nada de CUDA | Binarios con el runtime enlazado estático |

```bash
# En el host (Debian o Ubuntu, con el repositorio de NVIDIA ya añadido)
sudo apt-get install -y nvidia-container-toolkit
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
docker run --rm --gpus all ubuntu nvidia-smi          # comprobación

docker run --rm --gpus '"device=0,1"' app             # GPU concretas
```

```yaml
services:
  train:
    image: mi-app:cuda
    shm_size: 8gb                # los DataLoader usan /dev/shm
    deploy:
      resources:
        reservations:
          devices:
            - { driver: nvidia, count: 1, capabilities: [gpu] }
```

## Ejecutar con seguridad

El contenedor comparte kernel con el host: quita todo lo que no necesite. Ejecutar como root dentro es el fallo más común.

| Opción | Efecto |
| --- | --- |
| `USER 10001` | Sin root dentro |
| `--read-only --tmpfs /tmp` | No se puede modificar la imagen |
| `--cap-drop ALL` | Sin privilegios del kernel |
| `--memory 512m --cpus 1 --pids-limit 200` | Un fallo no tumba el equipo |
| `--init` | Reenvía señales y recoge procesos zombi |

```bash
docker run -d --name api --init --restart unless-stopped \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges \
  --memory 512m --cpus 1 --pids-limit 200 \
  -p 127.0.0.1:8000:8000 --env-file .env app

docker scout cves app                    # vulnerabilidades conocidas
```

Usa la forma `CMD ["programa", "arg"]`. Con `CMD programa arg` el proceso principal es un shell y `docker stop` espera 10 segundos antes de matarlo.

## Depurar un contenedor

El código de salida suele decir qué ha pasado.

| Código | Significado | Primera comprobación |
| --- | --- | --- |
| 1 | Error de la aplicación | `docker logs` |
| 126 / 127 | No ejecutable / no encontrado | Permisos, `PATH`, saltos de línea CRLF |
| 137 | SIGKILL, a menudo falta de memoria | `docker inspect -f '{{.State.OOMKilled}}'` |
| 139 | Violación de segmento | Arquitectura de la imagen, `gdb` |
| 143 | SIGTERM: parada normal | Nada |

```bash
docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' app
docker run --rm -it --entrypoint sh app          # entrar aunque el arranque falle
docker debug app                                 # shell con herramientas en imágenes sin shell
docker build --target build --progress=plain .   # parar en una etapa y ver toda la salida
docker run --rm --cap-add SYS_PTRACE app gdb -p 1
```

## Espacio en disco

Mira qué ocupa antes de borrar. `prune --volumes` elimina datos: no lo pongas en un script.

```bash
docker system df -v
docker image prune                       # solo capas sin nombre
docker builder prune --keep-storage 10GB
docker container prune
```
