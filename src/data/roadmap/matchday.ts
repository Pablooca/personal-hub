import type { RoadmapProject } from './types.ts'

export const MATCHDAY_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el servicio desde la plantilla hexagonal',
      why: 'La plantilla ya trae Spring Boot, PostgreSQL, migraciones y tests con contenedores. El trabajo aquí es cambiar su dominio de pedidos por el tuyo sin romper las reglas que la hacen valiosa.',
      design: [
        'Crear desde template-java-microservice y ejecutar scripts/rename.sh con tu paquete.',
        'Añadir tu primer caso de uso antes de borrar Order, y usarlo de guía.',
        'Dos entradas: API REST e ingesta por orden de línea. Las dos llaman a los mismos casos de uso.',
        'Perfiles: api e ingest. La ingesta termina al acabar y no abre ningún puerto.',
      ],
      gotchas: [
        'Necesitas JDK 25 y Docker en marcha para pasar los tests.',
        'La API no debe poder lanzar una ingesta de horas con una petición. Por eso van separadas.',
        'Ya tienes un ETL de StatsBomb en Python. Este demuestra otra cosa: un servicio Java que ingiere bien y responde bajo carga.',
      ],
      check: [
        './mvnw verify en verde después de borrar Order.',
        'El perfil ingest arranca, hace su trabajo y sale con 0.',
        'Las reglas de ArchUnit siguen activas y sin excepciones.',
      ],
    },
    {
      id: 'dominio',
      title: 'Modelar partido, evento y tiro',
      why: 'StatsBomb publica más de treinta tipos de evento con campos distintos. No los necesitas todos: modelar solo lo que vas a responder es la decisión que hace el proyecto abarcable.',
      design: [
        'Agregado Match, con equipos, marcador y alineaciones. Los eventos son una secuencia aparte, porque son miles.',
        'Eventos como interfaz sellada: pase, tiro, conducción, presión y «otro», que conserva el tipo original.',
        'Value objects: posición en el campo (120 x 80), minuto y xG, con su rango validado.',
        'Regla del dominio: el marcador es la suma de goles, incluidos los de propia puerta, sin la tanda de penaltis.',
      ],
      gotchas: [
        'Los goles en propia puerta no son tiros: tienen su propio tipo de evento, uno para cada equipo. Si solo cuentas tiros, el marcador no cuadra.',
        'El periodo 5 es la tanda. Ni goles ni xG.',
        'Cada equipo ataca siempre hacia x = 120. No gires las coordenadas en la segunda parte.',
      ],
      check: [
        'No se puede crear un xG de 1,2 ni una posición fuera del campo.',
        'El marcador calculado de 10 partidos reales coincide con el oficial, alguno con gol en propia puerta.',
        'domain no importa nada fuera del JDK.',
      ],
    },
    {
      id: 'esquema',
      title: 'Diseñar el esquema de PostgreSQL y sus particiones',
      why: 'Son 4235 partidos con unos 4000 eventos cada uno: del orden de 15 millones de filas. Ya no vale cualquier esquema, pero tampoco hace falta nada exótico.',
      design: [
        'Tablas match, team, player, lineup, event y shot. Los tiros, aparte: son los más consultados y tienen columnas propias.',
        'event partida por competición, con clave (competición, partido, índice).',
        'Lo que no modelas se guarda en una columna jsonb, para no perderlo.',
        'Tabla de ingestas con la huella de cada archivo.',
        'Migraciones de Flyway, con los índices justificados por una consulta concreta.',
      ],
      gotchas: [
        'En una tabla con particiones, toda clave única debe incluir la columna de partición.',
        'El jsonb ocupa más que todo lo demás junto si guardas el evento entero. Quita lo que ya está en columnas.',
        'Los nombres repiten y cambian («Lionel Messi» y su nombre completo). Cruza por identificador.',
      ],
      check: [
        'EXPLAIN de «tiros de un jugador en una competición» toca una sola partición.',
        'Un ADR explica la partición y el tamaño estimado.',
        'Las migraciones se aplican desde cero en los tests.',
      ],
    },
  ],
  core: [
    {
      id: 'lectura',
      title: 'Implementar el adaptador de StatsBomb',
      why: 'El conjunto completo pesa casi 13 GB en JSON. Hay que elegir qué se descarga, leerlo sin cargarlo entero y no depender de la forma exacta de cada evento.',
      design: [
        'Puerto MatchFeed, con un adaptador para la carpeta local y otro para descargar partidos sueltos de GitHub.',
        'Elegir por competición y temporada, a partir de competitions.json.',
        'Lectura en streaming con Jackson: un evento cada vez.',
        'Traducción tolerante: un tipo desconocido se guarda como «otro»; un tiro sin posición se rechaza con motivo.',
        'Tiempos máximos y reintentos en las descargas.',
      ],
      gotchas: [
        'Clonar el repositorio entero tarda mucho y ocupa decenas de gigas con su historia. Descarga solo lo que necesitas.',
        'Los campos opcionales son parte del formato: under_pressure solo aparece cuando es verdadero.',
        'timestamp vuelve a cero en cada periodo. Para ordenar, usa index.',
      ],
      check: [
        'Un partido real: 3891 eventos leídos y 29 tiros, sin pérdidas.',
        'Un tipo de evento inventado no detiene la carga.',
        'Leer un partido cuesta menos de 64 MB de memoria.',
      ],
    },
    {
      id: 'ingesta',
      title: 'Implementar la ingesta por lotes e idempotente',
      why: 'StatsBomb corrige partidos ya publicados. La carga debe poder repetirse sin duplicar, y sustituir lo que cambió. Con 15 millones de filas, además, importa cómo insertas.',
      design: [
        'Un partido, una transacción: se borra y se vuelve a escribir entero si su huella cambió.',
        'COPY a través del driver de PostgreSQL para los eventos. Inserciones por lotes para el resto.',
        'Varios partidos a la vez con hilos virtuales, limitados por un semáforo al tamaño del pool de conexiones.',
        'Un partido que falla se anota y no detiene a los demás.',
        'Al terminar: resumen con cargados, sin cambios y fallidos.',
      ],
      gotchas: [
        'Los hilos virtuales no hacen gratis las conexiones. Sin límite, mil tareas esperarán a diez conexiones y saltarán los tiempos máximos.',
        'saveAll de JPA inserta de una en una si la clave la genera la base. Por eso JDBC y COPY.',
        'Dos partidos a la vez con jugadores en común pueden bloquearse entre sí. Inserta los jugadores en orden o en un paso previo.',
      ],
      check: [
        'Cargar una temporada dos veces: la segunda no escribe nada y tarda segundos.',
        'Matar el proceso a mitad no deja ningún partido a medias.',
        'Al menos 20 000 eventos por segundo en local, con la cifra en el README.',
      ],
    },
    {
      id: 'agregados',
      title: 'Calcular métricas de equipo y jugador',
      why: 'La API no puede sumar 15 millones de filas en cada petición. Decidir qué se calcula antes y cuándo se refresca es la decisión de rendimiento más importante del servicio.',
      design: [
        'Métricas: tiros, goles, xG, xG sin penaltis, pases progresivos, presiones y minutos jugados.',
        'Tabla resumen por jugador y partido, recalculada en la misma transacción que carga el partido.',
        'Totales de temporada sumando esa tabla, que es pequeña.',
        'Cada métrica es una clase con su SQL y su definición escrita (Strategy). La API publica esa definición.',
        'Por 90 minutos, siempre junto a los minutos.',
      ],
      gotchas: [
        'Los minutos no vienen dados. Salen de titulares, cambios y expulsiones, con la duración real de cada parte.',
        '«Pase progresivo» tiene varias definiciones. Elige una y enlázala.',
        'Sumar el xG de dos rechaces seguidos puede dar más de 1 en una jugada. Es normal, pero explícalo.',
      ],
      check: [
        'Los minutos de los once suman 11 por la duración, salvo expulsiones.',
        'El resumen coincide con sumar los eventos en 50 partidos al azar.',
        'Recargar un partido corregido actualiza sus totales.',
      ],
    },
    {
      id: 'api',
      title: 'Implementar la API de consulta',
      why: 'Es lo que se ve. Debe contestar a las preguntas de un analista con parámetros claros y errores que ayuden, sin enseñar la base de datos.',
      design: [
        'Recursos: competiciones, partidos, jugadores, tiros de un jugador y clasificación de una métrica.',
        'Los controladores solo traducen HTTP. Los filtros llegan al caso de uso como un objeto del dominio.',
        'Consultas con JdbcClient y proyecciones a la medida de cada respuesta.',
        'Paginación por clave y errores RFC 9457.',
        'La atribución a StatsBomb viaja en la respuesta y en la documentación.',
      ],
      gotchas: [
        'Un filtro opcional montado con concatenación es una inyección. Parámetros siempre, y lista cerrada para ordenar.',
        '404 es «no existe ese jugador»; una lista vacía es «existe y no tiró». No los confundas.',
        'Un mínimo de minutos por defecto evita que lidere quien jugó cinco. Devuélvelo en la respuesta.',
      ],
      check: [
        'Los diez primeros por xG de una competición cuadran con otra fuente publicada.',
        'Recorrer todas las páginas no repite ni pierde filas.',
        'Un parámetro desconocido o inválido da un 400 que dice cuál.',
      ],
    },
    {
      id: 'cache',
      title: 'Añadir caché y protección ante la carga',
      why: 'Los datos cambian una vez al día y se leen miles de veces: el caso ideal para una caché. Lo interesante es que no mienta y que el servicio aguante si todo el mundo llega a la vez.',
      design: [
        'Decorator del repositorio con Caffeine, acotado en número y en tiempo.',
        'La clave incluye la versión de datos de cada competición. Una carga nueva la cambia.',
        'Cabeceras ETag y Cache-Control con esa versión.',
        'Tiempo máximo por consulta en la base y límite de peticiones simultáneas a lo caro.',
        'Al superarlo, 503 con Retry-After en vez de una cola infinita.',
      ],
      gotchas: [
        'La anotación @Cacheable no funciona si el método se llama desde la misma clase. Con un Decorator explícito no hay sorpresas.',
        'Caffeine vive en cada copia del servicio. Con varias, la versión en la clave evita que se contradigan.',
        'Guardar también los «no existe», o alguien tumbará la base pidiendo identificadores inventados.',
      ],
      check: [
        'Tras una recarga, la primera petición ya devuelve el dato nuevo.',
        '100 peticiones iguales a la vez producen una sola consulta.',
        'Con la base lenta a propósito, la API responde 503 rápido y se recupera sola.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-dominio',
      title: 'Probar dominio y casos de uso sin Spring',
      why: 'Si para probar una regla de fútbol hay que arrancar Spring, la arquitectura no está sirviendo de nada. Estos tests son la prueba de que sí.',
      design: [
        'Repositorios en memoria que cumplen el mismo contrato que los reales.',
        'Casos: gol en propia puerta, prórroga, tanda, expulsión y cambio en el descuento.',
        'Una batería de contrato que se ejecuta contra el repositorio en memoria y contra el de PostgreSQL.',
        'Datos construidos por código, no un JSON de 3 MB.',
      ],
      gotchas: [
        'Un mock que devuelve lo que el test espera no prueba nada. Prefiere la versión en memoria.',
        'Si el repositorio en memoria ordena distinto que PostgreSQL, los tests mienten. Para eso está el contrato común.',
      ],
      check: [
        'Cientos de tests en menos de 2 segundos.',
        'Cobertura del 90 % en domain y application.',
        'Los dos repositorios pasan la misma batería.',
      ],
    },
    {
      id: 'integracion',
      title: 'Probar la ingesta y la API con Testcontainers',
      why: 'COPY, particiones y bloqueos solo existen en PostgreSQL. Aquí se comprueba que el camino completo, del JSON a la respuesta HTTP, dice la verdad.',
      design: [
        'Un contenedor compartido por toda la suite, limpiando entre tests.',
        'Recorrido completo: cargar dos partidos reales y comparar las respuestas con valores comprobados a mano.',
        'Corrección: cargar, cambiar un tiro en el archivo y volver a cargar.',
        'Concurrencia: el mismo partido desde dos procesos.',
      ],
      gotchas: [
        'Con @Transactional en el test, lo que escribes nunca se confirma y la API no lo ve. En estos, limpia tú.',
        'Usa la misma versión mayor de PostgreSQL que en producción.',
      ],
      check: [
        'La suite completa tarda menos de 90 segundos.',
        'Dos cargas simultáneas del mismo partido dejan uno solo, entero.',
        'Quitar la transacción hace fallar un test.',
      ],
    },
    {
      id: 'arquitectura',
      title: 'Blindar la arquitectura y el contrato HTTP',
      why: 'Las capas se deshacen poco a poco, siempre por una buena razón. Un test que lo impide mantiene la discusión donde toca: en la revisión.',
      design: [
        'ArchUnit: dependencias entre capas, sin ciclos y sin Spring en domain.',
        'OpenAPI generado en el build, comparado con el guardado en el repositorio.',
        'Ejemplos de la documentación sacados de los tests, para que no envejezcan.',
      ],
      gotchas: [
        'Una regla con excepciones acaba siendo solo excepciones. Si hace falta una, escribe el motivo al lado.',
        'Añadir un campo a la respuesta es compatible; quitarlo o cambiar su tipo, no.',
      ],
      check: [
        'Un import prohibido rompe el build con un mensaje que explica la regla.',
        'Renombrar un campo de la respuesta, también.',
      ],
    },
    {
      id: 'carga',
      title: 'Medir con k6 y optimizar una consulta',
      why: 'Con 15 millones de filas, una consulta sin índice se nota. Encontrarla, entenderla y arreglarla es una de las mejores historias para una entrevista.',
      design: [
        'Escenario con k6: lista, detalle y clasificación, con datos reales de varias competiciones.',
        'pg_stat_statements y EXPLAIN (ANALYZE, BUFFERS) para la más cara.',
        'Medir con y sin caché, y con el pool de conexiones a 5, 10 y 20.',
        'Comparar hilos virtuales y de plataforma en este servicio.',
      ],
      gotchas: [
        'Más conexiones no es más rápido. Pasado cierto punto, empeora: enséñalo.',
        'Los primeros segundos miden el calentamiento de la JVM. Descártalos.',
        'Los hilos virtuales ayudan cuando se espera. Si el límite es la base, no cambian nada.',
      ],
      check: [
        'p95 por debajo de 100 ms con 100 usuarios y caché activa.',
        'El plan antes y después está en docs, con su ganancia.',
        'La prueba se repite con una orden.',
      ],
    },
  ],
  delivery: [
    {
      id: 'compose',
      title: 'Completar Docker y la demo con una competición',
      why: 'Con una orden, quien te evalúa debe ver el servicio con datos. Un Mundial entero pesa poco y todo el mundo conoce los resultados.',
      design: [
        'make demo: base, migraciones, ingesta de una competición corta y API.',
        'La ingesta descarga los datos: no van en el repositorio.',
        'Imagen por capas, usuario sin privilegios y comprobación de salud.',
        'Límites de memoria en Compose, y la JVM ajustada a ellos.',
      ],
      gotchas: [
        'La JVM usa por defecto solo una cuarta parte de la memoria del contenedor. Ajusta MaxRAMPercentage.',
        'Que la base acepte conexiones no significa que ya haya datos. La demo debe esperar a la ingesta.',
      ],
      check: [
        'De cero a la primera respuesta útil en menos de 3 minutos.',
        'docker stop termina en menos de 10 segundos, sin cortar peticiones.',
        'El contenedor corre con el sistema de archivos de solo lectura.',
      ],
    },
    {
      id: 'observabilidad',
      title: 'Añadir métricas, trazas y salud',
      why: 'Un servicio sin métricas es una caja negra. Con media tarde de trabajo puedes enseñar un panel donde se ve cómo se comporta bajo carga.',
      design: [
        'Micrometer con Prometheus: latencia por ruta, aciertos de caché, conexiones en uso y eventos cargados.',
        'Trazas con OpenTelemetry que unan petición y consulta.',
        'Salud separada: viva y preparada. La caída de la base quita «preparada», no reinicia el servicio.',
        'Logs en JSON con el identificador de la traza.',
      ],
      gotchas: [
        'La ruta de la métrica debe ser la plantilla (/players/{id}) y no la dirección real, o tendrás una serie por jugador.',
        'Los endpoints de Actuator no deben quedar abiertos. Publica solo salud y métricas, en otro puerto.',
      ],
      check: [
        'El panel muestra la prueba de k6 de principio a fin.',
        'Desde una petición lenta se llega a su consulta.',
        'Parar la base cambia el estado de preparado en segundos.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con una pregunta de fútbol',
      why: 'La arquitectura interesa más cuando se ve para qué sirve. Empieza con una pregunta, la petición que la contesta y la respuesta.',
      design: [
        'Arriba: pregunta, petición con curl y respuesta recortada.',
        'Diagrama hexagonal con tus puertos reales.',
        'Cifras: volumen, velocidad de carga y latencia, con el equipo usado.',
        'Atribución a StatsBomb con su logotipo, como pide su acuerdo.',
      ],
      gotchas: [
        'Lee el acuerdo de uso de StatsBomb antes de publicar una API abierta con sus datos. Una demo local no es lo mismo que redistribuirlos.',
        'No digas «tiempo real»: estos datos se cargan por lotes.',
      ],
      check: [
        'Las peticiones del README funcionan tras make demo.',
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
