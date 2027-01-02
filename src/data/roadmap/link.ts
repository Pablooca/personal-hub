import type { Project } from '../../lib/types'

/** Title → id of each roadmap project. Apart from the roadmap itself, which is heavy; a test keeps them equal. */
export const ROADMAP_IDS: Record<string, string> = {
  'Repaso C 1: clasificación de una liga de fútbol': 'liga-c',
  'Repaso C 2: gestor de plantillas de baloncesto con listas enlazadas': 'plantilla-c',
  'Repaso C 3: campeonato de Fórmula 1 con árboles, colas y pilas': 'campeonato-c',
  'boxlab: métricas avanzadas de baloncesto en la terminal': 'boxlab',
  'courtflow: pipeline diario y API de baloncesto': 'courtflow',
  'possim: simulador de partidos de baloncesto por posesiones': 'possim',
  'pitlap: análisis de carreras de F1 en la terminal': 'pitlap',
  'matchday: servicio de estadísticas de fútbol': 'matchday',
  'livecourt: baloncesto en directo con Kafka': 'livecourt',
  'evstat: agregador de eventos de fútbol en C': 'evstat',
  'pbpdb: motor de consultas de play-by-play en memoria': 'pbpdb',
  'rapm: impacto de jugadores con una biblioteca en C': 'rapm',
}

type Linked = Pick<Project, 'title' | 'roadmap_id'>

/** Roadmap project it comes from. Before the link was stored, the only trace was the title. */
export const roadmapIdOf = (p: Linked): string | null => p.roadmap_id ?? ROADMAP_IDS[p.title] ?? null

/**
 * The link, to save along with a change of title, or nothing if it is already stored or there is none.
 * A row without the field means that the column doesn't exist yet: sending it would make the server refuse the change.
 */
export function linkPatch(p: Linked): { roadmap_id?: string } {
  const id = ROADMAP_IDS[p.title]
  return p.roadmap_id === null && id ? { roadmap_id: id } : {}
}
