import source from './data-engineering.md?raw'
import type { CheatSheet } from './types.ts'

export const DATA_ENGINEERING: CheatSheet = {
  id: 'data-engineering',
  pillar: 'guides',
  name: 'Datos',
  title: 'Ingeniería de datos',
  refs: [
    ['Polars', 'https://docs.pola.rs/'],
    ['DuckDB', 'https://duckdb.org/docs/stable/'],
    ['Apache Parquet', 'https://parquet.apache.org/docs/'],
    ['Pandera', 'https://pandera.readthedocs.io/en/stable/'],
    ['Dagster', 'https://docs.dagster.io/'],
    ['SportsDataverse (NBA)', 'https://github.com/sportsdataverse/sportsdataverse-data'],
    ['StatsBomb Open Data', 'https://github.com/statsbomb/open-data'],
    ['OpenF1', 'https://openf1.org/'],
    ['F1DB', 'https://github.com/f1db/f1db'],
  ],
  source,
}
