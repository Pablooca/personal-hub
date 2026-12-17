import type { RoadmapProject } from './types.ts'

/** Timings measured on an Apple M4 with the 243,159 possessions of the 2024-25 NBA regular season. */
export const POSSIM_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y separar modelo, motor y evaluación',
      why: 'En los proyectos de modelos todo acaba en un cuaderno donde nada se puede probar. Separar el motor de simulación del modelo que lo alimenta te permite cambiar cualquiera de los dos y saber cuál mejoró.',
      design: [
        'Crear desde template-python-hpc con su parte nativa: aquí sí hacen falta C, Cython y CUDA.',
        'Paquetes: data (lectura), features (variables), models (probabilidades por posesión), engine (simulación) y evaluation (medidas).',
        'Contrato entre modelo y motor: una matriz de probabilidades de 0 a 4 puntos por equipo y situación. Nada más.',
        'Sustituir el kernel de ejemplo (axpy) por uno vacío con la firma del motor.',
        'Configuración de cada experimento en un archivo, guardada junto a su resultado.',
      ],
      gotchas: [
        'Lo que aporta este proyecto es el motor y la evaluación honesta. Una red neuronal alargaría el trabajo y taparía las dos cosas: déjala fuera.',
        'Sin GPU propia, decide ya dónde compilarás y medirás la parte de CUDA (Colab o una máquina por horas). Todo lo demás debe funcionar sin ella.',
      ],
      check: [
        'make check y make native en verde con el kernel vacío.',
        'engine no importa nada de models ni de data, comprobado por import-linter.',
        'Instalar sin CUDA funciona y lo dice con un mensaje claro.',
      ],
    },
    {
      id: 'datos',
      title: 'Preparar el conjunto de posesiones y sus cortes temporales',
      why: 'La evaluación solo vale si nadie ha visto el futuro. Fijar los cortes antes de entrenar nada te protege de ti mismo: luego siempre hay una buena razón para moverlos.',
      design: [
        'Posesiones de la NBA de SportsDataverse: equipos, puntos, segundos, marcador y quintetos.',
        'Cortes por temporada: entrenar, elegir y probar. El de prueba se abre una vez, al final.',
        'Estado antes de cada posesión: periodo, segundos restantes, diferencia y quién tiene el balón.',
        'Se filtran partidos de exhibición y de pretemporada por el prefijo del identificador (002 es liga regular y 004, playoffs).',
        'Un script descarga, comprueba la huella y deja un parquet por temporada.',
      ],
      gotchas: [
        'margin_at_change y las columnas de secuencia describen lo que pasa durante o después de la posesión. Reconstruye tú el marcador previo, o tendrás una fuga.',
        'Los minutos de la basura distorsionan las tasas. Quítalos para entrenar y déjalos para simular el final.',
        'Hay 588 filas de liga regular que no cuentan como posesión, todas sin puntos. Fuera, o inflarás los ceros.',
      ],
      check: [
        'El marcador reconstruido coincide con el final en el 100 % de los partidos.',
        'Media de 1,15 puntos por posesión en la liga regular 2024-25.',
        'Un test falla si una variable usa información posterior a la posesión.',
      ],
    },
    {
      id: 'referencias',
      title: 'Implementar los modelos de referencia y las medidas',
      why: 'Sin una referencia, cualquier cifra parece buena. Un Elo de diez líneas ya acierta casi dos de cada tres partidos: ese es el listón, y cuesta más superarlo de lo que parece.',
      design: [
        'Tres referencias previas al partido: siempre 50 %, la frecuencia de victoria local y Elo.',
        'Para durante el partido: una tabla con la frecuencia de victoria según diferencia y tiempo restante.',
        'Medidas: Brier, log loss y curva de calibración, todas con intervalo por bootstrap.',
        'El bootstrap remuestrea partidos, no posesiones: las de un mismo partido no son independientes.',
        'Las medidas viven en evaluation, y todos los modelos pasan por la misma función.',
      ],
      gotchas: [
        'En la NBA 2024-25, el Elo da un Brier de 0,21 tras los 300 primeros partidos. Si tu primer modelo baja de 0,17, busca la fuga antes de celebrarlo.',
        'log loss es infinito si dices 0 y ocurre. Limita las probabilidades y di a cuánto.',
        'Evaluar cada posesión de un partido como si fuera un dato infla la muestra por cien.',
      ],
      check: [
        'Los valores de Elo se repiten con una semilla fija y están en el repositorio.',
        'Un modelo que conoce el resultado da Brier 0, y uno constante en 0,5 da 0,25 exacto.',
        'La tabla de referencias se genera con una orden.',
      ],
    },
  ],
  core: [
    {
      id: 'modelo-posesion',
      title: 'Implementar el modelo de puntos por posesión',
      why: 'La simulación no sabe de baloncesto: repite lo que le dicen. Este modelo decide cuánto sabe el sistema, y conviene que sea sencillo, estable y explicable.',
      design: [
        'Resultado de una posesión: 0, 1, 2, 3 o 4 puntos o más. Cinco probabilidades que suman 1.',
        'Combinar ataque propio, defensa rival y ventaja de campo en una regresión multinomial con regularización.',
        'Al principio de temporada, partir de la media de la liga y de la temporada anterior, y dejar que los datos pesen poco a poco.',
        'Interfaz ProbabilityModel (Strategy): media de liga, por equipos y por quintetos comparten la misma salida.',
        'El ritmo (posesiones por partido) se modela aparte, también con su incertidumbre.',
      ],
      gotchas: [
        'Las fuerzas de los equipos cambian dentro del año. Da más peso a lo reciente y elige cuánto con el conjunto de validación, no con el de prueba.',
        'La ventaja de campo de hoy es menor que la de los libros: en 2024-25 ganó el local el 54 %, con 1,6 puntos de media. Estímala.',
        'Una lesión importante no está en los datos. Escríbelo como límite en vez de disimularlo.',
      ],
      check: [
        'Las probabilidades suman 1 y ninguna es negativa, probado con entradas al azar.',
        'Sobre validación mejora a la media de liga en log loss por posesión, con su intervalo.',
        'Los coeficientes de los cinco mejores ataques tienen sentido para quien sigue la liga.',
      ],
    },
    {
      id: 'motor-numpy',
      title: 'Implementar el motor de referencia en NumPy',
      why: 'Es la versión que todo el mundo entiende y la que dirá si las rápidas están bien. También enseña algo importante: a veces la mejora de algoritmo gana a la de lenguaje.',
      design: [
        'simulate(estado, probabilidades, n, semilla) devuelve la distribución del margen y la probabilidad de victoria con su error.',
        'Dos modos: solo resultado final, con una multinomial por partido, y posesión a posesión, necesario si las probabilidades dependen del marcador.',
        'Prórrogas hasta deshacer el empate.',
        'Semillas derivadas con SeedSequence: un flujo por bloque.',
        'Memoria acotada: se simula en bloques de tamaño fijo.',
      ],
      gotchas: [
        'La multinomial resolvió un millón de partidos en 0,4 s, frente a 2,6 s estimados eligiendo posesión a posesión en NumPy. Mide esto antes de escribir una línea de C.',
        'Con posesiones independientes y equipos iguales, la desviación del margen sale 16,9. La real de 2024-25 fue 15,9 aun con equipos desiguales: el modelo exagera la varianza. Investiga por qué.',
        'En torno al 2,3 % de las simulaciones empatan. Olvidar la prórroga sesga justo los partidos igualados.',
      ],
      check: [
        'Equipos iguales en pista neutral: 50 % dentro de dos errores estándar.',
        'La media y la varianza simuladas coinciden con las calculadas con la fórmula.',
        'Misma semilla, mismo resultado, sea cual sea el tamaño del bloque.',
      ],
    },
    {
      id: 'motor-c',
      title: 'Implementar el motor en C con Cython y OpenMP',
      why: 'Aquí se gana la velocidad para lo interesante: simular estados que cambian con el marcador y recalcular la probabilidad tras cada posesión. Es el caso que NumPy no puede vectorizar bien.',
      design: [
        'Núcleo en C sin dependencias de Python: recibe las probabilidades acumuladas y un estado inicial, y devuelve recuentos.',
        'Generador propio y pequeño (xoshiro256++), con un estado por hilo y saltos que garantizan que no se solapan.',
        'Elegir el resultado comparando con las acumuladas, sin saltos condicionales.',
        'OpenMP sobre partidos. Cada hilo acumula en lo suyo y se suma al final.',
        'Enlace en Cython con memoryviews y el GIL suelto. La validación de tamaños se hace en Python, antes de entrar.',
      ],
      gotchas: [
        'rand() no sirve: ni es rápido, ni bueno, ni seguro entre hilos.',
        'Contadores de varios hilos en la misma línea de caché se frenan entre sí. Usa variables locales.',
        'Para que el resultado no dependa del número de hilos, la semilla va con el bloque de partidos y no con el hilo.',
        'En macOS, OpenMP no viene con el compilador de Apple.',
      ],
      check: [
        'Un millón de partidos en un hilo en torno a 0,13 s en un M4. Con probabilidades fijas solo es 3 veces mejor que la multinomial: dilo así.',
        'Con 1, 2 y 8 hilos, exactamente el mismo resultado.',
        'C y NumPy coinciden dentro de tres errores estándar en 100 configuraciones al azar.',
      ],
    },
    {
      id: 'motor-cuda',
      title: 'Implementar el motor en CUDA para muchos escenarios',
      why: 'Una GPU no compensa para un partido. Sí para recalcular una temporada completa con miles de combinaciones de parámetros, que es lo que pide una buena calibración.',
      design: [
        'Mismo contrato que el motor de CPU y el mismo formato de entrada.',
        'Generador basado en contador (Philox): cada hilo calcula su número a partir de la posición, sin guardar estado.',
        'Un lote son muchos escenarios por muchas repeticiones. Las sumas se reducen en la GPU y solo viajan los recuentos.',
        'Selección del motor con una Factory: cuda, native o numpy, según lo disponible y el tamaño del lote.',
      ],
      gotchas: [
        'Philox y xoshiro no dan los mismos números. Se comparan distribuciones, no valores.',
        'Las prórrogas hacen que unos hilos terminen antes que otros. Simúlalas en una segunda pasada solo con los empatados.',
        'Medir sin sincronizar mide lo que tarda en encolarse el trabajo.',
        'El CI compila esta parte, pero no la ejecuta. Dilo en el README.',
      ],
      check: [
        'Coincide con la CPU dentro de tres errores estándar en los mismos 100 casos.',
        'Gráfica de tiempo frente a tamaño del lote, con el punto a partir del cual compensa la GPU.',
        'Un perfil de Nsight Systems muestra que las copias no dominan.',
      ],
    },
    {
      id: 'probabilidad-viva',
      title: 'Calcular la probabilidad de victoria durante el partido',
      why: 'Es la aplicación más vistosa y la más fácil de comprobar: la curva de un partido que todos vieron. También la que separa un modelo bien hecho de uno que solo acierta antes del salto inicial.',
      design: [
        'Entrada: marcador, segundos, periodo, posesión y fuerza previa de los equipos.',
        'Posesiones restantes según el tiempo y el ritmo, con su variabilidad.',
        'Últimos dos minutos con reglas propias: faltas intencionadas, más triples y posesiones más cortas.',
        'Una tabla precalculada para lo habitual y simulación directa para los finales igualados.',
      ],
      gotchas: [
        'Con 5 segundos y balón propio, la posesión lo es todo. Ignorar quién la tiene arruina justo lo que más se mira.',
        'Una curva que salta medio punto por puro azar parece rota. Usa los mismos números aleatorios en estados vecinos.',
        'Al acabar debe valer 0 o 1 exactos.',
      ],
      check: [
        'Calibrada por tramos de tiempo, y no solo en conjunto.',
        'Mejora a la tabla de frecuencias en Brier, con intervalo que no incluye el cero.',
        'La curva de tres partidos conocidos cuenta lo que pasó.',
      ],
    },
    {
      id: 'temporada',
      title: 'Simular la temporada y las clasificaciones',
      why: 'De partidos sueltos a la pregunta que se hace un club: qué opciones hay de acabar entre los seis primeros. Aquí se nota si el sistema propaga bien la incertidumbre.',
      design: [
        'Entrada: calendario, resultados hasta hoy y modelo. Salida: distribución de victorias y probabilidad de cada puesto.',
        'En cada repetición se sortea primero la fuerza de cada equipo, y después los partidos.',
        'Desempates como una lista de reglas (Strategy), con las principales de la NBA y las omitidas por escrito.',
        'Progreso visible y cancelación limpia.',
      ],
      gotchas: [
        'Si la fuerza es fija en todas las repeticiones, las probabilidades salen demasiado seguras. Es el error más repetido en estas webs.',
        'La final de la Copa NBA no cuenta para la clasificación, aunque aparezca como liga regular.',
        'Los desempates entre tres o más equipos no se resuelven de dos en dos.',
      ],
      check: [
        'Simular desde enero una temporada pasada y comparar con el final: los intervalos del 80 % contienen unos 24 de 30 equipos.',
        'Las probabilidades de cada puesto suman 1 por equipo y por puesto.',
        '10 000 temporadas completas en menos de 10 segundos con el motor en C.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-estadisticos',
      title: 'Escribir tests para un programa que usa el azar',
      why: 'Un test que falla uno de cada veinte días se acaba ignorando. Probar simulaciones exige decidir qué diferencia es azar y cuál es un fallo.',
      design: [
        'Semilla fija en todos los tests del CI. Un trabajo nocturno usa semillas nuevas.',
        'Comparar con resultados exactos donde existan: pocas posesiones se pueden calcular por convolución.',
        'Tolerancias calculadas a partir del error estándar, nunca a ojo.',
        'Propiedades: mejorar a un equipo no baja su probabilidad, e intercambiarlos da la complementaria.',
      ],
      gotchas: [
        'Con 100 comparaciones a tres errores estándar, esperas alguna fuera de vez en cuando. Corrige por el número de pruebas.',
        'Actualizar NumPy puede cambiar los números con la misma semilla. No guardes valores exactos de su generador.',
      ],
      check: [
        'Mil ejecuciones nocturnas sin un fallo falso.',
        'Un sesgo del 0,5 % introducido a propósito se detecta.',
        'La convolución exacta y los motores coinciden.',
      ],
    },
    {
      id: 'sanitizers',
      title: 'Pasar sanitizers y probar el enlace nativo',
      why: 'Un fallo de memoria en la extensión no da una excepción: tira el proceso entero o, peor, cambia un número. Hay que cazarlo antes.',
      design: [
        'ASan y UBSan sobre los tests en C, y TSan con OpenMP tratado con cuidado.',
        'Desde Python: tipos equivocados, arrays no contiguos, vacíos, de solo lectura y probabilidades que no suman 1.',
        'Llamar al motor desde varios hilos de Python a la vez.',
        'Ruedas para Linux y macOS con cibuildwheel, probadas tras instalarlas.',
      ],
      gotchas: [
        'TSan no entiende la sincronización de la biblioteca OpenMP de GCC y avisa de carreras falsas. Usa la de LLVM con su soporte, o prueba el núcleo con pthreads.',
        'Para usar ASan desde Python hay que cargarlo antes que el intérprete.',
      ],
      check: [
        'Cero avisos, sin lista de excepciones o con cada una explicada.',
        'Ninguna entrada inválida llega a C: todas dan ValueError.',
        'Interrumpir con Ctrl+C una simulación larga responde en menos de un segundo.',
      ],
    },
    {
      id: 'evaluacion',
      title: 'Hacer la evaluación final con el conjunto reservado',
      why: 'Es el momento de la verdad y solo ocurre una vez. Un resultado modesto contado con rigor impresiona más a quien contrata que un 90 % imposible.',
      design: [
        'Congelar el código con una etiqueta antes de abrir los datos de prueba.',
        'Tabla con todos los modelos y referencias: Brier, log loss e intervalo.',
        'Diferencia frente a Elo con bootstrap emparejado por partido.',
        'Análisis de errores: dónde falla más (inicio de temporada, bajas, playoffs).',
      ],
      gotchas: [
        'Si tras verlo cambias algo, ese conjunto ya es de validación. Necesitas otro, o contarlo.',
        'La mejora puede no ser significativa. Publícalo igual.',
        'No compares con las cuotas de apuestas sin quitar antes el margen de la casa.',
      ],
      check: [
        'La evaluación se ejecuta con una orden sobre la etiqueta.',
        'El README dice la cifra, el intervalo y la referencia en la misma frase.',
        'Hay una ficha del modelo: para qué sirve, con qué datos y cuándo no usarlo.',
      ],
    },
    {
      id: 'perfil',
      title: 'Perfilar y documentar cada aceleración',
      why: 'La gracia del proyecto es contar cómo llegaste de segundos a milisegundos, y cuánto aportó cada paso. Sin esa tabla, solo queda «lo hice en CUDA».',
      design: [
        'Misma carga para todos: partidos con probabilidades que dependen del marcador.',
        'Escalera: Python puro, NumPy, Cython, C en un hilo, OpenMP y CUDA. Con líneas de código añadidas en cada paso.',
        'perf o Instruments para CPU, Nsight para GPU.',
        'Mediana de 7 ejecuciones y calentamiento previo.',
      ],
      gotchas: [
        'Compara con el mejor NumPy, no con el primero que escribiste.',
        'La GPU alquilada y tu portátil son equipos distintos. Di precio y consumo aproximados, no solo veces.',
      ],
      check: [
        'Gráfica generada desde datos guardados con su commit.',
        'Cada salto tiene una frase que explica por qué.',
        'Al menos un intento que no funcionó está documentado.',
      ],
    },
  ],
  delivery: [
    {
      id: 'imagenes',
      title: 'Publicar las imágenes de CPU y de CUDA',
      why: 'Quien tenga una GPU debe poder probarla en una orden, y quien no la tenga, no debería descargar varios gigas para nada.',
      design: [
        'Dos objetivos en el Dockerfile de la plantilla: cpu y cuda.',
        'Una orden predict que recibe dos equipos y una fecha, y devuelve JSON.',
        'Modelo ya ajustado dentro de la imagen, con su versión y la fecha de los datos.',
        'El CI publica la de CPU y solo construye la de CUDA.',
      ],
      gotchas: [
        'Un modelo guardado con pickle ejecuta código al abrirse y se rompe entre versiones. Guarda los coeficientes en JSON o npz.',
        'La imagen de CUDA necesita un controlador compatible en el equipo anfitrión. Indica la versión mínima.',
      ],
      check: [
        'docker run … predict --home BOS --away NYK devuelve probabilidad, error y versión.',
        'La imagen de CPU pesa menos de 400 MB.',
        'Sin GPU, la imagen de CUDA lo dice y sale con error, sin traza.',
      ],
    },
    {
      id: 'demo',
      title: 'Construir una demo visual sin servidor',
      why: 'Una curva de probabilidad que se mueve se entiende sola. Si la página es estática, funcionará dentro de dos años sin que pagues nada.',
      design: [
        'Página estática en GitHub Pages con datos precalculados en JSON.',
        'Dos vistas: la curva de un partido, con sus jugadas clave, y la tabla de probabilidades de la temporada.',
        'Un GitHub Action la actualiza cada día durante la temporada.',
        'Intervalos visibles, y la fecha de los datos siempre a la vista.',
      ],
      gotchas: [
        'No uses logotipos de equipos ni fotos de jugadores: tienen derechos.',
        'Deja claro que es un ejercicio y no consejo de apuestas.',
      ],
      check: [
        'Carga en menos de un segundo en el móvil.',
        'Los números coinciden con los de la orden predict.',
        'Si la actualización falla, se ve la fecha anterior, no una página rota.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README como un informe corto',
      why: 'Este proyecto habla a la vez de modelado y de rendimiento. Ordena la historia para que cada lector encuentre lo suyo en la primera pantalla.',
      design: [
        'Empieza por la pregunta, la gráfica de calibración y la tabla frente a las referencias.',
        'Después, la escalera de rendimiento y la arquitectura.',
        'Sección de supuestos y de lo que el modelo no sabe.',
        'Cómo reproducir cada tabla, con su orden.',
      ],
      gotchas: [
        'No mezcles cifras de validación y de prueba.',
        'Evita «IA» si lo que hay es una regresión y una simulación. Llamarlo por su nombre da confianza.',
      ],
      check: [
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Alguien de datos localiza la referencia y el intervalo en menos de un minuto.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
