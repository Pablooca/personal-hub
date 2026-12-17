import type { RoadmapProject } from './types.ts'

/** Measured on an Apple M4 with the 2024-25 NBA regular season: 243,159 possessions and 569 players. */
export const RAPM_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio con la biblioteca en C y el paquete de Python',
      why: 'Son dos productos: una biblioteca compartida que cualquiera puede enlazar y un paquete de Python que la usa. La plantilla está hecha justo para esto, así que aquí se conserva casi entera.',
      design: [
        'Crear desde template-python-hpc, con sus partes de C, Cython y CUDA.',
        'Biblioteca librapm.so (o .dylib) con su propia cabecera e instalación, sin nada de Python.',
        'Enlace principal con Cython, y uno mínimo con ctypes en examples/, para demostrar que la interfaz de C es usable.',
        'Solo se exportan los símbolos públicos. El resto, ocultos.',
        'Opción de CMake para usar el LAPACK del sistema.',
      ],
      gotchas: [
        'Windows no exporta nada si no lo pides. Usa una macro para marcar lo público, o limita las plataformas y dilo.',
        'ctypes supone que todo devuelve int. Sin declarar los tipos, un puntero de 64 bits se corta y el programa se cae.',
      ],
      check: [
        'nm muestra solo los símbolos con el prefijo rapm_.',
        'Un programa en C enlaza con la biblioteca instalada y otro en Python la usa con ctypes.',
        'make check y make native en verde.',
      ],
    },
    {
      id: 'matematicas',
      title: 'Escribir el planteamiento de RAPM y su referencia en SciPy',
      why: 'Antes de optimizar hay que saber qué se calcula. RAPM estima cuánto aporta cada jugador por 100 posesiones, descontando con quién y contra quién juega. Cabe en una página y en treinta líneas de Python.',
      design: [
        'Cada posesión es una fila con cinco unos de ataque y cinco de defensa. El valor son los puntos.',
        'Regresión ridge: se resuelve (A + lambda I) x = b, donde A cuenta cuántas posesiones comparte cada pareja.',
        'Matriz de 1138 x 1138 para 569 jugadores, simétrica y definida positiva gracias a lambda.',
        'Referencia con scipy.sparse y Cholesky. Será la verdad para comparar.',
        'docs/metodo.md con la fórmula, los supuestos y por qué hace falta lambda.',
      ],
      gotchas: [
        'Sin lambda, la matriz no tiene inversa: los cinco de ataque siempre suman cinco. Su número de condición sale 9e16.',
        'Nunca calcules la inversa. Factoriza y resuelve.',
        'Con lambda = 1, los primeros de la lista son jugadores que casi no han jugado: cuatro de los cinco no llegan a 25 posesiones en ataque. Con 3000 aparecen Gilgeous-Alexander, Antetokounmpo y Jokić.',
      ],
      check: [
        'La referencia se ejecuta en menos de un segundo sobre una temporada.',
        'Los diez primeros tienen sentido, y sabes explicar al que no.',
        'Un caso de tres contra tres resuelto a mano coincide.',
      ],
    },
    {
      id: 'interfaz',
      title: 'Diseñar la interfaz de C estable',
      why: 'Una biblioteca compartida se actualiza sin recompilar a quien la usa. Eso solo funciona si la interfaz está pensada para durar. Es la parte que distingue una biblioteca de un montón de funciones.',
      design: [
        'Contexto opaco con los hilos y la memoria de trabajo. Se crea una vez y se reutiliza.',
        'Cuatro operaciones: construir la matriz, resolver para un lambda, resolver para muchos y bootstrap.',
        'Entrada: índices de 32 bits (n x 10), puntos y pesos. Nada de textos.',
        'Las opciones van en una estructura que empieza por su tamaño, para poder añadir campos.',
        'Código de error como retorno, y el detalle en el contexto.',
        'La memoria de resultados la pone quien llama.',
      ],
      gotchas: [
        'Los tipos largos miden distinto en Windows. Usa los de stdint.h.',
        'Comprueba los índices en la frontera: uno fuera de rango escribe en memoria ajena.',
        'Una variable global para el último error deja de servir con dos hilos.',
      ],
      check: [
        'Un cliente compilado con la versión 1.0 funciona con la 1.1 sin recompilar.',
        'La cabecera compila en C y en C++.',
        'Cada función documenta si se puede llamar desde varios hilos.',
      ],
    },
    {
      id: 'adr-cholesky',
      title: 'Escribir el ADR: Cholesky propio o LAPACK',
      why: 'La tentación es escribirlo todo. La medida te dirá otra cosa, y saber cuándo no escribir código es una señal de experiencia.',
      design: [
        'Medir tres opciones en la matriz real: versión sencilla, con SIMD y LAPACK.',
        'Mis cifras con un hilo: 156 ms, 68 ms y 4 ms.',
        'Propuesta: LAPACK por defecto y una versión propia por bloques como alternativa sin dependencias.',
        'Construir la matriz, en cambio, sí merece código propio: SciPy tarda 49 ms y un bucle en C, 3.',
      ],
      gotchas: [
        'El LAPACK de un Mac usa unidades de cálculo que no tiene un servidor. Repite la medida con OpenBLAS en Linux.',
        'OpenBLAS crea sus propios hilos. Si tú también, acabarás con 64 en 8 núcleos.',
      ],
      check: [
        'El ADR tiene la tabla medida por ti en dos equipos.',
        'Dice a partir de qué tamaño cambiaría la decisión.',
      ],
    },
  ],
  core: [
    {
      id: 'tramos',
      title: 'Agrupar posesiones en tramos',
      why: 'La mejor optimización es hacer menos. Los mismos diez jugadores comparten muchas posesiones seguidas: juntarlas da exactamente el mismo resultado con la cuarta parte de las filas.',
      design: [
        'Ordenar los cinco de cada lado, y después agrupar filas iguales.',
        'Guardar cuántas posesiones son y la suma de puntos. Con eso, la matriz y el vector son idénticos.',
        'De 243 159 posesiones a 61 525 grupos en una temporada.',
        'Ordenación por clave compacta: diez índices de 16 bits caben en 20 bytes.',
      ],
      gotchas: [
        'Ataque y defensa no se mezclan: el mismo jugador ocupa dos columnas distintas.',
        'Para el bootstrap se remuestrean partidos. Agrupa dentro de cada partido, o no podrás.',
        'La suma de cuadrados de los puntos se pierde al agrupar. Si la necesitas para el error, guárdala.',
      ],
      check: [
        'La matriz agrupada y la original son iguales bit a bit: son enteros.',
        'Recuento y puntos totales no cambian.',
        'Añadir 100 000 filas repetidas apenas cambia el tiempo posterior.',
      ],
    },
    {
      id: 'gram',
      title: 'Construir la matriz en paralelo y sin conflictos',
      why: 'Cada fila suma en 55 posiciones dispersas de una matriz de 10 MB. Es un patrón difícil para la caché y para los hilos, y por eso interesante.',
      design: [
        'Solo el triángulo inferior: 55 sumas por fila en lugar de 100.',
        'Una matriz por hilo y suma final por bloques. Con 8 hilos son 80 MB: anótalo.',
        'Alternativa: repartir por filas de la matriz, para que nadie escriba en la zona de otro. Mide las dos.',
        'float o double según la opción, con sumas en double.',
      ],
      gotchas: [
        'Sumas atómicas en cada posición es lo primero que se prueba y lo más lento.',
        'Reservar la matriz en un hilo y usarla en otro la coloca lejos en máquinas con varios procesadores. Que la inicie quien la usa.',
        'La columna debe ser menor o igual que la fila: ordena los índices antes.',
      ],
      check: [
        'Igual que SciPy, sin diferencias.',
        'En un hilo, del orden de 3 ms con posesiones y 1 ms con tramos en un equipo similar.',
        'Tabla con 1, 2, 4 y 8 hilos, y por qué se aplana.',
      ],
    },
    {
      id: 'cholesky',
      title: 'Implementar Cholesky por bloques con SIMD',
      why: 'Aunque uses LAPACK, escribir esta versión enseña por qué es decenas de veces más rápido que la evidente: no calcula menos, mueve menos memoria.',
      design: [
        'Por bloques de 64 a 128: factorizar la diagonal, resolver el panel y actualizar el resto.',
        'Casi todo el tiempo está en la actualización. Un núcleo pequeño de 4 x 8 o similar, con los datos empaquetados.',
        'SIMD con las extensiones de vectores del compilador, y selección al arrancar según el procesador.',
        'OpenMP en la actualización.',
        'Devuelve qué columna falló si la matriz no es definida positiva.',
      ],
      gotchas: [
        'El compilador no vectoriza una suma de decimales por sí solo, porque cambia el orden. Pídeselo en ese bucle, no con -ffast-math en todo el programa.',
        'Las columnas a distancias potencia de dos chocan en la caché. Con 1024 puede ir peor que con 1138.',
        'AVX-512 puede bajar la frecuencia en algunos procesadores. Mide, no supongas.',
      ],
      check: [
        'El producto L por su traspuesta recupera la matriz, con error relativo menor de 1e-12.',
        'Al menos 5 veces más rápida que la versión sencilla en un hilo.',
        'Una matriz no definida positiva devuelve error y no NaN.',
      ],
    },
    {
      id: 'bootstrap',
      title: 'Implementar el bootstrap y la búsqueda de lambda',
      why: 'Un RAPM sin intervalo engaña. Calcularlo exige repetir todo mil veces, y ahí es donde tu biblioteca pasa de ser un capricho a ser necesaria: de un minuto a pocos segundos.',
      design: [
        'Bootstrap por partidos: cada réplica da un peso a cada partido y reconstruye la matriz.',
        'Paralelo por réplicas, con un generador por réplica y la memoria reservada una sola vez.',
        'Elegir lambda con validación cruzada por partidos y bloques de fechas.',
        'Resultado: media, desviación y percentiles 5 y 95 por jugador, en ataque y defensa.',
        'Función de progreso que también permite cancelar.',
      ],
      gotchas: [
        'Remuestrear posesiones sueltas da intervalos demasiado estrechos: las de un mismo partido se parecen.',
        'Si cada réplica usa hilos por dentro, hay hilos dentro de hilos. Paraleliza solo fuera.',
        'Ridge encoge hacia cero, así que el intervalo mide la estabilidad, no la verdad. Explícalo bien.',
      ],
      check: [
        '1000 réplicas de una temporada, al menos 10 veces más rápidas que el bucle con SciPy (unos 53 s estimados).',
        'El mismo resultado con 1 y con 8 hilos.',
        'Con datos inventados de efecto conocido, la media se acerca al crecer la muestra.',
      ],
    },
    {
      id: 'cuda',
      title: 'Resolver muchas réplicas a la vez en CUDA',
      why: 'Una matriz de este tamaño es pequeña para una GPU. Mil a la vez, no. Es un ejemplo honesto de cuándo compensa y cuándo no.',
      design: [
        'cuSOLVER con factorización por lotes, o mejor lo que indique su documentación para tu tamaño.',
        'Construir las matrices en la GPU desde los tramos y los pesos, para no copiarlas.',
        'Tamaño de lote según la memoria libre: mil matrices en double son unos 10 GB.',
        'Misma interfaz pública. La biblioteca se carga aparte y solo si hay GPU.',
      ],
      gotchas: [
        'En GPU de consumo, double va muchas veces más lento que float. Prueba float con un refinamiento en double.',
        'Sumas atómicas sobre las mismas posiciones se frenan mucho. Reparte por pareja de jugadores.',
        'El CI compila esto y no lo ejecuta. Dilo.',
      ],
      check: [
        'Coincide con la CPU con error relativo menor de 1e-6.',
        'Gráfica con el número de réplicas a partir del cual gana la GPU, copias incluidas.',
        'Sin GPU, todo lo demás funciona igual.',
      ],
    },
    {
      id: 'python',
      title: 'Implementar el paquete de Python',
      why: 'Quien analiza baloncesto trabaja en Python y no quiere saber nada de punteros. La biblioteca se aprecia a través de este paquete: debe parecer escrito en Python y fallar con educación.',
      design: [
        'Clase RapmModel con fit, predict y summary, al estilo de scikit-learn.',
        'Acepta Polars o pandas con identificadores. Por dentro, códigos seguidos.',
        'Cython con memoryviews y sin GIL. Los datos contiguos no se copian.',
        'Resultado como tabla: jugador, ataque, defensa, total, intervalo y posesiones.',
        'Errores de C convertidos en excepciones con sentido.',
      ],
      gotchas: [
        'Si Python libera el array mientras C lo usa sin GIL, hay una caída rara. Guarda una referencia.',
        'Devolver todos los jugadores sin avisar de los que tienen 50 posesiones invita a leerlo mal. Filtro por defecto visible.',
        'La biblioteca instalada debe encontrar a librapm. Revisa el rpath en una instalación limpia.',
      ],
      check: [
        'RapmModel(lam=3000).fit(posesiones).summary().head(10) reproduce la referencia.',
        'fit no cambia los datos de entrada.',
        'Ctrl+C durante el bootstrap responde en menos de un segundo.',
      ],
    },
  ],
  testing: [
    {
      id: 'numericos',
      title: 'Probar la parte numérica con matrices difíciles',
      why: 'El código numérico puede estar mal y dar cifras creíbles. Hay que comprobar propiedades que no dependan de tu propia implementación.',
      design: [
        'Matrices con solución conocida, mal condicionadas, de tamaño 1 y de tamaños en torno al del bloque.',
        'Medir el residuo relativo, no la diferencia con otra solución.',
        'Comparar con SciPy en 500 casos al azar con semilla.',
        'Propiedades: cambiar el orden de los jugadores solo reordena el resultado, y más lambda siempre reduce la norma.',
      ],
      gotchas: [
        'Dos soluciones correctas pueden diferir mucho si la matriz está mal condicionada. Ajusta la tolerancia a su condición.',
        'Los errores aparecen en los restos: tamaños que no son múltiplos del bloque ni del vector.',
      ],
      check: [
        'Todos los tamaños de 1 a 200, con y sin SIMD.',
        'Cambiar un límite de bucle hace fallar un test.',
        'NaN o infinito en la entrada da error, no un resultado.',
      ],
    },
    {
      id: 'sanitizers',
      title: 'Pasar sanitizers, valgrind y pruebas de la interfaz',
      why: 'Quien enlaza tu biblioteca comparte su memoria contigo. Un error tuyo es una caída suya, y no sabrá por qué.',
      design: [
        'ASan y UBSan en la batería de C, y TSan con el contexto usado desde varios hilos.',
        'Pruebas de mal uso: punteros nulos, tamaños cero, índices fuera de rango y opciones de otra versión.',
        'Reservas que fallan en cada punto.',
        'Comprobar en el CI que la lista de símbolos exportados no cambia sin querer.',
      ],
      gotchas: [
        'TSan da falsos avisos con el OpenMP de GCC. Usa el de LLVM.',
        'En Python, ASan necesita cargarse antes que el intérprete.',
      ],
      check: [
        'Cero errores y cero fugas.',
        'Ningún mal uso de la lista provoca una caída.',
        'Quitar una función pública pone el CI en rojo.',
      ],
    },
    {
      id: 'validacion',
      title: 'Validar el modelo con partidos futuros',
      why: 'Rápido y equivocado no sirve. Comprueba si tu RAPM predice mejor que la diferencia de puntos de siempre. Es el puente entre el perfil de sistemas y el de ciencia de datos.',
      design: [
        'Ajustar con los partidos hasta enero y predecir el margen de los siguientes con los quintetos reales.',
        'Referencias: cero, net rating del equipo y RAPM sin penalizar.',
        'Error cuadrático por partido, con intervalo por bootstrap.',
        'Estabilidad: correlación entre dos mitades de la temporada.',
      ],
      gotchas: [
        'Usar los quintetos reales del futuro es información que no tendrías. Vale para evaluar RAPM, no para apostar: dilo.',
        'Elegir lambda con los mismos partidos con los que evalúas es trampa.',
        'Una temporada es poco para RAPM. Prueba con tres y mira si mejora.',
      ],
      check: [
        'Tabla con todas las referencias y sus intervalos.',
        'La conclusión se sostiene con otra temporada.',
        'El documento dice para qué no se debe usar esta métrica.',
      ],
    },
    {
      id: 'rendimiento',
      title: 'Perfilar caché y vectorización',
      why: 'Aquí demuestras que las mejoras no son casualidad. Los contadores del procesador cuentan la historia que el cronómetro solo insinúa.',
      design: [
        'Escalera sobre el bootstrap completo: SciPy, C sencillo, tramos, SIMD, bloques, hilos y GPU.',
        'perf stat: fallos de caché, instrucciones por ciclo y uso de vectores.',
        'Modelo roofline sencillo: cuánto estás limitado por memoria y cuánto por cálculo.',
        'Dos equipos, uno de ellos Linux con x86.',
      ],
      gotchas: [
        'La mayor mejora viene de agrupar en tramos, no de SIMD. No lo escondas: es la mejor lección.',
        'La frecuencia cambia con la temperatura. Mediana de 7 y pausas.',
      ],
      check: [
        'Cada peldaño con su cifra y su contador.',
        'La gráfica sale de datos guardados con su commit.',
        'Un intento fallido documentado.',
      ],
    },
  ],
  delivery: [
    {
      id: 'ruedas',
      title: 'Publicar ruedas y biblioteca',
      why: 'Si hay que compilar para probarlo, casi nadie lo hará. Con ruedas, instalarlo es una orden en Linux y macOS.',
      design: [
        'cibuildwheel para Linux (x86 y ARM) y macOS, con OpenBLAS o Accelerate según el sistema.',
        'Archivo aparte con la biblioteca, la cabecera y la configuración de CMake y pkg-config.',
        'Cada rueda se prueba en un entorno limpio.',
        'Versión semántica: los cambios en la interfaz de C mandan.',
      ],
      gotchas: [
        'No compiles con -march=native: se caerá en otros procesadores con «instrucción ilegal».',
        'Dos copias de OpenMP en el mismo proceso (la tuya y la de otro paquete) dan problemas. Prueba junto a scikit-learn.',
        'Comprueba la licencia de OpenBLAS e inclúyela.',
      ],
      check: [
        'uv pip install en una máquina sin compilador, y el ejemplo funciona.',
        'Un proyecto de CMake ajeno encuentra y enlaza la biblioteca.',
        'La rueda pesa menos de 30 MB.',
      ],
    },
    {
      id: 'ci-imagen',
      title: 'Completar el CI y la imagen de demostración',
      why: 'Cinco combinaciones de sistema y compilador no se pueden probar a mano. Y una imagen con todo dentro permite ver el resultado sin instalar nada.',
      design: [
        'CI: GCC y Clang, sanitizers, símbolos exportados, ruedas y compilación de CUDA.',
        'Imagen con el paquete y una temporada, que imprime el top 20 con intervalos y el tiempo.',
        'Aviso de regresión comparando con main en la misma máquina.',
        'Publicación con etiqueta.',
      ],
      gotchas: [
        'En el contenedor, OpenMP ve todos los núcleos del equipo aunque le hayas limitado la CPU. Fija el número de hilos.',
        'Los datos llevan CC BY 4.0: la atribución va dentro de la imagen.',
      ],
      check: [
        'docker run --rm rapm demo termina en menos de 30 segundos.',
        'CI en verde en menos de 10 minutos.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README para analistas y para ingenieros',
      why: 'Es tu proyecto más completo: matemáticas, C, Python y baloncesto. Dos lectores distintos llegarán a él, y cada uno debe encontrar lo suyo sin buscar.',
      design: [
        'Arriba: gráfica de jugadores con intervalos y la escalera de rendimiento, una junto a la otra.',
        'Para analistas: instalación, ejemplo y cómo leer la métrica.',
        'Para ingenieros: interfaz de C, decisiones y contadores.',
        'Límites de RAPM: quién juega siempre junto, pocas posesiones y contexto.',
      ],
      gotchas: [
        '«RAPM dice que A es mejor que B» con intervalos que se solapan es falso. Cuida el ejemplo.',
        'No prometas ser más rápido que LAPACK. Lo usas.',
      ],
      check: [
        'La checklist «Presentación de repositorios» del hub está completa.',
        'Un analista y un programador encuentran su parte en menos de un minuto.',
        'Los criterios de aceptación están revisados uno a uno.',
      ],
    },
  ],
}
