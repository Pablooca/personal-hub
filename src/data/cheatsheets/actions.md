## Anatomía de un workflow

Un **evento** lanza el workflow; sus **jobs** corren en paralelo, cada uno en una máquina limpia, y los **steps** van en orden. Entre jobs solo se comparten artefactos, salidas y caché.

| Pieza | Regla práctica |
| --- | --- |
| `permissions` | Empieza por `contents: read` y amplía por job |
| `concurrency` | Cancela la ejecución anterior de la misma rama |
| `timeout-minutes` | Siempre: el límite por defecto son 6 horas |
| `needs` | Los jobs caros, después de los rápidos |
| Versión de una acción | Etiqueta mayor para las oficiales; SHA para las de terceros |

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - run: make check
```

## CI de Python

Las mismas órdenes que en local: si `make check` pasa en tu equipo, pasa aquí. `--locked` falla si `uv.lock` no está al día.

```yaml
jobs:
  python:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      fail-fast: false
      matrix:
        python: ["3.13", "3.14", "3.15"]
    env:
      UV_PYTHON: ${{ matrix.python }}
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@36300bab3f61b84e19f32b6bd26b7897f3c7e951 # v10.4.2
        with:
          enable-cache: true
      - run: uv sync --locked
      - run: uv run ruff format --check --output-format=github .
      - run: uv run ruff check --output-format=github .
      - run: uv run mypy
      - run: uv run pytest --cov
```

## CI de Java

`verify` ejecuta formato, tests unitarios, integración con Testcontainers y cobertura. Los runners de Ubuntu ya traen Docker.

```yaml
jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v6
        with:
          distribution: temurin
          java-version: 25
          cache: maven
      - run: ./mvnw -B -ntp verify
      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: test-reports
          path: target/*-reports/
```

## CI de C

Prueba con **dos compiladores** y con sanitizers: encuentran errores distintos. CUDA se puede compilar sin GPU, pero no ejecutar.

```yaml
jobs:
  native:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      fail-fast: false
      matrix:
        cc: [gcc, clang]
    env:
      CC: ${{ matrix.cc }}
    steps:
      - uses: actions/checkout@v7
      - run: sudo apt-get update && sudo apt-get install -y ninja-build clang-tidy
      - run: cmake --preset dev            # Debug con ASan y UBSan
      - run: cmake --build --preset dev
      - run: ctest --preset dev
      - run: run-clang-tidy -p build/dev -warnings-as-errors='*' native/src
```

## Construir y publicar una imagen

`GITHUB_TOKEN` basta para GHCR. En un pull request se construye sin publicar.

```yaml
jobs:
  image:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        if: github.event_name != 'pull_request'
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@v6
        with:
          images: ghcr.io/${{ github.repository }}
          tags: |
            type=semver,pattern={{version}}
            type=sha
      - uses: docker/build-push-action@v7
        with:
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

## Análisis estático y dependencias

| Herramienta | Detecta | Coste |
| --- | --- | --- |
| CodeQL | Vulnerabilidades en el código | Gratis en repos públicos; en privados requiere GitHub Code Security |
| Dependabot | Dependencias antiguas o vulnerables | Gratis |
| gitleaks | Secretos en el código y la historia | Gratis como hook o binario |
| ruff con reglas `S`, clang-tidy, SpotBugs | Errores típicos de cada lenguaje | Gratis |

```yaml
# .github/workflows/codeql.yml
on:
  push: { branches: [main] }
  pull_request:
  schedule: [{ cron: "17 4 * * 1" }]
jobs:
  codeql:
    runs-on: ubuntu-latest
    permissions: { contents: read, security-events: write }
    strategy:
      matrix: { language: [python, actions] }
    steps:
      - uses: actions/checkout@v7
      - uses: github/codeql-action/init@v4
        with: { languages: "${{ matrix.language }}" }
      - uses: github/codeql-action/analyze@v4
```

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: uv            # maven, gradle, docker, npm...
    directory: /
    schedule: { interval: monthly }
    groups: { python: { patterns: ["*"] } }
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: monthly }
```

## Seguridad del propio CI

Un workflow tiene secretos y permisos: trátalo como código de producción.

| Riesgo | Qué hacer |
| --- | --- |
| Texto de un PR dentro de `run:` | Pásalo por `env:` y úsalo entre comillas |
| `pull_request_target` con el código del PR | No lo combines nunca con un checkout de esa rama |
| Acción de terceros modificada | Fíjala por SHA; Dependabot la actualiza |
| Claves de nube guardadas | Usa OIDC (`id-token: write`) |

```yaml
      # Mal: el título se ejecuta como código
      # - run: echo "${{ github.event.pull_request.title }}"
      - env:
          TITLE: ${{ github.event.pull_request.title }}
        run: printf '%s\n' "$TITLE"
```

## Publicar una versión

La etiqueta `v1.2.0` lanza la publicación. Los tests se repiten antes: la etiqueta puede apuntar a cualquier commit.

```yaml
name: Release
on:
  push:
    tags: ["v*"]
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@36300bab3f61b84e19f32b6bd26b7897f3c7e951 # v10.4.2
      - run: uv run --locked pytest
      - run: uv build
      - env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
        run: gh release create "$TAG" dist/* --generate-notes --verify-tag
```

## Depurar desde la terminal

Reproduce primero el fallo en local con la misma orden. Si solo falla en el CI, suele ser la versión, la arquitectura, la zona horaria o el orden de los tests.

```bash
gh run list --limit 5
gh run watch                               # sigue la ejecución en curso
gh run view --log-failed                   # solo los pasos que han fallado
gh run rerun <id> --failed --debug
gh workflow run ci.yml --ref main
gh secret set API_KEY                      # lo pide sin dejarlo en el historial
uvx zizmor .github/workflows               # revisa la seguridad de los workflows
```
