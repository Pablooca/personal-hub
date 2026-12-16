import type { RoadmapProject } from './types.ts'

/** The figures come from a reference parser measured on an Apple M4. */
export const CSVSTAT_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y quedarte solo con la parte en C',
      why: 'La plantilla trae CMake, presets, sanitizers y CI para código nativo, rodeados de Python. Quita lo segundo y tendrás lo que en C casi nadie monta al principio: que compilar mal o salirse de un array sea un fallo visible desde el primer día.',
      design: [
        'Crear: gh repo create csvstat --private --clone --template Pablooca/template-python-hpc y python3 scripts/rename.py csvstat.',
        'Después, la sección «Solo C» del README de la plantilla: fuera src/, tests/, benchmarks/, pyproject.toml, uv.lock, el Dockerfile y el bloque if(SKBUILD) del CMake.',
        'Sube native/ a la raíz: include/, src/ y tests/. Un objetivo de biblioteca (csvstat) y un ejecutable con un main.c fino.',
        'Estándar C23. Opciones: -Wall -Wextra -Wpedantic -Wconversion -Wshadow, y -Werror solo en el CI.',
        'Renombra HPC_SANITIZE a CSV_SANITIZE en el CMake y los presets, y quita OpenMP y CUDA.',
      ],
      gotchas: [
        'Ejecuta rename.py antes de borrar: necesita src/hpc_template y termina eliminándose.',
        'En macOS, /usr/bin/gcc es Clang disfrazado. Además, su AddressSanitizer no detecta fugas y no trae libFuzzer ni valgrind. Ten a mano un Linux en Docker.',
        'El CI llama a make native y a un trabajo de Docker. Adáptalos, o el primer push saldrá en rojo.',
      ],
      check: [
        'cmake --preset dev && cmake --build --preset dev && ctest --preset dev en verde.',
        'Escribir a propósito un byte fuera de un malloc hace fallar el test, con la línea exacta.',
        'git grep -iE "python|cython|cuda|hpc" no devuelve nada.',
      ],
    },
    {
      id: 'interfaz',
      title: 'Diseñar la cabecera pública y los códigos de error',
      why: 'En C, la cabecera es el contrato entero: el compilador no te dirá quién libera la memoria. Escribirla antes que el código obliga a responder las preguntas incómodas cuando aún es barato cambiar de idea.',
      design: [
        'csvstat.h con prefijo csv_ en todo lo público. El resto, en cabeceras internas.',
        'Parser como tipo opaco: csv_parser_new, csv_parser_feed, csv_parser_finish y csv_parser_free. Por dentro puede cambiar sin recompilar a quien lo use.',
        'Dos callbacks: campo (puntero, longitud, columna) y fin de fila, los dos con un puntero de contexto del usuario (void *).',
        'Enum de estados: correcto, sin memoria, entrada mal formada, error de lectura e interrumpido por el callback. Más una función que da el texto.',
        'Cada función documenta en una línea quién es dueño de cada puntero y cuánto dura.',
        'La biblioteca nunca imprime, ni llama a exit, ni usa variables globales.',
      ],
      gotchas: [
        'El puntero del callback solo vale durante la llamada. Escríbelo en mayúsculas si hace falta: quien lo guarde leerá basura.',
        'El campo no acaba en cero: puede contener bytes nulos. Por eso se pasa la longitud, y printf necesita %.*s.',
        'Las funciones free aceptan NULL, como la estándar. Simplifica toda la limpieza.',
        'Longitudes en size_t. Con int, un archivo de más de 2 GB te dará números negativos.',
      ],
      check: [
        'Un main de veinte líneas que cuenta filas se puede escribir leyendo solo la cabecera.',
        'La cabecera compila sola, y también desde C++.',
        'Todas las funciones que reservan memoria nombran en su comentario a la que la libera.',
      ],
    },
    {
      id: 'muestras',
      title: 'Reunir los CSV difíciles y su resultado esperado',
      why: 'CSV parece trivial hasta que abres uno de verdad. Recoger los casos antes de programar te ahorra un parser hecho a base de parches. Además, serán las semillas del fuzzer.',
      design: [
        'tests/data/ con un archivo por caso, y al lado un .expected con los campos esperados en un formato sin ambigüedad (JSON, por ejemplo).',
        'Casos: comas, saltos y comillas dobles dentro de campos, campo vacío frente a "", CRLF, BOM, archivo vacío, solo cabecera y última línea sin salto.',
        'Casos inválidos: comilla sin cerrar, texto tras la comilla de cierre y filas con distinto número de columnas.',
        'Decide y documenta cada caso dudoso, con RFC 4180 como base. Propuesta: comilla sin cerrar es un error; una fila de longitud distinta se cuenta y se avisa.',
      ],
      gotchas: [
        'Git puede convertir los CRLF al descargar y estropear justo el caso que querías probar. Márcalos como binarios en .gitattributes.',
        'Muchos editores añaden un salto final o quitan el BOM al guardar. Genera estos archivos con printf y comprueba los bytes con xxd.',
        'El módulo csv de Python es tolerante por defecto. Para comparar, usa strict=True y recuerda abrir con newline="".',
      ],
      check: [
        'Un script de Python valida que los .expected de los casos correctos coinciden con su módulo csv.',
        'file tests/data/crlf.csv confirma los finales de línea tras clonar de nuevo.',
        'Cada decisión dudosa está en el README con su ejemplo.',
      ],
    },
  ],
  core: [
    {
      id: 'parser',
      title: 'Implementar el parser RFC 4180 como autómata',
      why: 'Es la base de todo y la única parte que toca datos ajenos. Un autómata con estados explícitos se puede razonar y probar byte a byte. Las alternativas con strtok o buscando comas fallan con el primer campo entre comillas.',
      design: [
        'Cuatro estados: inicio de campo, dentro sin comillas, dentro con comillas y comilla recién vista. Dibuja la tabla de transiciones antes de escribir.',
        'feed recibe un bloque de cualquier tamaño y recuerda el estado entre llamadas. main lee de 64 KB en 64 KB.',
        'Camino rápido: si el campo está entero en el bloque y no tiene comillas dobles, pasa un puntero al propio bloque, sin copiar.',
        'Camino lento: un buffer propio, para campos partidos entre dos bloques o con comillas que reducir.',
        'finish cierra la última fila sin salto final y detecta la comilla sin cerrar.',
        'Tope configurable de tamaño de campo (por ejemplo, 16 MB). Sin él, un archivo malicioso agota la memoria.',
      ],
      gotchas: [
        'Un campo, unas comillas dobles o un CRLF pueden quedar partidos justo entre dos bloques. Es donde fallan casi todos los parsers caseros.',
        'Un archivo que acaba en salto de línea no tiene una fila vacía al final. Uno que acaba en coma sí tiene un último campo vacío.',
        'char puede tener signo. Usa unsigned char si lo empleas como índice de una tabla.',
        'fread devuelve menos de lo pedido tanto al acabar como al fallar. Distínguelo con ferror.',
      ],
      check: [
        'Todos los casos de tests/data dan lo esperado, con ASan y UBSan.',
        'wc -l y csvstat coinciden en filas para un archivo sin saltos dentro de campos.',
        'Orientación: en un Apple M4, un autómata sencillo y sin optimizar recorre 1 GB/s. Por debajo de 300 MB/s, busca qué haces por cada byte.',
      ],
    },
    {
      id: 'vector',
      title: 'Implementar el vector dinámico con control de desbordamiento',
      why: 'Lo necesitas para las columnas y para el buffer de campos. Es una estructura de treinta líneas en la que caben tres errores clásicos de seguridad. Hacerla bien una vez te quita la duda en todo lo demás.',
      design: [
        'Una struct con puntero, longitud y capacidad, y el tamaño de elemento al crearla. Inicializada a cero ya es un vector vacío válido.',
        'Crece al doble, con un mínimo inicial. Coste amortizado constante.',
        'reserve, push, get con comprobación en Debug y free. Las que reservan devuelven un código de estado.',
        'Multiplicaciones de tamaño con ckd_mul, de stdckdint.h (C23).',
        'Si falla el crecimiento, el vector queda como estaba y sigue siendo usable.',
      ],
      gotchas: [
        'p = realloc(p, n) pierde el puntero original si falla: fuga segura. Guárdalo en otra variable.',
        'Crecer invalida los punteros a elementos. Guarda índices, no punteros.',
        'realloc con tamaño cero es comportamiento indefinido desde C23. Evita llegar ahí.',
        'push(v, &v->data[0]) lee de una memoria que el propio crecimiento puede liberar. Contémplalo o prohíbelo por escrito.',
      ],
      check: [
        'Test con un millón de inserciones y comprobación del contenido.',
        'Pedir una capacidad de SIZE_MAX / 2 devuelve error y no un buffer pequeño.',
        'El vector vacío se puede liberar, y liberar dos veces seguidas también.',
      ],
    },
    {
      id: 'hash',
      title: 'Implementar la tabla hash de valores frecuentes',
      why: '«Los cinco valores más repetidos» obliga a contar cadenas, y C no trae diccionario. Es la estructura de datos más rentable que puedes escribir una vez en la vida, y aquí tiene un límite que la hace interesante: la memoria no puede crecer sin freno.',
      design: [
        'Direccionamiento abierto con sondeo lineal, capacidad potencia de dos y carga máxima de 0,75.',
        'Cada ranura guarda hash, puntero a la clave, longitud y contador. Comparar primero el hash evita casi todos los memcmp.',
        'Claves copiadas en una arena propia: se liberan todas a la vez y quedan juntas en memoria.',
        'Función hash: FNV-1a para empezar. El hash completo se guarda, para no recalcularlo al crecer.',
        'Tope de valores distintos por columna (10 000). Al alcanzarlo se deja de admitir nuevos, se sigue contando los conocidos y el informe lo dice.',
        'No hace falta borrar elementos, y eso simplifica mucho el diseño.',
      ],
      gotchas: [
        'FNV-1a con una semilla fija permite fabricar claves que choquen todas y volver la tabla lineal. Para una CLI se acepta; en un servidor, no. Déjalo escrito.',
        'Superado el tope, las frecuencias son aproximadas para valores que aparecieron tarde. No las presentes como exactas.',
        'Las claves pueden llevar bytes nulos y ser vacías. Nada de strcmp.',
        'Usa las mismas reglas de sondeo al insertar y al redimensionar, o perderás claves.',
      ],
      check: [
        'Un millón de claves aleatorias con repetidos: mismos conteos que un diccionario de Python.',
        'Con una función hash que siempre devuelve 7 (solo para el test), sigue siendo correcta, aunque lenta.',
        'Con diez millones de valores distintos, la memoria se queda fija tras el tope.',
      ],
    },
    {
      id: 'welford',
      title: 'Calcular media y varianza en una pasada',
      why: 'La fórmula del instituto necesita dos recorridos o acumula sumas enormes que se restan. Con datos reales, esa resta destruye los decimales. El algoritmo de Welford lo evita, con tres variables y sin guardar los datos.',
      design: [
        'Una struct con n, media, suma de cuadrados de diferencias, mínimo y máximo. Funciones add y merge.',
        'Varianza muestral (dividir entre n - 1), que es la que esperan quienes analizan datos. Que el informe lo diga.',
        'merge combina dos parciales con la fórmula de Chan. Te servirá si algún día repartes el archivo entre hilos.',
        'Todo en double. Con cero datos, la media no existe; con uno, la desviación tampoco: en el JSON van como null.',
      ],
      gotchas: [
        'Compruébalo tú: un millón de valores 1e9, 1e9+1 y 1e9+2. La varianza real es 0,667; la fórmula ingenua me dio casi 10 millones.',
        'Un solo NaN contamina la media y todo lo que venga después. Decide antes qué es nulo y qué es número.',
        '-ffast-math permite al compilador reordenar estas operaciones y puede anular la ventaja del algoritmo. No lo actives aquí.',
        'Inicializa mínimo y máximo con el primer dato, no con cero.',
      ],
      check: [
        'El caso de 1e9 da 0,667 con seis cifras.',
        'Igual que statistics.variance de Python en mil series aleatorias, con tolerancia relativa de 1e-9.',
        'merge de dos mitades da lo mismo que el total.',
      ],
    },
    {
      id: 'tipos',
      title: 'Deducir el tipo de cada columna',
      why: 'Un CSV no dice qué contiene. Deducirlo bien es lo que hace útil el informe, y deducirlo mal es famoso: hay genes que cambiaron de nombre porque Excel los tomaba por fechas.',
      design: [
        'Tipos: entero, decimal, fecha ISO, booleano y texto. Cada columna empieza en el más estricto y solo puede ensancharse: entero, decimal, texto.',
        'Una tabla de punteros a función por tipo (Strategy): intentar leer, acumular y escribir el resultado.',
        'Se calculan las estadísticas numéricas mientras la columna siga siendo numérica. Si deja de serlo, se descartan y se indica en qué fila ocurrió.',
        'Nulos: campo vacío, NA, NULL y N/A, ampliable con --null. Entre comillas, "" es texto vacío y no un nulo.',
        'Enteros con strtoll y decimales con strtod, comprobando que se consume el campo entero.',
      ],
      gotchas: [
        'strtod es demasiado generosa: acepta "0x1A" (26), " 12" y "nan". Filtra antes los caracteres permitidos.',
        'strtoll no falla al desbordarse: devuelve el máximo y pone errno a ERANGE. Hay que poner errno a cero antes de llamar.',
        'strtod necesita un cero al final, y tus campos no lo tienen. Copia a un buffer pequeño en la pila; un número no ocupa 400 caracteres.',
        '00123 es un código postal, no el número 123. Con ceros a la izquierda, trátalo como texto.',
      ],
      check: [
        'Test de tabla: texto del campo y tipo esperado, con al menos 30 casos.',
        'Una columna con un millón de números y una letra al final se declara texto e indica la fila.',
        '9223372036854775808 no se convierte en otro número: la columna pasa a decimal.',
      ],
    },
    {
      id: 'salida',
      title: 'Implementar la CLI con salida en tabla y en JSON',
      why: 'Es la capa que une las piezas y la única que habla con el usuario. Debe ser tan fina que casi no haga falta probarla: si algo interesante ocurre en main.c, está en el sitio equivocado.',
      design: [
        'csvstat [-d separador] [-j] [--no-header] [--null texto] [--top N] [archivo]. Sin archivo, o con un guion, stdin.',
        'getopt_long para las opciones. Códigos: 0 correcto, 1 error de lectura o de formato, 2 uso incorrecto.',
        'Tabla con una fila por columna del CSV: tipo, nulos, mínimo, máximo, media, desviación y frecuentes.',
        'JSON escrito a mano con una función de escape propia.',
        'Errores en stderr con archivo, línea y columna.',
      ],
      gotchas: [
        'JSON exige UTF-8 válido y escapar controles. Un CSV en Latin-1 lo rompería: sustituye los bytes inválidos y avisa.',
        'NaN e infinito no existen en JSON: null.',
        'Para alinear la tabla, strlen cuenta bytes y no caracteres. «Año» ocupa cuatro bytes y tres columnas.',
        'Comprueba el resultado de fflush y fclose al final. Con el disco lleno, el error aparece ahí y no en printf.',
      ],
      check: [
        'csvstat -j datos.csv | jq . funciona con todos los archivos de tests/data.',
        'csvstat datos.csv > /dev/full, en Linux, sale con error.',
        'cat datos.csv | csvstat y csvstat datos.csv dan lo mismo.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-bloques',
      title: 'Probar el parser con todos los tamaños de bloque',
      why: 'Los fallos en los cortes entre bloques no aparecen con archivos pequeños: caben en uno. Probar el mismo archivo troceado de todas las formas convierte un error de uno entre un millón en un fallo inmediato.',
      design: [
        'Para cada archivo de tests/data: analizarlo con bloques de 1 a 64 bytes y comparar con el resultado esperado.',
        'Además, 1000 troceados aleatorios con semilla fija y tamaños variables.',
        'Cada bloque se copia a una reserva del tamaño exacto y se libera tras usarlo. Así ASan caza cualquier puntero guardado.',
        'Una macro CHECK propia, con archivo y línea. No hace falta una biblioteca de tests.',
      ],
      gotchas: [
        'assert desaparece al compilar con NDEBUG: en Release, tus tests no comprobarían nada.',
        'Si todos los trozos salen del mismo buffer, los punteros colgantes parecen funcionar. Por eso la copia.',
        'Prueba también feed con cero bytes. Es legal y debe no hacer nada.',
      ],
      check: [
        'Todos los archivos por todos los tamaños, en menos de 5 s con sanitizers.',
        'Guardar a propósito el puntero de un campo hace saltar heap-use-after-free.',
        'Cobertura del parser por encima del 95 % de líneas, con llvm-cov o gcov.',
      ],
    },
    {
      id: 'fuzzing',
      title: 'Hacer fuzzing del parser con libFuzzer',
      why: 'Tú pruebas lo que se te ocurre. El fuzzer prueba lo que no: usa la cobertura para fabricar entradas que llegan a ramas nuevas. En un parser en C, media hora suya vale más que una semana de casos escritos a mano.',
      design: [
        'Un objetivo aparte con LLVMFuzzerTestOneInput, compilado con Clang y fuzzer, address y undefined.',
        'El primer byte de la entrada decide el tamaño de bloque, y el resto es el CSV.',
        'Además de no romperse, comprueba una propiedad: analizar de una vez y a trozos da lo mismo.',
        'Corpus inicial: tests/data. Un diccionario con coma, comillas y saltos acelera mucho.',
        'En el CI, 60 segundos por pull request. Los 30 minutos, a mano o cada noche.',
      ],
      gotchas: [
        'El Clang de Apple no trae libFuzzer y el enlazado falla. Instala LLVM con brew o hazlo en Docker.',
        'Un tope de campo de 16 MB hace lento al fuzzer. Redúcelo en ese objetivo.',
        'Si no mira la cobertura, un fuzzer que no encuentra nada quizá no esté llegando a ningún sitio. Comprueba que el contador cov crece.',
      ],
      check: [
        '30 minutos sin fallos, con la orden exacta y el resultado en el README.',
        'Mete un error a propósito (no comprobar un límite): lo encuentra en menos de un minuto.',
        'Cada entrada que haya roto algo está en tests/data con su caso.',
      ],
    },
    {
      id: 'sin-memoria',
      title: 'Probar qué pasa cuando malloc falla',
      why: 'El código que trata la falta de memoria casi nunca se ejecuta, así que casi siempre está mal. Con un truco sencillo puedes recorrerlo entero: hacer que falle la primera reserva, luego la segunda, y así hasta el final.',
      design: [
        'Todas las reservas pasan por csv_malloc y csv_realloc. En el objetivo de tests, un contador hace fallar la número n.',
        'Un bucle: analizar un archivo completo con n desde 1 hasta que termine sin fallar ninguna.',
        'En cada vuelta: devuelve el código de falta de memoria, no hay fugas y no se rompe nada.',
        'Limpieza única al final de cada función, con goto.',
      ],
      gotchas: [
        'En Linux, malloc casi nunca devuelve NULL: el sistema promete memoria y luego mata al proceso. Sin simularlo, no probarás este camino.',
        'La detección de fugas de ASan no funciona en macOS. Este test, en Linux.',
        'No olvides reservas escondidas: strdup, getline o fopen también reservan.',
      ],
      check: [
        'Todos los puntos de fallo recorridos, con ASan y detección de fugas en verde.',
        'El test imprime cuántas reservas ha probado. Si son dos, algo no pasa por tus funciones.',
        'Borrar un free en un camino de error hace fallar el test.',
      ],
    },
    {
      id: 'comparacion',
      title: 'Comparar los resultados con Python sobre un millón de filas',
      why: 'Los tests pequeños prueban lo que pensaste. Un archivo grande y variado, comparado con una implementación ajena, prueba lo que no. Y de paso te da una referencia de velocidad fácil de entender.',
      design: [
        'Un script de Python genera el CSV con semilla: enteros, decimales, fechas, textos con comas y comillas, y nulos.',
        'Otro calcula lo mismo con la biblioteca estándar (csv, statistics, Counter) y guarda un JSON.',
        'Comparación campo a campo: exacta en conteos y textos, con tolerancia relativa en media y desviación.',
        'Fuera de los tests rápidos: una etiqueta de ctest (slow) y un trabajo propio en el CI.',
      ],
      gotchas: [
        'Al empatar en frecuencia, cada programa puede elegir un valor distinto. Desempata por orden de bytes en los dos.',
        'statistics usa aritmética exacta y es lentísimo con un millón. math.fsum basta para la referencia.',
        'La deducción de tipos es una regla tuya. Que Python reciba el tipo, no que lo adivine.',
      ],
      check: [
        'ctest --preset release -L slow en verde con tres semillas distintas.',
        'El README dice cuántas veces más rápido es que el script de Python.',
        'Con 1 GB, la memoria se mantiene estable: /usr/bin/time -l en macOS, -v en Linux.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Perfilar y mejorar el punto más caro',
      why: 'Ahora que es correcto y está rodeado de tests, puedes acelerarlo sin miedo. En C, además, aprenderás a mirar más allá del tiempo: ramas mal predichas y fallos de caché.',
      design: [
        'Compila con optimización y símbolos (RelWithDebInfo). Línea base en MB/s, mediana de cinco, con el archivo ya en la caché del sistema.',
        'perf record y perf report en Linux, o Instruments en macOS. Con perf stat, fallos de predicción e instrucciones por ciclo.',
        'Candidatos: buscar el siguiente carácter especial con memchr o SIMD en vez de byte a byte, evitar copias y leer enteros sin strtod.',
        'Un cambio por commit, con sus cifras. Lo que no mejora se quita.',
      ],
      gotchas: [
        'No optimices el autómata por intuición. En mi referencia, recorrer iba a 1000 MB/s, y solo añadir strtod a cada campo lo bajó a 600. La conversión pesa tanto como leer.',
        'memchr rinde con campos largos. Con campos de tres caracteres, puede ir más lento por el coste de llamarla.',
        'mmap no es gratis ni siempre más rápido que leer por bloques, y no funciona con tuberías.',
      ],
      check: [
        'Al menos un 30 % más rápido que la línea base, con los mismos resultados byte a byte.',
        'Tabla en el README: versión, MB/s, qué cambió y en qué equipo.',
        'Sanitizers y fuzzer siguen en verde tras el cambio.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ci',
      title: 'Configurar el CI con dos compiladores y análisis estático',
      why: 'GCC y Clang avisan de cosas distintas, y cada uno acepta errores que el otro no. Pasar por los dos, con sanitizers y clang-tidy, es lo más parecido a tener un revisor paciente.',
      design: [
        'Matriz: GCC y Clang en Linux, y Clang en macOS. Cada uno con los presets dev y release.',
        'En Linux, además: fugas con ASan, valgrind sobre el binario de Release, clang-tidy y 60 s de fuzzing.',
        'clang-format con la configuración en el repositorio, comprobado en el CI y en pre-commit.',
        '-Werror solo en el CI: un compilador nuevo no debe impedir que otro compile tu código.',
      ],
      gotchas: [
        'valgrind y ASan no se pueden usar juntos. Son dos compilaciones distintas.',
        'C23 necesita un GCC o un Clang recientes: stdckdint.h llegó con GCC 14 y Clang 18. Comprueba la versión del ejecutor.',
        'clang-tidy sin compile_commands.json analiza mal. El preset dev ya lo genera.',
      ],
      check: [
        'Todos los trabajos en verde, en menos de 5 minutos.',
        'Una conversión implícita que pierde datos pone el CI en rojo.',
        'valgrind --error-exitcode=1 termina con cero errores y cero fugas.',
      ],
    },
    {
      id: 'binario',
      title: 'Publicar un binario estático y una imagen mínima',
      why: 'Una de las pocas ventajas de C que no ha caducado: un ejecutable de cien kilobytes que funciona en cualquier Linux, sin instalar nada. Merece enseñarse.',
      design: [
        'Enlazado estático con musl, en una etapa de Alpine. La imagen final es scratch con un solo archivo.',
        'Opciones de endurecimiento: _FORTIFY_SOURCE=3, protección de pila y PIE.',
        'Usuario numérico sin privilegios y el directorio de trabajo montado de solo lectura.',
        'Versión incrustada desde CMake, visible con --version.',
      ],
      gotchas: [
        'En scratch no hay /tmp, ni shell, ni locales. Comprueba que no dependes de nada de eso.',
        'El malloc de musl es más lento que el de glibc. Si reservas poco, como debes, ni se nota. Mídelo.',
        '_FORTIFY_SOURCE no hace nada sin optimización.',
      ],
      check: [
        'docker run --rm -i csvstat < tests/data/basico.csv funciona.',
        'La imagen pesa menos de 1 MB.',
        'ldd sobre el binario dice que no es dinámico, y funciona en Debian y en Alpine.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con rendimiento y límites',
      why: 'En un proyecto de C, la pregunta de quien lee es si se puede confiar en él. Contesta con pruebas: fuzzing, memoria que falla y sanitizers pesan más que cualquier adjetivo.',
      design: [
        'Orden: qué hace, ejemplo con salida, instalación, opciones, cómo se ha probado, rendimiento, límites y diseño.',
        'Sección «Cómo se ha probado»: cada técnica, qué garantiza y qué orden la ejecuta.',
        'Diagrama del autómata en Mermaid.',
        'Decisiones sobre CSV ambiguo, en una tabla de entrada y resultado.',
      ],
      gotchas: [
        'Límites honestos: frecuencias aproximadas tras el tope, sin detección de codificación y sin percentiles.',
        'No compares con pandas sin decir que hace mucho más y que carga el archivo entero en memoria.',
        'La velocidad depende del archivo. Publica el script que lo genera.',
      ],
      check: [
        'Las órdenes del README funcionan desde un clon limpio.',
        'La tabla de casos ambiguos coincide con tests/data.',
        'Los criterios de aceptación del proyecto están revisados uno a uno.',
      ],
    },
  ],
}
