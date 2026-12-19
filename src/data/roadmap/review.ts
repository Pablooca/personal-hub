import type { RoadmapProject } from './types.ts'

const NO_TEMPLATE = 'Sin plantilla: el Makefile, los avisos del compilador y los tests los montas tú. Es parte del repaso.'

/**
 * Three C exercises at university level, to get back into the language before the portfolio projects:
 * from files, strings and structs to dynamic memory, linked lists, trees and function pointers.
 */
export const REVIEW_PROJECTS: RoadmapProject[] = [
  {
    id: 'liga-c',
    title: 'Repaso C 1: clasificación de una liga de fútbol',
    language: 'C',
    level: 'Repaso',
    domain: 'Fútbol',
    stack: ['C17', 'gcc', 'Make', 'gdb'],
    templateNote: NO_TEMPLATE,
    data: 'Un CSV de resultados de una temporada de LaLiga de football-data.co.uk (uso personal) o uno pequeño escrito a mano: fecha, local, visitante, goles local, goles visitante.',
    summary: 'Programa de consola que lee los resultados de una temporada y calcula la clasificación con sus desempates, además de algunas estadísticas.',
    value: 'Vuelves a lo básico de C sin memoria dinámica: compilar con avisos, leer ficheros línea a línea, cadenas, structs, arrays y qsort.',
    architecture: 'Un solo programa en tres archivos: main.c (argumentos y salida), liga.c con liga.h (equipos, partidos y clasificación) y tests.c. Array de equipos de tamaño fijo.',
    patterns: [
      ['Comparador de qsort', 'el orden de la clasificación y sus desempates'],
      ['Módulo con cabecera', 'liga.h es lo único que ve main.c'],
    ],
    hub: [
      ['c', 'Estructura, tipos y entrada/salida'],
      ['c', 'Control de flujo y funciones'],
      ['c', 'Arrays y cadenas'],
      ['c', 'Archivos y errores'],
      ['build', 'Opciones de compilación de C'],
      ['testing', 'gdb'],
    ],
    tasks: {
      setup: [
        {
          id: 'makefile',
          title: 'Preparar el proyecto y un Makefile con todos los avisos',
          why: 'Después de años sin C, lo primero es que el compilador te avise de todo. Un Makefile pequeño escrito a mano te recuerda cómo se compila y se enlaza, sin que ninguna herramienta lo esconda.',
          design: [
            'Carpeta con main.c, liga.c, liga.h, tests.c, datos/ y Makefile.',
            'Compilar con -std=c17 -Wall -Wextra -Wpedantic -Wshadow -Wconversion -g.',
            'Objetivos: all (el programa), test (los tests), clean y asan, que compila con -fsanitize=address,undefined.',
            'Cada .c se compila a su .o y el enlace va aparte.',
          ],
          gotchas: [
            'Las líneas de las reglas del Makefile empiezan con un tabulador, no con espacios.',
            'Si liga.h cambia y el Makefile no lo sabe, no se recompila nada. Pon la cabecera como dependencia de los .o.',
          ],
          check: [
            'make compila sin un solo aviso y make clean deja solo el código.',
            'Tocar liga.h y volver a ejecutar make recompila liga.o y main.o.',
          ],
        },
        {
          id: 'argumentos',
          title: 'Leer los argumentos y abrir el fichero con sus errores',
          why: 'Un programa de consola empieza por argc y argv. Si el fichero no existe o falta un argumento, debe explicarlo y salir con un código distinto de cero en vez de romperse más adelante.',
          design: [
            'Uso: liga fichero.csv [--top N]. Sin argumentos, muestra el uso por stderr.',
            'Abrir con fopen y, si falla, informar con perror y el nombre del fichero.',
            'Convertir N con strtol y comprobar que es un número positivo entero.',
            'Salir con EXIT_SUCCESS o EXIT_FAILURE y cerrar siempre el fichero.',
          ],
          gotchas: [
            'atoi no avisa de errores: «abc» da 0. Con strtol mira el puntero final y errno.',
            'Los mensajes de error van a stderr, no a stdout, para que no se mezclen con la tabla.',
          ],
          check: [
            'liga sin argumentos, con un fichero que no existe y con --top abc acaban con un mensaje claro y código 1.',
            'echo $? después de una ejecución correcta da 0.',
          ],
        },
        {
          id: 'datos-prueba',
          title: 'Escribir un fichero de prueba pequeño con su clasificación esperada',
          why: 'Antes de leer una temporada entera necesitas un caso que puedas comprobar de cabeza. Cuatro equipos y seis partidos bastan para probar puntos, goles y desempates.',
          design: [
            'datos/mini.csv con 4 equipos y una liga a una vuelta (6 partidos), con cabecera.',
            'Al lado, datos/mini-esperado.txt con la clasificación calculada a mano.',
            'Incluir un empate a puntos que se resuelva por diferencia de goles y otro por goles a favor.',
            'Descargar una temporada real a datos/ para el final.',
          ],
          gotchas: [
            'El CSV real de football-data tiene muchas columnas. Decide cuáles usas y por su posición en la cabecera, no por suerte.',
            'Algunos ficheros vienen con saltos de línea de Windows (CRLF). El \\r final se cuela en el último campo.',
          ],
          check: [
            'La clasificación esperada suma 3 puntos por victoria y 1 por empate, y cuadra con los 6 partidos.',
            'Los totales de goles a favor y en contra son iguales en la tabla esperada.',
          ],
        },
      ],
      core: [
        {
          id: 'equipos',
          title: 'Guardar los equipos en un array de structs y buscarlos por nombre',
          why: 'Es el repaso de struct, arrays y cadenas: cada equipo es un registro, y para encontrarlo hay que comparar cadenas con strcmp, no con ==, que compara direcciones.',
          design: [
            'struct Equipo con nombre (char[32]), jugados, ganados, empatados, perdidos, goles a favor y en contra, y puntos.',
            'struct Liga con un array de 30 equipos y cuántos hay.',
            'buscar_o_crear(liga, nombre) devuelve un puntero al equipo, o NULL si ya no cabe.',
            'Copiar el nombre con snprintf o strncpy, cuidando siempre del cero final.',
          ],
          gotchas: [
            'strncpy no pone el cero final si el nombre no cabe. snprintf sí.',
            'Un puntero a un elemento del array deja de valer si ordenas el array después. Ordena al final.',
          ],
          check: [
            'Con mini.csv salen exactamente 4 equipos.',
            'Un nombre de 50 letras se recorta sin escribir fuera del array (compruébalo con make asan).',
          ],
        },
        {
          id: 'parsear',
          title: 'Leer cada partido línea a línea y validarlo',
          why: 'fgets y sscanf o strtok son lo que más se usa en C para leer texto. Validar cada línea evita que un dato roto estropee la clasificación sin que te enteres.',
          design: [
            'Leer con fgets en un buffer de 512 bytes y saltarse la cabecera.',
            'Separar campos con strtok o strchr, quitar el salto de línea y el \\r.',
            'Convertir los goles con strtol y comprobar que son números de 0 o más.',
            'Una línea mal formada se avisa por stderr con su número de línea y se salta.',
          ],
          gotchas: [
            'strtok modifica la cadena y guarda estado entre llamadas: no se puede usar en dos cadenas a la vez.',
            'Una línea más larga que el buffer llega partida en dos llamadas de fgets.',
            'strtok se salta los campos vacíos seguidos (,,): si importa, usa strchr.',
          ],
          check: [
            'Una línea con letras en los goles se avisa con su número y el resto se procesa.',
            'Con la temporada real salen 20 equipos y 380 partidos.',
          ],
        },
        {
          id: 'clasificacion',
          title: 'Actualizar puntos y goles y ordenar con qsort',
          why: 'qsort con un comparador es el primer contacto con punteros a función y void *. Los desempates hacen que el comparador tenga varias reglas, como en la vida real.',
          design: [
            'Por cada partido, actualizar los dos equipos: jugados, resultado, goles y puntos.',
            'Comparador: más puntos, luego diferencia de goles, luego goles a favor y al final el nombre.',
            'El comparador recibe const void * y los convierte a const struct Equipo *.',
            'Imprimir la tabla alineada con printf (%-20s, %3d) y la cabecera Pos, Equipo, PJ, G, E, P, GF, GC, DG, Pts.',
          ],
          gotchas: [
            'Restar dos enteros en el comparador puede desbordar. Mejor (a > b) - (a < b).',
            'LaLiga desempata primero por el enfrentamiento directo. Decide si lo implementas y escríbelo en el README.',
          ],
          check: [
            'La salida con mini.csv coincide con mini-esperado.txt (diff sin diferencias).',
            'La clasificación de la temporada real coincide con la oficial, o explicas por qué no.',
          ],
        },
        {
          id: 'estadisticas',
          title: 'Añadir estadísticas: --top N, mejor ataque y mejor defensa',
          why: 'Añadir funciones pequeñas sobre lo que ya tienes repasa el paso de structs por puntero y el uso de const, sin cambiar el diseño.',
          design: [
            'Con --top N, imprimir solo los N primeros.',
            'Funciones que reciben const struct Liga * y devuelven el equipo con más goles a favor y el que menos encaja.',
            'Media de goles por partido de toda la liga con dos decimales.',
          ],
          gotchas: [
            'Dividir dos int da un int: convierte a double antes de dividir.',
            'Si dos equipos empatan en mejor ataque, decide y documenta cuál sale.',
          ],
          check: [
            'Con mini.csv, el mejor ataque y la media coinciden con lo calculado a mano.',
            '--top 0 y --top mayor que el número de equipos se tratan bien.',
          ],
        },
      ],
      testing: [
        {
          id: 'tests',
          title: 'Escribir tests con assert para las funciones de liga.c',
          why: 'Sin framework también se prueba: un tests.c con assert enlazado contra liga.o. Obliga a que las funciones no impriman ni lean de la consola, y eso mejora el diseño.',
          design: [
            'make test compila tests.c con liga.c y lo ejecuta.',
            'Probar sumar_partido, el comparador y buscar_o_crear con casos pequeños.',
            'Un test por regla de desempate.',
          ],
          gotchas: [
            'assert desaparece si se compila con -DNDEBUG. No lo pongas en el objetivo de tests.',
            'Si una función imprime y calcula a la vez, no se puede probar: sepáralas.',
          ],
          check: [
            'make test termina sin mensajes y con código 0.',
            'Romper a propósito el comparador hace fallar un test con su línea.',
          ],
        },
        {
          id: 'casos-raros',
          title: 'Probar los casos raros: fichero vacío, liga llena y líneas rotas',
          why: 'En C un caso no previsto no lanza una excepción: escribe fuera de un array o lee basura. Hay que provocarlos a propósito con el sanitizer puesto.',
          design: [
            'Ficheros en datos/: vacío, solo cabecera, sin salto final, con CRLF y con 31 equipos.',
            'Ejecutarlos todos con make asan.',
            'Decidir qué hace el programa en cada uno y que lo diga por stderr.',
          ],
          gotchas: [
            'Un fichero sin salto de línea final deja la última línea sin \\n: que no se pierda.',
            'Con 31 equipos, buscar_o_crear devuelve NULL: comprueba ese NULL donde se llama.',
          ],
          check: [
            'Ningún caso provoca un aviso de AddressSanitizer ni de UBSan.',
            'Cada caso acaba con un mensaje claro y el código de salida que has decidido.',
          ],
        },
        {
          id: 'gdb',
          title: 'Depurar con gdb un error metido a propósito',
          why: 'Volver a usar gdb con calma ahorra horas en los proyectos siguientes: puntos de ruptura, ver variables y la pila de llamadas.',
          design: [
            'Meter un error: un índice que se sale del array o un comparador al revés.',
            'Encontrarlo con break, run, next, step, print y backtrace.',
            'Probar watch sobre los puntos de un equipo para ver dónde cambian.',
            'Apuntar en las notas del proyecto las órdenes que has usado.',
          ],
          gotchas: [
            'Sin -g no hay nombres de variables ni líneas. Con -O2, las variables pueden salir como optimized out.',
            'En macOS gdb necesita firma de código; usa lldb o un contenedor Linux.',
          ],
          check: [
            'Encuentras el error sin añadir printf.',
            'Las notas tienen las órdenes y para qué sirve cada una.',
          ],
        },
      ],
      delivery: [
        {
          id: 'readme',
          title: 'Escribir el README con cómo compilar, usar y qué reglas sigue',
          why: 'Dentro de unos meses no recordarás qué desempates implementaste. Un README corto es la memoria del proyecto y la base para los siguientes.',
          design: [
            'Cómo compilar (make, make test, make asan) y un ejemplo de uso con su salida.',
            'Formato del CSV y de dónde salen los datos.',
            'Reglas de la clasificación y qué no está implementado.',
          ],
          gotchas: [
            'No subas el CSV de la temporada si sus condiciones no lo permiten: deja el enlace.',
            'Pega una salida real del programa, no una inventada.',
          ],
          check: [
            'Alguien que clone el repositorio puede compilar y ejecutar siguiendo solo el README.',
            'El ejemplo del README coincide con lo que imprime el programa.',
          ],
        },
        {
          id: 'repaso',
          title: 'Apuntar lo que has vuelto a aprender y las dudas',
          why: 'El objetivo es recuperar soltura en C. Dejar por escrito qué costó y qué no recordabas te dice qué repasar antes del siguiente proyecto.',
          design: [
            'En las notas del proyecto: conceptos repasados (cadenas, structs, qsort, ficheros) con un ejemplo propio de cada uno.',
            'Errores que cometiste y cómo los encontraste.',
            'Dudas pendientes y la sección de la chuleta de C que las responde.',
          ],
          gotchas: [
            'No copies la chuleta: escribe tu propio ejemplo, que es lo que fija el concepto.',
            'Si algo te costó mucho, apúntalo para practicarlo en el siguiente repaso.',
          ],
          check: [
            'Las notas tienen al menos cinco conceptos con su ejemplo.',
            'Cada duda pendiente tiene una sección de la chuleta o un enlace al lado.',
          ],
        },
        {
          id: 'version',
          title: 'Cerrar la versión: sin avisos, sin errores de memoria y con etiqueta',
          why: 'Terminar bien es parte del hábito: todo compila limpio, los tests pasan y hay una versión marcada a la que volver.',
          design: [
            'make clean y make sin avisos, make test y make asan con todos los ficheros de datos/.',
            'Etiqueta v1.0 en git con un mensaje que resuma qué hace.',
            'Marcar los criterios de aceptación en las notas.',
          ],
          gotchas: [
            'Un aviso que ignoras hoy es un error mañana: arréglalo en vez de quitar el flag.',
            'Comprueba que .gitignore excluye el ejecutable y los .o.',
          ],
          check: [
            'git status limpio y la etiqueta v1.0 subida.',
            'Todos los criterios de aceptación marcados.',
          ],
        },
      ],
    },
    done: [
      'Compila sin avisos con -Wall -Wextra -Wpedantic -Wconversion',
      'La clasificación de mini.csv coincide con la esperada y la de la temporada real con la oficial',
      'make test pasa y make asan no da avisos con ningún fichero de datos/',
      'Los errores de uso y de fichero se explican por stderr con código de salida 1',
    ],
  },
  {
    id: 'plantilla-c',
    title: 'Repaso C 2: gestor de plantillas de baloncesto con listas enlazadas',
    language: 'C',
    level: 'Repaso',
    domain: 'Baloncesto',
    stack: ['C17', 'gcc', 'Make', 'valgrind', 'AddressSanitizer'],
    templateNote: NO_TEMPLATE,
    data: 'Una plantilla escrita a mano o copiada de la web de la ACB o la NBA: nombre, dorsal, posición, partidos, puntos, rebotes y asistencias.',
    summary: 'Programa con menú que da de alta, busca, borra y ordena jugadores de una plantilla en una lista enlazada, calcula estadísticas y la guarda en un fichero.',
    value: 'Repasa lo que más se olvida de C: malloc y free sin fugas, punteros a punteros, listas enlazadas y un programa en varios módulos con sus cabeceras.',
    architecture: 'Tres módulos: jugador (struct y funciones de un jugador), lista (lista enlazada genérica de jugadores) y fichero (guardar y cargar). main.c solo tiene el menú.',
    patterns: [
      ['Tipo opaco', 'main.c no ve los nodos de la lista, solo sus funciones'],
      ['Punteros a función', 'el criterio para filtrar y ordenar'],
      ['Dueño único', 'la lista es la única que libera a los jugadores'],
    ],
    hub: [
      ['c', 'Punteros'],
      ['c', 'Memoria dinámica'],
      ['c', 'struct, enum, union y estructuras de datos'],
      ['c', 'Preprocesador y proyectos con varios archivos'],
      ['c', 'Archivos y errores'],
      ['testing', 'valgrind y sanitizers'],
    ],
    tasks: {
      setup: [
        {
          id: 'modulos',
          title: 'Organizar el proyecto en módulos con cabeceras y Makefile',
          why: 'Separar en módulos obliga a pensar qué es público y qué no. Las guardas de inclusión y las dependencias del Makefile son de lo primero que se olvida.',
          design: [
            'jugador.h/.c, lista.h/.c, fichero.h/.c, main.c y tests.c.',
            'Guardas de inclusión (#ifndef o #pragma once) en todas las cabeceras.',
            'Makefile con una regla de patrón %.o: %.c, objetivos all, test, asan, valgrind y clean.',
            'Generar las dependencias de cabeceras con -MMD -MP.',
          ],
          gotchas: [
            'Definir una variable en un .h la duplica en cada .c que lo incluye: en el .h solo extern.',
            'Las funciones internas de un módulo van con static para que no choquen con otras.',
          ],
          check: [
            'make compila sin avisos y cambiar jugador.h recompila solo lo que lo incluye.',
            'nm sobre lista.o no muestra las funciones static.',
          ],
        },
        {
          id: 'jugador',
          title: 'Diseñar el struct Jugador y la posición como enum',
          why: 'Un buen struct simplifica todo lo demás. Usar enum para la posición en vez de una cadena evita errores de escritura y permite switch.',
          design: [
            'enum Posicion { BASE, ESCOLTA, ALERO, ALA_PIVOT, PIVOT }, con su conversión a texto y desde texto.',
            'struct Jugador con nombre (char[40]), dorsal, posición, partidos, puntos, rebotes y asistencias totales.',
            'Funciones: jugador_crear (reserva con malloc y devuelve el puntero), jugador_imprimir y medias por partido.',
          ],
          gotchas: [
            'Un jugador con 0 partidos daría división entre cero en las medias.',
            'Un switch sobre el enum sin default avisa con -Wswitch si falta un caso: aprovéchalo.',
          ],
          check: [
            'Convertir cada posición a texto y de vuelta devuelve la misma posición.',
            'Las medias de un jugador sin partidos salen 0 y no NaN.',
          ],
        },
        {
          id: 'entrada',
          title: 'Escribir una lectura segura de líneas y números del teclado',
          why: 'scanf deja el salto de línea en el buffer y se vuelve loco con letras. Una función propia que lea la línea entera y la convierta evita los fallos clásicos de los menús.',
          design: [
            'leer_linea(buffer, tamaño): fgets, quitar el salto y vaciar el resto si la línea era más larga.',
            'leer_entero(mensaje, mínimo, máximo): repite la pregunta hasta que el número sea válido.',
            'Tratar el fin de entrada (Ctrl+D) como salir del programa.',
          ],
          gotchas: [
            'Mezclar scanf y fgets deja líneas vacías inesperadas. Usa solo fgets.',
            'fgets devuelve NULL al final de la entrada: si no lo compruebas, el menú se repite sin fin.',
          ],
          check: [
            'Escribir letras, un número fuera de rango o una línea de 200 caracteres no rompe el menú.',
            'Pasar la entrada desde un fichero (./plantilla < entrada.txt) funciona igual que a mano.',
          ],
        },
      ],
      core: [
        {
          id: 'insertar',
          title: 'Implementar la lista enlazada: insertar ordenado por dorsal y buscar',
          why: 'La lista enlazada es el ejercicio clásico de punteros. Insertar en orden te obliga a tratar los tres casos: lista vacía, al principio y en medio o al final.',
          design: [
            'struct Nodo con un puntero a Jugador y el siguiente, oculto en lista.c.',
            'lista_insertar mantiene el orden por dorsal y rechaza un dorsal repetido.',
            'lista_buscar_dorsal y lista_buscar_nombre (sin distinguir mayúsculas).',
            'lista_tamano y lista_recorrer, que llama a una función por cada jugador.',
          ],
          gotchas: [
            'Con un puntero al puntero del nodo no hace falta tratar aparte el primer nodo.',
            'Si malloc devuelve NULL, la lista debe quedar igual que estaba.',
          ],
          check: [
            'Insertar 7, 3, 9 y 5 deja la lista en 3, 5, 7, 9.',
            'Insertar un dorsal repetido devuelve error y no cambia el tamaño.',
          ],
        },
        {
          id: 'borrar',
          title: 'Borrar jugadores y liberar la lista entera',
          why: 'Borrar es donde aparecen las fugas y los punteros colgantes. Liberar en el orden correcto y no usar memoria ya liberada es lo que valgrind vigilará.',
          design: [
            'lista_borrar(dorsal) desenlaza el nodo, libera el jugador y el nodo.',
            'lista_liberar recorre y libera todo, y deja la lista vacía.',
            'Después de free, poner el puntero a NULL donde siga visible.',
          ],
          gotchas: [
            'Leer nodo->siguiente después de free(nodo) es usar memoria liberada: guárdalo antes.',
            'Borrar el único nodo debe dejar la cabeza de la lista a NULL.',
          ],
          check: [
            'Borrar el primero, uno del medio, el último y el único funciona.',
            'valgrind --leak-check=full no muestra fugas tras dar de alta y borrar 100 jugadores.',
          ],
        },
        {
          id: 'menu',
          title: 'Montar el menú: alta, baja, buscar, listar y salir',
          why: 'El menú une todos los módulos y es donde se ve si las funciones están bien separadas: main.c no debería tocar ningún nodo.',
          design: [
            'Bucle con switch: 1 alta, 2 baja, 3 buscar, 4 listar, 5 estadísticas, 6 guardar, 0 salir.',
            'Listar en forma de tabla con las medias por partido.',
            'Al salir, preguntar si guardar los cambios y liberar todo.',
          ],
          gotchas: [
            'Salir con exit sin liberar no da fugas reales, pero valgrind las cuenta: libera antes.',
            'Un case sin break sigue con el siguiente. -Wimplicit-fallthrough te avisa.',
          ],
          check: [
            'Una sesión completa con alta, baja, búsqueda y listado funciona como esperas.',
            'Salir con 0 y con Ctrl+D libera toda la memoria.',
          ],
        },
        {
          id: 'filtrar',
          title: 'Filtrar y ordenar con punteros a función',
          why: 'Pasar el criterio como función es la forma de C de reutilizar código: el mismo filtro sirve para posición, mínimo de puntos o lo que quieras.',
          design: [
            'lista_filtrar(lista, criterio, contexto) devuelve una lista nueva con copias, o con referencias sin dueño (decide y documéntalo).',
            'Criterios: por posición y por mínimo de puntos por partido.',
            'Ordenar por puntos por partido pasando la lista a un array de punteros y usando qsort.',
            'Estadísticas de la plantilla: máximo anotador, reboteador y asistente, y medias del equipo.',
          ],
          gotchas: [
            'Si la lista filtrada comparte jugadores con la original, liberarla no debe liberar los jugadores.',
            'El parámetro de contexto (void *) es el truco de C para pasar datos extra al criterio.',
          ],
          check: [
            'Filtrar pívots y luego liberar el filtro deja la plantilla intacta.',
            'El orden por puntos por partido coincide con el que calculas a mano.',
          ],
        },
        {
          id: 'fichero',
          title: 'Guardar y cargar la plantilla en un fichero de texto',
          why: 'Guardar y cargar repasa fprintf, fscanf o fgets y la gestión de errores de ficheros. Volver a cargar lo guardado y obtener lo mismo es una prueba muy completa.',
          design: [
            'Formato de texto con una línea por jugador separada por punto y coma.',
            'Cargar valida cada línea y avisa de las incorrectas con su número.',
            'Escribir primero en un fichero temporal y renombrarlo al final, para no perder datos si algo falla.',
          ],
          gotchas: [
            'Un nombre con punto y coma rompe el formato: recházalo al dar de alta.',
            'fclose también puede fallar al escribir: comprueba su resultado.',
          ],
          check: [
            'Guardar, salir, volver a entrar y cargar deja la misma plantilla.',
            'Un fichero con una línea rota carga el resto y avisa de esa línea.',
          ],
        },
      ],
      testing: [
        {
          id: 'tests-lista',
          title: 'Probar la lista con assert en todos sus casos límite',
          why: 'Las listas fallan en los extremos: vacía, un elemento, el primero y el último. Un test por caso evita que un cambio posterior rompa algo sin avisar.',
          design: [
            'tests.c con una función por caso y un main que las llama todas.',
            'Casos: lista vacía, insertar y borrar el único, insertar al principio, en medio y al final, y dorsal repetido.',
            'Comprobar el orden recorriendo la lista y comparando con un array esperado.',
          ],
          gotchas: [
            'Los tests también deben liberar todo, o valgrind los marcará.',
            'Un test que depende del anterior oculta errores: cada uno crea su propia lista.',
          ],
          check: [
            'make test pasa sin mensajes.',
            'make valgrind ejecuta los tests sin fugas ni lecturas inválidas.',
          ],
        },
        {
          id: 'valgrind',
          title: 'Pasar valgrind y AddressSanitizer por el programa entero',
          why: 'Los errores de memoria en C a menudo no fallan: corrompen datos en silencio. valgrind y ASan los hacen visibles al momento.',
          design: [
            'Guion de entrada (entrada.txt) que recorre todas las opciones del menú.',
            'Ejecutarlo con valgrind --leak-check=full --error-exitcode=1 y con make asan.',
            'Meter a propósito un free doble y un uso tras free para ver cómo se ven.',
          ],
          gotchas: [
            'valgrind no existe en macOS moderno: usa un contenedor Linux o ASan.',
            'ASan y valgrind no se usan a la vez: son dos compilaciones distintas.',
          ],
          check: [
            'Con el guion de entrada, 0 bytes perdidos y 0 errores en valgrind.',
            'Los errores metidos a propósito se detectan con la línea exacta.',
          ],
        },
        {
          id: 'fichero-roto',
          title: 'Probar ficheros vacíos, truncados y con datos imposibles',
          why: 'Cargar un fichero es la entrada menos fiable del programa. Probarlo con datos rotos es lo que distingue un ejercicio de un programa que aguanta.',
          design: [
            'Ficheros de prueba: vacío, cortado a mitad de línea, con números negativos y con dorsales repetidos.',
            'Decidir para cada uno si se carga lo válido o se rechaza todo, y documentarlo.',
            'Ejecutar todos con ASan.',
          ],
          gotchas: [
            'Un dorsal repetido en el fichero no debe dejar la lista a medias ni con fugas.',
            'Una línea sin salto final al acabar el fichero también es válida.',
          ],
          check: [
            'Ningún fichero roto provoca una caída ni un aviso del sanitizer.',
            'Cada problema se avisa con su número de línea.',
          ],
        },
      ],
      delivery: [
        {
          id: 'readme',
          title: 'Escribir el README con el diseño de la memoria',
          why: 'En C, quién libera cada cosa es parte del diseño. Escribirlo en el README fija el concepto y te sirve de guía en los proyectos grandes.',
          design: [
            'Cómo compilar, ejecutar y pasar los tests y valgrind.',
            'Dibujo en texto de la lista y quién es dueño de cada jugador.',
            'Formato del fichero de guardado.',
          ],
          gotchas: [
            'Si filtrar devuelve referencias sin dueño, que el README lo diga claro.',
            'Pega una sesión real del menú, no una inventada.',
          ],
          check: [
            'Siguiendo solo el README se compila y se usa.',
            'Las reglas de memoria del README coinciden con el código.',
          ],
        },
        {
          id: 'extra',
          title: 'Extra: ordenar la lista con merge sort sin pasarla a un array',
          why: 'Ordenar una lista enlazada por mezcla es un ejercicio clásico de recursión y punteros, y la forma natural de ordenar listas sin memoria extra.',
          design: [
            'Partir la lista en dos con un puntero lento y uno rápido.',
            'Ordenar cada mitad de forma recursiva y mezclarlas.',
            'Recibir el comparador como puntero a función, igual que qsort.',
          ],
          gotchas: [
            'Partir mal una lista de dos elementos da una recursión infinita.',
            'Al mezclar no se reserva memoria: solo se cambian punteros.',
          ],
          check: [
            'Da el mismo orden que la versión con qsort en 1000 listas aleatorias.',
            'valgrind sin errores tras ordenar.',
          ],
        },
        {
          id: 'repaso',
          title: 'Apuntar lo aprendido sobre memoria y punteros',
          why: 'Este proyecto es el centro del repaso: dejar por escrito los errores de memoria que cometiste es lo que evita repetirlos en los proyectos de portfolio.',
          design: [
            'En las notas: malloc, free, puntero a puntero y punteros a función, con un ejemplo propio de cada uno.',
            'Lista de errores encontrados por valgrind o ASan y su causa.',
            'Qué repasar antes del tercer proyecto.',
          ],
          gotchas: [
            'No copies la chuleta: escribe tu propio ejemplo.',
            'Marca lo que aún te cuesta para practicarlo en el siguiente.',
          ],
          check: [
            'Las notas tienen al menos cinco conceptos con su ejemplo.',
            'Etiqueta v1.0 subida con todos los criterios de aceptación marcados.',
          ],
        },
      ],
    },
    done: [
      'Compila sin avisos y está separado en módulos con cabeceras',
      'valgrind sin fugas ni errores con un guion que recorre todo el menú',
      'Guardar y volver a cargar deja exactamente la misma plantilla',
      'make test cubre los casos límite de la lista y pasa',
    ],
  },
  {
    id: 'campeonato-c',
    title: 'Repaso C 3: campeonato de Fórmula 1 con árboles, colas y pilas',
    language: 'C',
    level: 'Repaso',
    domain: 'Motorsport',
    stack: ['C17', 'gcc', 'Make', 'valgrind', 'gdb'],
    templateNote: NO_TEMPLATE,
    data: 'Resultados de una temporada de Fórmula 1 de la API de Jolpica (la sucesora de Ergast), pasados a texto, o escritos a mano: calendario y posiciones de cada carrera.',
    summary: 'Programa que lleva un campeonato de F1: carga el calendario, aplica los resultados de cada carrera con su sistema de puntos, permite deshacer y saca las clasificaciones de pilotos y constructores.',
    value: 'Cierra el repaso con las estructuras de datos de la carrera: árbol binario de búsqueda, cola, pila, array que crece con realloc, recursión y punteros a función.',
    architecture: 'Módulos por estructura (arbol, cola, pila, vector) que no saben nada de F1, y un módulo campeonato que los usa. main.c lee órdenes de una línea.',
    patterns: [
      ['Estructuras genéricas con void *', 'cola, pila y vector valen para cualquier tipo'],
      ['Command', 'cada carrera aplicada se apila para poder deshacerla'],
      ['Punteros a función', 'comparadores y recorridos del árbol'],
    ],
    hub: [
      ['c', 'Memoria dinámica'],
      ['c', 'struct, enum, union y estructuras de datos'],
      ['c', 'Punteros a función, bits y genéricos'],
      ['c', 'Preprocesador y proyectos con varios archivos'],
      ['c', 'C23, seguridad y depuración'],
      ['testing', 'valgrind y sanitizers'],
    ],
    tasks: {
      setup: [
        {
          id: 'estructura',
          title: 'Organizar el proyecto con una biblioteca de estructuras y su Makefile',
          why: 'Separar las estructuras de datos del problema es lo que permite reutilizarlas y probarlas solas. Una biblioteca estática (.a) repasa cómo se enlaza en C.',
          design: [
            'Carpeta estructuras/ con arbol, cola, pila y vector, cada uno con su .h y .c.',
            'El Makefile crea libestructuras.a con ar y enlaza el programa contra ella.',
            'Objetivos all, test, asan, valgrind y clean, con dependencias automáticas.',
          ],
          gotchas: [
            'El orden en la línea de enlace importa: la biblioteca va después de los .o que la usan.',
            'Ninguna cabecera de estructuras/ debe incluir nada de F1.',
          ],
          check: [
            'make construye la biblioteca y el programa sin avisos.',
            'Las estructuras compilan y pasan sus tests sin el resto del proyecto.',
          ],
        },
        {
          id: 'formato',
          title: 'Preparar los ficheros de calendario y resultados',
          why: 'Definir el formato antes de programar evita reescribir el lector. Con una temporada real tendrás una clasificación oficial con la que comparar.',
          design: [
            'calendario.txt: una carrera por línea con ronda, nombre y fecha.',
            'Un fichero por carrera con la posición, el piloto, la escudería, si terminó y si hizo la vuelta rápida.',
            'Una temporada corta escrita a mano (3 carreras, 5 pilotos) y una real descargada.',
          ],
          gotchas: [
            'Hay pilotos que cambian de escudería a mitad de temporada: los puntos de constructores van con la escudería de esa carrera.',
            'Los puntos por vuelta rápida existieron solo algunos años. Ponlo como opción.',
          ],
          check: [
            'La temporada a mano tiene su clasificación calculada a mano al lado.',
            'La real tiene las mismas carreras que el calendario oficial.',
          ],
        },
        {
          id: 'puntos',
          title: 'Definir la tabla de puntos y los tipos del campeonato',
          why: 'Constantes, enum y structs bien elegidos hacen el resto del código obvio. Una tabla const de puntos sustituye a un switch de diez casos.',
          design: [
            'static const int PUNTOS[] = {25, 18, 15, 12, 10, 8, 6, 4, 2, 1}.',
            'enum EstadoCarrera { PENDIENTE, DISPUTADA }.',
            'struct Piloto (nombre, escudería, puntos, victorias, podios) y struct Carrera (ronda, nombre, resultados).',
            'Un macro LEN(a) para el tamaño de arrays estáticos.',
          ],
          gotchas: [
            'LEN sobre un puntero no da el tamaño del array: solo funciona con arrays de verdad.',
            'Una posición fuera de los diez primeros da 0 puntos, no un acceso fuera del array.',
          ],
          check: [
            'La suma de PUNTOS es 101.',
            'Pedir los puntos de la posición 11 o 20 devuelve 0 sin avisos del sanitizer.',
          ],
        },
      ],
      core: [
        {
          id: 'vector',
          title: 'Implementar un vector genérico que crece con realloc',
          why: 'Un array dinámico es la estructura más usada en C real. Hacerlo genérico con void * y el tamaño del elemento repasa aritmética de punteros y memcpy.',
          design: [
            'vector_crear(tamaño_elemento), vector_anadir, vector_obtener(i), vector_tamano y vector_liberar.',
            'Duplicar la capacidad cuando se llena.',
            'vector_ordenar con un comparador, que llama a qsort por dentro.',
          ],
          gotchas: [
            'Asignar el resultado de realloc al mismo puntero pierde la memoria si falla: usa uno temporal.',
            'No se puede sumar a un void *: conviértelo a char * para avanzar bytes.',
          ],
          check: [
            'Añadir 10 000 enteros y leerlos devuelve los mismos valores.',
            'valgrind sin errores tras crecer varias veces y liberar.',
          ],
        },
        {
          id: 'arbol',
          title: 'Implementar un árbol binario de búsqueda de pilotos por nombre',
          why: 'El árbol binario es el ejercicio clásico de recursión. Buscar un piloto por nombre en él es más rápido que recorrer una lista, y su recorrido en orden da los nombres ordenados.',
          design: [
            'arbol_insertar, arbol_buscar y arbol_liberar, recursivos, con un comparador de claves.',
            'arbol_recorrer_inorden(arbol, función, contexto).',
            'Altura del árbol, para ver qué pasa si los nombres llegan ordenados.',
          ],
          gotchas: [
            'Liberar un nodo antes que sus hijos pierde los hijos: postorden.',
            'Con los nombres insertados en orden alfabético el árbol se convierte en una lista. Mídelo con la altura.',
          ],
          check: [
            'El recorrido en orden sale alfabético.',
            'Buscar un piloto inexistente devuelve NULL sin errores.',
          ],
        },
        {
          id: 'cola-pila',
          title: 'Implementar una cola circular y una pila',
          why: 'La cola guarda las carreras pendientes en orden del calendario y la pila las ya aplicadas para poder deshacer. Son las dos estructuras más preguntadas en exámenes y entrevistas.',
          design: [
            'Cola circular sobre un array con índices de inicio y fin, que crece al llenarse.',
            'Pila sobre el vector del paso anterior.',
            'Operaciones que devuelven un código de error si la estructura está vacía.',
          ],
          gotchas: [
            'Al crecer la cola circular hay que copiar los elementos en orden, no tal cual están en el array.',
            'Distinguir llena de vacía cuando inicio y fin coinciden: guarda el número de elementos.',
          ],
          check: [
            'Encolar y desencolar 1000 elementos alternando mantiene el orden.',
            'Desapilar con la pila vacía devuelve error sin caerse.',
          ],
        },
        {
          id: 'aplicar',
          title: 'Aplicar una carrera: puntos, victorias, podios y constructores',
          why: 'Aquí se juntan todas las estructuras: sacar la siguiente carrera de la cola, buscar cada piloto en el árbol y sumar. Es el núcleo del programa.',
          design: [
            'carrera_siguiente saca de la cola, lee su fichero y aplica los resultados.',
            'Un piloto que no está en el árbol se da de alta.',
            'Sumar a la escudería de esa carrera para los constructores.',
            'Guardar en la pila lo necesario para deshacerla.',
          ],
          gotchas: [
            'Si el fichero de una carrera falla a mitad, no debe quedar aplicada a medias.',
            'Un abandono (DNF) no suma puntos aunque tenga posición en el fichero.',
          ],
          check: [
            'Tras las 3 carreras a mano, la clasificación coincide con la calculada a mano.',
            'Con la temporada real, el campeón y sus puntos coinciden con los oficiales.',
          ],
        },
        {
          id: 'deshacer',
          title: 'Deshacer la última carrera y sacar las clasificaciones',
          why: 'Deshacer con una pila es el patrón Command en pequeño. Las clasificaciones repasan qsort con varios criterios y punteros a función.',
          design: [
            'deshacer saca de la pila, resta lo sumado y devuelve la carrera a la cola en su sitio.',
            'Clasificación de pilotos: puntos, luego victorias, luego segundos puestos.',
            'Clasificación de constructores con el mismo esquema.',
            'Órdenes por línea: siguiente, deshacer, pilotos, constructores, piloto NOMBRE y salir.',
          ],
          gotchas: [
            'Deshacer con la pila vacía debe avisar, no restar.',
            'Para desempatar por segundos puestos necesitas guardarlos: añádelos al struct.',
          ],
          check: [
            'Aplicar y deshacer todas las carreras deja todos los puntos a 0.',
            'Deshacer y volver a aplicar da la misma clasificación.',
          ],
        },
      ],
      testing: [
        {
          id: 'tests-estructuras',
          title: 'Probar cada estructura por separado con assert',
          why: 'Si el árbol o la cola fallan, el error aparecerá lejos, en la clasificación. Probar cada estructura sola localiza el problema en minutos.',
          design: [
            'Un fichero de tests por estructura, enlazado contra libestructuras.a.',
            'Casos vacíos, de un elemento, de crecimiento y de muchos elementos.',
            'Los tests se ejecutan con make test y también con valgrind.',
          ],
          gotchas: [
            'Prueba la cola circular justo cuando el fin da la vuelta al array.',
            'Los tests de estructuras genéricas usan int y también structs, para ver que el tamaño del elemento se respeta.',
          ],
          check: [
            'make test pasa todos los ficheros de tests.',
            'make valgrind sin fugas ni errores.',
          ],
        },
        {
          id: 'memoria',
          title: 'Revisar la memoria del programa completo con valgrind y ASan',
          why: 'Con varias estructuras que se apuntan entre sí es fácil liberar dos veces o no liberar. Hay que comprobarlo con la temporada entera, no solo con los tests.',
          design: [
            'Guion de órdenes que aplica toda la temporada, deshace varias carreras y sale.',
            'Ejecutarlo con valgrind y con make asan.',
            'Decidir quién es dueño de cada piloto: el árbol, y nadie más los libera.',
          ],
          gotchas: [
            'Si el vector de la clasificación guarda punteros a pilotos del árbol, no los liberes desde ahí.',
            'Salir a mitad (Ctrl+D) también debe liberar todo.',
          ],
          check: [
            '0 bytes perdidos y 0 errores con la temporada completa.',
            'Ningún aviso de AddressSanitizer ni de UBSan.',
          ],
        },
        {
          id: 'casos-limite',
          title: 'Probar empates, carreras repetidas y pilotos desconocidos',
          why: 'Los casos límite del dominio son los que más errores dan: empates a puntos, deshacer al principio o un fichero de carrera que no existe.',
          design: [
            'Temporada de prueba con dos pilotos empatados a puntos que se desempatan por victorias.',
            'Fichero de carrera que falta y otro con un piloto repetido.',
            'Deshacer sin carreras aplicadas y siguiente sin carreras pendientes.',
          ],
          gotchas: [
            'Un piloto repetido en la misma carrera sumaría dos veces: recházalo.',
            'Si falta el fichero de una carrera, la cola no debe perderla.',
          ],
          check: [
            'Cada caso da un mensaje claro y el campeonato queda igual que antes.',
            'El desempate por victorias ordena como esperas.',
          ],
        },
      ],
      delivery: [
        {
          id: 'readme',
          title: 'Escribir el README con las estructuras y su coste',
          why: 'Explicar por qué un árbol para los pilotos y una cola para el calendario es justo lo que se pregunta en una entrevista. Escribirlo te prepara para contarlo.',
          design: [
            'Cómo compilar, ejecutar, pasar los tests y valgrind.',
            'Cada estructura con su coste de insertar, buscar y borrar.',
            'Comparación de la clasificación final con la oficial.',
          ],
          gotchas: [
            'Di qué pasa con el árbol si los nombres llegan ordenados y cómo lo evitarías.',
            'Cita de dónde salen los datos.',
          ],
          check: [
            'Siguiendo solo el README se compila y se usa.',
            'La tabla de costes coincide con la implementación.',
          ],
        },
        {
          id: 'gdb',
          title: 'Practicar gdb con la recursión del árbol',
          why: 'Ver la pila de llamadas de una función recursiva en gdb es la mejor forma de entender la recursión y de depurarla cuando falla.',
          design: [
            'Punto de ruptura en arbol_insertar con condición sobre el nombre.',
            'Usar backtrace, frame y finish para recorrer la recursión.',
            'Apuntar las órdenes en las notas del proyecto.',
          ],
          gotchas: [
            'Una recursión sin caso base acaba en desbordamiento de pila: gdb lo muestra con un backtrace enorme.',
            'Compila con -O0 para que gdb siga el código línea a línea.',
          ],
          check: [
            'Sabes ver en qué nivel de la recursión estás y con qué nodo.',
            'Las notas tienen las órdenes y para qué sirve cada una.',
          ],
        },
        {
          id: 'repaso',
          title: 'Cerrar el repaso: qué dominas y qué llevar a evstat',
          why: 'Es el último repaso antes del primer proyecto de portfolio en C. Saber qué dominas y qué no te dice qué secciones de la chuleta tener a mano en evstat.',
          design: [
            'En las notas: estructuras, recursión, realloc y punteros a función, con un ejemplo propio de cada uno.',
            'Lista de lo que todavía te cuesta y la sección de la chuleta que lo cubre.',
            'Etiqueta v1.0 con todos los criterios de aceptación marcados.',
          ],
          gotchas: [
            'Sé sincero con lo que te cuesta: es lo que más rinde repasar.',
            'No dejes el proyecto con avisos del compilador pendientes.',
          ],
          check: [
            'Las notas tienen al menos cinco conceptos con su ejemplo.',
            'git status limpio y la etiqueta v1.0 subida.',
          ],
        },
      ],
    },
    done: [
      'Las estructuras están en una biblioteca sin nada de F1 y con sus propios tests',
      'La clasificación final de la temporada real coincide con la oficial',
      'Aplicar y deshacer todas las carreras deja los puntos a 0',
      'valgrind y ASan sin errores con la temporada completa',
    ],
  },
]
