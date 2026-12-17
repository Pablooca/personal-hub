import type { RoadmapProject } from './types.ts'

/** Figures measured on the 2024-25 NBA season of SportsDataverse. */
export const BOXLAB_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y dejar la plantilla en Python puro',
      why: 'Es el primer repositorio que verá quien te evalúe, así que la base debe ser impecable: una orden para instalar y otra para comprobar todo. La plantilla ya lo trae, pero arrastra código nativo que aquí solo estorba.',
      design: [
        'Crear con gh desde template-python-hpc, ejecutar scripts/rename.py boxlab y después borrar native/, los .pyx, CMake y el Dockerfile.',
        'Build con uv_build en lugar de scikit-build-core. Un punto de entrada: boxlab.',
        'Dependencias: polars y pydantic. La CLI, con argparse: menos que explicar y nada que actualizar.',
        'Estructura: sources.py, schema.py, quality.py, metrics.py, report.py y cli.py. Cada uno solo importa a los anteriores.',
      ],
      gotchas: [
        'Ejecuta rename.py antes de borrar nada: necesita el paquete original para renombrarlo.',
        'El CI de la plantilla compila código nativo y construye una imagen. Quita esos trabajos o el primer push saldrá en rojo.',
        'Añade data/ a .gitignore antes de la primera descarga. Un parquet dentro de un commit se queda en la historia para siempre.',
      ],
      check: [
        'make check en verde en un clon nuevo, sin compilador instalado.',
        'uv run boxlab --version imprime la versión del paquete.',
        'El CI tarda menos de 2 minutos.',
      ],
    },
    {
      id: 'fuentes',
      title: 'Documentar las fuentes y fijar una muestra de datos',
      why: 'Los tests no pueden depender de que una web funcione hoy. Y quien lea el repositorio querrá saber de dónde salen los datos y si puedes usarlos. Las dos cosas se resuelven con un documento y una muestra pequeña.',
      design: [
        'docs/fuentes.md con dos fuentes: box scores de la NBA de SportsDataverse (parquet, CC BY 4.0) y de la Euroliga (JSON de live.euroleague.net).',
        'Por cada una: dirección, grano de la fila, significado de las columnas que usas, unidades y condiciones de uso.',
        'Muestra en tests/data: 4 partidos de la NBA y 2 de la Euroliga, elegidos por sus rarezas (prórroga, jugador que no juega, datos de equipo).',
        'Un script que regenera la muestra, para que nadie tenga que fiarse de tus recortes.',
      ],
      gotchas: [
        'La API de la Euroliga no está documentada ni tiene condiciones claras. Guarda lo que descargas, pide poco y no republiques: en los tests, usa una muestra inventada con su misma forma.',
        'En la NBA, season 2025 es la temporada 2024-25. En la Euroliga, E2024 es esa misma. Escribe la equivalencia.',
        'En el archivo de la NBA, el All-Star de 2025 figura como liga regular (season_type 2). Solo los equipos con identificador de 1 a 30 son reales.',
      ],
      check: [
        'Borrar la muestra y regenerarla da los mismos archivos.',
        'Los tests pasan con la red desconectada.',
        'Alguien que no conoce el proyecto puede decir qué es una fila leyendo solo el documento.',
      ],
    },
    {
      id: 'contrato',
      title: 'Definir el modelo común de box score',
      why: 'Cada liga llama distinto a lo mismo. Si las métricas conocen esos nombres, añadir una tercera fuente obliga a tocarlo todo. Un modelo propio en el centro deja el problema en los bordes.',
      design: [
        'Una tabla player_game: liga, temporada, partido, fecha, equipo, rival, jugador, segundos jugados, puntos, tiros de 2 y de 3 (anotados e intentados), tiros libres, rebotes, asistencias, pérdidas, robos, tapones y faltas.',
        'Otra, team_game, con el marcador y lo que no es de ningún jugador: pérdidas y rebotes de equipo.',
        'Tipos y nulos declarados en schema.py, en un solo sitio. Los identificadores son texto, con la liga delante.',
        'Decisión: guardar tiros de 2 y de 3 por separado. La NBA da el total y los triples; la conversión se hace en el adaptador.',
        'Segundos enteros, no minutos con decimales ni textos.',
      ],
      gotchas: [
        'Un jugador que no juega y uno que juega 0 segundos no son lo mismo. El primero no tiene fila o la tiene marcada; nunca un cero que entre en una media.',
        'Existen jugadores con puntos y 0 minutos (tres casos en 2024-25): la NBA de ESPN redondea. No los descartes por «imposibles».',
        'Nulo significa «no se sabe». Rellenar con cero convierte un dato perdido en un partido malo.',
      ],
      check: [
        'mypy estricto en verde y el esquema usado en la lectura y en la escritura.',
        'Un test falla si alguien cambia un tipo del esquema sin actualizar el documento.',
        'Los seis partidos de la muestra caben en el modelo sin campos especiales por liga.',
      ],
    },
  ],
  core: [
    {
      id: 'adaptadores',
      title: 'Implementar los adaptadores de NBA y Euroliga',
      why: 'Son la frontera con el mundo: cada uno traduce una fuente al modelo común y nadie más sabe cómo venían los datos. Es el patrón que más vas a usar en ingeniería de datos.',
      design: [
        'Una interfaz Source (Protocol) con un método que recibe temporada o partido y devuelve las dos tablas del modelo. Dos implementaciones.',
        'Descargar y traducir van separados: la traducción es una función pura de bytes a tablas, que es lo que se prueba.',
        'Caché en disco con el archivo original, sin tocar. Se escribe en un temporal y se renombra al terminar.',
        'Leer el parquet con Polars pidiendo solo las columnas necesarias.',
        'Las columnas que faltan producen un error que nombra la columna y la fuente.',
      ],
      gotchas: [
        'La Euroliga rellena los códigos con espacios («P012099   ») y escribe DNP en el campo de minutos.',
        'Su lista de jugadores termina con una fila de equipo, sin identificador y con minutos nulos. Tiene los rebotes y pérdidas de equipo: a team_game, no a la basura.',
        'Un partido inexistente responde 200 con el cuerpo vacío. Comprueba el contenido y no solo el código.',
        'En la NBA, turnovers no incluye las pérdidas de equipo y total_turnovers sí. Difieren en más de la mitad de las filas.',
      ],
      check: [
        'Los puntos de los jugadores suman el marcador en todos los partidos de la muestra.',
        'En una temporada completa de la NBA salen 30 equipos. Dos tienen 83 partidos: los finalistas de la Copa.',
        'Con la caché llena, la segunda ejecución no hace ninguna petición.',
      ],
    },
    {
      id: 'calidad',
      title: 'Implementar la validación con cuarentena',
      why: 'Una fila mala no debe parar una temporada entera, pero tampoco colarse en un ranking. Apartarla con su motivo permite seguir y, además, enseñar exactamente qué falló. Es justo lo que se pregunta en una entrevista de datos.',
      design: [
        'Tres niveles: esquema (para la ejecución), fila (cuarentena de la fila) y partido (cuarentena del partido entero).',
        'Reglas de fila: anotados no mayor que intentados, nada negativo y segundos dentro de lo posible.',
        'Reglas de partido: dos equipos, la suma de jugadores coincide con el marcador, y los minutos suman 5 jugadores por la duración.',
        'Cada regla es un nombre y una expresión de Polars, en una lista. Añadir una es añadir una línea.',
        'Resultado: válidas, rechazadas con su motivo y un resumen con recuentos por regla.',
      ],
      gotchas: [
        'La suma de minutos no cuadra al segundo, porque la NBA de ESPN redondea a minutos enteros. Pon una tolerancia y di cuál.',
        'Una comparación con nulos da nulo, no falso: una regla puede dejar pasar justo lo que querías cazar. Decide qué pasa con los nulos en cada una.',
        'Si una fila rompe tres reglas, el resumen debe contarla una vez como rechazada y tres como incumplimientos.',
      ],
      check: [
        'Un test por regla, con la fila mínima que la incumple y el motivo esperado.',
        'Entradas = válidas + rechazadas, siempre.',
        'Con la temporada 2024-25, menos del 1 % rechazado. Si sale más, seguramente falla la regla y no el dato.',
      ],
    },
    {
      id: 'metricas',
      title: 'Implementar eFG%, TS%, posesiones y ratings',
      why: 'Es el corazón del proyecto y lo que un analista comprobará primero. Las fórmulas son cortas; lo difícil es el orden de las operaciones y saber qué es estimado.',
      design: [
        'metrics.py con expresiones de Polars puras: reciben una tabla y añaden columnas. Sin lectura ni formato.',
        'eFG%, TS%, uso, y porcentajes de rebote, asistencia y pérdida. Por equipo, ataque, defensa y net rating.',
        'Posesiones estimadas con el coeficiente 0,44 para los tiros libres, guardado como constante con nombre. Es un ajuste de la NBA: para la Euroliga, indícalo como aproximación.',
        'Las dos posesiones de un partido se promedian entre los dos equipos: reales, casi siempre difieren como mucho en una o dos.',
        'Agregar siempre sumando y dividiendo al final.',
      ],
      gotchas: [
        'La media de los eFG% de cada partido no es el eFG% de la temporada. Con más de 300 tiros, hay un caso real con 9 puntos de diferencia.',
        'Cero tiros da una división entre cero, y Polars devuelve NaN, que contamina las medias y se ordena como el mayor. Conviértelo en nulo.',
        'La estimación acierta de media (0,4 posesiones de más en la NBA 2024-25), pero en un partido suelto falla hasta en 5. No des un rating de un partido con decimales.',
        'El uso necesita los minutos del equipo, con prórroga incluida. No supongas 240.',
      ],
      check: [
        'Liga regular 2024-25 de la NBA: eFG% de 0,543 y TS% de 0,576, con tres decimales.',
        'Los cinco primeros equipos por net rating coinciden con los de una web de referencia, aunque varíe el decimal.',
        'La suma de los net ratings ponderada por posesiones es cero.',
      ],
    },
    {
      id: 'ranking',
      title: 'Implementar rankings con mínimos y contexto',
      why: 'Un ranking sin filtro lo lidera alguien que metió su único tiro. Poner un mínimo razonable, y decirlo, es la diferencia entre una tabla y un análisis.',
      design: [
        'Ranking por cualquier métrica, con mínimo de intentos o de minutos. Valor por defecto por métrica, visible en la salida.',
        'Además del valor: volumen, percentil en la liga y diferencia con la media.',
        'Intervalo de confianza para los porcentajes, con el método de Wilson.',
        'Filtros de temporada, liga, equipo y últimos N partidos.',
        'Los mínimos se calculan sobre lo filtrado, no sobre la temporada entera.',
      ],
      gotchas: [
        'Un jugador traspasado tiene varios equipos. Decide si es una fila o varias: lo habitual es una con el total y el detalle aparte.',
        'En los empates, el orden de Polars puede variar entre ejecuciones. Añade el identificador como último criterio.',
        'Wilson vale para porcentajes de aciertos. eFG% no lo es, porque un triple cuenta 1,5: no le pongas ese intervalo.',
      ],
      check: [
        'Nadie con menos del mínimo aparece, y la salida dice cuántos se han quedado fuera.',
        'Dos ejecuciones seguidas dan exactamente el mismo archivo.',
        'Un jugador traspasado real suma lo mismo que sus dos equipos.',
      ],
    },
    {
      id: 'cli',
      title: 'Implementar la CLI con salida para personas y para programas',
      why: 'Es por donde entra todo el mundo. Una CLI que se porta bien en una tubería y explica sus errores dice más de ti que cualquier lista de tecnologías.',
      design: [
        'Cuatro órdenes: fetch, validate, metrics y rank. Cada una hace una cosa y lee lo que dejó la anterior.',
        'Formatos: tabla (por defecto), json y csv. Los datos por stdout y los mensajes por stderr.',
        'Códigos de salida: 0 bien, 1 error de datos o red, 2 uso incorrecto y 3 si hubo filas en cuarentena y se pidió --strict.',
        'La CLI solo conecta piezas: ningún cálculo vive en cli.py.',
      ],
      gotchas: [
        'Cerrar la tubería (boxlab rank | head) lanza BrokenPipeError. Trátalo, sin traza.',
        'JSON no admite NaN ni infinito, y Python los escribe igualmente. Que falle el test, no quien lo lea.',
        'Un nombre como Jokić ocupa más bytes que columnas. Alinea por caracteres y escribe siempre en UTF-8.',
      ],
      check: [
        'boxlab rank --metric ts --min-fga 300 --format json | jq length funciona.',
        'Un argumento incorrecto sale con 2 y una frase útil.',
        'Ninguna ejecución normal muestra una traza de Python.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-metricas',
      title: 'Probar las métricas con casos calculados a mano',
      why: 'Si el test usa la misma fórmula que el código, solo comprueba que sabes copiar. Necesitas valores de otra procedencia: a mano, de una web o de una propiedad que siempre se cumple.',
      design: [
        'Tabla parametrizada con 8 a 10 líneas de box score y su resultado calculado a mano.',
        'Casos límite: cero tiros, solo tiros libres, solo triples y un partido con dos prórrogas.',
        'Propiedades con Hypothesis: eFG% entre 0 y 1,5, añadir un triple anotado nunca baja el eFG% si era menor que 1,5, y duplicar todo no cambia ningún porcentaje.',
        'Una prueba de oro con la temporada real, marcada como lenta.',
      ],
      gotchas: [
        'TS% puede pasar de 1: un 2+1 convertido da 3 / (2 x 1,44) = 1,04. No lo limites.',
        'Hypothesis generará más anotados que intentados. Construye primero los intentos y saca de ellos los aciertos.',
        'Compara decimales con tolerancia, y pon los esperados con los decimales que de verdad conoces.',
      ],
      check: [
        'Cambiar 0,44 por 0,4 o sumar mal los triples rompe un test.',
        'Cobertura del 95 % en metrics.py y quality.py.',
        'La suite rápida tarda menos de 5 segundos.',
      ],
    },
    {
      id: 'tests-fuentes',
      title: 'Probar los adaptadores con respuestas reales y rotas',
      why: 'Las fuentes cambiarán sin avisar. Estos tests no lo evitan, pero hacen que el error diga qué cambió en vez de aparecer tres capas más abajo.',
      design: [
        'Un servidor HTTP local de prueba que devuelve la muestra y también los fallos: 404, 500, cuerpo vacío, JSON cortado y respuesta lenta.',
        'Una batería común para las dos fuentes: mismas comprobaciones sobre el modelo resultante.',
        'Una prueba aparte, semanal en el CI, contra las fuentes de verdad. Si falla, avisa y no bloquea.',
      ],
      gotchas: [
        'No simules la función que descarga: probarías tu simulacro. El servidor local ejercita también tiempos máximos y códigos.',
        'GitHub desactiva los flujos programados de un repositorio público tras 60 días sin actividad.',
        'Las esperas entre reintentos deben poder inyectarse, o la suite tardará medio minuto.',
      ],
      check: [
        'Quitar una columna de la muestra da un error que la nombra.',
        'Interrumpir una descarga no deja un archivo a medias en la caché.',
        'Todo pasa sin conexión, salvo la prueba semanal.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Medir 20 temporadas y comparar formatos',
      why: 'Saber cuánto tarda y cuánto ocupa te permite justificar Parquet y Polars con cifras propias. Es una página corta y muy fácil de defender.',
      design: [
        'Un script que procesa 1, 5 y 20 temporadas, y mide tiempo y memoria máxima.',
        'Comparar leer CSV y leer Parquet, y pedir todas las columnas frente a solo las necesarias.',
        'Perfil con py-spy o cProfile antes de tocar nada.',
        'Resultados en un archivo generado, con equipo y versiones.',
      ],
      gotchas: [
        'La primera lectura viene del disco y las siguientes de la memoria del sistema. Di cuál mides.',
        'Polars usa todos los núcleos. Para comparar con justicia, fija el número de hilos.',
        'No optimices lo que tarda 50 ms. Escribir «no hizo falta» también es un resultado.',
      ],
      check: [
        'Tabla con mediana de 5 ejecuciones en el README.',
        'Procesar 20 temporadas de box scores tarda menos de 5 segundos sin contar descargas. Si no, explica qué domina.',
        'La medida se repite con una orden.',
      ],
    },
  ],
  delivery: [
    {
      id: 'informe',
      title: 'Publicar un informe que responda una pregunta',
      why: 'Una herramienta sin conclusión no demuestra que sepas de baloncesto. Elige una pregunta concreta y contéstala con tus propios datos. Será lo único que muchos leerán.',
      design: [
        'Propuesta: ¿en qué se diferencia el estilo de la Euroliga del de la NBA? Ritmo, peso del triple, pérdidas y tiros libres.',
        'Una página con tres gráficas y un párrafo por gráfica, generada por un script.',
        'Cada gráfica dice la muestra, el periodo y la fuente.',
        'Un apartado breve con lo que los datos no permiten afirmar.',
      ],
      gotchas: [
        'Los partidos duran 48 y 40 minutos. Compara por 100 posesiones, nunca por partido.',
        'La línea de triple tampoco está a la misma distancia. Menciónalo antes de sacar conclusiones.',
        'Que dos cosas ocurran a la vez no dice cuál causa cuál. Cuida los verbos.',
      ],
      check: [
        'Una orden regenera la página con las mismas cifras.',
        'Alguien que sabe de baloncesto y no programa entiende las tres conclusiones.',
        'Ninguna cifra está escrita a mano.',
      ],
    },
    {
      id: 'ci',
      title: 'Completar el CI y publicar el paquete',
      why: 'Que se pueda instalar con una orden convierte un ejercicio en una herramienta. El CI demuestra que seguirá funcionando.',
      design: [
        'Trabajos: lint y tipos, tests en Linux, macOS y Windows, y construcción del paquete.',
        'Instalar el paquete construido en un entorno limpio y ejecutar boxlab --help.',
        'Publicar al crear una etiqueta, con credenciales temporales (OIDC) y sin contraseñas guardadas.',
        'Acciones fijadas por hash y permisos mínimos.',
      ],
      gotchas: [
        'Comprueba que el nombre está libre en PyPI antes de ponerlo en el README. Si no lo está, instala desde GitHub.',
        'Probar el código del repositorio no prueba el paquete: puede faltar un archivo.',
        'En Windows, la consola puede no estar en UTF-8. Es donde fallarán los nombres con tilde.',
      ],
      check: [
        'uvx boxlab --help, o su equivalente desde GitHub, funciona en otro ordenador.',
        'Los tres sistemas en verde.',
        'Una etiqueta crea la versión con sus notas.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README y revisar la checklist de portfolio',
      why: 'Quien contrata dedica un minuto. En ese minuto debe ver qué hace, que funciona y que sabes explicarlo.',
      design: [
        'Orden: una frase, una captura, la conclusión del informe, instalación, ejemplos, calidad de los datos, decisiones y límites.',
        'Tabla de métricas con su fórmula y si son exactas o estimadas.',
        'Diagrama de las capas en Mermaid.',
        'Cita de las fuentes tal como pide su licencia.',
      ],
      gotchas: [
        'No copies la salida a mano en el README: se queda vieja. Que la genere un script y que el CI compruebe que coincide.',
        'Evita nombres de jugadores en el primer ejemplo. Envejece peor que un equipo o una liga.',
      ],
      check: [
        'Una persona ajena lo instala y saca un ranking en menos de 5 minutos.',
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
