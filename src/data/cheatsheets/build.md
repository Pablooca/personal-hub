## Qué herramienta para cada cosa

| Necesito | Herramienta | Archivo de bloqueo |
| --- | --- | --- |
| Python puro | `uv` con `uv_build` | `uv.lock` |
| Python con C, Cython o CUDA | `uv` con `scikit-build-core` y CMake | `uv.lock` |
| C o CUDA sin Python | CMake con presets y Ninja | Versiones fijadas en `FetchContent` o vcpkg |
| Servicio Java | Maven (`mvnw`) | Versiones del BOM de Spring Boot |
| Java o Kotlin con build complejo o Android | Gradle (`gradlew`) | `gradle.lockfile` |

Sube siempre el archivo de bloqueo y los wrappers: son lo que hace repetible el build.

```bash
uv init --package mi-app          # paquete con src/ y punto de entrada
uv init --lib mi-lib
cmake --list-presets
./mvnw -v && ./gradlew --version
```

## uv: el día a día

`uv` sustituye a pip, venv, pip-tools, pipx y pyenv. `uv run` sincroniza el entorno antes de ejecutar, así que no hace falta activarlo.

| Quiero | Orden |
| --- | --- |
| Añadir una dependencia | `uv add httpx` |
| Añadirla solo para desarrollo | `uv add --dev pytest` |
| Instalar lo del lock, sin cambiarlo | `uv sync --locked` |
| Actualizar un paquete | `uv lock --upgrade-package numpy` |
| Ejecutar una herramienta sin instalarla | `uvx ruff check` |
| Probar con otra versión de Python | `uv run --python 3.15 pytest` |
| Saber por qué está un paquete | `uv tree --invert --package idna` |

```bash
uv add "numpy>=2.3" && uv add --dev ruff mypy pytest
uv run mi-app --help
uv build                                   # sdist y rueda en dist/
uv export --format requirements-txt -o requirements.txt

# Script suelto con sus dependencias dentro del propio archivo
uv init --script informe.py && uv add --script informe.py polars
uv run informe.py
```

## pyproject.toml completo

Un solo archivo para el paquete y sus herramientas. El diseño con `src/` impide importar por accidente el código sin instalar.

```toml
[build-system]
requires = ["uv_build>=0.13,<0.14"]
build-backend = "uv_build"

[project]
name = "mi-app"
version = "0.1.0"
requires-python = ">=3.13"
dependencies = ["httpx>=0.28"]

[project.scripts]
mi-app = "mi_app.cli:main"

[dependency-groups]
dev = ["mypy>=2.5", "pytest>=9.2", "pytest-cov>=7.1", "ruff>=0.17"]

[tool.ruff]
line-length = 100

[tool.ruff.lint]
select = ["E", "F", "I", "UP", "B", "SIM", "PTH", "RUF", "S"]

[tool.ruff.lint.per-file-ignores]
"tests/**" = ["S101"]

[tool.mypy]
strict = true
packages = ["mi_app"]

[tool.pytest]
minversion = "9.0"
testpaths = ["tests"]
addopts = ["--strict-markers", "--strict-config"]
filterwarnings = ["error"]

[tool.coverage.report]
fail_under = 85
```

## CMake moderno

Todo gira en torno a **objetivos** con propiedades. Evita las órdenes globales (`include_directories`, `CMAKE_C_FLAGS`).

| Palabra | Afecta a | Ejemplo |
| --- | --- | --- |
| `PRIVATE` | Solo a este objetivo | Avisos, dependencias internas |
| `PUBLIC` | A este y a quien lo use | Carpeta `include/` |
| `INTERFACE` | Solo a quien lo use | Biblioteca de solo cabeceras |

```cmake
cmake_minimum_required(VERSION 3.28)
project(motor VERSION 1.0 LANGUAGES C)

option(SANITIZE "AddressSanitizer y UBSan" OFF)

add_library(motor src/motor.c)
target_include_directories(motor PUBLIC include)
target_compile_features(motor PUBLIC c_std_17)
target_compile_options(motor PRIVATE -Wall -Wextra -Wpedantic -Wconversion)

find_package(OpenMP COMPONENTS C)
if(OpenMP_C_FOUND)
  target_link_libraries(motor PRIVATE OpenMP::OpenMP_C)
endif()

if(SANITIZE)
  target_compile_options(motor PUBLIC -fsanitize=address,undefined -fno-omit-frame-pointer)
  target_link_options(motor PUBLIC -fsanitize=address,undefined)
endif()

enable_testing()
add_executable(test_motor tests/test_motor.c)
target_link_libraries(test_motor PRIVATE motor)
add_test(NAME motor COMMAND test_motor)
```

```json
{
  "version": 6,
  "configurePresets": [
    { "name": "dev", "generator": "Ninja", "binaryDir": "${sourceDir}/build/dev",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Debug", "SANITIZE": "ON",
                          "CMAKE_EXPORT_COMPILE_COMMANDS": "ON" } },
    { "name": "release", "generator": "Ninja", "binaryDir": "${sourceDir}/build/release",
      "cacheVariables": { "CMAKE_BUILD_TYPE": "Release" } }
  ],
  "buildPresets": [ { "name": "dev", "configurePreset": "dev" } ],
  "testPresets": [ { "name": "dev", "configurePreset": "dev", "output": { "outputOnFailure": true } } ]
}
```

```bash
cmake --preset dev && cmake --build --preset dev && ctest --preset dev
cmake --build --preset dev --verbose          # ver las órdenes reales
```

## Extensión de Python con Cython y scikit-build-core

`scikit-build-core` llama a CMake desde `uv sync` o `uv build`. El núcleo en C queda como biblioteca aparte, así que se puede probar sin Python.

```toml
[build-system]
requires = ["scikit-build-core>=1.2", "cython>=3.3"]
build-backend = "scikit_build_core.build"

[tool.scikit-build]
build-dir = "build/{wheel_tag}"
wheel.packages = ["src/mi_paquete"]

[tool.uv]
# Recompilar también cuando cambia el código nativo
cache-keys = [{ file = "pyproject.toml" }, { file = "CMakeLists.txt" },
              { file = "native/**/*" }, { file = "src/**/*.pyx" }]
```

```cmake
find_package(Python REQUIRED COMPONENTS Interpreter Development.Module)

set(pyx "${CMAKE_CURRENT_SOURCE_DIR}/src/mi_paquete/_core.pyx")
set(generated "${CMAKE_CURRENT_BINARY_DIR}/_core.c")
add_custom_command(
  OUTPUT "${generated}"
  COMMAND Python::Interpreter -m cython -3 "${pyx}" --output-file "${generated}"
  DEPENDS "${pyx}" VERBATIM)

python_add_library(_core MODULE "${generated}" WITH_SOABI)
target_link_libraries(_core PRIVATE kernels)    # biblioteca en C, con PIC
install(TARGETS _core DESTINATION mi_paquete)
```

## CUDA con CMake

CUDA es un lenguaje más. Fija las arquitecturas **antes** de crear los objetivos: cada uno las copia al nacer, y si faltan, la configuración falla.

| Valor de `CMAKE_CUDA_ARCHITECTURES` | Compila para |
| --- | --- |
| `native` | La GPU de este equipo. Rápido, para desarrollo |
| `all-major` | Todas las familias del toolkit. Para publicar |
| `90` | Solo código máquina y PTX de esa familia |

```cmake
option(WITH_CUDA "Compilar los kernels CUDA" OFF)
if(WITH_CUDA)
  if(NOT DEFINED CMAKE_CUDA_ARCHITECTURES)
    set(CMAKE_CUDA_ARCHITECTURES all-major)
  endif()
  enable_language(CUDA)
endif()

add_library(kernels STATIC src/cpu.c)
set_target_properties(kernels PROPERTIES POSITION_INDEPENDENT_CODE ON)
if(WITH_CUDA)
  target_sources(kernels PRIVATE src/gpu.cu)
  target_compile_features(kernels PRIVATE cuda_std_17)
  set_target_properties(kernels PROPERTIES CUDA_RUNTIME_LIBRARY Static)
endif()
```

```bash
nvcc -std=c++17 -O3 -arch=native --generate-line-info kernel.cu -o kernel
```

## Opciones de compilación de C

| Objetivo | Opciones |
| --- | --- |
| Desarrollo | `-O1 -g -Wall -Wextra -Wpedantic -Wconversion -fsanitize=address,undefined` |
| Carreras de datos | `-O1 -g -fsanitize=thread` (no se combina con `address`) |
| Producción | `-O2 -g -D_FORTIFY_SOURCE=3 -fstack-protector-strong -fPIE -pie` |
| Cálculo en este equipo | `-O3 -march=native -fopenmp` |
| Ver qué se ha vectorizado | `-fopt-info-vec-missed` (GCC), `-Rpass-missed=loop-vectorize` (Clang) |

`-ffast-math` cambia los resultados: permite reordenar sumas y supone que no hay NaN. Úsalo solo en un archivo y tras comparar.

```bash
gcc -std=c23 -O2 -g -Wall -Wextra main.c -o main -lm
gcc -O3 -march=native -fopt-info-vec-missed -c kernel.c
gcc -MMD -MP -c util.c                 # genera util.d con las dependencias para make
ldd ./main && nm -D --undefined-only ./main && size ./main
```

## Maven

El ciclo es una lista de fases: pedir una ejecuta todas las anteriores. `test` lanza los `*Test`; `verify`, además, los `*IT` si está configurado Failsafe.

| Quiero | Orden |
| --- | --- |
| Compilar y probar | `./mvnw verify` |
| Un solo test | `./mvnw test -Dtest=OrderTest#cancelsOnlyOnce` |
| Ver conflictos de versiones | `./mvnw dependency:tree -Dverbose` |
| Dependencias sin usar | `./mvnw dependency:analyze` |
| Versiones nuevas | `./mvnw versions:display-property-updates` |
| Solo un módulo y lo que necesita | `./mvnw -pl api -am package` |

```xml
<properties><java.version>25</java.version></properties>
<dependencyManagement>
  <dependencies>
    <dependency>                              <!-- BOM: fija versiones compatibles -->
      <groupId>org.testcontainers</groupId>
      <artifactId>testcontainers-bom</artifactId>
      <version>2.0.5</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>
```

```bash
./mvnw -B -ntp verify                  # CI: sin preguntas ni barras de progreso
./mvnw spring-boot:run
```

## Gradle

Más rápido en proyectos grandes gracias a su caché, a cambio de un build que es código. Centraliza las versiones en `gradle/libs.versions.toml`.

```toml
# gradle/libs.versions.toml
[versions]
assertj = "3.27.6"
junit = "6.1.3"

[libraries]
assertj = { module = "org.assertj:assertj-core", version.ref = "assertj" }
junit-bom = { module = "org.junit:junit-bom", version.ref = "junit" }
```

```kotlin
// build.gradle.kts
plugins { application }
java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }
application { mainClass = "com.acme.App" }
repositories { mavenCentral() }

dependencies {
    testImplementation(platform(libs.junit.bom))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation(libs.assertj)
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}
tasks.test { useJUnitPlatform() }
```

```bash
./gradlew build --configuration-cache
./gradlew test --tests '*OrderTest'
./gradlew dependencies --configuration runtimeClasspath
```
