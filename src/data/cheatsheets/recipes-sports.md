## Métricas de tiro y ratings

`eFG%` da más valor al triple y `TS%` incluye los tiros libres. Los ratings son puntos por 100 posesiones, lo único comparable entre equipos con ritmos distintos.

| Métrica | Fórmula |
| --- | --- |
| eFG% | (FGM + 0,5 x 3PM) / FGA |
| TS% | PTS / (2 x (FGA + 0,44 x FTA)) |
| Posesiones (estimadas) | FGA - OREB + TOV + 0,44 x FTA |
| Net Rating | 100 x (puntos a favor / posesiones - puntos en contra / posesiones) |

- Suma y después divide. La media de los porcentajes por partido es otra cosa: en un caso real de 2025 difería 9 puntos.
- La estimación se queda a 0,4 posesiones de media de las reales en la NBA 2025, pero en un partido suelto llega a fallar por 5.
- El All-Star de 2025 aparece como liga regular. Sin filtrar los 30 equipos, uno de sus combinados lidera la tabla con +35.
- Usa las pérdidas totales, con las de equipo: en el box score de ESPN hay una columna para cada cosa.

```python
import polars as pl

box = pl.read_parquet("team_box_2025.parquet").filter(
    (pl.col("season_type") == 2) & (pl.col("team_id") <= 30)      # liga regular, sin el All-Star
)
made, att, three = pl.col("field_goals_made"), pl.col("field_goals_attempted"), pl.col("three_point_field_goals_made")
fta, pts = pl.col("free_throws_attempted"), pl.col("team_score")

teams = (
    box.join(
        box.select("game_id", opponent_team_id="team_id", opp_pts="team_score"),
        on=["game_id", "opponent_team_id"],
    )
    .with_columns(poss=att - pl.col("offensive_rebounds") + pl.col("total_turnovers") + 0.44 * fta)
    .with_columns(poss=pl.col("poss").mean().over("game_id"))    # los dos equipos tienen casi las mismas
    .group_by("team_abbreviation")
    .agg(
        efg=(made.sum() + 0.5 * three.sum()) / att.sum(),
        ts=pts.sum() / (2 * (att.sum() + 0.44 * fta.sum())),
        net=100 * (pts.sum() - pl.col("opp_pts").sum()) / pl.col("poss").sum(),
    )
    .sort("net", descending=True)
)
print(teams.head(5))
```

## Elo como referencia

Antes de cualquier modelo, mide uno trivial. Si el tuyo no mejora a un Elo de diez líneas, no aporta nada.

```python
def elo(games, k: float = 20, home: float = 60) -> list[float]:
    """games: (local, visitante, gana_local) en orden. Devuelve la probabilidad previa a cada partido."""
    rating: dict[str, float] = {}
    probs = []
    for h, a, won in games:
        rh, ra = rating.get(h, 1500.0), rating.get(a, 1500.0)
        p = 1 / (1 + 10 ** (-(rh + home - ra) / 400))
        probs.append(p)                         # primero se predice y después se aprende
        rating[h], rating[a] = rh + k * (won - p), ra - k * (won - p)
    return probs
```

## Medir probabilidades

El acierto ignora si dijiste 51 % o 99 %. **Brier** y **log loss** sí lo tienen en cuenta, y la calibración dice si tus «70 %» ocurren 7 de cada 10 veces.

| Brier | Significa |
| --- | --- |
| 0,25 | Decir siempre 50 % |
| 0,21 | El Elo de arriba en la NBA 2025, tras los 300 primeros partidos |
| 0 | Adivino, o una fuga de datos |

```python
import numpy as np

def brier(p: np.ndarray, won: np.ndarray) -> float:
    return float(np.mean((p - won) ** 2))

def calibration(p: np.ndarray, won: np.ndarray, bins: int = 10) -> list[tuple[float, float, int]]:
    """Por tramo: probabilidad media dicha, frecuencia real y número de partidos."""
    which = np.minimum((p * bins).astype(int), bins - 1)
    return [
        (float(p[which == b].mean()), float(won[which == b].mean()), int((which == b).sum()))
        for b in range(bins) if (which == b).any()
    ]
```

## RAPM: impacto ajustado por compañeros y rivales

Cada posesión es una ecuación: cinco atacantes suman y cinco defensores restan. Los quintetos se repiten, así que sin regularizar no hay solución única: hace falta **ridge**.

- La penalización lo cambia todo. Con 1, el primero de la lista es alguien con pocos minutos; con 3000, aparecen las estrellas.
- Una temporada tiene mucho ruido: publica siempre un intervalo (bootstrap por partidos).

```python
import numpy as np
import polars as pl
import scipy.linalg as la
import scipy.sparse as sp

poss = pl.read_parquet("nba_possessions_2025.parquet").filter(
    pl.col("game_id").str.starts_with("002") & pl.col("count_as_possession")      # liga regular
)
off = poss.select(pl.col(r"^off_player_\d$")).to_numpy()
dfn = poss.select(pl.col(r"^def_player_\d$")).to_numpy()
ids = np.unique(np.concatenate([off.ravel(), dfn.ravel()]))
n, k = len(poss), len(ids)

cols = np.hstack([np.searchsorted(ids, off), np.searchsorted(ids, dfn) + k]).ravel()
x = sp.csr_matrix((np.ones(10 * n), (np.repeat(np.arange(n), 10), cols)), shape=(n, 2 * k))
y = poss["points"].to_numpy() - poss["points"].mean()

gram = (x.T @ x).toarray() + 3000 * np.eye(2 * k)
beta = la.cho_solve(la.cho_factor(gram), x.T @ y)        # sin invertir la matriz
rapm = 100 * (beta[:k] - beta[k:])                       # por 100 posesiones, ataque más defensa
print(ids[np.argsort(-rapm)[:10]])
```

## Simular partidos por Monte Carlo

Simula posesiones y cuenta. El error baja con la raíz del número de simulaciones: 10 000 dan 0,5 puntos de error estándar en una probabilidad del 50 %.

- Si solo necesitas el resultado final, una multinomial por partido evita simular cada posesión.
- Con posesiones independientes, el margen sale con desviación 16,9. En la NBA 2025 fue 15,9: contrasta siempre con datos reales.
- Una semilla por bloque con `SeedSequence.spawn`. Dos procesos con la misma semilla hacen el mismo trabajo dos veces.

```python
import numpy as np

POINTS = np.arange(5)
LEAGUE = np.array([0.4894, 0.0304, 0.3220, 0.1560, 0.0022])      # 0 a 4 puntos, NBA 2025

def win_probability(home: np.ndarray, away: np.ndarray, poss: int, n: int, seed: int) -> tuple[float, float]:
    """Probabilidad de victoria local y su error estándar."""
    rng = np.random.default_rng(seed)
    margin = (rng.multinomial(poss, home, n) - rng.multinomial(poss, away, n)) @ POINTS
    while (tied := margin == 0).any():                            # prórrogas
        t = int(tied.sum())
        margin[tied] = (rng.multinomial(10, home, t) - rng.multinomial(10, away, t)) @ POINTS
    p = float((margin > 0).mean())
    return p, (p * (1 - p) / n) ** 0.5

print(win_probability(LEAGUE, LEAGUE, poss=99, n=100_000, seed=7))
```

## Fútbol: de eventos a tabla de tiros

Los eventos de StatsBomb son JSON anidado: unos 3 MB y 4000 eventos por partido. Aplana solo lo que usas.

- El campo mide 120 x 80 y cada equipo ataca siempre hacia x = 120.
- El periodo 5 es la tanda de penaltis. No cuenta para goles ni para xG.
- El reloj `timestamp` vuelve a cero en cada periodo, pero `minute` no. Ordena por `index`.

```python
import json
from pathlib import Path

import polars as pl

events = json.loads(Path("events.json").read_text(encoding="utf-8"))
shots = pl.DataFrame([
    {
        "team": e["team"]["name"], "player": e["player"]["name"], "minute": e["minute"],
        "x": e["location"][0], "y": e["location"][1],
        "xg": e["shot"]["statsbomb_xg"], "goal": e["shot"]["outcome"]["name"] == "Goal",
    }
    for e in events if e["type"]["name"] == "Shot" and e["period"] < 5
])
print(shots.group_by("team").agg(pl.len().alias("tiros"), pl.col("xg").sum().round(2), pl.col("goal").sum()))
```

## Motorsport: degradación de neumáticos

Dos efectos se tapan: la goma se gasta y el coche, al gastar gasolina, pesa menos. Una recta por stint mide la suma de los dos, no la degradación.

- Quita la primera vuelta, la de entrada y salida de boxes, y las que tengan coche de seguridad.
- En Baréin 2024, la recta de Verstappen sale en 0,02, 0,07 y 0,00 s por vuelta. Sin corregir el combustible, la última parece no degradar.
- La corrección habitual (unos 0,03 a 0,06 s por vuelta) es un supuesto: escríbelo.

```bash
curl -fs "https://api.openf1.org/v1/laps?session_key=9472&driver_number=1" -o laps.json
curl -fs "https://api.openf1.org/v1/stints?session_key=9472&driver_number=1" -o stints.json
```

```python
import json
from pathlib import Path

import polars as pl

def load(name: str) -> pl.DataFrame:
    return pl.DataFrame(json.loads(Path(name).read_text()), infer_schema_length=None)

FUEL = 0.045                                                    # s por vuelta; supuesto
laps = load("laps.json")
stints = load("stints.json")
clean = (
    laps.select("lap_number", "lap_duration")
    .join_where(
        stints.select("stint_number", "compound", "lap_start", "lap_end"),
        pl.col("lap_number") > pl.col("lap_start") + 1, pl.col("lap_number") < pl.col("lap_end"),
    )
    .drop_nulls("lap_duration")
    .with_columns(t=pl.col("lap_duration") + FUEL * pl.col("lap_number"))
)
print(clean.group_by("stint_number", "compound").agg(
    slope=pl.cov("lap_number", "t") / pl.var("lap_number"), laps=pl.len(),
).sort("stint_number"))
```
