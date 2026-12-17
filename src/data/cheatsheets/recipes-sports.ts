import source from './recipes-sports.md?raw'
import type { CheatSheet } from './types.ts'

export const RECIPES_SPORTS: CheatSheet = {
  id: 'recipes-sports',
  pillar: 'recipes',
  name: 'Deporte',
  title: 'Recetas de analítica deportiva',
  refs: [
    ['Glosario de Basketball Reference', 'https://www.basketball-reference.com/about/glossary.html'],
    ['SportsDataverse (NBA)', 'https://github.com/sportsdataverse/sportsdataverse-data'],
    ['StatsBomb Open Data', 'https://github.com/statsbomb/open-data'],
    ['OpenF1', 'https://openf1.org/docs/'],
    ['Puntuación de Brier', 'https://en.wikipedia.org/wiki/Brier_score'],
    ['Polars', 'https://docs.pola.rs/'],
  ],
  source,
}
