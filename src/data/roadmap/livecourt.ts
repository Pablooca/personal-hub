import type { RoadmapProject } from './types.ts'

export const LIVECOURT_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio con tres módulos',
      why: 'Son tres programas con ritmos distintos: uno emite jugadas, otro calcula y otro atiende a miles de espectadores. Separarlos permite caerse por partes, que es justo lo que quieres demostrar.',
      design: [
        'Un pom padre y tres módulos desde template-java-microservice: replay (emisor), scoring (cálculo) y live-api (consulta y envío en directo).',
        'Un cuarto módulo, contracts, solo con los esquemas de los mensajes.',
        'Cada servicio es hexagonal y tiene su propio almacenamiento. Ninguno lee la base de otro.',
        'Versiones de dependencias y plugins en el padre.',
      ],
      gotchas: [
        'contracts no debe contener lógica. En cuanto la tiene, los tres servicios se despliegan juntos para siempre.',
        'Este sistema trata jugadas oficiales y sus correcciones, no posiciones de jugadores. El seguimiento espacial es otro problema: no lo mezcles.',
      ],
      check: [
        './mvnw -pl scoring -am verify construye solo lo necesario.',
        'ArchUnit impide que un servicio importe clases de otro.',
        'Los tres arrancan con una orden.',
      ],
    },
    {
      id: 'eventos',
      title: 'Definir los mensajes y su evolución',
      why: 'En un sistema de eventos, el mensaje es la API. Vivirá más que el código que lo escribió, así que merece el mismo cuidado que una API pública.',
      design: [
        'Topic game-events, con el identificador del partido como clave: garantiza el orden dentro de cada partido.',
        'Cabecera común: identificador único, partido, secuencia, versión, instante de la jugada e instante de emisión.',
        'Tipos: jugada, corrección (sustituye a una secuencia anterior), anulación, inicio y fin de periodo, y fin del partido.',
        'Esquemas en Avro o JSON Schema con reglas de compatibilidad comprobadas en el CI.',
        'Retención larga: el topic es el historial desde el que todo se puede reconstruir.',
      ],
      gotchas: [
        'El orden solo existe dentro de una partición. Y cambiar el número de particiones cambia a cuál va cada partido.',
        'Dos relojes distintos: cuándo ocurrió y cuándo llegó. Mezclarlos da gráficas imposibles.',
        'Una corrección es un hecho nuevo, no una edición del pasado. No hay «update» en un topic.',
      ],
      check: [
        'Un documento con un ejemplo de cada mensaje.',
        'Añadir un campo opcional pasa la comprobación y quitar uno obligatorio no.',
        'Un consumidor antiguo lee mensajes nuevos, con test.',
      ],
    },
    {
      id: 'entorno',
      title: 'Montar Kafka y las bases en Compose',
      why: 'Vas a matar estos contenedores muchas veces. Que levantar todo cueste una orden y pocos segundos decide si de verdad lo harás.',
      design: [
        'Kafka en modo KRaft, PostgreSQL para scoring y Redis para live-api.',
        'Topics creados por un paso explícito, con particiones y retención declaradas. Creación automática desactivada.',
        'Dos direcciones de escucha: una para los contenedores y otra para tu equipo.',
        'Una interfaz web de Kafka solo en el perfil de desarrollo.',
      ],
      gotchas: [
        'Si conecta pero luego no encuentra el servidor, casi siempre es la dirección anunciada (advertised.listeners).',
        'Con un solo nodo, las réplicas de los topics internos deben ser 1. Dilo en el README: no es una configuración de producción.',
      ],
      check: [
        'docker compose up --wait termina con todo sano.',
        'Se puede producir y leer desde tu equipo y desde un contenedor.',
        'Borrar y volver a crear tarda menos de un minuto.',
      ],
    },
    {
      id: 'adr-estado',
      title: 'Escribir el ADR: cómo se calcula el marcador',
      why: 'Puedes usar Kafka Streams o un consumidor propio con su base de datos. Las dos valen, y la razón para elegir una es lo que te preguntarán.',
      design: [
        'Opciones: Kafka Streams con estado local, o consumidor normal que guarda estado y posición en PostgreSQL.',
        'Propuesta: consumidor propio. Estado y posición en la misma transacción dan un resultado exacto que puedes explicar en una pizarra.',
        'Se guardan los eventos y el resumen. El resumen siempre se puede recalcular.',
        'Escribir qué te haría cambiar: muchas ventanas de tiempo o volumen que no quepa en una base.',
      ],
      gotchas: [
        '«Exactamente una vez» en Kafka cubre de Kafka a Kafka. En cuanto escribes en otra base, la garantía es cosa tuya.',
        'Un estado solo en memoria obliga a releer el partido entero en cada reinicio. Aquí son 500 eventos: puede ser aceptable.',
      ],
      check: [
        'Una página, con las dos opciones y sus costes.',
        'Un diagrama de qué ocurre si el proceso muere en cada paso.',
      ],
    },
  ],
  core: [
    {
      id: 'emisor',
      title: 'Implementar el emisor que reproduce partidos reales',
      why: 'No tienes acceso a un partido en directo, pero sí a miles ya jugados. Reproducirlos a la velocidad que quieras, y estropearlos a propósito, es mejor que un directo: se puede repetir.',
      design: [
        'Entrada: play-by-play de la NBA de SportsDataverse, unos 490 eventos por partido.',
        'Velocidad ajustable: real, x10, x60 o sin esperas. Reloj inyectado.',
        'Modo caos con semilla: mensajes repetidos, desordenados, retrasados y correcciones posteriores.',
        'Muchos partidos a la vez, uno por hilo virtual.',
        'Productor idempotente y con confirmación de todas las réplicas.',
      ],
      gotchas: [
        'El reloj del partido va hacia atrás y se para. Para calcular las esperas hace falta un tiempo propio.',
        'En el fichero, action_number se repite y no marca el orden. Usa order_index.',
        'La idempotencia del productor evita duplicados por reintentos de red, no los que tú envías dos veces.',
      ],
      check: [
        'La misma semilla produce exactamente los mismos mensajes.',
        'A x60, un partido dura unos 2 minutos y medio.',
        '1000 partidos simultáneos sin que crezca la memoria.',
      ],
    },
    {
      id: 'marcador',
      title: 'Implementar el cálculo del box score en directo',
      why: 'Es el núcleo del sistema: convertir un flujo de jugadas en un marcador y unas estadísticas correctas en todo momento. Como función pura, se puede probar entero sin Kafka.',
      design: [
        'Dominio: estado del partido y una función que recibe estado y evento, y devuelve el estado nuevo.',
        'Interfaz sellada de eventos, con un caso por tipo.',
        'Además del marcador: tiros, rebotes, faltas, parciales, racha y quinteto en pista.',
        'Detección de momentos (racha de 10-0, cambio de líder, final ajustado) con Observer.',
      ],
      gotchas: [
        'No te fíes del marcador que trae el mensaje para calcular el tuyo, pero compáralos: es la mejor alarma que tendrás.',
        'Los rebotes de equipo no son de ningún jugador. Sin ellos, las cuentas no cuadran.',
        'Una falta técnica da un tiro libre sin cambiar la posesión.',
      ],
      check: [
        'Los 1230 partidos de una liga regular acaban con el marcador oficial.',
        'Las estadísticas de los jugadores suman las del equipo.',
        'Procesar un partido entero cuesta menos de 10 ms.',
      ],
    },
    {
      id: 'correcciones',
      title: 'Tratar repetidos, desorden y correcciones',
      why: 'En un directo, el árbitro revisa la jugada y el triple pasa a valer dos, cinco minutos después. Saber corregir el pasado sin parar es lo que separa esto de una demo de Kafka.',
      design: [
        'Repetidos: se descartan por partido, secuencia y versión.',
        'Desorden: una pequeña espera por partido hasta que llegue la secuencia que falta, con un máximo.',
        'Correcciones: se sustituye el evento y se recalcula el partido desde una copia del estado anterior.',
        'Copias del estado cada 50 eventos, para no empezar siempre de cero.',
        'El resultado lleva un número de revisión, y la interfaz sabe que cambió.',
      ],
      gotchas: [
        'Restar los puntos viejos y sumar los nuevos parece más fácil, hasta que la corrección afecta a una racha o a un cambio de líder.',
        'Un hueco que nunca se rellena no puede parar el partido. Pasado el plazo, se sigue y se marca como incompleto.',
        'Una corrección puede llegar antes que el evento que corrige.',
      ],
      check: [
        'Con el modo caos, el resultado final es idéntico al de la reproducción limpia.',
        'Un triple corregido a dos cambia marcador, jugador y racha.',
        'Un evento perdido para siempre deja el partido marcado, no bloqueado.',
      ],
    },
    {
      id: 'consumidor',
      title: 'Implementar el consumidor con estado y posición juntos',
      why: 'Si guardas el marcador y luego confirmas la lectura, morir en medio duplica una canasta. Si lo haces al revés, la pierde. Hay que unir las dos cosas.',
      design: [
        'Una transacción de PostgreSQL con el evento, el estado nuevo y la posición leída.',
        'Al asignarse una partición, se lee la posición de la base y se continúa desde ahí.',
        'Lo que no se puede interpretar va a un topic de descartes, con el error y el mensaje original.',
        'Los fallos pasajeros (base caída) pausan la partición y reintentan, sin descartar nada.',
        'Los cambios se publican en otro topic con el patrón outbox.',
      ],
      gotchas: [
        'Durante un rebalanceo, el consumidor anterior puede seguir escribiendo un instante. Comprueba en la transacción que la posición es la que esperas.',
        'Si tardas más que max.poll.interval.ms, Kafka te da por muerto y entrega tus particiones a otro.',
        'Mandar a descartes cuando la base está caída vacía el topic entero en la basura.',
      ],
      check: [
        'kill -9 cien veces durante una reproducción: resultado exacto.',
        'Un mensaje ilegible llega a descartes y el partido sigue.',
        'Parar PostgreSQL un minuto retrasa, pero no pierde nada.',
      ],
    },
    {
      id: 'directo',
      title: 'Enviar el directo a miles de clientes',
      why: 'La parte más visible. Mantener miles de conexiones abiertas y que un móvil con mala cobertura no frene a los demás es un problema de concurrencia de verdad.',
      design: [
        'Server-Sent Events: solo se envía en un sentido y el navegador reconecta solo. Con hilos virtuales, el código es lineal.',
        'Al conectar: primero el estado completo, después los cambios.',
        'Cola pequeña por cliente. Si se llena, se tira lo acumulado y se envía el estado actual.',
        'Last-Event-ID para continuar tras un corte.',
        'Redis guarda el último estado y reparte los cambios entre las copias del servicio.',
      ],
      gotchas: [
        'Entre leer el estado y suscribirse puede colarse un cambio. Suscríbete antes y descarta lo que ya incluya el estado.',
        'Sin un latido cada 15 segundos, los proxies cortan las conexiones calladas y tú no te enteras de las muertas.',
        'El pub/sub de Redis no guarda nada: quien estaba caído, se lo pierde. Por eso cada cambio lleva revisión.',
      ],
      check: [
        '5000 clientes simultáneos con memoria estable.',
        'Un cliente que no lee no retrasa a los otros.',
        'Cortar y volver a conectar no pierde ni repite ningún cambio.',
      ],
    },
    {
      id: 'reproceso',
      title: 'Implementar el reproceso sin parar el servicio',
      why: 'Algún día encontrarás un error en una métrica. La gran ventaja de guardar los eventos es poder recalcular todo. Pero solo vale si sabes hacerlo con el sistema en marcha.',
      design: [
        'Cada versión del cálculo escribe en su propia tabla.',
        'Un segundo grupo de consumidores relee desde el principio hasta alcanzar al primero.',
        'Comparar las dos versiones: qué partidos cambian y en qué.',
        'Cambiar la vista que lee la API y conservar la versión anterior para volver.',
      ],
      gotchas: [
        'El reproceso no debe volver a enviar avisos ni publicar cambios al directo.',
        'Relee a toda velocidad y puede ahogar la base que usa el directo. Limítalo.',
      ],
      check: [
        'Añadir una estadística nueva y tenerla en una temporada entera sin cortes.',
        'Volver a la versión anterior en segundos.',
        'El informe de diferencias está vacío si no cambió la lógica.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-dominio',
      title: 'Probar el cálculo con propiedades',
      why: 'Hay infinitos órdenes posibles de llegada. No puedes escribirlos, pero sí decir qué debe cumplirse en todos: que el resultado no dependa de ellos.',
      design: [
        'jqwik genera repeticiones, desorden y correcciones sobre partidos reales y sintéticos.',
        'Propiedades: el resultado es el mismo que en orden, aplicar dos veces un evento es como una y el marcador nunca es negativo.',
        'Comparar el estado incremental con el recálculo desde cero.',
        'Casos fijos para cada fallo encontrado.',
      ],
      gotchas: [
        'La igualdad solo vale si llegan todos los eventos. Para los perdidos, otra propiedad.',
        'Genera desórdenes realistas: si los barajas del todo, siempre saltará el plazo máximo.',
      ],
      check: [
        '10 000 secuencias en menos de 30 segundos.',
        'Quitar el descarte de repetidos se detecta con un ejemplo mínimo.',
      ],
    },
    {
      id: 'integracion',
      title: 'Probar los servicios con Kafka y PostgreSQL reales',
      why: 'Los problemas de verdad (rebalanceos, confirmaciones, reconexiones) solo aparecen con un Kafka de verdad.',
      design: [
        'Testcontainers con Kafka, PostgreSQL y Redis, compartidos por la suite.',
        'Recorrido: producir un partido y esperar el resultado con Awaitility.',
        'Rebalanceo forzado: arrancar una segunda copia a mitad.',
        'Contratos: cada consumidor valida los ejemplos del módulo contracts.',
      ],
      gotchas: [
        'Comparte el contenedor, pero usa un topic y un grupo distintos en cada test.',
        'Un sleep fijo hace la suite lenta y además inestable. Espera a una condición, con límite.',
      ],
      check: [
        'La suite pasa 20 veces seguidas.',
        'Tarda menos de 2 minutos.',
        'Un cambio incompatible del mensaje rompe el test del consumidor afectado.',
      ],
    },
    {
      id: 'caos',
      title: 'Provocar caídas durante una jornada simulada',
      why: 'La resiliencia que no se prueba es una suposición. Con un script que mata piezas al azar tienes, además, la mejor demostración del proyecto.',
      design: [
        'Quince partidos a la vez con modo caos. Cada pocos segundos, matar o pausar un contenedor al azar, con semilla.',
        'Al acabar, comparar los quince marcadores y todas las estadísticas con los oficiales.',
        'Registrar cuánto tardó en recuperarse cada pieza.',
        'Escenarios: Kafka parado, base lenta, red cortada y scoring duplicado.',
      ],
      gotchas: [
        'Pausar un contenedor es peor que matarlo: sigue conectado y no contesta. Prueba las dos cosas.',
        'Con un solo nodo de Kafka, si pierdes su disco pierdes los datos. No lo vendas como alta disponibilidad.',
      ],
      check: [
        'Diez jornadas seguidas sin una sola diferencia.',
        'Tabla con el tiempo de recuperación por tipo de fallo.',
        'Una orden lanza la demostración.',
      ],
    },
    {
      id: 'carga',
      title: 'Medir la latencia de la jugada a la pantalla',
      why: 'En directo solo importa una cifra: cuánto tarda la canasta en llegar. Medirla de extremo a extremo enseña dónde se va el tiempo.',
      design: [
        'Cada mensaje lleva el instante de emisión. El cliente de prueba calcula la diferencia.',
        'Escalones: 10, 100 y 1000 partidos, y 100, 1000 y 5000 clientes.',
        'Percentiles p50, p95 y p99, con un histograma.',
        'JFR en el servicio que limite.',
      ],
      gotchas: [
        'Si el generador espera la respuesta antes de enviar lo siguiente, escondes las peores latencias. Emite a ritmo fijo.',
        'linger.ms agrupa mensajes: sube el rendimiento y la latencia. Prueba varios valores.',
        'Emisor y cliente en el mismo equipo comparten reloj. En máquinas distintas, la cifra deja de valer.',
      ],
      check: [
        'p99 por debajo de 500 ms con 100 partidos y 1000 clientes en local.',
        'La gráfica indica el punto donde deja de escalar y la causa.',
        'La prueba se repite con una orden.',
      ],
    },
  ],
  delivery: [
    {
      id: 'observabilidad',
      title: 'Construir el panel de la jornada',
      why: 'Con tres servicios y un broker, mirar logs no basta. Un panel que se entiende de un vistazo es útil para ti y muy vistoso en la demo.',
      design: [
        'Métricas: retraso de los consumidores, latencia extremo a extremo, correcciones, descartes y clientes conectados.',
        'Trazas que cruzan Kafka: el contexto viaja en las cabeceras del mensaje.',
        'Comparación continua entre el marcador calculado y el que trae el mensaje.',
        'Tres alertas: retraso creciente, descartes y marcadores distintos.',
      ],
      gotchas: [
        'El retraso en número de mensajes engaña. Enséñalo en segundos.',
        'Una traza por evento es demasiado: muestrea, y conserva siempre las que fallan.',
      ],
      check: [
        'Durante la prueba de caos, el panel muestra cada caída y cada recuperación.',
        'Desde una canasta se llega a su traza completa.',
        'Cada alerta tiene escrita su primera acción.',
      ],
    },
    {
      id: 'ci-imagenes',
      title: 'Publicar las tres imágenes y la demo',
      why: 'Cinco contenedores asustan. Una orden que lo levante todo y abra un partido en el navegador cambia la impresión por completo.',
      design: [
        'El CI construye solo los módulos afectados y siempre contracts.',
        'Imágenes etiquetadas con el commit, sin privilegios y con comprobación de salud.',
        'make demo: levanta todo, reproduce tres partidos a x60 y abre una página mínima.',
        'La página es un HTML con EventSource, sin herramientas de frontend.',
      ],
      gotchas: [
        'Si el CI decide por rutas, un cambio en el pom padre debe reconstruirlo todo.',
        'Los tres servicios, Kafka y las bases caben en 4 GB solo si limitas la memoria de cada JVM.',
      ],
      check: [
        'La demo funciona en un portátil de 8 GB.',
        'Cambiar solo live-api no reconstruye los otros dos.',
        'Las imágenes del README existen y arrancan.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con la demostración de caídas',
      why: 'Todo el mundo dice que su sistema aguanta fallos. Tú puedes enseñar un vídeo de 30 segundos matando servicios mientras el marcador sigue bien.',
      design: [
        'Arriba: animación corta de la página con una corrección y una caída.',
        'Diagrama de los servicios, topics y bases.',
        'Tabla de garantías: qué se asegura, cómo y qué test lo demuestra.',
        'Guía de operación: reprocesar, revisar descartes y añadir una estadística.',
        'Por qué no hacía falta un sistema distribuido para quince partidos, y cuándo sí.',
      ],
      gotchas: [
        'Di claramente que reproduce partidos ya jugados. «Datos en directo de la NBA» sería falso.',
        'Cita a SportsDataverse (CC BY 4.0) y no uses logotipos de equipos.',
      ],
      check: [
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Alguien ajeno lanza la demo y mata un servicio siguiendo solo el README.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
