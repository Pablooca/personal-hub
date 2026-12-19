/** Where each project's data is downloaded from. Every link was checked when it was written. */
const SDV = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download'
const STATSBOMB: [string, string][] = [
  ['StatsBomb Open Data entero (zip, unos 80 MB; descomprímelo en data/raw y no lo subas)', 'https://github.com/statsbomb/open-data/archive/refs/heads/master.zip'],
  ['Lista de competiciones y temporadas con sus ids (para elegir qué cargar)', 'https://raw.githubusercontent.com/statsbomb/open-data/master/data/competitions.json'],
  ['Condiciones de uso y cómo citar la fuente', 'https://github.com/statsbomb/open-data'],
]
const F1DB: [string, string] = ['F1DB: todo el histórico de la F1 en CSV (zip, CC BY 4.0)', 'https://github.com/f1db/f1db/releases/latest/download/f1db-csv.zip']

export const DOWNLOADS: Record<string, [label: string, url: string][]> = {
  'liga-c': [
    ['LaLiga 2024-25 en CSV (380 partidos; columnas Date, HomeTeam, AwayTeam, FTHG y FTAG)', 'https://www.football-data.co.uk/mmz4281/2425/SP1.csv'],
    ['Otras temporadas y la explicación de cada columna', 'https://www.football-data.co.uk/spainm.php'],
  ],
  'plantilla-c': [
    ['Plantilla y estadísticas de un equipo NBA para copiar a mano (Boston 2024-25)', 'https://www.basketball-reference.com/teams/BOS/2025.html'],
    ['Plantilla de un equipo de la ACB, si prefieres la liga española', 'https://www.acb.com/club/plantilla/id/14'],
  ],
  'campeonato-c': [
    F1DB,
    ['Jolpica (sucesora de Ergast), si prefieres la API: documentación', 'https://github.com/jolpica/jolpica-f1'],
  ],
  boxlab: [
    ['Box scores de jugadores NBA 2024-25 (parquet, 0,7 MB)', `${SDV}/espn_nba_player_boxscores/player_box_2025.parquet`],
    ['Box scores de equipos NBA 2024-25 (parquet, 0,2 MB)', `${SDV}/espn_nba_team_boxscores/team_box_2025.parquet`],
    ['Un partido de la Euroliga 2024-25 (JSON; cambia gamecode para otros)', 'https://live.euroleague.net/api/Boxscore?gamecode=1&seasoncode=E2024'],
  ],
  courtflow: [
    ['Play-by-play NBA 2024-25 (parquet, 29 MB)', `${SDV}/espn_nba_pbp/play_by_play_2025.parquet`],
    ['Posesiones NBA 2024-25 con los diez jugadores en pista (parquet, 5 MB)', `${SDV}/nba_stats_possessions/nba_possessions_2025.parquet`],
    ['Quintetos NBA 2024-25 (parquet, 1,4 MB)', `${SDV}/nba_stats_lineups/lineups_2025.parquet`],
    ['Play-by-play de un partido de la Euroliga 2024-25 (JSON; cambia gamecode)', 'https://live.euroleague.net/api/PlayByPlay?gamecode=1&seasoncode=E2024'],
  ],
  possim: [
    ['Posesiones NBA 2024-25 (parquet, 5 MB). Para otras temporadas cambia 2025 por 2022, 2023 o 2024', `${SDV}/nba_stats_possessions/nba_possessions_2025.parquet`],
    ['Box scores de equipos NBA 2024-25, para los marcadores finales', `${SDV}/espn_nba_team_boxscores/team_box_2025.parquet`],
  ],
  pitlap: [
    ['OpenF1: carreras de 2024 con su session_key (JSON)', 'https://api.openf1.org/v1/sessions?year=2024&session_name=Race'],
    ['OpenF1: vueltas de un piloto en una carrera (cambia session_key y driver_number)', 'https://api.openf1.org/v1/laps?session_key=9472&driver_number=1'],
    F1DB,
  ],
  matchday: STATSBOMB,
  livecourt: [
    ['Play-by-play NBA 2024-25 (parquet, 29 MB): lo que el productor reproduce', `${SDV}/espn_nba_pbp/play_by_play_2025.parquet`],
    ['Box scores de equipos NBA 2024-25, para comprobar los marcadores', `${SDV}/espn_nba_team_boxscores/team_box_2025.parquet`],
  ],
  evstat: STATSBOMB,
  pbpdb: [
    ['Play-by-play NBA 2024-25 (parquet, 29 MB). Otras temporadas: cambia 2025 en el nombre', `${SDV}/espn_nba_pbp/play_by_play_2025.parquet`],
    ['El mismo en CSV (556 MB), si prefieres leer texto desde C', `${SDV}/espn_nba_pbp/play_by_play_2025.csv`],
  ],
  rapm: [
    ['Play-by-play NBA 2024-25 (parquet, 29 MB), para construir tus posesiones', `${SDV}/espn_nba_pbp/play_by_play_2025.parquet`],
    ['Posesiones NBA 2024-25 ya hechas, con los diez jugadores en pista (parquet, 5 MB): sirven para comparar con las tuyas o para empezar por el cálculo', `${SDV}/nba_stats_possessions/nba_possessions_2025.parquet`],
  ],
}

/**
 * All the repositories are public on GitHub; these are also the ones to put on the personal website and
 * in the CV: the strongest for a data engineering role, one or two per language.
 */
export const SHOWCASE = new Set(['courtflow', 'possim', 'matchday', 'livecourt', 'rapm'])
