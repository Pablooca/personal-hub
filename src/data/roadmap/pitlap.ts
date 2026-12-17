import type { RoadmapProject } from './types.ts'

/** Checked against OpenF1 sessions 9472 (Bahrain 2024) and 9480 (Jeddah 2024). */
export const PITLAP_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y dejar la plantilla sin Spring',
      why: 'Una herramienta de línea de comandos no necesita un servidor. Quitar lo que sobra de la plantilla obliga a entender qué hace cada pieza del pom.xml, y deja un proyecto que arranca en décimas de segundo.',
      design: [
        'Crear desde template-java-microservice, scripts/rename.sh con tu paquete y después quitar Spring, Flyway, Testcontainers, Compose y el Dockerfile.',
        'Se quedan Maven con su wrapper, Spotless, JaCoCo, ArchUnit, JUnit 5 y AssertJ.',
        'Dependencias nuevas: Jackson para JSON y picocli para los argumentos. Nada más.',
        'Paquetes: domain, application, adapter.in.cli y adapter.out.openf1.',
      ],
      gotchas: [
        'La plantilla hereda de spring-boot-starter-parent, que fija versiones de plugins y dependencias. Al quitarlo, decláralas tú.',
        'Hace falta un JDK 25, y en muchos equipos hay otro por defecto. Comprueba java -version y JAVA_HOME antes de perder una tarde.',
      ],
      check: [
        './mvnw verify en verde con un test trivial, en menos de 20 segundos.',
        './mvnw dependency:tree no muestra nada de Spring.',
        'El jar imprime su ayuda.',
      ],
    },
    {
      id: 'formato',
      title: 'Documentar los datos de OpenF1 y guardar una sesión',
      why: 'La telemetría parece limpia hasta que la miras. Dedicar un rato a leer una carrera real a mano evita escribir un parser para datos que no existen.',
      design: [
        'Descargar una carrera: vueltas, stints, paradas, pilotos y mensajes de dirección de carrera. Cinco archivos JSON.',
        'docs/datos.md con cada campo que uses, su unidad y cuándo falta.',
        'Dos carreras de muestra: una tranquila (Baréin 2024) y una con coche de seguridad (Yeda 2024).',
        'Además, una muestra pequeña inventada con todos los casos raros, para los tests.',
      ],
      gotchas: [
        'El plan gratuito permite 3 peticiones por segundo y 30 por minuto. Descarga una vez y trabaja desde disco.',
        'Es para uso no comercial y no es un producto oficial de la Fórmula 1. Cítalo así y no subas carreras completas al repositorio.',
        'Las vueltas no llegan ordenadas por piloto y vuelta.',
      ],
      check: [
        'El documento responde qué campos pueden ser nulos, con un ejemplo real de cada uno.',
        'Un script descarga otra carrera cambiando solo el identificador de sesión.',
        'La muestra inventada ocupa menos de 100 líneas.',
      ],
    },
    {
      id: 'dominio',
      title: 'Modelar vuelta, stint y carrera con records',
      why: 'Un modelo que no puede contener datos imposibles ahorra comprobaciones en el resto del programa. Los records y las interfaces selladas de Java moderno lo hacen corto.',
      design: [
        'LapTime guarda milisegundos en un long. Lap, Stint, Driver y Race son records que validan al construirse.',
        'Tipo de vuelta como interfaz sellada: normal, de salida de boxes, de entrada, con coche de seguridad y sin tiempo.',
        'Compound como enum con sus cinco valores y uno para desconocido.',
        'Las listas se copian al entrar: un record con una lista modificable no es inmutable.',
        'Nada de Jackson en el dominio. El adaptador traduce.',
      ],
      gotchas: [
        'Un tiempo en double acumula error: 94,923 no es exacto. Convierte a milisegundos con BigDecimal en la entrada.',
        'Una vuelta sin tiempo no es una vuelta de 0 segundos. Usa su propio tipo, no un cero ni un -1.',
        'En un switch sobre la interfaz sellada no pongas default: perderías el aviso al añadir un caso.',
      ],
      check: [
        'Es imposible construir un stint que acabe antes de empezar.',
        'ArchUnit comprueba que domain no importa Jackson, picocli ni java.nio.',
        'Añadir un tipo de vuelta rompe la compilación donde falta tratarlo.',
      ],
    },
  ],
  core: [
    {
      id: 'parser',
      title: 'Implementar el parser en streaming con errores localizados',
      why: 'La telemetría de un solo coche en una carrera son 35 000 muestras y casi 6 MB; la de los veinte, más de 100. Leerlo todo a un árbol en memoria funciona hasta que deja de hacerlo.',
      design: [
        'API de streaming de Jackson: se recorre el array y se entrega un objeto cada vez.',
        'Resultado sellado por elemento: leído, o rechazado con posición, campo y motivo.',
        'Un puerto RaceSource con dos implementaciones: OpenF1 en JSON y el CSV de F1DB, para carreras antiguas.',
        'Campos desconocidos: se ignoran. Campos obligatorios que faltan: se rechaza la fila.',
        'Límite de rechazos configurable. Al superarlo, se para.',
      ],
      gotchas: [
        'Un Stream de Java que lee un archivo debe cerrarse. Con try-with-resources, y en quien lo abre.',
        'Jackson convierte un nulo en 0 si el campo es un primitivo, sin avisar. Es el peor fallo posible aquí.',
        'Las fechas llevan zona (+00:00). Usa Instant, no LocalDateTime.',
        'F1DB guarda resultados, no telemetría. No prometas lo mismo para las dos fuentes.',
      ],
      check: [
        'Las dos carreras de muestra: 1129 vueltas en Baréin y 902 en Yeda, dos de ellas sin tiempo.',
        'Leer 100 MB funciona con -Xmx64m.',
        'Un JSON cortado informa de la posición y conserva lo leído.',
      ],
    },
    {
      id: 'union',
      title: 'Cruzar vueltas con stints, paradas y banderas',
      why: 'Una vuelta suelta no dice nada. Con su neumático, su edad y lo que pasaba en pista, ya se puede analizar. Es un cruce de datos clásico, hecho con las colecciones adecuadas.',
      design: [
        'Índice por piloto con un TreeMap de la vuelta inicial al stint. El stint de una vuelta se busca con floorEntry.',
        'Edad del neumático: la que tenía al montarse más las vueltas dadas.',
        'Clasificar cada vuelta según paradas y mensajes de carrera.',
        'Todo el cruce es una función pura: entran listas y sale una Race.',
      ],
      gotchas: [
        'El neumático puede empezar usado: Verstappen salió en Baréin con blandos de 3 vueltas.',
        'El coche de seguridad afecta a todos, pero cada piloto va por una vuelta distinta. Cruza por instante y no por número de vuelta.',
        'El mensaje de retirada llega una vuelta antes de que se vaya. Esa vuelta también es lenta.',
        'Un piloto puede no tener ninguna vuelta: abandonó en la primera.',
      ],
      check: [
        'Cada vuelta pertenece a un stint, sin huecos ni solapes.',
        'En Yeda se marcan como lentas las vueltas del coche de seguridad, entre la 7 y la 9.',
        'Coste lineal: el doble de vueltas tarda el doble.',
      ],
    },
    {
      id: 'degradacion',
      title: 'Calcular ritmo y degradación por stint',
      why: 'Es la pregunta del muro: cuánto pierdo por vuelta con este neumático. La recta es sencilla; lo que cuenta es qué vueltas entran y qué supuestos haces.',
      design: [
        'Interfaz DegradationModel (Strategy): recta simple, recta con corrección de combustible y Theil-Sen, que aguanta valores raros.',
        'Solo vueltas normales, sin la primera del stint.',
        'Resultado: pendiente en milisegundos por vuelta, ritmo base, número de vueltas y calidad del ajuste.',
        'Corrección de combustible como parámetro con nombre y valor por defecto, visible en el informe.',
        'Menos de 5 vueltas: sin resultado, con su motivo.',
      ],
      gotchas: [
        'Sin corregir combustible, el último stint de Verstappen en Baréin parece no degradar (0,00 s por vuelta). Con 0,045 s de corrección salen 0,04.',
        'El tráfico se parece a la degradación. Con estos datos no puedes separarlos del todo: dilo.',
        'Theil-Sen calcula todas las parejas. Con 20 vueltas es nada; no lo uses con la telemetría.',
      ],
      check: [
        'Con datos inventados de pendiente conocida, se recupera exactamente.',
        'Una vuelta 10 s más lenta apenas mueve Theil-Sen y sí la recta simple.',
        'Los tres stints de Verstappen en Baréin dan 0,02, 0,07 y 0,00 sin corrección.',
      ],
    },
    {
      id: 'estrategia',
      title: 'Comparar estrategias y detectar undercuts',
      why: 'Convierte números en algo que se discute en una retransmisión: quién ganó la posición parando antes. Es lo que hará que alguien recuerde tu proyecto.',
      design: [
        'Por piloto: paradas, compuestos, vueltas por stint y tiempo perdido en boxes.',
        'Undercut: A va detrás de B, para antes y queda delante cuando B ha parado. Con un máximo de vueltas entre ambas paradas.',
        'Diferencia entre dos pilotos vuelta a vuelta, a partir de sus tiempos acumulados.',
        'Cada detección incluye las vueltas en que se basa, para poder comprobarla.',
      ],
      gotchas: [
        'Sumar vueltas no da el tiempo oficial exacto: en Baréin hay medio segundo de diferencia para el ganador. Para el orden de meta, usa los resultados.',
        'Parar con el coche de seguridad no es un undercut. Márcalo aparte.',
        'lane_duration es el tiempo en el carril, no el de la parada. Esta puede venir nula.',
      ],
      check: [
        'Un escenario inventado con un undercut y otro que casi lo es: solo se detecta el primero.',
        'La diferencia acumulada coincide con el resultado oficial con un segundo de margen.',
        'Un undercut detectado en una carrera real se confirma viendo la crónica.',
      ],
    },
    {
      id: 'cli',
      title: 'Implementar la CLI con órdenes selladas e informes',
      why: 'Es la capa que une todo. Si el dominio está bien hecho, aquí solo queda traducir argumentos y elegir formato.',
      design: [
        'Órdenes: fetch, summary, stints, compare y undercuts.',
        'Formatos como Strategy: tabla, CSV y JSON.',
        'Los errores esperables son tipos del dominio. Un único sitio los convierte en mensaje y código de salida.',
        'fetch usa el HttpClient del JDK con tiempos máximos, límite de peticiones y caché en disco.',
      ],
      gotchas: [
        'Formatea siempre con Locale.ROOT. En un equipo en español, el CSV saldría con comas decimales.',
        'System.exit repartido por el código impide probarlo. Solo en main.',
        'La salida estándar de Java no siempre usa UTF-8. Fíjala para que Pérez no se rompa.',
      ],
      check: [
        'pitlap stints --session 9472 --driver 1 muestra tres stints.',
        'pitlap compare … --format json | jq . es válido.',
        'Sin red y con la caché llena, todo salvo fetch funciona.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-dominio',
      title: 'Completar los tests del dominio con JUnit 5',
      why: 'El dominio no toca disco ni red, así que se puede probar entero y en milisegundos. Es donde tiene sentido exigir casi un 100 %.',
      design: [
        'Tests parametrizados para tiempos, clasificación de vueltas y degradación.',
        'Constructores de prueba que crean una carrera en dos líneas.',
        'Agrupar con @Nested por situación y poner nombres que se lean como una frase.',
        'PIT para comprobar que los tests detectan cambios en el código.',
      ],
      gotchas: [
        'Comparar double con isEqualTo fallará algún día. Usa isCloseTo con una tolerancia pensada.',
        'Si el constructor de prueba rellena valores por defecto, deja visible en cada test el que importa.',
      ],
      check: [
        'Cobertura del 95 % en domain y del 80 % de mutantes detectados.',
        'Los tests de dominio tardan menos de un segundo.',
        'Cambiar un menor por un menor o igual en la clasificación rompe algún test.',
      ],
    },
    {
      id: 'tests-entrada',
      title: 'Probar el parser y la descarga con fallos',
      why: 'El camino feliz ya funciona. Aquí compruebas lo que pasa cuando la API tarda, corta o cambia un nombre.',
      design: [
        'Archivos rotos: JSON cortado, campo renombrado, nulos donde no toca y números como texto.',
        'Servidor HTTP del propio JDK (com.sun.net.httpserver) para simular 429, 500, lentitud y cortes.',
        'Pruebas de la orden completa con @TempDir, mirando salida y código.',
        'Ejecutar también con otro idioma y otra zona horaria.',
      ],
      gotchas: [
        'Con 429 hay que respetar Retry-After, si viene. Reintentar enseguida empeora las cosas.',
        'Un test con Thread.sleep es lento e inestable. Inyecta el reloj y la espera.',
      ],
      check: [
        'Ninguna entrada rota provoca una traza en pantalla.',
        'La suite pasa con JAVA_TOOL_OPTIONS en turco y con zona horaria de Auckland.',
        'Cortar una descarga no deja un archivo dañado en la caché.',
      ],
    },
    {
      id: 'memoria',
      title: 'Medir memoria y tiempo con una carrera completa',
      why: 'Has dicho que procesa en streaming. Demuéstralo con JFR y, de paso, aprende a leer dónde se va la memoria de un programa Java.',
      design: [
        'Telemetría de los veinte coches de una carrera, descargada respetando el límite.',
        'Grabación de JFR: asignaciones, pausas del recolector y métodos más costosos.',
        'Comparar leer a un árbol, a una lista de objetos y en streaming.',
        'Una mejora, la que señale el perfil.',
      ],
      gotchas: [
        'Incluye el arranque de la JVM en la medida: en una CLI es buena parte del total.',
        'Una ejecución corta no llega a compilar el código caliente. Para comparar algoritmos, usa JMH.',
      ],
      check: [
        'Tabla en el README con memoria máxima y tiempo de las tres formas.',
        'El streaming funciona con -Xmx64m y el árbol no.',
        'La mejora tiene su cifra antes y después.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ejecutable',
      title: 'Empaquetar con jlink para no pedir Java',
      why: 'Nadie instala un JDK para probar una herramienta. Con jlink incluyes solo los módulos que usas y repartes una carpeta que funciona.',
      design: [
        'Imagen con jlink por sistema operativo y un script de arranque.',
        'Módulos necesarios calculados con jdeps.',
        'Archivo de clases compartidas para acelerar el arranque.',
        'Versión publicada en GitHub con los tres sistemas y sus huellas.',
      ],
      gotchas: [
        'jlink no incluye por defecto el módulo de cifrado jdk.crypto.ec en versiones antiguas ni los idiomas extra. Prueba fetch contra la API real, no solo la ayuda.',
        'Una imagen creada en macOS no funciona en Linux. Necesitas una matriz en el CI.',
      ],
      check: [
        'Funciona en un contenedor de Debian sin Java.',
        'Pesa menos de 70 MB y arranca en menos de 300 ms.',
        'Las huellas publicadas coinciden.',
      ],
    },
    {
      id: 'ci',
      title: 'Adaptar el CI con formato, arquitectura y cobertura',
      why: 'La plantilla ya trae casi todo. Aquí ajustas los umbrales a un proyecto con mucho dominio y poco pegamento, y lo pruebas donde otros fallan.',
      design: [
        './mvnw verify con Spotless, ArchUnit y JaCoCo en Linux y Windows.',
        'Cobertura mínima del 95 % en domain y del 80 % en el resto.',
        'Actualizaciones de Dependabot agrupadas una vez al mes.',
        'Construcción de los ejecutables solo con etiquetas.',
      ],
      gotchas: [
        'En Windows cambian los saltos de línea y los separadores de ruta. Fija los primeros en .gitattributes.',
        'La prueba contra la API real no va en cada pull request: gasta el límite y falla por causas ajenas.',
      ],
      check: [
        'CI en verde en menos de 3 minutos.',
        'Importar Jackson desde el dominio pone el CI en rojo.',
        'Bajar la cobertura del dominio, también.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README contando una carrera',
      why: 'La mejor documentación es un ejemplo con historia. Coge una carrera, enseña qué dijo tu herramienta y comprueba si fue así.',
      design: [
        'Caso: tres órdenes y lo que se aprende con cada una.',
        'Tabla de supuestos: combustible, vueltas excluidas y mínimo de vueltas.',
        'Diagrama de capas y enlace al ADR de los tipos sellados.',
        'Límites: tráfico, motor y datos no oficiales.',
      ],
      gotchas: [
        'No uses marcas ni logotipos de la Fórmula 1 como propios.',
        'Deja claro el alcance: aquí se analiza lo que pasó, no se simula una estrategia.',
      ],
      check: [
        'Las salidas del README se regeneran con un script.',
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
