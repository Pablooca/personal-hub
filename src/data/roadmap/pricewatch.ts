import type { RoadmapProject } from './types.ts'

export const PRICEWATCH_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el monorepo y añadir el paquete del worker',
      why: 'La plantilla ya trae API, base de datos, migraciones y Compose. Lo que falta es el segundo proceso: el worker que consulta precios. Conviene dejarlo arrancando vacío desde el principio, porque la separación en dos procesos es la decisión que ordena todo lo demás.',
      design: [
        'Crear: gh repo create pricewatch --private --clone --template Pablooca/template-data-fullstack. Después, cp .env.example .env y cambiar la contraseña.',
        'Nuevo paquete apps/worker (módulo hub_worker, comando hub-worker) en el workspace de uv. Depende de core y nunca de api.',
        'Borrar el ejemplo: measurements en core y en api, pipelines/ingest, data/ y su migración. Deja health, settings, logs y db.',
        'Sesión asíncrona para el worker: el mismo dialecto postgresql+psycopg sirve para create_async_engine, así que no hace falta otro controlador. La API sigue síncrona, como viene.',
      ],
      gotchas: [
        'El Compose publica PostgreSQL en el 5433 del host, porque el 5432 suele estar ocupado. Dentro de la red de Docker sigue siendo 5432.',
        'Si borras la migración de ejemplo con la base ya creada, Alembic no encontrará su revisión. Empieza con docker compose down -v (borra los datos locales).',
        'Hay un test que falla si los modelos y las migraciones no coinciden. No lo quites: es el que te avisará cuando olvides generar una.',
      ],
      check: [
        'make up deja la API sana y http://localhost:8000/health/ready responde 200.',
        'uv run hub-worker arranca, registra una línea en JSON y termina bien.',
        'git grep -i measurement no devuelve nada, y make check está en verde.',
      ],
    },
    {
      id: 'proveedores',
      title: 'Elegir dos APIs de precios y documentar su contrato',
      why: 'El diseño de los adaptadores sale de cómo se comportan las APIs de verdad, no de cómo las imaginas. Una hora de curl ahora evita rehacer la interfaz después. Lo que aprendas aquí alimenta las tablas y la lista de errores del adaptador.',
      design: [
        'Elige dos que se parezcan poco, para que la abstracción tenga que ser buena. Propuesta: Frankfurter (tipos de cambio, sin clave, un dato al día) y CoinGecko (criptomonedas, límite por minuto, cambia constantemente).',
        'docs/proveedores.md con una tabla por API: URL, autenticación, límite de peticiones, formato del precio, moneda, marca de tiempo del dato y condiciones de uso.',
        'Guarda respuestas reales en tests/data/ (correcta, producto inexistente, límite superado), con su código y sus cabeceras. Serán los datos de los tests.',
        'Un «producto» es un par proveedor + identificador externo, por ejemplo coingecko y bitcoin.',
      ],
      gotchas: [
        'Mira la fecha del dato, no la de tu petición. Frankfurter devuelve el viernes cuando preguntas en domingo: si guardas la hora de consulta, inventas precios.',
        'Los límites suelen ser por IP o por clave, no por proceso. Dos workers comparten el mismo cupo.',
        'Las condiciones pueden prohibir guardar históricos o exigir atribución. Léelas antes de escribir código.',
        'La clave de la API va en .env y en una cabecera si el proveedor lo permite. En la URL acabaría en los logs.',
      ],
      check: [
        'El documento responde, para cada API: cuántas peticiones puedo hacer, qué pasa si me paso y de cuándo es el precio.',
        'Hay al menos tres respuestas guardadas por proveedor, sin claves dentro: uvx pre-commit run gitleaks --all-files pasa.',
      ],
    },
    {
      id: 'adr-cola',
      title: 'Escribir el ADR: la cola vive en PostgreSQL',
      why: 'Es la decisión que más te preguntarán en una entrevista, y la más fácil de complicar por inercia. Escribirla te obliga a saber qué garantías necesitas antes de programar el worker.',
      design: [
        'docs/adr/0002, con la plantilla del repositorio: contexto, opciones, decisión y consecuencias. Una página.',
        'Opciones: tabla en PostgreSQL con FOR UPDATE SKIP LOCKED, Redis con una biblioteca (RQ, Celery, arq) y un cron que recorre todos los productos.',
        'Decisión: PostgreSQL. El volumen es de unas pocas consultas por segundo, ya está desplegado y permite guardar el precio y cerrar el trabajo en una sola transacción.',
        'Garantía que se asume: al menos una vez. Un trabajo puede repetirse, y por eso todo lo que haga tiene que ser idempotente.',
        'Señal para cambiar: miles de trabajos por segundo, o varios servicios distintos consumiendo lo mismo.',
      ],
      gotchas: [
        'Con Redis, «guardar el precio» y «cerrar el trabajo» serían dos sistemas sin transacción común. Esa es la razón de peso, no que PostgreSQL sea más simple.',
        'Un ADR sin inconvenientes no es honesto. Aquí los hay: consultas periódicas aunque no haya trabajo, y filas muertas que el autovacuum debe limpiar.',
      ],
      check: [
        'Alguien que no conoce el proyecto entiende en dos minutos por qué no hay Redis.',
        'El ADR dice qué medida haría cambiar la decisión.',
      ],
    },
    {
      id: 'esquema',
      title: 'Diseñar las tablas products, prices, rules, alerts y jobs',
      why: 'Aquí se decide qué errores son imposibles. Cada clave única que pongas ahora es un duplicado que no tendrás que perseguir en el código del worker, que por diseño repetirá trabajos.',
      design: [
        'products: proveedor, identificador externo, nombre, moneda, intervalo de consulta y activo. Único por (provider, external_id).',
        'prices: producto, amount numeric(20,8), currency y observed_at timestamptz. Único por (product_id, observed_at).',
        'rules: producto, tipo, parámetros en jsonb y activa. alerts: regla, precio que la disparó y estado de envío. Único por (rule_id, price_id).',
        'jobs: tipo, payload, run_at, attempts, done_at y last_error. Índice parcial sobre run_at solo con los pendientes.',
        'CHECK para lo que nunca puede pasar: precio positivo, moneda de tres letras mayúsculas, intervalo mínimo de 60 segundos.',
      ],
      gotchas: [
        'numeric y Decimal de principio a fin. Si el JSON del proveedor pasa por float antes de llegar a Decimal, el error ya está dentro.',
        'numeric(12,2) parece sensato hasta la primera criptomoneda que vale 0,00001234.',
        'En tablas que ya existen, Alembic no detecta los CHECK nuevos ni los cambios en la condición de un índice parcial. Revisa cada migración a mano.',
        'La clave única de prices ya crea un índice por producto y fecha. Añadir otro igual solo encarece las escrituras.',
      ],
      check: [
        'uv run alembic upgrade head, downgrade base y upgrade head otra vez, sin errores.',
        'Tests contra PostgreSQL real: insertar dos veces el mismo precio y la misma alerta falla con violación de unicidad.',
        '0,00001234 entra y sale idéntico, como Decimal.',
      ],
    },
  ],
  core: [
    {
      id: 'api-crud',
      title: 'Implementar el CRUD de productos y reglas con paginación por clave',
      why: 'Es la puerta de entrada: sin productos, el worker no tiene nada que hacer. También es donde se programa el primer trabajo, así que la API y la cola se tocan por primera vez aquí.',
      design: [
        'Rutas: /products, /products/{id}/prices y /products/{id}/rules, con POST, GET, PATCH y DELETE donde tenga sentido.',
        'Crear un producto inserta su primer trabajo en la misma transacción. O existen los dos, o ninguno.',
        'Paginación por clave: parámetros limit (50, máximo 200) y cursor. La respuesta trae items y next_cursor, null en la última página.',
        'El cursor es opaco: los valores de ordenación codificados en base64. Así puedes cambiar el orden sin romper clientes.',
        'Reglas con un modelo de Pydantic por tipo, unidos por un campo discriminante. Un parámetro que sobra o falta es un 422.',
        'DELETE desactiva el producto, no borra: el histórico tiene valor.',
      ],
      gotchas: [
        'OFFSET se vuelve lento con el histórico y además salta filas si entran precios mientras se pagina. Por eso se usa la clave.',
        'observed_at puede repetirse entre productos. Ordena y pagina por (observed_at, id), o perderás filas en el corte de página.',
        'Un Decimal serializado como número JSON pierde precisión en el cliente. Devuelve los precios como texto y documéntalo.',
      ],
      check: [
        'Test: recorrer 1000 precios de 50 en 50 devuelve los 1000, sin repetir, aunque se inserten otros a mitad.',
        'Crear dos veces el mismo producto devuelve 409, no 500.',
        'Si falla la inserción del trabajo, el producto tampoco se crea.',
        'http://localhost:8000/docs muestra las rutas con ejemplos válidos.',
      ],
    },
    {
      id: 'adaptadores',
      title: 'Implementar la interfaz PriceProvider y sus dos adaptadores',
      why: 'El dominio quiere saber un precio; no le interesa si llegó en un campo anidado ni si el límite se avisa con un 429 o con un 200 y un texto. El adaptador absorbe esas rarezas para que el worker tenga una sola forma de decidir.',
      design: [
        'Un Protocol asíncrono con fetch(external_id, currency) que devuelve un Quote: amount (Decimal), currency y observed_at con zona.',
        'Tres errores propios: TransientError (reintentar), PermanentError (no insistir) y RateLimited, que lleva cuántos segundos hay que esperar.',
        'Cada adaptador recibe su cliente HTTPX ya configurado. Así los tests le dan otro sin parchear nada.',
        'Tiempo máximo: 3 s de conexión y 10 s en total.',
        'Un diccionario de nombre a constructor elige el adaptador. Añadir un proveedor es una clase y una línea.',
      ],
      gotchas: [
        'No todo 4xx es definitivo: 408 y 429 son pasajeros. Y un 401 no es culpa del producto, sino de tu clave: avisa en vez de desactivar productos.',
        'Retry-After puede venir en segundos o como fecha HTTP. Admite los dos y pon un tope: no duermas un día porque lo diga una cabecera.',
        'Pide al analizador de JSON que convierta los decimales a Decimal. response.json() te da float.',
        'Un 200 con una página HTML de mantenimiento es más común de lo que parece. Es pasajero, no un JSONDecodeError sin capturar.',
      ],
      check: [
        'Las respuestas que guardaste en tests/data/ producen el Quote o el error esperado.',
        'Ningún tipo de HTTPX sale del módulo de adaptadores: git grep httpx solo aparece ahí y en la composición.',
        'mypy estricto acepta los dos adaptadores como PriceProvider.',
      ],
    },
    {
      id: 'worker',
      title: 'Implementar el worker con reserva de trabajos y plazo',
      why: 'Es el corazón del proyecto: varios procesos sacando trabajo de la misma tabla sin pisarse, y sin que nada se pierda si uno muere. El resto de piezas cuelga de que este bucle sea correcto.',
      design: [
        'Reserva en una transacción corta: elegir el pendiente más antiguo con FOR UPDATE SKIP LOCKED, sumar un intento y mover run_at cinco minutos al futuro. Ese futuro es el plazo.',
        'Tres pasos separados: reservar y confirmar; hacer la petición HTTP sin transacción abierta; guardar precio y cerrar trabajo en otra transacción.',
        'Al terminar bien se programa la siguiente consulta, en esa misma transacción final.',
        'Tras cinco intentos, el trabajo queda como agotado y visible. No se borra.',
        'Sin trabajo, espera de un segundo con algo de azar. LISTEN/NOTIFY sería más fino, pero aquí no hace falta.',
      ],
      gotchas: [
        'Una transacción abierta durante la petición HTTP ocupa una conexión y frena el vacuum. Es el error más habitual en este patrón.',
        'Si un worker tarda más que el plazo, otro coge el mismo trabajo y terminan los dos. Cierra solo si el número de intento sigue siendo el tuyo; si no, descarta tu resultado.',
        'Usa el reloj de la base (now()) para los plazos. Los relojes de dos máquinas no coinciden.',
        'Suma el intento al reservar y no al fallar. Si el proceso muere, nadie ejecutará la rama del fallo.',
      ],
      check: [
        'Con un producto y un intervalo de 60 s, aparece un precio cada minuto y solo hay un trabajo pendiente.',
        'Test: un trabajo con el plazo vencido lo retoma otro worker, y el cierre del primero no tiene efecto.',
        'En pg_stat_activity no hay sesiones «idle in transaction» mientras se espera al proveedor.',
      ],
    },
    {
      id: 'concurrencia',
      title: 'Consultar en paralelo con límite por proveedor y reintentos',
      why: 'Un trabajo cada vez desperdicia casi todo el tiempo esperando a la red. Pero soltar cien peticiones de golpe te gana un bloqueo del proveedor. Este ticket busca el punto medio y aísla a un proveedor del otro.',
      design: [
        'Un semáforo por proveedor (por ejemplo, 5 simultáneas) y un ritmo máximo por minuto según lo documentado. Son dos límites distintos.',
        'TaskGroup para lanzar los trabajos. Reserva solo tantos como huecos libres haya.',
        'Reintento corto dentro del trabajo, para un fallo de red suelto: dos intentos con espera exponencial y azar.',
        'Reintento largo a través de la cola: guardar el error y mover run_at. Con RateLimited, run_at es lo que pidió el proveedor.',
        'Reintentos y medición como funciones que envuelven un PriceProvider y devuelven otro (Decorator). El adaptador no sabe que existen.',
      ],
      gotchas: [
        'En un TaskGroup, una excepción sin capturar cancela a todas las hermanas. Cada trabajo captura las suyas y nunca deja salir un error de negocio.',
        'No captures CancelledError al atrapar errores generales, o la parada ordenada dejará de funcionar.',
        'Si reservas 100 trabajos con 5 huecos, los 95 que esperan van gastando su plazo en la cola interna.',
        'Sin azar en la espera, todos los trabajos que fallaron juntos vuelven juntos.',
      ],
      check: [
        'Contra un servidor local que tarda 1 s, 20 trabajos con límite 5 terminan en unos 4 s, y el servidor nunca ve más de 5 a la vez.',
        'Con un proveedor caído, el otro mantiene su ritmo.',
        'Un 429 con Retry-After: 30 deja run_at unos 30 s en el futuro y no gasta reintentos cortos.',
      ],
    },
    {
      id: 'reglas',
      title: 'Implementar el motor de reglas como funciones puras',
      why: 'Es la lógica de negocio de verdad, y la única que se puede probar sin base de datos, sin red y sin reloj. Mantenerla así es lo que hace barato añadir una regla nueva dentro de seis meses.',
      design: [
        'Firma común (Strategy): recibe el precio nuevo y un resumen del histórico, y devuelve un aviso con su motivo o None.',
        'Tres reglas: umbral (cruza un valor), bajada porcentual respecto a hace N días y mínimo histórico en N días.',
        'El resumen trae solo lo necesario: precio anterior, precio de referencia y mínimo del periodo. Lo calcula una consulta, no cargar el histórico entero.',
        'Vive en core y no importa SQLAlchemy ni HTTPX.',
        'Se evalúa en la misma transacción que guarda el precio, solo si la fila es nueva.',
      ],
      gotchas: [
        '«Por debajo de 100» dispara en cada consulta mientras siga bajo. Lo útil es avisar al cruzar: antes estaba por encima y ahora no.',
        'El primer precio de un producto no tiene anterior. No es una bajada ni un mínimo: es None.',
        'Porcentajes con Decimal y con el redondeo decidido. Una bajada del 10 % exacta, ¿avisa? Decídelo, escríbelo y pruébalo.',
        'No compares monedas distintas. Si la moneda cambia, es un error de datos y no una bajada.',
      ],
      check: [
        'Tests de tabla con secuencias de precios: 105, 99, 98, 101, 97 con umbral 100 da exactamente dos avisos.',
        'El módulo de reglas se importa sin tener SQLAlchemy instalado.',
        'Guardar dos veces el mismo precio evalúa las reglas una sola vez.',
      ],
    },
    {
      id: 'avisos',
      title: 'Enviar los avisos por webhook sin repetirlos',
      why: 'Guardar que hay que avisar y avisar son dos cosas, y entre ellas el proceso puede morir. Si se hace en un paso, o pierdes avisos o los duplicas. Es el mismo problema del outbox, en pequeño.',
      design: [
        'Al dispararse una regla se inserta la alerta y un trabajo de envío, en la misma transacción que el precio. La clave (rule_id, price_id) descarta repetidos.',
        'El envío es un trabajo más de la cola: hereda reintentos, plazo y límite de intentos.',
        'Cuerpo JSON con identificador del aviso, producto, precio, moneda, motivo y fecha.',
        'Firma HMAC-SHA256 del cuerpo y la fecha en una cabecera, para que el receptor compruebe que es tuyo.',
        'La URL del webhook llega por configuración, no por la API.',
      ],
      gotchas: [
        'La entrega es al menos una vez: si mueres tras el 200 y antes de anotarlo, se repetirá. Manda siempre el mismo identificador para que el receptor lo descarte.',
        'Si algún día la URL la pone el usuario, cualquiera podrá hacer que tu servidor llame a direcciones internas (SSRF). Por eso aquí es configuración.',
        'Firma los bytes exactos que envías. Volver a serializar el JSON puede cambiar el orden o los espacios y romper la firma.',
        'No sigas redirecciones en un webhook.',
      ],
      check: [
        'Procesar dos veces el mismo trabajo de precio produce un solo aviso.',
        'Con el receptor caído, el aviso se reintenta y llega al volver, con el mismo identificador.',
        'Un receptor de prueba verifica la firma y rechaza un cuerpo modificado en un byte.',
      ],
    },
    {
      id: 'parada',
      title: 'Implementar la parada ordenada del worker',
      why: 'En cada despliegue se para y se arranca el worker. Si se muere a lo bruto, sus trabajos esperan cinco minutos a que venza el plazo. El plazo te protege de las caídas; la parada ordenada evita que cada despliegue parezca una.',
      design: [
        'SIGTERM y SIGINT activan un evento. El bucle deja de reservar y espera a lo que está en marcha.',
        'Máximo de 20 s de espera. Después se cancela lo que quede y se devuelven esos trabajos a la cola (run_at a ahora).',
        'Orden de cierre: dejar de reservar, esperar, cancelar, devolver, cerrar HTTP y cerrar la base.',
        'stop_grace_period de 30 s en Compose: más que tu propio límite.',
      ],
      gotchas: [
        'En Docker, si arrancas con un shell delante, SIGTERM le llega al shell y no a Python. Usa la forma de lista en command.',
        'La espera de un segundo sin trabajo también tiene que despertarse con el evento.',
        'Al devolver un trabajo aplica la misma condición de siempre: solo si el intento sigue siendo tuyo.',
      ],
      check: [
        'docker compose stop worker con trabajos en marcha termina en menos de 20 s, con código 0 y sin trazas.',
        'Justo después no queda ningún trabajo reservado a futuro por ese proceso.',
        'Sin trabajo pendiente, la parada tarda menos de un segundo.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-reglas',
      title: 'Completar los tests de las reglas sin base de datos',
      why: 'Las reglas fallan en los bordes: el primer precio, el empate, el hueco de datos del fin de semana. Como son funciones puras, cubrir esos bordes cuesta milisegundos y no hay excusa para no hacerlo.',
      design: [
        'Un test parametrizado por regla, con casos con nombre: secuencia de precios, parámetros y avisos esperados con su motivo.',
        'Bordes obligatorios: sin histórico, igual al umbral, porcentaje exacto, hueco de varios días y precio de referencia ausente.',
        'Un ayudante que simula una secuencia completa y devuelve en qué posiciones avisa. Hace los casos legibles.',
        'Propiedad con datos aleatorios y semilla fija: un precio constante nunca dispara nada.',
      ],
      gotchas: [
        'Si necesitas un mock para probar una regla, la regla sabe demasiado. Arregla el diseño, no el test.',
        'Comprueba el motivo del aviso y no solo que haya aviso. Es lo que leerá la persona.',
      ],
      check: [
        'Cobertura del 100 % de ramas en el módulo de reglas.',
        'La batería de reglas tarda menos de un segundo y funciona con Docker parado.',
        'Cambiar un «menor que» por «menor o igual» rompe al menos un test.',
      ],
    },
    {
      id: 'tests-proveedores',
      title: 'Probar los adaptadores contra un servidor HTTP local',
      why: 'Simular el cliente HTTP comprueba que llamas a tu propia simulación. Los fallos interesantes (tiempo agotado, conexión cortada, cabeceras raras) solo aparecen con un socket de verdad.',
      design: [
        'Un servidor local en un puerto libre, arrancado por una fixture de pytest. Cada test decide qué responde.',
        'Escenarios: 200 correcto, 404, 429 con Retry-After en segundos y en fecha, 500, HTML con código 200, JSON sin el campo, conexión cerrada a medias y respuesta más lenta que el límite.',
        'Los mismos escenarios se ejecutan contra los dos adaptadores: todos cumplen el mismo contrato.',
        'Aparte, una prueba manual contra las APIs reales, marcada para no correr en el CI.',
      ],
      gotchas: [
        'Usa el puerto 0 y lee el que te asignen. Un número fijo falla cuando dos tests corren a la vez.',
        'Baja el tiempo máximo en el test a unas décimas. Nadie quiere una batería que espera 10 s de verdad.',
        'El CI no puede depender de Internet: se pondría rojo por fallos ajenos y aprenderías a ignorarlo.',
      ],
      check: [
        'Cada escenario termina en el Quote o en el error propio que toca, en los dos adaptadores.',
        'La batería pasa sin conexión a Internet y en menos de 5 s.',
        'Ningún test deja avisos de recursos sin cerrar (filterwarnings = error ya lo exige).',
      ],
    },
    {
      id: 'tests-concurrencia',
      title: 'Probar dos workers sobre 1000 trabajos',
      why: 'SKIP LOCKED parece funcionar siempre, hasta que alguien separa la selección y la reserva en dos sentencias. Este test demuestra la propiedad que importa y te protege de esa refactorización inocente.',
      design: [
        'Testcontainers con PostgreSQL real, 1000 trabajos y un proveedor falso que anota cada llamada en memoria.',
        'Dos workers con sus propias conexiones, arrancados a la vez, hasta vaciar la cola.',
        'Comprueba: 1000 trabajos cerrados, 1000 llamadas y ningún identificador repetido.',
        'Un segundo test con un plazo diminuto, para forzar que se repitan trabajos. Ahí las llamadas pueden ser más de 1000, pero los precios guardados siguen siendo 1000.',
      ],
      gotchas: [
        'Dos corrutinas con la misma conexión no compiten por nada. Cada worker necesita la suya.',
        'Si un worker hace todo el trabajo, el test pasa sin probar nada. Comprueba que los dos han hecho una parte.',
        'SQLite no tiene SKIP LOCKED. Este test solo vale contra PostgreSQL.',
      ],
      check: [
        'Pasa 20 veces seguidas.',
        'Quita SKIP LOCKED y FOR UPDATE a propósito: el test debe fallar.',
        'Tarda menos de 10 s sin contar el arranque del contenedor.',
      ],
    },
    {
      id: 'tests-caida',
      title: 'Probar la recuperación tras matar un worker',
      why: 'Es la promesa central del diseño: nada se pierde. Solo se demuestra matando un proceso de verdad, en el peor momento, y mirando cómo queda la base.',
      design: [
        'Worker como subproceso, con un proveedor local que se queda colgado para congelarlo a mitad de un trabajo.',
        'Esperar a que el trabajo aparezca como reservado, enviar SIGKILL y arrancar otro worker con un plazo corto por configuración.',
        'Comprobar el resultado en la base: trabajo cerrado, intento 2 y un único precio.',
        'Repetirlo matando en otro punto: con el precio ya recibido y antes de confirmar.',
      ],
      gotchas: [
        'SIGTERM no sirve aquí: ejecutaría la parada ordenada. Tiene que ser SIGKILL.',
        'No uses esperas fijas para saber si ya está reservado. Consulta la base hasta que lo esté, con un máximo.',
        'Si el proceso muere con una transacción abierta, PostgreSQL la deshace al notar la conexión rota. Compruébalo en vez de suponerlo.',
      ],
      check: [
        'El trabajo termina en los dos escenarios, sin intervención.',
        'Nunca hay dos precios iguales ni dos avisos.',
        'El test tarda menos de 15 s y pasa 10 veces seguidas.',
      ],
    },
  ],
  delivery: [
    {
      id: 'compose',
      title: 'Añadir el worker a Compose con la misma imagen',
      why: 'Una sola imagen con dos órdenes distintas garantiza que la API y el worker siempre llevan el mismo código y los mismos modelos. Además permite escalar el worker sin tocar nada.',
      design: [
        'Servicio worker con la misma definición base que la API y command: ["hub-worker"]. Espera a que termine migrate.',
        'Sin puertos. Reinicio automático con unless-stopped y stop_grace_period de 30 s.',
        'Comprobación de salud: el worker actualiza la fecha de un archivo temporal en cada vuelta del bucle, y el healthcheck mira que sea reciente.',
        'Claves de los proveedores por variables de entorno, documentadas en .env.example.',
      ],
      gotchas: [
        'Un healthcheck que solo mira si el proceso existe no detecta un bucle colgado. Por eso se mira la fecha.',
        'Dos workers duplican el consumo del cupo del proveedor. O repartes el límite entre réplicas, o lo documentas.',
        'Con --build, API y worker pueden construir la misma imagen a la vez. Las dos deben salir de la misma caché, no de dos Dockerfile.',
      ],
      check: [
        'git clone, cp .env.example .env y docker compose up --build --wait: todo sano desde cero.',
        'docker compose up -d --scale worker=3 funciona y no aparecen precios duplicados.',
        'Congelar el worker con docker compose kill -s STOP worker lo deja como no sano en docker compose ps. Con -s CONT se recupera.',
      ],
    },
    {
      id: 'observabilidad',
      title: 'Añadir logs con contexto y métricas',
      why: 'Un worker no tiene pantalla: si deja de funcionar un viernes, te enteras el lunes. Hacen falta dos cosas: seguir un trabajo concreto en los logs y ver de un vistazo si la cola avanza.',
      design: [
        'Logs en JSON con job_id, provider, attempt y duración. Usa contextvars para no pasar el identificador a mano.',
        'Métricas en formato Prometheus en /metrics: peticiones por proveedor y resultado, duración en histograma, trabajos pendientes y agotados.',
        'La métrica que más importa es la antigüedad del trabajo vencido más viejo. Si crece, algo va mal, sea lo que sea.',
        'Las métricas de la cola las calcula la API con una consulta al leerlas. Las del proceso las publica el worker en su propio puerto interno.',
      ],
      gotchas: [
        'Nunca uses el identificador del producto o del trabajo como etiqueta. Cada valor crea una serie y hunde Prometheus.',
        'HTTPX registra las URL completas a nivel INFO. Si tu clave va en la URL, acaba en los logs: súbelo a WARNING.',
        'El número de pendientes solo no dice nada: 500 pueden ser normales. Por eso se mide la antigüedad.',
      ],
      check: [
        'Filtrando los logs por un job_id se lee su historia entera, reintentos incluidos.',
        'curl localhost:8000/metrics muestra la antigüedad, y crece al parar el worker.',
        'Buscar tu clave de API en docker compose logs no devuelve nada.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README con diagrama y garantías',
      why: 'Lo interesante de este proyecto no se ve en una captura: son las garantías. El README tiene que contarlas y enseñar cómo comprobarlas, porque es lo que distingue esto de un script con un cron.',
      design: [
        'Orden: qué hace, demostración en tres órdenes, diagrama, garantías, decisiones y cómo añadir un proveedor.',
        'Diagrama en Mermaid con los dos procesos, la base, los proveedores y el webhook.',
        'Tabla de garantías: qué pasa si muere el worker, si cae un proveedor, si falla el webhook y si se repite un trabajo. Cada fila enlaza al test que lo prueba.',
        'Guía para añadir un proveedor: los archivos que se tocan, en orden.',
        'Límites: sin usuarios ni autenticación, cupos por réplica y entrega al menos una vez.',
      ],
      gotchas: [
        'No escribas «exactamente una vez». No es cierto, y quien sepa del tema lo verá.',
        'La API no tiene autenticación: dilo, y que Compose la publique solo en 127.0.0.1.',
      ],
      check: [
        'En una máquina limpia, seguir el README lleva al primer precio en menos de cinco minutos.',
        'Todas las garantías de la tabla tienen su test enlazado.',
        'Los criterios de aceptación del proyecto están revisados uno a uno.',
      ],
    },
  ],
}
