## Elegir qué enseñar

Tres proyectos terminados pesan más que nueve a medias. Cada uno debe demostrar una cosa distinta.

- [ ] Está escrito en una frase qué pregunta responde y a quién le sirve
- [ ] Demuestra una competencia que los demás proyectos enlazados no cubren
- [ ] Usa datos reales y públicos, con un volumen que obligue a pensar
- [ ] Se puede contar en dos minutos sin abrir el código

| Puesto | Lo que buscan ver |
| --- | --- |
| Data Engineer | Cargas repetibles, calidad, modelo de datos, orquestación, CI |
| Data Scientist | Validación temporal, referencia sencilla, incertidumbre, conclusiones |
| Backend de datos | Contratos, concurrencia, pruebas de integración, observabilidad |
| Alto rendimiento | Medidas reproducibles, perfil antes y después, límites |

## Plantilla de README

Copia los cuatro bloques en este orden en `README.md`. Van separados porque cada uno lleva su propio formato. Los corchetes son para tus cifras: si una no está medida, quita la línea.

- [ ] La propuesta de valor cabe en una frase: problema resuelto y resultado medido
- [ ] Insignias de CI, cobertura, lenguaje, Docker y licencia, y ninguna escrita a mano
- [ ] Captura, GIF o gráfica visible sin bajar la página
- [ ] Diagrama en Mermaid con menos de diez cajas
- [ ] Arranque en 2 o 3 órdenes, probadas en un clon limpio
- [ ] Tres decisiones con su alternativa descartada y enlace al ADR
- [ ] Tabla de medidas con equipo, versiones y orden para repetirlas
- [ ] Límites y atribución de los datos

### Cabecera y demo

```markdown
# courtflow

Pipeline diario y API de baloncesto: convierte [N] millones de jugadas de NBA y Euroliga
en ratings por quinteto, con un p95 de [X] ms.

[![CI](https://github.com/USUARIO/REPO/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/USUARIO/REPO/actions/workflows/ci.yml)
[![Cobertura](https://codecov.io/gh/USUARIO/REPO/graph/badge.svg)](https://codecov.io/gh/USUARIO/REPO)
[![Python](https://img.shields.io/python/required-version-toml?tomlFilePath=https%3A%2F%2Fraw.githubusercontent.com%2FUSUARIO%2FREPO%2Fmain%2Fpyproject.toml)](pyproject.toml)
[![Docker](https://img.shields.io/badge/ghcr.io-imagen-2496ED?logo=docker&logoColor=white)](https://github.com/USUARIO/REPO/pkgs/container/REPO)
[![Licencia](https://img.shields.io/github/license/USUARIO/REPO)](LICENSE)

![Ratings por quinteto en la API](docs/img/demo.gif)

**Demo** https://... · **Documentación** https://... · **Datos** SportsDataverse (CC BY 4.0)
```

### Arquitectura

GitHub dibuja este bloque si lo marcas con el lenguaje `mermaid`.

```mermaid
flowchart LR
  nba[(NBA)] --> bronze
  euro[(Euroliga)] --> bronze
  bronze --> silver -->|contratos| gold
  silver -.->|rechazos| cuarentena
  gold --> pg[(PostgreSQL)] --> api[FastAPI]
  redis[(Redis)] <--> api
```

### Arranque

```bash
git clone https://github.com/USUARIO/REPO && cd REPO
docker compose up --build --wait           # o: uv run boxlab demo
curl -s "localhost:8000/api/v1/lineups?min_poss=200" | jq '.items[0]'
```

### Decisiones, medidas y límites

```markdown
## Decisiones técnicas y trade-offs

| Decisión | Alternativa descartada | Qué se pierde |
| --- | --- | --- |
| [Sustituir particiones enteras](docs/adr/0002-particiones.md) | `ON CONFLICT DO UPDATE` | Se reescribe más de lo necesario |
| [Versión en la clave de caché](docs/adr/0003-cache.md) | Invalidar a mano | Más memoria en Redis |

## Medidas

Apple M4, Python 3.14, PostgreSQL 18. Mediana de 7. Se repite con `make bench`.

| Caso | Antes | Después | Mejora |
| --- | --- | --- | --- |
| 1 M de partidos: NumPy / C + OpenMP | [X] s | [Y] s | [Z]x |
| API con 50 usuarios, p95 | [X] ms | [Y] ms | [Z]x |

## Límites

- No cubre [caso]. Con más tiempo, haría [cambio].

## Datos y licencia

Datos de [fuente] con licencia [licencia]. Código con licencia MIT.
```

## Demo visual e insignias

Una insignia solo vale si se actualiza sola. Las de un repositorio privado no las ve nadie más que tú.

| Proyecto | Qué enseñar | Cómo |
| --- | --- | --- |
| CLI | GIF de 10 a 20 segundos | `vhs`, desde un guion versionado |
| API | Captura de `/docs` con una respuesta real | PNG de menos de 300 KB |
| Modelo | Calibración o comparación con la referencia | SVG generado por un script |
| Rendimiento | Barras por versión, con unidades | SVG generado por `make bench` |

- [ ] La imagen se regenera con una orden del repositorio
- [ ] Tiene texto alternativo y se lee en modo claro y oscuro
- [ ] No muestra rutas personales, contraseñas ni marcas ajenas

```bash
brew install vhs
cat > docs/demo.tape <<'TAPE'
Output docs/img/demo.gif
Set FontSize 18
Set Width 1000
Set Height 500
Type "uv run boxlab rank --metric ts --min-fga 300 --top 5"
Enter
Sleep 4s
TAPE
vhs docs/demo.tape
```

## Higiene y metadatos en GitHub

- [ ] Descripción de una línea en *About*, sin «proyecto de prueba»
- [ ] Enlace a la demo o a la documentación
- [ ] Entre 5 y 8 *topics*: función, dominio y tecnología
- [ ] `LICENSE` en la raíz: MIT si quieres lo más simple, Apache-2.0 si importan las patentes
- [ ] Versiones `v1.0.0` con notas en GitHub Releases, o un `CHANGELOG.md`
- [ ] `CONTRIBUTING.md` solo si es una biblioteca que otros usarán
- [ ] Imagen social propia en *Settings*, de 1280 x 640
- [ ] Sin ramas muertas, ni *issues* vacías, ni avisos de Dependabot pendientes

```bash
gh repo edit --description "Pipeline diario y API de analítica de baloncesto (NBA y Euroliga)" \
  --homepage "https://USUARIO.github.io/courtflow" \
  --add-topic data-engineering,sports-analytics,basketball,python,fastapi,postgresql
# Para los de C y CUDA: high-performance-computing, simd, cuda

git tag -a v1.0.0 -m "v1.0.0" && git push origin v1.0.0
gh release create v1.0.0 --generate-notes
gh repo view --json description,homepageUrl,licenseInfo,repositoryTopics
```

## Historial y secretos

Al hacer público un repositorio se publica **toda** su historia, también lo que borraste. Un secreto que estuvo en un commit se considera filtrado: cámbialo, no basta con borrarlo.

- [ ] Commits con Conventional Commits y mensajes que explican el porqué
- [ ] `.env.example` con cada variable comentada, y `.env` ignorado
- [ ] Sin datos, cuadernos con salidas, binarios ni carpetas del editor
- [ ] Búsqueda de secretos en toda la historia, sin resultados
- [ ] Protección de *push* con secretos activada en GitHub

```bash
brew install gitleaks
gitleaks git .                                        # toda la historia
git log --all --format='%h %s' -- '*.env' '*.parquet' '*.csv' '*.ipynb'
git rev-list --objects --all |
  git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' |
  awk '$1 == "blob" && $2 > 1000000 { print $2, $3 }' | sort -rn | head
```

## Listo para el CV y la web

- [ ] Se ejecuta en local en menos de 5 minutos siguiendo solo el README
- [ ] CI en verde, con su insignia arriba del README
- [ ] Datos de muestra incluidos, o un script de descarga, sin pedir permisos a nadie
- [ ] Tres *bullets* para el CV escritos con el formato Acción + Tecnología + Resultado
- [ ] Tarjeta para la web redactada: título, resumen, stack, repositorio y demo
- [ ] Cada cifra del CV se puede repetir con una orden del repositorio
- [ ] Probado por otra persona, en otro equipo
- [ ] Sé explicar la decisión más difícil y qué haría distinto hoy

| Mal | Bien |
| --- | --- |
| «Usé Python y Docker para hacer un ETL» | «Construí un ETL con Dagster y Polars que procesa 1,2 M de jugadas en 40 s, con recarga idempotente» |
| «Mejoré mucho el rendimiento» | «Reduje el p95 de 480 a 90 ms con particiones e índices, medido con k6» |
| «Modelo con un 70 % de acierto» | «Brier de 0,205 frente a 0,214 de un Elo, en una temporada no vista» |

Las cifras de la tabla son ejemplos de redacción: pon solo las tuyas.

```markdown
CV
- [Acción en pasado] [qué] con [tecnología], [resultado con cifra].
- [Acción en pasado] [problema técnico] mediante [técnica], [antes y después].
- [Acción en pasado] [calidad o fiabilidad] con [prueba], [cifra].

Web
Título:   courtflow
Resumen:  Pipeline diario y API de baloncesto. Une NBA y Euroliga y corrige el histórico solo. (máx. 140 caracteres)
Stack:    Python, Polars, Dagster, PostgreSQL, FastAPI
Enlaces:  Código · Demo · Artículo
```

Última prueba, en una carpeta nueva y con el reloj en marcha:

```bash
cd "$(mktemp -d)" && git clone https://github.com/USUARIO/REPO && cd REPO
time docker compose up --build --wait
```
