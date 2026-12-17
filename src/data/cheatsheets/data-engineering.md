## Capas de un pipeline

Separa lo que llegó de lo que crees que significa. Si una regla estaba mal, se recalcula desde los datos crudos, sin volver a descargar.

| Capa | Contiene | Regla |
| --- | --- | --- |
| Bronze | Respuesta original, con fecha y origen | No se modifica nunca |
| Silver | Filas tipadas, sin duplicados, una por hecho | Pasa un contrato; lo inválido va aparte con su motivo |
| Gold | Métricas y tablas para la API o el modelo | Se puede borrar y regenerar |

```text
data/bronze/nba_pbp/season=2025/fetched=2026-12-17/part.parquet
data/silver/possessions/season=2025/part.parquet
data/gold/team_ratings/season=2025/part.parquet
data/quarantine/possessions/season=2025/part.parquet    filas rechazadas y motivo
```

## Formato y motor

El formato importa más que la biblioteca. Un play-by-play completo de la NBA ocupa 556 MB en CSV y 29 MB en Parquet.

| Necesitas | Usa |
| --- | --- |
| Intercambiar o mirar a mano | CSV, siempre con esquema explícito al leer |
| Guardar y analizar por columnas | Parquet, partido por temporada |
| Transformar en un equipo | Polars |
| SQL sobre archivos, sin servidor | DuckDB |
| Servir a muchos usuarios y escribir a la vez | PostgreSQL |
| Más datos de los que caben en una máquina | Spark o un almacén en la nube |

```python
import duckdb
import polars as pl

(
    pl.scan_parquet("nba_possessions_*.parquet")
    .filter(pl.col("count_as_possession"))
    .group_by("season", "offense_team_id")
    .agg(ortg=100 * pl.col("points").mean())
    .sink_parquet("team_ortg.parquet")          # no carga todo en memoria
)

print(duckdb.sql("""
    SELECT season, round(avg(ortg), 1) AS ortg
    FROM 'team_ortg.parquet' GROUP BY season ORDER BY season
"""))
```

## Modelo dimensional

Decide primero el **grano**: qué es una fila. Casi todos los errores de suma vienen de mezclar dos granos en una tabla.

| Tabla | Grano | Clave |
| --- | --- | --- |
| `fact_possession` | Una posesión | partido, periodo, número |
| `fact_player_game` | Un jugador en un partido | partido, jugador |
| `dim_player` | Una versión de un jugador | clave propia, con fechas de validez |
| `bridge_player_source` | Un identificador externo | fuente, identificador |

```sql
CREATE TABLE dim_player (
  player_key bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_id  bigint NOT NULL,
  team_id    bigint NOT NULL,
  valid_from date   NOT NULL,
  valid_to   date   NOT NULL DEFAULT 'infinity',
  CHECK (valid_from < valid_to),
  UNIQUE (player_id, valid_from)
);

-- El equipo que tenía el día del partido, no el de hoy
SELECT g.game_id, p.team_id, f.points
FROM fact_player_game f
JOIN dim_game g USING (game_id)
JOIN dim_player p ON p.player_id = f.player_id
 AND g.game_date >= p.valid_from AND g.game_date < p.valid_to;
```

## Contratos y calidad

Un esquema detecta tipos. Las reglas que de verdad encuentran fallos son las del dominio: que los puntos de los jugadores sumen el marcador.

| Regla | Ejemplo | Si falla |
| --- | --- | --- |
| Esquema | `points` entero y no nulo | Parar: la fuente ha cambiado |
| Fila | Canastas <= intentos | Cuarentena, y seguir |
| Conjunto | Dos equipos por partido | Cuarentena del partido |
| Cuadre | Suma de jugadores = marcador | Cuarentena del partido |
| Volumen | Entre el 80 % y el 120 % de lo habitual | Avisar a una persona |

```python
import polars as pl

def split_valid(box: pl.DataFrame) -> tuple[pl.DataFrame, pl.DataFrame]:
    """Filas válidas y rechazadas, estas con su motivo."""
    rules = {
        "más canastas que intentos": pl.col("field_goals_made") > pl.col("field_goals_attempted"),
        "los puntos no suman el marcador":
            pl.col("points").sum().over("game_id", "team_id") != pl.col("team_score"),
    }
    reason = pl.coalesce(
        *[pl.when(broken).then(pl.lit(name)) for name, broken in rules.items()],
        pl.lit(None, dtype=pl.String),
    )
    checked = box.with_columns(reason=reason)
    return (
        checked.filter(pl.col("reason").is_null()).drop("reason"),
        checked.filter(pl.col("reason").is_not_null()),
    )
```

## Cargas idempotentes y backfill

Repetir una carga debe dar lo mismo. Trabaja por **partición** (una fecha o una jornada): se calcula entera y se sustituye entera.

- El parámetro es la fecha de los datos, nunca la de hoy. Así un backfill es la misma función en un bucle.
- Las ligas corrigen estadísticas días después: vuelve a cargar siempre los últimos 3 a 7 días.
- Guarda qué ejecución escribió cada fila. Sin eso no sabrás de dónde salió un dato.

```python
from datetime import date

import psycopg

def replace_day(conn: psycopg.Connection, day: date, rows: list[tuple[str, int, int]]) -> None:
    """Todo o nada: quien lea a la vez ve el día anterior o el nuevo, nunca medio."""
    with conn.transaction(), conn.cursor() as cur:
        cur.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", [f"player_game:{day}"])
        cur.execute("DELETE FROM player_game WHERE game_date = %s", [day])
        with cur.copy("COPY player_game (game_date, game_id, player_id, points) FROM STDIN") as copy:
            for game_id, player_id, points in rows:
                copy.write_row((day, game_id, player_id, points))
```

## Orquestación

Empieza sin orquestador. Cámbialo cuando necesites ver el historial, reintentar un paso suelto o lanzar backfills desde una pantalla.

| Opción | Encaja | Coste |
| --- | --- | --- |
| cron o GitHub Actions programado | Una o dos tareas al día | Sin dependencias ni historial útil |
| Dagster | Quieres pensar en tablas y particiones | Un servicio más, conceptos propios |
| Prefect | Funciones de Python con reintentos | Un servicio más |
| Airflow | La empresa ya lo usa | El más pesado de mantener |

La lógica vive en funciones normales. El orquestador solo las llama: así se prueban sin él y se puede cambiar.

```python
import dagster as dg

days = dg.DailyPartitionsDefinition(start_date="2026-10-20")

@dg.asset(partitions_def=days, retry_policy=dg.RetryPolicy(max_retries=3, delay=30))
def silver_player_game(context: dg.AssetExecutionContext) -> dg.MaterializeResult:
    result = load_player_games(day=context.partition_key)      # tu función, sin Dagster dentro
    return dg.MaterializeResult(metadata={"filas": result.rows, "rechazadas": result.rejected})

defs = dg.Definitions(assets=[silver_player_game])
```

## Validar un modelo sin hacerse trampas

Los partidos tienen orden. Con una partición al azar, el modelo aprende del futuro y el resultado no vale.

| Trampa | Cómo evitarla |
| --- | --- |
| Partición al azar | Entrenar con el pasado y evaluar con lo siguiente |
| Medias de la temporada entera | Solo partidos anteriores: desplaza antes de acumular |
| Ajustar con el conjunto de prueba | Tres tramos: entrenar, elegir y una única prueba final |
| Enseñar solo el acierto | Brier y log loss, frente a una referencia sencilla |

```python
import polars as pl

# Media de los 10 partidos anteriores, sin incluir el actual
form = games.sort("game_date").with_columns(
    net_last10=pl.col("net_rating").shift(1).rolling_mean(10, min_samples=3).over("team_id"),
)
train = form.filter(pl.col("season") <= 2024)
valid = form.filter(pl.col("season") == 2025)
test = form.filter(pl.col("season") == 2026)         # se mira una sola vez
```

## Fuentes de datos y licencias

Que un dato sea visible no significa que puedas republicarlo. Comprueba las condiciones antes de subir nada, y sube el **script de descarga**, no los datos.

| Fuente | Datos | Condiciones (diciembre de 2026) |
| --- | --- | --- |
| SportsDataverse | NBA: play-by-play, posesiones, quintetos | CC BY 4.0 en el repositorio; el origen es ESPN y NBA |
| Euroliga (`live.euroleague.net`) | Box score y play-by-play en JSON | API sin documentar: usa poco, con caché, y no republiques |
| StatsBomb Open Data | Eventos de fútbol, 360 y xG | Citar StatsBomb con su logotipo; lee su acuerdo |
| football-data.co.uk | Resultados y cuotas en CSV | Gratuito; cita la fuente |
| OpenF1 | Vueltas, stints y telemetría desde 2023 | Uso no comercial; 3 peticiones por segundo y 30 por minuto |
| F1DB | Historia completa de la F1 | CC BY 4.0 |

```bash
B=https://github.com/sportsdataverse/sportsdataverse-data/releases/download
curl -fLO "$B/nba_stats_possessions/nba_possessions_2025.parquet"

curl -fs "https://raw.githubusercontent.com/statsbomb/open-data/master/data/matches/11/90.json" |
  jq -r '.[0] | [.match_id, .home_team.home_team_name, .away_team.away_team_name] | @tsv'

curl -fs "https://api.openf1.org/v1/laps?session_key=9472&driver_number=1" | jq length
```
