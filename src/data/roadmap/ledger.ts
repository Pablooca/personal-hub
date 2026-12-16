import type { RoadmapProject } from './types.ts'

export const LEDGER_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y dejar la plantilla sin Spring',
      why: 'La plantilla es un microservicio y aquí va una CLI. Lo valioso no es Spring, sino lo que lo rodea: formato automático, cobertura mínima y reglas de arquitectura. Quítale el servidor y quédate con las garantías.',
      design: [
        'Crear: gh repo create ledger-cli --private --clone --template Pablooca/template-java-microservice, y dentro scripts/rename.sh con tu paquete, por ejemplo dev.tunombre.ledger.',
        'Borrar compose.yaml, .env.example, Dockerfile, las migraciones, application.yaml y todas las clases del ejemplo.',
        'pom.xml: fuera el padre de Spring Boot y sus dependencias. Quedan JUnit, AssertJ y ArchUnit, todas de test. Cero dependencias de ejecución.',
        'Al quitar el padre hay que fijar a mano la versión de cada plugin y de JUnit, la codificación UTF-8 y maven.compiler.release en 25.',
        'Paquetes: domain, application (con port), adapter.file y cli. Una clase Main que compone las piezas.',
      ],
      gotchas: [
        'Ejecuta rename.sh antes de borrar nada: modifica application.yaml y compose.yaml, y se detiene si faltan.',
        'Hace falta un JDK 25. Con uno anterior, Maven falla con «release version 25 not supported». Comprueba ./mvnw -version, que puede no ser el java de tu terminal.',
        'JaCoCo une la cobertura de tests unitarios y de integración. Sin failsafe, simplifica esa configuración o el informe saldrá vacío.',
      ],
      check: [
        './mvnw verify en verde con una clase y un test mínimos.',
        './mvnw dependency:tree no muestra nada con alcance compile.',
        'git grep -i spring no devuelve nada, y el CI pasa sin Docker.',
      ],
    },
    {
      id: 'formato',
      title: 'Especificar el formato del archivo de asientos',
      why: 'El archivo es la base de datos y, a la vez, la interfaz de usuario: se edita a mano y se versiona con git. Definirlo antes del parser evita que las reglas salgan de lo que fue más cómodo programar.',
      design: [
        'docs/formato.md, inspirado en ledger y hledger. Un asiento es una cabecera con fecha ISO y concepto, y debajo, con sangría, dos o más líneas de cuenta e importe.',
        'Ejemplo: 2026-12-16 Supermercado, y debajo gastos:comida con 42.50 EUR y activo:banco con -42.50 EUR.',
        'Cuentas en minúsculas separadas por dos puntos. Primer nivel fijo: activo, pasivo, patrimonio, ingresos y gastos.',
        'Separador entre cuenta e importe: dos o más espacios. Comentarios con punto y coma. Línea en blanco entre asientos.',
        'Importes con punto decimal y sin separador de miles. Una línea puede omitir el importe, y entonces toma lo que falte para cuadrar.',
        'Incluye una gramática breve y una lista de ejemplos inválidos con el mensaje que deben dar.',
      ],
      gotchas: [
        'Una cuenta puede llevar espacios («activo:cuenta nómina»). Por eso el separador son dos espacios y no uno.',
        'Con dos líneas sin importe no se sabe cuánto va a cada una: es un error, no un reparto a medias.',
        'Decide ya qué pasa con los comentarios al reescribir. Lo más seguro es no reescribir nunca: añadir siempre al final.',
      ],
      check: [
        'Hay tres archivos de ejemplo en src/test/resources: mínimo, realista (un mes) e inválido.',
        'Otra persona escribe un asiento correcto leyendo solo el documento.',
        'Cada regla tiene un ejemplo válido y otro inválido.',
      ],
    },
    {
      id: 'arquitectura',
      title: 'Fijar las reglas de arquitectura con ArchUnit',
      why: 'En un proyecto pequeño, la separación en capas se pierde con un import cómodo a las once de la noche. Un test que lo impide cuesta diez líneas y convierte la arquitectura en algo que se cumple, no en un dibujo.',
      design: [
        'Adapta el ArchitectureTest que trae la plantilla a los paquetes nuevos.',
        'El dominio solo depende de java.lang, java.math, java.time y java.util. Lista de lo permitido, no de lo prohibido.',
        'application no conoce java.io, java.nio ni los adaptadores. Habla con el puerto JournalStore.',
        'Solo cli puede usar System.out, System.err y System.exit.',
        'Nadie llama a LocalDate.now() sin reloj: la fecha de hoy llega con un Clock inyectado.',
      ],
      gotchas: [
        'ArchUnit falla si una regla no encuentra ninguna clase que comprobar. Es útil: avisa de un paquete mal escrito. Crea una clase en cada paquete antes de activar las reglas.',
        'Excluye los tests del análisis. Ellos sí pueden usar archivos temporales.',
        'ArchUnit lee el bytecode, así que no ve las constantes que el compilador ha incrustado. No es un fallo de la regla.',
      ],
      check: [
        'Añade un import de java.nio.file.Files en el dominio: ./mvnw test falla y nombra la clase.',
        'Un System.out.println en application también rompe el build.',
        'Las reglas tardan menos de dos segundos.',
      ],
    },
  ],
  core: [
    {
      id: 'money',
      title: 'Implementar Money con BigDecimal y moneda',
      why: 'Es el tipo del que depende todo lo demás. Si Money es correcto y no permite operaciones sin sentido, la mitad de los errores de contabilidad dejan de poder escribirse.',
      design: [
        'Un record con amount (BigDecimal) y currency (java.util.Currency). Validación y normalización en el constructor compacto.',
        'La escala se fija a los decimales de la moneda: 2 para EUR, 0 para JPY, 3 para KWD. Lo da la propia Currency.',
        'Operaciones: plus, minus, negate, isZero, signum y compareTo. Sumar monedas distintas lanza una excepción propia.',
        'Un importe con más decimales de los que admite la moneda se rechaza al leerlo. Redondear en silencio descuadraría.',
        'Donde haya que redondear (repartos), el modo se pasa como argumento explícito.',
      ],
      gotchas: [
        '1.0 y 1.00 no son iguales para equals en BigDecimal, y un record lo hereda. Por eso la escala se normaliza en el constructor.',
        'new BigDecimal(0.1) es 0,1000000000000000055…. Construye siempre desde texto, y que ArchUnit prohíba el constructor con double.',
        'Repartir 10,00 entre tres da 3,33 tres veces y sobra un céntimo. Asígnalo con una regla fija: el primero se lo queda.',
        'toString de BigDecimal puede usar notación científica. Para mostrar, toPlainString.',
      ],
      check: [
        'Money de 1.0 EUR y de 1.00 EUR son iguales y tienen el mismo hashCode.',
        '10.005 EUR y 10.5 JPY se rechazan con un mensaje claro.',
        'Test: repartir cualquier importe entre n partes suma exactamente el original.',
        'No existe ningún double ni float en src/main: lo comprueba un test de arquitectura.',
      ],
    },
    {
      id: 'entry',
      title: 'Implementar Entry para que no exista si no cuadra',
      why: 'La regla de oro de la partida doble es que todo asiento suma cero. Si la compruebas en un servicio, alguien se olvidará de llamarlo. Si la compruebas al construir el objeto, un asiento descuadrado no puede existir.',
      design: [
        'Posting: cuenta e importe. Entry: fecha, concepto y lista inmutable de al menos dos líneas.',
        'El constructor compacto copia la lista y comprueba que la suma es cero por cada moneda.',
        'Account como tipo propio, con su texto validado y métodos para la cuenta padre y el tipo (activo, gasto…).',
        'Journal: lista de asientos con sus consultas. Inmutable: añadir devuelve otro Journal.',
        'Excepción de dominio que dice por cuánto no cuadra y en qué moneda.',
      ],
      gotchas: [
        'Un record con una List no es inmutable si guardas la que te pasan. List.copyOf, y en el constructor, no en el getter.',
        'Con dos monedas, cada una debe sumar cero por su lado. Cien euros y menos cien dólares no es un asiento cuadrado.',
        'La línea sin importe se resuelve antes de crear el Entry, en el parser. El dominio solo conoce asientos completos.',
      ],
      check: [
        'Test: descuadrar en un céntimo lanza la excepción, con la diferencia en el mensaje.',
        'Modificar la lista original después de crear el Entry no lo cambia.',
        'No hay ningún camino (constructor, fábrica o copia) que produzca un asiento sin cuadrar.',
      ],
    },
    {
      id: 'parser',
      title: 'Implementar el parser con errores de línea y motivo',
      why: 'El archivo lo escribe una persona, así que habrá erratas. La diferencia entre una herramienta usable y una que desespera es si dice «línea 42: falta el importe» o «NumberFormatException».',
      design: [
        'Recibe un Reader y devuelve un resultado sellado: Parsed con el Journal, o Failed con la lista de errores.',
        'Cada error lleva número de línea, texto original y motivo. Se acumulan todos, para arreglarlos de una vez.',
        'Lectura línea a línea con dos estados: fuera de un asiento o dentro de uno. No hace falta un generador de parsers.',
        'Tras un error dentro de un asiento, se salta hasta la siguiente línea en blanco y se continúa.',
        'La línea sin importe se completa aquí, con lo que falte para cuadrar.',
      ],
      gotchas: [
        'Informa de la línea de la cabecera cuando el problema es del asiento entero (no cuadra), y de la línea exacta cuando es de una parte.',
        'LocalDate.parse acepta 2026-02-30 solo si el formateador no es estricto. El formato ISO por defecto lo rechaza; uno propio con yyyy puede no hacerlo.',
        'Un BOM al inicio o un tabulador en vez de espacios son invisibles para quien edita. Acepta el tabulador como separador y quita el BOM.',
        'Si el parser atrapa las excepciones del dominio para añadir la línea, atrapa solo las tuyas.',
      ],
      check: [
        'Un archivo con cinco errores distintos los muestra todos, con su línea correcta.',
        'Test parametrizado con cada ejemplo inválido del documento de formato y su mensaje esperado.',
        'El archivo sin salto de línea final se lee completo.',
      ],
    },
    {
      id: 'comandos',
      title: 'Implementar add, balance y report como comandos sellados',
      why: 'La CLI traduce texto a una intención. Modelar esa intención como una interfaz sellada hace que el compilador te avise cuando añadas un comando y olvides tratarlo. Es el mejor uso de los patrones de Java moderno.',
      design: [
        'Interfaz sellada Command con un record por orden: Add, Balance, Report y Help. Cada uno, con sus argumentos ya validados.',
        'Una función de String[] a Command o a un error de uso (Factory). Y un switch exhaustivo de Command a acción, sin rama default.',
        'ledger -f archivo add "Supermercado" gastos:comida 42.50 activo:banco. Última cuenta sin importe: completa ella.',
        'balance [cuenta] y report --from --to --format text|csv|json. Cada formato es una Strategy.',
        'Códigos de salida: 0 correcto, 1 archivo con errores, 2 uso incorrecto. Los errores van a stderr.',
      ],
      gotchas: [
        'Una rama default en el switch anula el aviso del compilador. Es justo lo que no quieres.',
        'CSV también tiene reglas: un concepto con comas o comillas va entre comillas, con las internas duplicadas.',
        'Un importe negativo en la línea de órdenes (-42.50) parece una opción. Admite el doble guion para separar.',
        'System.exit solo en Main. El resto devuelve un código, o no podrás probarlo.',
      ],
      check: [
        'Añade un quinto record a la interfaz sin tocar el switch: no compila.',
        'ledger sin argumentos y ledger balanse salen con 2 y sugieren la ayuda.',
        'La salida en JSON la acepta jq, y la de CSV se abre bien con un concepto que lleva comas y comillas.',
      ],
    },
    {
      id: 'saldos',
      title: 'Calcular saldos por cuenta y sus cuentas padre',
      why: 'Es la pregunta por la que existe la herramienta: cuánto llevo gastado en comida, y cuánto en total. La jerarquía sale del nombre de la cuenta, así que el cálculo tiene que sumar hacia arriba sin contar dos veces.',
      design: [
        'Una función pura: de Journal y un periodo a un mapa ordenado de cuenta a saldos por moneda.',
        'Un solo recorrido: cada línea suma en su cuenta y en todas sus cuentas padre.',
        'Cada cuenta tiene un saldo por moneda. No se convierten ni se mezclan.',
        'Distingue saldo propio y saldo con hijas. Una cuenta puede tener movimientos directos además de subcuentas.',
        'Periodo con inicio incluido y fin excluido. En el informe, activo y pasivo acumulan desde el principio; ingresos y gastos, solo el periodo.',
      ],
      gotchas: [
        'Si sumas los saldos de todas las cuentas mostradas, los padres cuentan doble. El total solo suma el primer nivel.',
        'gastos:comida no es padre de gastos:comidarapida. Compara por segmentos y no por prefijo de texto.',
        'Los ingresos salen negativos en partida doble. Es correcto, pero quien lea el informe espera lo contrario: decide el signo al mostrar, no al calcular.',
      ],
      check: [
        'Propiedad con diarios aleatorios: la suma del primer nivel es cero en cada moneda.',
        'El ejemplo realista da los saldos calculados a mano que están en el test.',
        'Un asiento del día final del periodo no entra, y uno del día inicial sí.',
      ],
    },
    {
      id: 'guardado',
      title: 'Implementar el guardado atómico del diario',
      why: 'El archivo contiene años de datos y no hay copia en un servidor. Si el proceso muere mientras escribe, el usuario no puede encontrarse medio archivo. Sustituirlo de golpe es una técnica que reutilizarás siempre.',
      design: [
        'Puerto JournalStore con load y append. Dos implementaciones: en archivo y en memoria para los tests.',
        'Escribir en un temporal de la misma carpeta, forzar a disco con FileChannel.force, y Files.move con ATOMIC_MOVE y REPLACE_EXISTING.',
        'Se copia el contenido original tal cual y se añade el asiento al final. Así no se pierden comentarios ni formato.',
        'Antes de sustituir se vuelve a leer el temporal y se comprueba que tiene un asiento más.',
        'Un archivo de bloqueo evita que dos ejecuciones simultáneas se pisen: FileLock sobre un .lock aparte.',
      ],
      gotchas: [
        'El temporal en /tmp puede estar en otro sistema de archivos, y ahí el movimiento atómico falla. Siempre en la misma carpeta.',
        'Bloquear el propio diario no sirve: al sustituirlo, el bloqueo se queda en el archivo viejo.',
        'Si el diario es un enlace simbólico (a Dropbox, por ejemplo), moverte encima rompe el enlace. Resuelve primero la ruta real.',
        'El archivo nuevo pierde los permisos del original. Cópialos.',
      ],
      check: [
        'Test: si falla la escritura a mitad, el diario original queda idéntico, byte a byte, y no quedan temporales.',
        'Los comentarios y las líneas en blanco sobreviven a un add.',
        'Diez procesos añadiendo un asiento a la vez dejan diez asientos.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-dinero',
      title: 'Completar los tests de dinero y redondeo',
      why: 'Los errores de dinero son de un céntimo y aparecen meses después. Aquí se fijan por escrito las decisiones de redondeo, para que nadie las cambie sin darse cuenta.',
      design: [
        'Tests parametrizados con @CsvSource: importe, moneda, resultado. Se leen como una tabla de especificación.',
        'Monedas de 0, 2 y 3 decimales. Importes negativos, cero y muy grandes.',
        'Redondeo: la misma entrada con HALF_UP y HALF_EVEN, para dejar clara la diferencia (2,5 da 3 y 2).',
        'Propiedades con valores aleatorios y semilla fija: a + b = b + a, a - a = 0, y el reparto suma el original.',
      ],
      gotchas: [
        'isEqualTo usa equals y distingue escalas; isEqualByComparingTo, no. Comprueba que Money normaliza usando el primero.',
        'Sin importes negativos no verás los errores de redondeo: HALF_UP y CEILING se comportan distinto bajo cero.',
      ],
      check: [
        'Money con el 100 % de ramas cubiertas.',
        'Quitar la normalización de la escala rompe al menos un test.',
        'La semilla aparece en el mensaje de fallo.',
      ],
    },
    {
      id: 'tests-ida-vuelta',
      title: 'Probar la ida y vuelta con diarios aleatorios',
      why: 'Un parser y un escritor se equivocan a la vez en los casos en que no pensaste. Generar cientos de diarios y comprobar que escribir y leer devuelve lo mismo encuentra esos casos por ti.',
      design: [
        'Generador de diarios válidos con semilla: fechas, conceptos con caracteres raros, de 2 a 6 líneas, varias monedas y cuentas con espacios.',
        'Dos propiedades: leer(escribir(d)) = d, y escribir(leer(texto)) = texto para textos ya escritos por la herramienta.',
        'Quinientos diarios por ejecución. La semilla se imprime al fallar y se puede fijar por propiedad del sistema.',
        'Otra prueba más hostil: cambiar un carácter al azar en un texto válido. El parser puede rechazarlo, pero nunca lanzar una excepción inesperada.',
      ],
      gotchas: [
        'Si el generador solo produce datos cómodos, el test no sirve. Mete tildes, emojis, punto y coma y conceptos larguísimos.',
        'Un concepto con dos espacios seguidos choca con tu separador. Es un buen hallazgo: decide y documenta.',
        'Para cuadrar el asiento aleatorio, la última línea se calcula a partir de las demás.',
      ],
      check: [
        'Quinientos diarios en menos de 2 s, con varias semillas distintas.',
        'Cada caso que haya roto algo queda como test fijo con su nombre.',
        'Romper el escape de comentarios a propósito hace fallar la propiedad.',
      ],
    },
    {
      id: 'tests-cli',
      title: 'Probar los comandos completos con @TempDir',
      why: 'Las piezas funcionan por separado; falta demostrar que juntas hacen lo que dice el README. Son pocos tests, de fuera a dentro, y cubren justo lo que vería el usuario.',
      design: [
        'Cada test prepara un archivo en @TempDir, ejecuta la aplicación con argumentos y mira salida, errores, código y contenido final.',
        'La aplicación recibe sus flujos (PrintStream) y su Clock. Main es lo único que usa los reales.',
        'Casos: diario nuevo, add y balance seguidos, archivo con errores, uso incorrecto y periodo en el informe.',
        'La salida esperada, en archivos de texto dentro de src/test/resources.',
      ],
      gotchas: [
        'System.setOut es global y rompe los tests en paralelo. Por eso se inyecta.',
        'Las fechas y los importes no pueden depender del idioma de la máquina. Formatea siempre con Locale.ROOT.',
        'Compara con saltos de línea normalizados, o los tests fallarán en Windows.',
      ],
      check: [
        'Los ejemplos del README están cubiertos por estos tests.',
        'JAVA_TOOL_OPTIONS="-Duser.language=tr -Duser.country=TR" ./mvnw verify pasa. El turco rompe muchos programas, por sus mayúsculas y la coma decimal.',
        'Ningún test deja archivos fuera de su carpeta temporal.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Medir un diario de 100 000 asientos con JFR',
      why: 'Cien mil asientos son muchas vidas de contabilidad personal, así que sobra con que vaya bien. El objetivo real es aprender a usar Java Flight Recorder en un programa que conoces entero.',
      design: [
        'Un generador aparte (reutiliza el de los tests) que escriba el archivo con semilla fija.',
        'Medir balance de fuera: mediana de cinco ejecuciones del proceso completo, que es lo que nota el usuario.',
        'Grabar con -XX:StartFlightRecording y mirar con jfr summary, jfr print y, si quieres, JDK Mission Control.',
        'Buscar dos cosas: en qué métodos se va el tiempo y qué tipos se reservan más.',
        'Probar también AppCDS o la caché AOT del JDK 25, que atacan el arranque.',
      ],
      gotchas: [
        'En un proceso tan corto, gran parte del tiempo es arrancar la JVM. Mide primero un --help para saber cuál es tu suelo.',
        'JFR muestrea cada 10 o 20 ms: si el programa dura 300 ms, verás muy pocas muestras. Repite el trabajo en un bucle para perfilar.',
        'No saques conclusiones de System.nanoTime alrededor de un método: estarás midiendo la compilación JIT.',
      ],
      check: [
        'balance sobre 100 000 asientos tarda menos de 2 s y funciona con -Xmx256m.',
        'El README tiene una tabla con arranque, lectura y cálculo por separado.',
        'Si optimizas algo, la grabación de antes y después lo justifica.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ejecutable',
      title: 'Empaquetar un ejecutable con jlink',
      why: 'Nadie instala un JDK para probar tu CLI. Con jlink entregas una carpeta con tu programa y solo los módulos de Java que usa. Es posible porque no tienes dependencias de ejecución.',
      design: [
        'module-info.java con los módulos justos (java.base, y poco más).',
        'jlink con lanzador, sin cabeceras, sin páginas de manual, sin símbolos de depuración y con compresión zip-6.',
        'Resultado: build/ledger/bin/ledger, en un .tar.gz por plataforma.',
        'Alternativa documentada: imagen de Docker de dos etapas con ese mismo runtime sobre una base mínima.',
      ],
      gotchas: [
        'jlink genera para la plataforma del JDK que usa. Para Linux y macOS hacen falta dos ejecuciones, en el CI.',
        'Los tests viven en el mismo paquete que el código: con module-info, surefire necesita la ruta de módulos bien configurada. Si se complica, usa el classpath para los tests.',
        'Sobre Alpine, un runtime hecho en Debian no arranca: usan otra biblioteca de C.',
      ],
      check: [
        'En una máquina sin Java, descomprimir y ejecutar bin/ledger --help funciona.',
        'Ocupa menos de 60 MB.',
        'jdeps confirma que no falta ni sobra ningún módulo.',
      ],
    },
    {
      id: 'ci',
      title: 'Completar el CI con el ejecutable en dos sistemas',
      why: 'El verify de la plantilla ya cubre formato, tests, arquitectura y cobertura. Falta probar lo que el usuario descarga, en los sistemas donde lo va a usar.',
      design: [
        'Trabajo verify: ./mvnw -B -ntp verify con JDK 25.',
        'Trabajo package, con matriz de Linux y macOS: construye con jlink y ejecuta un add y un balance de verdad con ese binario.',
        'Sube los .tar.gz como artefactos. En una etiqueta v*, los adjunta a la versión de GitHub.',
        'Cobertura mínima del 90 % en domain y del 80 % en el resto, en JaCoCo.',
      ],
      gotchas: [
        'La regla de JaCoCo por defecto mira el proyecto entero. Para exigir más al dominio hace falta otra regla por paquete.',
        'Solo el trabajo que publica necesita contents: write. El resto, de lectura.',
        'Si el binario se prueba con el JDK del ejecutor delante en el PATH, no compruebas que funciona sin Java.',
      ],
      check: [
        'Los tres trabajos en verde en un pull request.',
        'Bajar la cobertura del dominio por debajo del 90 % pone el CI en rojo.',
        'El artefacto descargado funciona en tu máquina.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con un tutorial de cinco minutos',
      why: 'Poca gente conoce la partida doble. Si el README la explica con tres asientos, el proyecto se entiende; si no, parece una calculadora rara.',
      design: [
        'Orden: qué es, tutorial, referencia de comandos, formato, diseño y límites.',
        'Tutorial: crear el diario, cobrar una nómina, hacer la compra y mirar el saldo. Cada paso, con su salida real.',
        'Un párrafo para la idea de fondo: el dinero no aparece, cambia de cuenta.',
        'Sección de diseño: por qué un asiento inválido no puede existir, por qué no hay double y cómo se guarda sin riesgo.',
      ],
      gotchas: [
        'Datos inventados en todos los ejemplos. Es fácil pegar por descuido un movimiento propio.',
        'Di con claridad lo que no hace: no convierte monedas, no concilia con el banco y no sirve como contabilidad legal.',
      ],
      check: [
        'Alguien sin nociones de contabilidad completa el tutorial en cinco minutos.',
        'Todas las salidas coinciden con las del programa.',
        'Los criterios de aceptación del proyecto están revisados uno a uno.',
      ],
    },
  ],
}
