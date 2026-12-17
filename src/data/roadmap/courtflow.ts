import type { RoadmapProject } from './types.ts'

export const COURTFLOW_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el monorepo y adaptar la plantilla',
      why: 'El proyecto tiene dos programas con vidas distintas: un pipeline que corre una vez al día y una API que responde siempre. Comparten modelo y base de datos, y por eso viven juntos.',
      design: [
        'Crear desde template-data-fullstack. Se conservan apps/api, packages/core, pipelines, migrations y el Compose.',
        'packages/core guarda el dominio y el acceso a datos. La API y el pipeline dependen de él, nunca al revés.',
        'Dependencias nuevas: polars y dagster solo en pipelines, redis solo en la API.',
        'Sustituir el modelo de ejemplo (Measurement) y su migración por los tuyos, y borrar lo que no uses.',
        'import-linter comprueba en el CI que la API no importa Dagster ni Polars.',
      ],
      gotchas: [
        'Si la API arrastra las dependencias del pipeline, su imagen pesará cientos de megas. En un workspace de uv, cada paquete declara solo lo suyo.',
        'Cambia la contraseña de .env.example antes de levantar nada y no subas .env.',
        'Tu ETL de StatsBomb ya enseña capas y limpieza. Aquí lo nuevo es la carga incremental, las correcciones y servir los datos.',
      ],
      check: [
        'make up y make check en verde en un clon nuevo.',
        'La imagen de la API no contiene Dagster: docker run … python -c "import dagster" falla.',
        'Los contratos de import-linter pasan, y se rompen si importas Polars desde la API.',
      ],
    },
    {
      id: 'modelo',
      title: 'Diseñar el modelo dimensional y sus claves',
      why: 'Aquí se decide qué preguntas serán fáciles y cuáles imposibles. Empieza por el grano de cada tabla: si puedes decir en una frase qué es una fila, el resto sale solo.',
      design: [
        'Hechos: fact_possession (una posesión), fact_stint (un tramo sin cambios de jugadores) y fact_player_game.',
        'Dimensiones: dim_player, dim_team, dim_game y dim_season. El equipo de un jugador lleva fechas de validez.',
        'Una tabla de equivalencias: fuente, identificador externo y clave propia. Es lo que permite mezclar proveedores.',
        'fact_possession partida por temporada. Una temporada son unas 244 000 filas de liga regular.',
        'Esquemas separados en PostgreSQL: staging, core y mart. La API solo puede leer mart.',
      ],
      gotchas: [
        'La ficha de un jugador dice su equipo de hoy. Si lo usas para partidos de enero, los traspasados salen en el equipo equivocado.',
        'Los identificadores de ESPN y de la NBA no coinciden, ni tampoco las abreviaturas (GS y GSW). Cruzar por nombre falla con tildes, sufijos como Jr. y homónimos.',
        'El primer dígito útil del identificador de partido de la NBA (001, 002, 004…) es el tipo de competición. No lo conviertas en número: perderías los ceros.',
      ],
      check: [
        'Un ADR corto con el diagrama y el grano de cada tabla en una frase.',
        'Insertar dos veces la misma posesión falla por la clave y no por el código.',
        'Una consulta de puntos por jugador y equipo da bien un traspaso real.',
      ],
    },
    {
      id: 'orquestador',
      title: 'Escribir el ADR del orquestador y montar Dagster en local',
      why: 'Con un cron ya funcionaría. Necesitas algo más cuando hay que relanzar un día suelto, ver qué falló anoche o rellenar una temporada. Es la herramienta que más se pregunta en ofertas de datos, así que la decisión debe estar escrita.',
      design: [
        'Comparar cron, GitHub Actions, Dagster y Airflow con tus criterios: backfill, historial, pruebas en local y coste de mantenerlo.',
        'Propuesta: Dagster, por su modelo de tablas y particiones diarias. Airflow aparece en más ofertas: di en el ADR cómo se traduciría.',
        'La lógica vive en funciones normales de pipelines. Los assets de Dagster solo las llaman y anotan recuentos.',
        'Servicios nuevos en Compose, con su propia base de datos para el historial.',
      ],
      gotchas: [
        'Si una función recibe el contexto de Dagster, ya no se puede probar sin él. Pásale una fecha.',
        'Sin el proceso daemon en marcha, las programaciones y los reintentos no se ejecutan, y la pantalla no lo deja muy claro.',
        'El historial guardado en SQLite dentro del contenedor desaparece al recrearlo.',
      ],
      check: [
        'La interfaz muestra un asset de prueba con particiones diarias y se puede relanzar un día.',
        'Los tests del pipeline pasan sin importar Dagster.',
        'El ADR dice qué te haría cambiar de opinión.',
      ],
    },
  ],
  core: [
    {
      id: 'ingesta',
      title: 'Implementar la ingesta en crudo con huella',
      why: 'Guardar la respuesta original es tu seguro: si mañana descubres un error en la limpieza, recalculas sin volver a pedir nada. La huella sirve para no procesar lo que no ha cambiado.',
      design: [
        'Interfaz Source con dos adaptadores: NBA (archivos de SportsDataverse) y Euroliga (JSON por partido).',
        'Ruta: bronze/fuente/conjunto/temporada/fecha de descarga. Nunca se sobrescribe.',
        'Una tabla de ingestas: fuente, clave, sha256, tamaño, fecha, versión publicada y resultado.',
        'Peticiones a la Euroliga con límite por segundo, tiempo máximo, reintentos con espera creciente y un User-Agent genérico.',
        'Si la huella es igual a la última, se anota «sin cambios» y los pasos siguientes se saltan.',
      ],
      gotchas: [
        'El archivo de la temporada en curso se reemplaza entero cada día. No hay incremental en origen: lo calculas tú comparando.',
        'Un partido sin jugar responde 200 y vacío en la Euroliga. Ni es un error ni es un dato: es «todavía no».',
        'Reintentar un 404 no arregla nada. Solo merecen reintento los cortes de red, el 429 y los 5xx.',
      ],
      check: [
        'Dos ejecuciones seguidas: la segunda no escribe nada y lo dice.',
        'Cortar la red a mitad deja el estado anterior intacto.',
        'Con 100 partidos, el registro de tiempos demuestra que respetas el límite.',
      ],
    },
    {
      id: 'limpieza',
      title: 'Implementar la limpieza y la cuarentena',
      why: 'Es el trabajo real de una persona de datos: convertir algo que casi siempre viene bien en algo de lo que te puedas fiar. Lo que no cumple se aparta con su motivo, para poder investigarlo.',
      design: [
        'Funciones puras de Polars: de tabla cruda a tabla limpia y tabla de rechazos.',
        'Contratos en cada frontera: esquema, rangos, unicidad y cuadre con el marcador final.',
        'Cuarentena en su propia tabla, con la regla, la fila original y la ejecución.',
        'Un umbral: si se rechaza más del 2 %, la carga se detiene y no publica nada.',
      ],
      gotchas: [
        'En el play-by-play de la NBA, action_number se repite y no sigue el orden real. Ordena por order_index.',
        'El marcador viene vacío en la mayoría de las filas, como texto. Hay que arrastrar el último valor dentro de cada partido, no de todo el archivo.',
        'person_id contiene a veces el identificador de un equipo (empieza por 16106127) o un cero. No son jugadores.',
        'En la Euroliga, el último cuarto se llama ForthQuarter. No lo «corrijas» al leer.',
      ],
      check: [
        'El marcador reconstruido coincide con el final en todos los partidos de una temporada.',
        'Subir artificialmente los rechazos al 3 % detiene la carga y la API sigue con los datos de ayer.',
        'Cada rechazo se puede rastrear hasta su archivo original.',
      ],
    },
    {
      id: 'stints',
      title: 'Construir los tramos y las métricas por quinteto',
      why: 'Las estadísticas individuales no dicen con quién se jugaba. Los tramos sin sustituciones son la base de cualquier análisis serio (on/off, quintetos, RAPM), y es lo que distingue este proyecto de otro CRUD con box scores.',
      design: [
        'De posesiones a tramos: los mismos diez jugadores seguidos dentro de un periodo. Con segundos, posesiones y puntos de cada lado.',
        'La clave de un quinteto son sus cinco identificadores ordenados. El orden en que vienen no significa nada.',
        'Métricas: rating con y sin cada jugador, y por quinteto, siempre con su número de posesiones.',
        'El cálculo es SQL o Polars, según dónde estén los datos. Decide uno y explícalo.',
        'Para la Euroliga, los quintetos se deducen de las entradas y salidas (IN y OUT) a partir de los titulares.',
      ],
      gotchas: [
        'Un cambio entre dos tiros libres parte la posesión. Usa el quinteto del inicio de la posesión y escríbelo.',
        'En la Euroliga, los eventos del mismo segundo no siempre vienen en orden. Aplica juntos los cambios de ese instante y exige cinco por equipo al terminar.',
        'En el conjunto de posesiones hay filas que no cuentan (count_as_possession falso): 588 en 2024-25, todas sin puntos. Fuera del divisor, o bajarás todos los ratings.',
        'Un quinteto con 20 posesiones puede tener +60. Sin mínimo, es ruido.',
      ],
      check: [
        'Los segundos de los tramos suman la duración del partido, con prórrogas.',
        'La suma de puntos de los tramos es el marcador final.',
        'Cada tramo tiene diez jugadores distintos, cinco por equipo.',
      ],
    },
    {
      id: 'carga',
      title: 'Implementar la carga idempotente con correcciones',
      why: 'Las ligas corrigen estadísticas días después: una asistencia que pasa a otro jugador, un rebote de menos. Un pipeline que solo añade se queda con la versión equivocada para siempre.',
      design: [
        'Ventana móvil: cada noche se recalculan los últimos 7 días, además del nuevo.',
        'Se sustituye la partición completa en una transacción, con un bloqueo por partición.',
        'Antes de sustituir, se compara: los cambios se guardan en una tabla de correcciones con el valor anterior y el nuevo.',
        'COPY a una tabla temporal, y de ahí a la definitiva.',
        'Cada fila lleva la ejecución que la escribió.',
      ],
      gotchas: [
        'ON CONFLICT DO UPDATE no borra lo que desapareció en origen. Por eso se sustituye la partición entera.',
        'Si la descarga vino a medias, sustituir borraría datos buenos. Comprueba el volumen antes de borrar.',
        'La fecha de un partido depende de la zona horaria. Uno de las 22:00 en Los Ángeles es del día siguiente en España: usa la fecha local de la liga.',
      ],
      check: [
        'Ejecutar tres veces el mismo día deja la base idéntica (compara un hash de la tabla).',
        'Cambiar a mano una asistencia en el crudo aparece como una única corrección.',
        'Una consulta en bucle durante la carga nunca ve un día a medias.',
      ],
    },
    {
      id: 'api',
      title: 'Implementar la API con caché y paginación',
      why: 'Es la cara del proyecto. Nadie va a conectarse a tu base de datos, pero sí a abrir /docs. Debe ser rápida, previsible y clara cuando algo no existe.',
      design: [
        'Recursos: equipos, jugadores, partidos, quintetos y comparativa on/off. Solo lectura, versión en la ruta.',
        'Capas: rutas, casos de uso y repositorios. La caché es un Decorator del repositorio, no código dentro de la ruta.',
        'Redis con la versión de los datos en la clave. Al publicar una carga cambia la versión y no hay que invalidar nada.',
        'ETag con esa misma versión: un cliente que ya lo tiene recibe un 304.',
        'Paginación por clave. Errores con el formato estándar de la plantilla.',
        'Cada métrica estimada va acompañada de su muestra (posesiones o intentos).',
      ],
      gotchas: [
        'Si Redis se cae, la API debe ir más lenta, no romperse. Tiempo máximo muy corto y seguir con la base.',
        'Cuando caduca una clave muy pedida, cien peticiones calculan lo mismo a la vez. Un bloqueo por clave lo evita.',
        'Ordenar por un nombre de columna recibido del cliente abre la puerta a la inyección. Acepta solo una lista cerrada.',
      ],
      check: [
        'curl -i con If-None-Match devuelve 304 hasta la siguiente carga.',
        'docker compose stop redis: la API sigue respondiendo.',
        'p95 por debajo de 60 ms con caché y de 200 ms sin ella, con 50 usuarios en local.',
      ],
    },
    {
      id: 'assets',
      title: 'Conectar todo en Dagster con particiones y avisos',
      why: 'Ahora que cada paso funciona solo, el orquestador aporta lo suyo: orden, horario, reintentos y memoria. Si el paso anterior quedó bien, este será corto.',
      design: [
        'Cadena de assets: crudo, limpio, tramos y métricas. Partición diaria por fecha de partido.',
        'Los contratos se publican como comprobaciones del asset: se ven en la interfaz y bloquean lo siguiente.',
        'Programación diaria cuando ya han acabado los partidos, con margen.',
        'Aviso si falla o si un día de competición no trae partidos.',
        'Cada ejecución anota filas, rechazos, correcciones y duración.',
      ],
      gotchas: [
        'Los días sin partidos son normales. Consulta el calendario antes de gritar.',
        'Un backfill de una temporada lanza 180 particiones. Limita cuántas van a la vez o saturarás la base y la fuente.',
        'El horario se define con zona horaria explícita. El cambio de hora puede saltarse o repetir una ejecución.',
      ],
      check: [
        'Backfill de una temporada completa desde la interfaz, sin duplicados.',
        'Matar el contenedor a mitad de una ejecución y relanzarla acaba bien.',
        'Romper un contrato a propósito bloquea los assets siguientes y envía el aviso.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-transformaciones',
      title: 'Probar las transformaciones con partidos diminutos',
      why: 'Un partido de seis posesiones que cabe en la pantalla enseña más que una temporada. Si falla, ves el error a simple vista.',
      design: [
        'Constructores de datos de prueba: una función que crea un partido con las posesiones que le digas.',
        'Casos: cambio entre tiros libres, prórroga, dos cambios en el mismo segundo y un jugador que vuelve a entrar.',
        'Comparar tablas completas, sin depender del orden de las filas.',
        'Un partido real de cada liga con resultados comprobados a mano en la web oficial.',
      ],
      gotchas: [
        'Si el dato esperado sale de ejecutar tu código y copiar el resultado, el test solo protege de cambios, no de errores.',
        'Los ejemplos con jugadores 1 a 10 en orden esconden los fallos de ordenación. Desordénalos.',
      ],
      check: [
        'Las transformaciones se prueban en menos de 3 segundos y sin base de datos.',
        'Quitar la ordenación del quinteto rompe un test.',
        'Cobertura del 90 % en las transformaciones.',
      ],
    },
    {
      id: 'tests-carga',
      title: 'Probar la carga contra PostgreSQL real',
      why: 'Transacciones, bloqueos y particiones no existen en un simulacro. Con Testcontainers tienes un PostgreSQL de verdad en segundos.',
      design: [
        'Una base por sesión de tests y una transacción deshecha por test, salvo donde se prueban las propias transacciones.',
        'Escenarios: cargar dos veces, cargar una corrección, descarga a medias y dos cargas del mismo día a la vez.',
        'Las migraciones se aplican desde cero y también sobre la versión anterior con datos.',
        'Comprobar los permisos: el usuario de la API no puede escribir ni leer staging.',
      ],
      gotchas: [
        'Usa la misma versión mayor de PostgreSQL que en Compose.',
        'Probar concurrencia requiere dos conexiones de verdad. Con una transacción compartida, el test pasa siempre.',
      ],
      check: [
        'Dos cargas simultáneas del mismo día dejan un resultado idéntico al de una.',
        'Quitar el bloqueo o la transacción rompe algún test.',
        'La suite de integración tarda menos de 60 segundos.',
      ],
    },
    {
      id: 'contrato-api',
      title: 'Probar el contrato de la API',
      why: 'OpenAPI es una promesa. Comprobar automáticamente que se cumple encuentra los fallos tontos: un nulo no declarado, un 500 con un parámetro raro.',
      design: [
        'Schemathesis contra la API con datos de prueba, generando peticiones a partir del esquema.',
        'El esquema se guarda en el repositorio. El CI avisa si cambia de forma incompatible.',
        'Tests propios para lo que importa: paginar sin repetir ni saltar, 304, Redis caído y orden estable.',
      ],
      gotchas: [
        'Paginar mientras entra una carga puede mezclar versiones. Incluye la versión en el cursor y responde con un error claro si cambió.',
        'Los números con decimales en JSON pierden ceros y ganan ruido. Redondea en la salida y nunca antes.',
      ],
      check: [
        'Schemathesis sin errores 500 ni respuestas fuera del esquema.',
        'Recorrer todas las páginas devuelve cada elemento una vez.',
        'Un cambio incompatible en el esquema pone el CI en rojo.',
      ],
    },
    {
      id: 'carga-rendimiento',
      title: 'Medir la API y el backfill, y mejorar un cuello',
      why: 'Decir «es rápido» no vale. Con un perfil antes y otro después, tienes una historia de optimización real para contar.',
      design: [
        'k6 con una mezcla realista: muchas lecturas de equipos, pocas comparativas pesadas.',
        'pg_stat_statements para encontrar la consulta más cara, y EXPLAIN (ANALYZE, BUFFERS) para entenderla.',
        'Backfill de 5 temporadas con tiempo por paso.',
        'Una sola mejora, la que más ahorre: un índice, una tabla de resumen o un lote mayor.',
      ],
      gotchas: [
        'Con la caché caliente mides Redis. Separa los dos escenarios.',
        'k6 en el mismo equipo compite por la CPU con lo que mide. Anótalo.',
        'Un índice nuevo acelera la lectura y encarece la carga. Enseña las dos cifras.',
      ],
      check: [
        'Tabla con p50, p95 y errores, con y sin caché.',
        'El plan de la consulta antes y después está en docs.',
        'El backfill completo se repite con una orden.',
      ],
    },
  ],
  delivery: [
    {
      id: 'despliegue',
      title: 'Preparar Compose completo y una demo de un minuto',
      why: 'Nadie va a descargar una temporada para ver tu proyecto. Una demo con una semana de datos, en una orden, hace que lo prueben de verdad.',
      design: [
        'make demo: levanta todo, carga una semana incluida en el repositorio y abre la documentación.',
        'Imágenes sin root, con comprobación de salud y arranque en orden.',
        'La base y Redis solo escuchan dentro de la red de Compose.',
        'Migraciones en un paso propio, antes de arrancar la API.',
      ],
      gotchas: [
        'La muestra debe venir de una fuente que permita redistribuir. Los datos de SportsDataverse llevan CC BY 4.0: cita incluida. Los de la Euroliga, no.',
        'Si las migraciones las ejecuta la API al arrancar, dos copias las lanzarán a la vez.',
      ],
      check: [
        'En un equipo limpio, make demo responde en menos de 2 minutos con la descarga de imágenes hecha.',
        'docker compose ps muestra todo sano.',
        'Parar y volver a levantar conserva los datos.',
      ],
    },
    {
      id: 'observabilidad',
      title: 'Añadir la ficha de salud de los datos',
      why: 'La pregunta de quien usa datos no es si el servidor responde, sino si puede fiarse de lo que ve hoy. Publicar esa respuesta es raro y se recuerda.',
      design: [
        'Un endpoint con, por fuente: última carga correcta, último partido, filas, rechazos y correcciones de la semana.',
        'Logs en JSON con el identificador de ejecución en todos los pasos.',
        'Métricas de la API (tasa, errores y duración) y del pipeline (retraso de los datos).',
        'Alerta por retraso: se esperaban partidos y no han llegado en 12 horas.',
      ],
      gotchas: [
        'El identificador de jugador o de partido como etiqueta de una métrica crea miles de series. A los logs, no a las métricas.',
        'Una alarma que suena en verano por falta de partidos se acabará ignorando. Tenla en cuenta.',
      ],
      check: [
        'Parar el pipeline un día se refleja en el endpoint y dispara la alerta.',
        'Con un identificador de ejecución se encuentran todos sus logs.',
        'El README enlaza una captura de la ficha.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con arquitectura y decisiones',
      why: 'Este es el proyecto que mejor representa un puesto de Data Engineer. El README debe llevar de la mano: qué resuelve, cómo fluyen los datos y por qué cada decisión.',
      design: [
        'Arriba: diagrama del flujo, una captura de Dagster y otra de la API.',
        'Sección «Cómo sé que los datos están bien», con reglas, cuadre y correcciones reales encontradas.',
        'Enlaces a los ADR: modelo, orquestador y caché.',
        'Qué cambiaría con 100 veces más datos.',
      ],
      gotchas: [
        'Distingue lo medido de lo supuesto. «Aguanta millones de usuarios» resta credibilidad.',
        'Comprueba que las capturas no enseñan contraseñas ni rutas con tu nombre.',
      ],
      check: [
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Alguien técnico explica el flujo tras leerlo tres minutos.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
