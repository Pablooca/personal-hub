import type { RoadmapProject } from './types.ts'

/** Measured on an Apple M4 with 17 million synthetic rows; DuckDB, with one real season repeated 25 times. */
export const PBPDB_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio con biblioteca, CLI y pruebas',
      why: 'Es una pequeña base de datos analítica en memoria. Separar desde el principio el motor de la herramienta que lo usa te permite probarlo sin pasar por texto y medirlo sin ruido.',
      design: [
        'Crear desde template-python-hpc, rename.py pbpdb y la sección «Solo C».',
        'Biblioteca pbpdb_core y dos programas: pbpdb (consultas) y pbp-bench (medidas).',
        'Tres presets: dev (ASan y UBSan), tsan y release con símbolos.',
        'Hilos con pthread: la gestión del pool es parte de lo que quieres enseñar. OpenMP queda para comparar.',
      ],
      gotchas: [
        'ASan y TSan necesitan compilaciones separadas.',
        'macOS no tiene threads.h, ni OpenMP, ni perf. Las medidas finales, en Linux.',
      ],
      check: [
        'Los tres presets en verde con un test trivial.',
        'Compila sin avisos en GCC y Clang.',
        'pbp-bench imprime equipo, compilador y opciones junto a cada cifra.',
      ],
    },
    {
      id: 'datos',
      title: 'Preparar 25 temporadas de play-by-play en binario',
      why: 'Leer parquet desde C es otro proyecto. Un pequeño formato propio, escrito desde Python, deja el motor libre de dependencias y te obliga a pensar en tipos, tamaños y versiones.',
      design: [
        'Un script convierte el play-by-play de SportsDataverse en un archivo por columnas.',
        'Cabecera: firma, versión, número de filas, y por columna su nombre, tipo, posición y suma de comprobación.',
        'Tipos mínimos: partido y jugador como entero de 32 bits, segundos de 16, y periodo, tipo y puntos de 8.',
        'Textos (jugador, equipo, tipo de acción) en un diccionario con su código.',
        'Filas ordenadas por temporada, partido y orden del evento.',
      ],
      gotchas: [
        'Una temporada completa son unas 690 000 filas. Veinticinco, unos 17 millones: mucho para pandas en un portátil, poco para C.',
        'El play-by-play trae 36 752 filas con el tipo de acción vacío en 2024-25. Son parte de otra jugada: decide si las quitas.',
        'Escribe el orden de bytes y la alineación de cada columna. Si no, mmap dará datos raros en otra máquina.',
        'Algún identificador de jugador es en realidad un equipo. Márcalo al convertir.',
      ],
      check: [
        'La suma de puntos por partido coincide con el marcador en toda la temporada.',
        'El archivo ocupa menos de 20 bytes por fila.',
        'Cambiar un byte hace fallar la comprobación al abrir.',
      ],
    },
    {
      id: 'adr-columnas',
      title: 'Escribir el ADR: columnas en lugar de filas',
      why: 'Es la decisión que define el motor. Mídela antes de comprometerte: un experimento de cien líneas vale más que cualquier artículo.',
      design: [
        'Comparar un array de estructuras con una estructura de arrays en la misma consulta.',
        'Mi medida con 17 millones de filas y un hilo: 34 ms por filas (28 bytes cada una) y 9 ms por columnas.',
        'Explicar el porqué con líneas de caché y bytes leídos, no solo con el tiempo.',
        'Coste asumido: reconstruir una fila completa toca todas las columnas.',
      ],
      gotchas: [
        'NumPy hace esa misma consulta en 9 ms. Con una sola condición no le ganas: tu ventaja estará en índices, agrupaciones e hilos. Escríbelo.',
        'El compilador puede eliminar un bucle cuyo resultado no usas.',
      ],
      check: [
        'El experimento está en el repositorio y se repite con una orden.',
        'El ADR dice en qué consulta ganarían las filas.',
      ],
    },
  ],
  core: [
    {
      id: 'almacen',
      title: 'Implementar el almacén por columnas con mmap',
      why: 'Con mmap, abrir 300 MB es instantáneo y el sistema decide qué trae a memoria. A cambio, el archivo es una entrada ajena en la que no puedes confiar.',
      design: [
        'Tabla como tipo opaco: abrir, cerrar, número de filas y acceso a una columna por nombre con su tipo.',
        'Validar todo al abrir: firma, versión, posiciones dentro del archivo, alineación y que los códigos del diccionario existan.',
        'Solo lectura. Varios hilos pueden leer sin bloqueos.',
        'Una función en línea por tipo, sin conversiones ocultas.',
      ],
      gotchas: [
        'Posición más tamaño puede desbordar y pasar la comprobación. Usa ckd_add.',
        'Si alguien recorta el archivo con el programa abierto, leer da SIGBUS. Documéntalo.',
        'La primera consulta paga la lectura del disco. No la mezcles con las demás al medir.',
      ],
      check: [
        'Abrir tarda menos de 5 ms sin comprobar las sumas.',
        'Un fuzzer sobre la cabecera, 30 minutos sin fallos.',
        'Cerrar no deja memoria ni descriptores abiertos.',
      ],
    },
    {
      id: 'recorrido',
      title: 'Implementar el recorrido vectorizado con selección',
      why: 'Procesar fila a fila desperdicia el procesador. Trabajar en bloques de unos miles de valores, operador a operador, es como funcionan DuckDB y compañía, y se entiende mucho mejor tras escribirlo.',
      design: [
        'Bloques de 4096 filas. Cada filtro produce una máscara o una lista de posiciones.',
        'Una función por tipo y operador, elegida una vez por consulta con una tabla de punteros.',
        'Bucles sin saltos, para que el compilador los vectorice. Compruébalo con sus informes.',
        'Los filtros más selectivos, primero.',
      ],
      gotchas: [
        'Con saltos, la velocidad depende de los datos: lo más lento es que se cumpla la mitad de las veces. Mide con varias proporciones.',
        'Sumar en un entero de 8 bits desborda a las pocas filas. Acumula por bloque en 32 y en total en 64.',
        'En C no puedes suponer que dos punteros no se pisan. Sin restrict, quizá no vectorice.',
      ],
      check: [
        'Mismos resultados que una versión ingenua en 1000 consultas al azar.',
        'La consulta del ADR en torno a 10 ms por hilo en un equipo similar.',
        'El informe del compilador confirma qué bucles están vectorizados.',
      ],
    },
    {
      id: 'indices',
      title: 'Implementar los índices por jugador y por partido',
      why: 'Recorrer 17 millones de filas para ver a un jugador que aparece en 20 000 es absurdo. Un índice bien elegido da más que cualquier instrucción vectorial.',
      design: [
        'Como los datos están ordenados por partido, su índice es solo inicio y fin.',
        'Por jugador: listas de posiciones seguidas en un único array, con otro de desplazamientos.',
        'Resumen por bloque con mínimo y máximo de cada columna, para saltar bloques enteros.',
        'El planificador elige índice o recorrido según cuántas filas espera.',
        'Construcción en dos pasadas: contar y colocar.',
      ],
      gotchas: [
        'Un índice pierde frente al recorrido cuando selecciona muchas filas. Encuentra el punto de cruce y úsalo.',
        'Los identificadores de la NBA pasan de 1,6 millones y son pocos miles. Pásalos a códigos seguidos o el array de desplazamientos será enorme.',
        'El resumen por bloque solo ayuda si la columna tiene relación con el orden del archivo.',
      ],
      check: [
        'Todas las acciones de un jugador en menos de 1 ms.',
        'Con y sin índice, resultados idénticos en 1000 consultas.',
        'Una orden explain dice qué camino ha elegido y cuántos bloques ha saltado.',
      ],
    },
    {
      id: 'agrupacion',
      title: 'Implementar la agrupación en dos estrategias',
      why: 'Casi toda pregunta de analítica acaba en un «por jugador» o «por equipo». Según cuántos grupos haya, conviene un array directo o una tabla hash.',
      design: [
        'Pocos grupos y códigos seguidos: un array de acumuladores indexado por el código.',
        'Muchos o varias columnas: tabla hash con direccionamiento abierto.',
        'Acumuladores: recuento, suma, media, mínimo y máximo.',
        'Los N primeros con un montículo, sin ordenar todo.',
        'Cada hilo tiene los suyos y se unen al final.',
      ],
      gotchas: [
        'Acumuladores de varios hilos en la misma línea de caché se frenan. Sepáralos.',
        'La media no se puede unir promediando medias. Guarda suma y recuento.',
        'Los empates del top N necesitan un criterio fijo, o el resultado cambiará con el número de hilos.',
      ],
      check: [
        'Coincide con DuckDB en 200 consultas al azar.',
        'El mismo resultado exacto con 1, 2 y 8 hilos.',
        'Las dos estrategias coinciden donde ambas se pueden aplicar.',
      ],
    },
    {
      id: 'pool',
      title: 'Implementar el pool de hilos y el reparto por bloques',
      why: 'Crear hilos en cada consulta cuesta más que una consulta rápida. Un pool que reparte trozos pequeños aprovecha los núcleos aunque unos trozos cuesten más que otros.',
      design: [
        'Hilos creados al arrancar, dormidos en una condición.',
        'Reparto dinámico: un contador atómico entrega trozos de unos 64 bloques.',
        'Una consulta a la vez usa el pool. Las demás esperan en una cola acotada.',
        'Cancelación cooperativa entre trozos, y parada ordenada al cerrar.',
      ],
      gotchas: [
        'Las condiciones se despiertan sin motivo. Comprueba siempre en un bucle.',
        'Para consultas de menos de un milisegundo, avisar a los hilos cuesta más que hacerlo. Pon un umbral.',
        'Los núcleos de eficiencia de un portátil son más lentos. Con reparto fijo, todos esperan al último.',
      ],
      check: [
        'TSan sin avisos con consultas concurrentes y cierre a mitad.',
        'De 1 a 4 hilos, al menos 3 veces más rápido en la consulta pesada. Explica lo que falta.',
        'Sin consultas, 0 % de CPU.',
      ],
    },
    {
      id: 'consultas',
      title: 'Implementar las consultas y la CLI',
      why: 'Un motor sin forma de preguntarle no se puede enseñar. No hace falta SQL: un lenguaje mínimo y bien definido basta, y se termina.',
      design: [
        'Sintaxis: pbpdb query --where "period>=4 and secs<=300 and type=\'Made Shot\'" --group player --agg sum:points --top 10.',
        'Analizador de expresiones pequeño, por descenso recursivo: comparaciones, and, or y paréntesis.',
        'La consulta se comprueba entera contra el esquema antes de ejecutar.',
        'Una consulta es una estructura, y la CLI es solo una forma de construirla.',
        'Salida en tabla, CSV y JSON, con tiempo y filas leídas en stderr.',
      ],
      gotchas: [
        'Paréntesis anidados sin límite agotan la pila. Pon un máximo.',
        'Un texto que no está en el diccionario no es un error: es cero filas.',
        'El error debe señalar la posición exacta de la expresión.',
      ],
      check: [
        'Los máximos anotadores en los últimos cinco minutos, con una sola orden.',
        'Un fuzzer sobre el analizador, 30 minutos sin fallos.',
        'Cada error de sintaxis tiene su test con la posición.',
      ],
    },
  ],
  testing: [
    {
      id: 'diferencial',
      title: 'Comparar con DuckDB miles de consultas al azar',
      why: 'DuckDB es correcto y acepta los mismos datos. Generar consultas y exigir el mismo resultado encuentra errores que no se te ocurriría buscar.',
      design: [
        'Un generador con semilla crea consultas válidas: filtros, agrupaciones y orden.',
        'Se ejecutan en los dos motores y se comparan las tablas.',
        'Ante una diferencia, se reduce la consulta hasta la mínima que falla.',
        'Se varía también el número de hilos y si se usan índices.',
      ],
      gotchas: [
        'Aclara los nulos antes de empezar: en SQL, comparar con nulo no es verdadero ni falso.',
        'Las sumas con decimales dependen del orden. Usa enteros donde puedas, y tolerancia donde no.',
      ],
      check: [
        '10 000 consultas sin diferencias, con cinco semillas.',
        'Cambiar un menor por menor o igual se detecta en segundos.',
        'En el CI, 500 consultas por pull request.',
      ],
    },
    {
      id: 'memoria',
      title: 'Pasar valgrind, sanitizers y fallos de reserva',
      why: 'Memoria compartida entre hilos, archivos proyectados y punteros a función: todo lo que puede salir mal en C está aquí. Estas pruebas son tu argumento de que no ocurre.',
      design: [
        'ASan y UBSan en toda la batería, y TSan en la parte con hilos.',
        'valgrind con un archivo pequeño.',
        'Reservas que fallan en el punto n, recorriendo todos.',
        'Archivos dañados: cortados, con posiciones falsas y de otra versión.',
      ],
      gotchas: [
        'ASan no detecta salirse de una columna dentro del mismo mmap. Añade comprobaciones propias en dev.',
        'valgrind no conoce las instrucciones vectoriales más nuevas. Compila sin native para esa prueba.',
      ],
      check: [
        'Cero errores y cero fugas en todo.',
        'Ningún archivo dañado provoca una caída.',
        'Quitar un bloqueo del pool hace saltar TSan.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Medir frente a DuckDB y pandas, y explicar la diferencia',
      why: 'DuckDB es el listón. Acercarte, o ganarle en un caso concreto, y saber por qué, es exactamente la conversación que quieres tener en una entrevista.',
      design: [
        'Cinco consultas: recorrido, muy selectiva, agrupación pequeña, agrupación grande y top N.',
        'Con 1, 2, 4 y 8 hilos, y también para DuckDB.',
        'Contadores de perf: instrucciones por ciclo, fallos de caché y saltos mal predichos.',
        'Memoria ocupada por los datos y por los índices.',
      ],
      gotchas: [
        'Mi referencia para DuckDB en memoria, con filtro y agrupación: 77 ms con un hilo y 17 con diez. Leyendo parquet, 50.',
        'Tu motor hace una parte mínima de lo que hace DuckDB. Dilo antes de enseñar la gráfica.',
        'El ancho de banda de memoria tiene un techo: a partir de ahí, más hilos no ayudan.',
      ],
      check: [
        'Gráfica por consulta e hilos, generada con un script.',
        'Cada diferencia de más de 2 veces tiene su explicación, con contadores.',
        'p95 por debajo de 20 ms en las cinco con 8 hilos, o el motivo.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ci',
      title: 'Configurar el CI y avisar de regresiones',
      why: 'El rendimiento se pierde a pellizcos. Un aviso en cada pull request evita descubrirlo seis meses después.',
      design: [
        'GCC y Clang, los tres presets, clang-tidy y un minuto por cada fuzzer.',
        'Datos sintéticos generados en el propio CI.',
        'Comparar la rama y main alternadas en la misma máquina. Avisa a partir de un 10 %.',
      ],
      gotchas: [
        'Los ejecutores compartidos tienen un ruido del 10 al 20 %. Cuenta instrucciones además de tiempo.',
        'Comparar con una cifra guardada de otro día mide la máquina, no tu código.',
      ],
      check: [
        'Comparar main consigo misma no avisa en 10 ejecuciones.',
        'Quitar la vectorización sí avisa.',
      ],
    },
    {
      id: 'imagen',
      title: 'Publicar la imagen con una temporada de ejemplo',
      why: 'Quien lo pruebe quiere preguntar algo en un minuto, no descargar 25 temporadas. Incluye una y el resto, con un script.',
      design: [
        'Imagen mínima con el binario y una temporada reducida, con su atribución (CC BY 4.0).',
        'Orden demo con cinco preguntas de baloncesto y sus tiempos.',
        'Script para descargar y convertir el resto.',
        'Versión del formato comprobada al abrir.',
      ],
      gotchas: [
        'Compilar con -march=native da un binario que se cae en otro procesador. Elige una base común y selecciona al arrancar.',
        'En un volumen compartido con macOS, mmap va mucho más lento.',
      ],
      check: [
        'docker run --rm pbpdb demo funciona en amd64 y arm64.',
        'La imagen pesa menos de 30 MB.',
        'Un archivo de otra versión da un error claro.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README como una visita guiada al motor',
      why: 'Este proyecto demuestra que sabes qué hay debajo de las herramientas de datos. Cuéntalo para alguien que usa DuckDB y nunca ha mirado dentro.',
      design: [
        'Una pregunta de baloncesto, la orden y el tiempo.',
        'Cuatro ideas con su dibujo: columnas, bloques, índices e hilos. Cada una con cuánto aportó.',
        'Formato del archivo documentado byte a byte.',
        'Qué falta para ser una base de datos de verdad.',
      ],
      gotchas: [
        'No ocultes dónde gana DuckDB.',
        'Di siempre número de filas, hilos y equipo junto a cada cifra.',
      ],
      check: [
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Las cuatro ideas tienen una cifra propia.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
