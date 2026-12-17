import type { RoadmapProject } from './types.ts'

/** Sizes measured by flattening 24 matches of StatsBomb Open Data; speeds, on an Apple M4. */
export const EVSTAT_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y quedarte solo con la parte en C',
      why: 'La plantilla trae CMake, sanitizers y CI para código nativo, rodeados de Python. Quita lo segundo y tendrás lo que casi nadie monta en C al principio: que salirse de un array sea un fallo visible desde el primer día.',
      design: [
        'Crear desde template-python-hpc, ejecutar scripts/rename.py evstat y seguir la sección «Solo C» de su README.',
        'Estructura: include/, src/ y tests/. Una biblioteca (evstat_core) y un main.c fino.',
        'C23 con -Wall -Wextra -Wpedantic -Wconversion -Wshadow. -Werror, solo en el CI.',
        'Dos presets: dev, con ASan y UBSan, y release.',
      ],
      gotchas: [
        'Ejecuta rename.py antes de borrar nada: necesita el paquete original.',
        'En macOS, gcc es Clang con otro nombre, y su ASan no detecta fugas. valgrind tampoco existe ahí: ten a mano un Linux en Docker.',
        'El CI llama a tareas de Python. Adáptalo o el primer push saldrá en rojo.',
      ],
      check: [
        'cmake --preset dev && cmake --build --preset dev && ctest --preset dev en verde.',
        'Escribir un byte fuera de un malloc hace fallar el test, con su línea.',
        'git grep -iE "python|cython|cuda" no devuelve nada fuera de scripts/.',
      ],
    },
    {
      id: 'datos',
      title: 'Generar el CSV de eventos de fútbol y los casos difíciles',
      why: 'StatsBomb publica JSON y tu herramienta lee CSV. Un script de conversión te da un archivo realista y grande, y deja claro de dónde sale. Los casos raros, en cambio, hay que escribirlos a mano.',
      design: [
        'scripts/flatten.py descarga una competición y escribe una fila por evento: partido, periodo, minuto, tipo, equipo, jugador, posición, coordenadas, resultado y xG.',
        'Tamaños: un Mundial (64 partidos) para el día a día, y el conjunto completo para medir. Este ronda los 15 millones de filas y 1,6 GB.',
        'tests/data con casos pequeños: comillas, comas y saltos dentro de campos, CRLF, BOM, vacío y sin salto final.',
        'Cada caso lleva su resultado esperado al lado.',
      ],
      gotchas: [
        'En los 24 partidos que he mirado no hay ni una coma dentro de un campo. Con datos reales, tu parser parecerá correcto sin serlo: por eso los casos a mano.',
        'Git puede cambiar los CRLF y estropear justo ese caso. Márcalos como binarios en .gitattributes.',
        'No subas los CSV generados. Sube el script y cita a StatsBomb.',
      ],
      check: [
        'El Mundial de 2022 da 64 partidos y una media cercana a 3600 eventos por partido.',
        'Generar dos veces produce el mismo archivo.',
        'El módulo csv de Python coincide con tus resultados esperados en los casos válidos.',
      ],
    },
    {
      id: 'interfaz',
      title: 'Diseñar la cabecera pública y los códigos de error',
      why: 'En C, la cabecera es todo el contrato: el compilador no dirá quién libera la memoria. Escribirla antes que el código obliga a contestar lo incómodo cuando aún es barato cambiar.',
      design: [
        'Parser como tipo opaco con crear, alimentar, terminar y liberar. Prefijo ev_ en todo lo público.',
        'Entrega una fila completa por callback: array de campos (puntero y longitud) y un contexto del usuario.',
        'Enum de estados: correcto, sin memoria, mal formado, error de lectura y detenido por el callback.',
        'Cada función dice en un comentario de quién es cada puntero y cuánto vive.',
        'La biblioteca no imprime, no llama a exit y no usa variables globales.',
      ],
      gotchas: [
        'Los campos no acaban en cero y solo valen durante el callback. Escríbelo donde se vea.',
        'Longitudes en size_t. Con int, un archivo de más de 2 GB dará negativos.',
        'Las funciones de liberar aceptan NULL. Simplifica toda la limpieza.',
      ],
      check: [
        'Contar filas se escribe en veinte líneas leyendo solo la cabecera.',
        'La cabecera compila sola, y también desde C++.',
        'Cada función que reserva nombra a la que libera.',
      ],
    },
  ],
  core: [
    {
      id: 'parser',
      title: 'Implementar el parser por bloques como autómata',
      why: 'Es la única parte que toca datos ajenos y la que decide la velocidad. Con estados explícitos se puede razonar byte a byte; buscando comas con strtok falla con el primer campo entre comillas.',
      design: [
        'Cuatro estados: inicio de campo, sin comillas, con comillas y comilla recién vista. Dibuja la tabla de transiciones primero.',
        'Bloques de 64 KB, con el estado guardado entre llamadas. El archivo entero nunca está en memoria.',
        'Camino rápido sin copias si la fila cabe en el bloque y no hay comillas dobles. Si no, un buffer propio.',
        'Tope de tamaño de fila configurable.',
      ],
      gotchas: [
        'Un campo, unas comillas dobles o un CRLF pueden quedar partidos entre dos bloques. Ahí fallan casi todos los parsers caseros.',
        'Una línea vacía al final no es una fila. Una coma al final sí es un campo vacío.',
        'fread devuelve menos de lo pedido al acabar y también al fallar. Distínguelo con ferror.',
      ],
      check: [
        'Todos los casos de tests/data, con bloques de 1 a 64 bytes y sanitizers.',
        'Memoria constante: la misma con un partido que con el conjunto completo.',
        'Orientación en un M4: un autómata sencillo recorre 1 GB/s. Por debajo de 300 MB/s, mira qué haces por cada byte.',
      ],
    },
    {
      id: 'conversion',
      title: 'Convertir campos a números sin sorpresas',
      why: 'De los once campos que leerás, la mitad son números. Convertirlos cuesta tanto como recorrer el archivo, y las funciones estándar aceptan cosas que no son números de fútbol.',
      design: [
        'Funciones propias para enteros pequeños y decimales sencillos, que reciben puntero y longitud.',
        'Devuelven si se pudo, y el valor aparte. Un campo vacío es «sin dato», no cero.',
        'Para decimales raros (exponentes, muchas cifras), recurrir a strtod con una copia en la pila.',
        'Solo se convierten las columnas que pide la consulta.',
      ],
      gotchas: [
        'strtod acepta 0x1A (26), espacios iniciales y nan. Filtra los caracteres antes.',
        'strtol no falla al desbordarse: devuelve el máximo y cambia errno, que hay que poner a cero antes.',
        'strtod depende del idioma del proceso. En español puede esperar una coma.',
      ],
      check: [
        'Test de tabla con más de 30 casos, válidos e inválidos.',
        'Un millón de decimales al azar dan lo mismo que strtod.',
        'Medida propia de cuánto pesa la conversión. En mi prueba, strtod en todos los campos bajó de 1000 a 600 MB/s.',
      ],
    },
    {
      id: 'filtros',
      title: 'Implementar los filtros con funciones intercambiables',
      why: 'Filtrar pronto es lo que hace rápida una herramienta de este tipo: cada fila descartada es trabajo que no se hace. También es un buen ejemplo de Strategy en C, con punteros a función.',
      design: [
        'Expresiones sencillas repetibles: --where type=Shot --where minute>=75. Se combinan con «y».',
        'Cada una se compila al arrancar a una estructura: columna, función de comparación y valor ya convertido.',
        'Operadores: igual, distinto, mayor, menor y contiene.',
        'Se evalúan primero los más baratos.',
      ],
      gotchas: [
        'Comparar como texto hace que 9 sea mayor que 10. El tipo lo decide el operador y el valor, y debe ser predecible.',
        'En la terminal, > redirige la salida. Las comillas son obligatorias: ponlo en la ayuda.',
        'Con un campo vacío, minute<5 no debe cumplirse.',
      ],
      check: [
        'Una columna inexistente da un error con la lista de las que hay.',
        'El recuento coincide con el de awk en tres consultas.',
        'Filtrar por un tipo poco frecuente es más rápido que no filtrar.',
      ],
    },
    {
      id: 'agrupacion',
      title: 'Implementar la agrupación con una tabla hash propia',
      why: 'Goles por jugador, xG por equipo: siempre es agrupar. C no trae diccionario, y escribir uno bien una vez en la vida enseña más de memoria y caché que cualquier libro.',
      design: [
        'Direccionamiento abierto, capacidad potencia de dos y carga máxima de 0,75.',
        'Cada ranura: hash completo, clave y posición del acumulador. Comparar el hash primero evita casi todas las comparaciones de texto.',
        'Claves copiadas a una arena: se liberan todas de golpe.',
        'Acumuladores: recuento, suma, media, mínimo, máximo y desviación con el algoritmo de Welford.',
        'Agrupar por varias columnas: la clave une sus longitudes y contenidos.',
      ],
      gotchas: [
        'Unir dos columnas con un separador confunde a (a-b, c) con (a, b-c). Guarda las longitudes.',
        'La arena no puede mover lo ya guardado al crecer, o las claves apuntarán a memoria liberada. Usa bloques enlazados.',
        'La varianza con suma de cuadrados pierde precisión. Con valores de 1e9 me dio 9,9 millones en vez de 0,67.',
      ],
      check: [
        'Un millón de claves al azar dan lo mismo que un diccionario de Python.',
        'Con una función hash que siempre devuelve 7, sigue siendo correcta.',
        'xG por equipo de un partido coincide con el calculado en Python, con 6 decimales.',
      ],
    },
    {
      id: 'cli',
      title: 'Implementar la CLI con salida en tabla, CSV y JSON',
      why: 'Que se pueda combinar con otras herramientas es lo que convierte un ejercicio en algo útil. Y main.c debe ser tan simple que no haga falta probarlo.',
      design: [
        'evstat [--where …] [--group col,…] [--agg sum:xg,…] [--sort col] [--top N] [archivo]. Sin archivo, lee de stdin.',
        'getopt_long. Códigos: 0 bien, 1 error de datos o lectura y 2 uso incorrecto.',
        'Formatos: tabla, csv y json, cada uno con sus reglas de escape.',
        'Errores en stderr con archivo, línea y columna.',
      ],
      gotchas: [
        'strlen cuenta bytes: los nombres con tilde descuadran la tabla.',
        'JSON no admite NaN. Una media sin datos es null.',
        'Con el disco lleno, el error aparece al cerrar y no en printf. Comprueba fflush y fclose.',
      ],
      check: [
        'evstat --where type=Shot --group team --agg sum:xg --format json eventos.csv | jq . funciona.',
        'En Linux, evstat eventos.csv > /dev/full sale con error.',
        'cat archivo | evstat y evstat archivo dan lo mismo.',
      ],
    },
  ],
  testing: [
    {
      id: 'fuzzing',
      title: 'Probar el parser con todos los cortes y con un fuzzer',
      why: 'Los fallos entre bloques aparecen una vez por millón. Trocear de todas las formas posibles los hace salir siempre, y el fuzzer encuentra los que no se te ocurren.',
      design: [
        'Cada archivo de prueba, con bloques de 1 a 64 bytes y 1000 troceados al azar con semilla.',
        'Cada bloque en su propia reserva de tamaño exacto, que se libera tras usarla.',
        'Objetivo de libFuzzer con ASan y UBSan. Propiedad: entero y troceado dan lo mismo.',
        'Corpus inicial: tests/data. En el CI, 60 segundos.',
      ],
      gotchas: [
        'assert desaparece en release. Usa una macro propia.',
        'El Clang de Apple no incluye libFuzzer: LLVM de brew o Docker.',
        'Mira que la cobertura crezca. Un fuzzer atascado tampoco encuentra nada.',
      ],
      check: [
        '30 minutos sin fallos, con la orden en el README.',
        'Quitar una comprobación de límite se detecta en menos de un minuto.',
        'Cobertura del parser por encima del 95 %.',
      ],
    },
    {
      id: 'sin-memoria',
      title: 'Probar qué pasa cuando malloc falla, y pasar valgrind',
      why: 'El código que trata la falta de memoria casi nunca se ejecuta, así que suele estar mal. Con un truco sencillo se recorre entero.',
      design: [
        'Todas las reservas pasan por una función propia. En los tests, un contador hace fallar la número n.',
        'Un bucle prueba n = 1, 2, 3… hasta que el programa termina sin fallos.',
        'En cada vuelta: código de error correcto, sin fugas y sin roturas.',
        'valgrind sobre el binario de release, en Linux.',
      ],
      gotchas: [
        'En Linux, malloc casi nunca devuelve NULL de verdad. Sin simularlo, no lo pruebas.',
        'valgrind y ASan no se pueden usar juntos.',
        'p = realloc(p, n) pierde la memoria original si falla.',
      ],
      check: [
        'valgrind --error-exitcode=1 con cero errores y cero fugas.',
        'El test dice cuántas reservas ha recorrido.',
        'Quitar un free de un camino de error hace fallar el test.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Comparar con awk, Polars y DuckDB',
      why: 'Compararte con herramientas excelentes da credibilidad, sobre todo si explicas dónde pierdes. Y perderás en algo: ellas usan todos los núcleos.',
      design: [
        'Tres consultas sobre el conjunto completo: contar, filtrar y agrupar.',
        'Tiempo, memoria máxima y tamaño del ejecutable, con un hilo y con todos en las que lo permitan.',
        'perf en Linux para encontrar tu punto más caro. Una mejora, medida.',
        'Archivo ya en la memoria del sistema y mediana de 5.',
      ],
      gotchas: [
        'Comparar un hilo tuyo con diez de DuckDB no es justo, ni al revés. Enseña las dos cosas.',
        'awk y tú tenéis que calcular lo mismo. Comprueba los resultados antes que los tiempos.',
        'mmap no siempre gana a leer por bloques, y no funciona con tuberías.',
      ],
      check: [
        '1,6 GB agregados con menos de 20 MB de memoria.',
        'Al menos 300 MB/s en un hilo, o el motivo de no llegar.',
        'Las comparaciones se repiten con un script.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ci',
      title: 'Configurar el CI con dos compiladores y análisis estático',
      why: 'GCC y Clang avisan de cosas distintas. Pasar por los dos, con sanitizers y clang-tidy, es lo más parecido a un revisor paciente.',
      design: [
        'GCC y Clang en Linux, y Clang en macOS, en dev y release.',
        'En Linux, además: fugas, valgrind, clang-tidy y un minuto de fuzzing.',
        'clang-format comprobado, con su configuración en el repositorio.',
        'Cobertura publicada con su insignia.',
      ],
      gotchas: [
        'C23 necesita compiladores recientes. Comprueba la versión del ejecutor.',
        'clang-tidy sin compile_commands.json analiza mal.',
      ],
      check: [
        'Todo en verde en menos de 5 minutos.',
        'Una conversión que pierde datos pone el CI en rojo.',
      ],
    },
    {
      id: 'binario',
      title: 'Publicar un binario estático y una imagen mínima',
      why: 'Un ejecutable de pocos kilobytes que funciona en cualquier Linux sin instalar nada es una ventaja real de C. Enséñala.',
      design: [
        'Enlazado estático con musl en una etapa de Alpine. Imagen final scratch.',
        'Endurecimiento: _FORTIFY_SOURCE=3, protección de pila y PIE.',
        'Versión incrustada desde CMake.',
        'Publicación en GitHub con huellas al crear una etiqueta.',
      ],
      gotchas: [
        '_FORTIFY_SOURCE no hace nada sin optimización.',
        'En scratch no hay shell ni /tmp.',
      ],
      check: [
        'docker run --rm -i evstat --group type < muestra.csv funciona.',
        'La imagen pesa menos de 1 MB.',
        'El binario funciona en Debian y en Alpine.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con rendimiento y límites',
      why: 'En un proyecto de C, la pregunta es si se puede confiar en él. Contesta con pruebas: fuzzing, memoria que falla y sanitizers.',
      design: [
        'Empieza con una pregunta de fútbol, la orden y el resultado.',
        'Sección «Cómo se ha probado»: técnica, qué garantiza y cómo repetirla.',
        'Tabla frente a awk, Polars y DuckDB.',
        'Diagrama del autómata en Mermaid y cita a StatsBomb.',
      ],
      gotchas: [
        'La velocidad depende del archivo. Enlaza el script que lo genera.',
        'No digas que sustituye a DuckDB. Di cuándo prefieres cada uno.',
      ],
      check: [
        'Las órdenes funcionan desde un clon limpio.',
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
