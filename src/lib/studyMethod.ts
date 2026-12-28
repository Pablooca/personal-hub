/**
 * How each kind of plan task is studied. Exams are multiple choice, so explaining
 * from memory is only used to understand a topic on its first pass; from then on
 * the work is doing tests and going over every mistake.
 */
export const METHOD = {
  firstPass:
    'Entender: explica cada apartado sin mirar (2-3 min cada uno), sin aspirar a hacerlo perfecto. Si dos conceptos se parecen, apúntalos en una tabla de diferencias. Marca «1ª vuelta» en Temas.',
  test:
    'Por cada fallo o acierto dudoso, apunta en tu lista de fallos por qué la buena es correcta y por qué las otras no lo son (cifras, plazos, excepciones, «siempre» frente a «normalmente»).',
  review:
    'Rehaz sin mirar un test de este tema de la pestaña Tests (si no tiene, salta al repaso). Corrige y apunta cada fallo o acierto dudoso en tu lista de fallos con el porqué. Después repasa la lista de fallos del tema, las tablas de diferencias y lo marcado en rosa.',
  final:
    'Primero tu lista de fallos y las tablas de diferencias; luego un test de estos temas y repasa lo que falles; por último, solo lo subrayado en naranja y rosa. Marca «Vuelta final» en Temas.',
} as const

/** Title of a spaced review: a test plus going over its mistakes. */
export const reviewTitle = (label: string, topic: string, when = '') => `Test + repaso de fallos${when}: ${label} ${topic}`
