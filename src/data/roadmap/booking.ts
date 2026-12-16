import type { RoadmapProject } from './types.ts'

/** The figures of concurrency were measured with PostgreSQL and real simultaneous connections. */
export const BOOKING_TASKS: RoadmapProject['tasks'] = {
  setup: [
    {
      id: 'repositorio',
      title: 'Crear el repositorio y adaptar la plantilla',
      why: 'La plantilla ya trae un ejemplo completo (pedidos) con sus capas, errores HTTP y tests contra PostgreSQL. Úsalo de guía: crea tu primer recurso copiando la forma y después borra el ejemplo. Así siempre tienes algo que funciona.',
      design: [
        'Crear: gh repo create booking-service --private --clone --template Pablooca/template-java-microservice, y scripts/rename.sh con tu paquete, por ejemplo dev.tunombre.booking.',
        'cp .env.example .env, cambiar la contraseña y ./mvnw spotless:apply verify.',
        'Primer trozo vertical: el recurso reservable (sala o pista) con crear y consultar, de HTTP a la base.',
        'Después, borrar orders entero, incluida su migración. Aún no hay datos que conservar.',
      ],
      gotchas: [
        'Necesitas JDK 25 y Docker en marcha: los tests de integración levantan un PostgreSQL.',
        'Editar una migración ya aplicada rompe Flyway por el checksum. Ahora puedes borrar el volumen con docker compose down -v; cuando haya datos, siempre una migración nueva.',
        'Compose publica la base en el puerto 5433 del host. Si arrancas desde el IDE, usa ese.',
      ],
      check: [
        './mvnw verify en verde, con la cobertura mínima y las reglas de arquitectura.',
        'docker compose up --build y un curl crean y devuelven un recurso.',
        'git grep -i order solo aparece en cláusulas ORDER BY.',
      ],
    },
    {
      id: 'modelo',
      title: 'Modelar Resource, TimeSlot y Booking',
      why: 'Aquí viven las reglas que no dependen de la base ni de HTTP. Si TimeSlot sabe decir si dos franjas chocan y Booking solo permite cambios de estado válidos, el resto del código será casi todo cableado.',
      design: [
        'TimeSlot: record con inicio y fin como Instant, inicio incluido y fin excluido. Métodos overlaps, duration y contains.',
        'Resource: nombre, zona horaria (ZoneId), horario de apertura por día y duración mínima y máxima.',
        'Booking: identificador, recurso, titular, franja, precio y estado. Inmutable: cancelar devuelve otra.',
        'Estados: CONFIRMED y CANCELLED. Cancelar dos veces no es un error, devuelve lo mismo.',
        'Validar antelación mínima, duración y horario en el dominio. La hora actual llega desde un Clock.',
      ],
      gotchas: [
        'Con intervalos cerrados, una reserva que acaba a las 11 choca con la que empieza a las 11. Por eso el fin queda fuera.',
        'Instant para guardar, ZoneId para interpretar. «De 9 a 21» solo tiene sentido en la zona del recurso.',
        'Una franja de 23:00 a 01:00 cruza el día. Decide si el horario de apertura lo permite y pruébalo.',
        'No añadas estados que hoy no usas. PENDING llegará si algún día hay pagos.',
      ],
      check: [
        'Test de tabla para overlaps con los casos de Allen: antes, pegado, solapado, dentro, igual y después.',
        'Una franja vacía o invertida no se puede construir.',
        'El dominio compila sin Spring, y sus tests tardan milisegundos.',
      ],
    },
    {
      id: 'adr-solapes',
      title: 'Escribir el ADR: dónde se garantiza que no hay solapamientos',
      why: 'Es la decisión central del proyecto y la pregunta de entrevista. «Consulto si está libre y luego inserto» falla en cuanto llegan dos a la vez. Hay que decidir qué lo impide de verdad, y con qué coste.',
      design: [
        'Opciones: consultar y después insertar, aislamiento SERIALIZABLE con reintentos, bloqueo pesimista de la fila del recurso y restricción de exclusión.',
        'Decisión en dos capas: la transacción bloquea la fila del recurso (FOR UPDATE), y la restricción de exclusión garantiza el resultado aunque alguien se salte el bloqueo.',
        'El dominio comprueba antes el horario y la duración, para dar un mensaje útil.',
        'Consecuencia aceptada: las reservas de un mismo recurso van en fila. Entre recursos distintos no hay espera.',
      ],
      gotchas: [
        'La restricción sola es correcta, pero no aguanta una avalancha: las inserciones en conflicto se esperan unas a otras y acaban en interbloqueo. En mi prueba con 50 simultáneas, tras 20 s no había entrado ninguna.',
        'Bloqueando antes la fila del recurso, 200 simultáneas se resolvieron en 0,16 s: una dentro y 199 rechazadas.',
        'READ COMMITTED no protege de nada aquí: cada transacción ve la franja libre porque la otra aún no ha confirmado.',
      ],
      check: [
        'El ADR enseña, con una línea de tiempo de dos transacciones, cómo falla la solución ingenua.',
        'Compara las cuatro opciones en corrección, coste y complejidad.',
        'Explica por qué hacen falta las dos capas y qué aporta cada una.',
      ],
    },
    {
      id: 'migracion',
      title: 'Crear la migración con la restricción de exclusión',
      why: 'Con esto, los solapamientos son imposibles para cualquiera: tu aplicación, un script o alguien con psql. La base es el último sitio donde se puede defender un invariante, y el único que ven todos.',
      design: [
        'Extensión btree_gist, para poder combinar igualdad de recurso y solape de rango en el mismo índice GiST.',
        'bookings con una columna slot de tipo tstzrange, siempre con límites [).',
        'Restricción EXCLUDE: mismo resource_id y slot que se solapa, solo para las que no están canceladas.',
        'CHECK de que el rango no está vacío y tiene los dos extremos.',
        'Nombre explícito para la restricción: el adaptador la reconocerá por él. Precio en numeric con su moneda.',
      ],
      gotchas: [
        'Un rango vacío no se solapa con nada, ni consigo mismo: la restricción deja pasar los que quieras. De ahí el CHECK.',
        'Sin la condición parcial, una reserva cancelada bloquea la franja para siempre.',
        'El índice de la restricción ya sirve para buscar por recurso y rango. No crees otro igual.',
        'JDBC no conoce tstzrange. Construye el rango en el SQL a partir de dos timestamptz, en vez de montar un texto en Java.',
      ],
      check: [
        'Tests contra PostgreSQL: solapada falla, contigua entra, misma franja en otro recurso entra y reservar tras cancelar entra.',
        'El error lleva el código SQLSTATE 23P01 y el nombre de tu restricción.',
        'EXPLAIN de «reservas de este recurso en este día» usa el índice.',
      ],
    },
  ],
  core: [
    {
      id: 'api',
      title: 'Implementar crear, consultar y cancelar reservas',
      why: 'Es el camino principal del servicio y marca el estilo de todo lo demás: controlador fino, caso de uso con la transacción y repositorio con SQL a la vista.',
      design: [
        'POST /api/v1/bookings (201 y Location), GET por identificador, GET de las propias con paginación por clave, y POST /{id}/cancellation.',
        'Caso de uso de crear: bloquear el recurso, validar con el dominio, calcular el precio, insertar. Todo en una transacción.',
        'Fechas en ISO 8601 con zona. La respuesta incluye la hora en la zona del recurso.',
        'Repositorio con JdbcClient. El SQL del bloqueo y el de la inserción, separados y con nombre claro.',
        'Cancelar actualiza con una condición sobre el estado, y mira cuántas filas cambió.',
      ],
      gotchas: [
        '@Transactional no actúa si el método se llama desde la misma clase, ni si la clase no es un bean de Spring. En la plantilla los casos de uso se crean en config: mira dónde está puesta la transacción.',
        'Bloquea el recurso antes de leer nada. Si lees primero, decides con datos viejos.',
        'Nada de llamadas HTTP ni correos dentro de la transacción: alargan el bloqueo de ese recurso para todos.',
        'Cancelar una reserva que ya empezó es una regla de negocio. Decide y devuelve un 409 con motivo.',
      ],
      check: [
        'Tests de la capa web con cada código de respuesta, y uno de integración de punta a punta.',
        'Una fecha sin zona devuelve 400 con el campo señalado.',
        'Cancelar dos veces devuelve lo mismo, sin error.',
      ],
    },
    {
      id: 'conflictos',
      title: 'Traducir los conflictos de la base a un 409 claro',
      why: 'Que la base diga no es un resultado normal del negocio: alguien llegó antes. Si eso sale como un 500, tus alertas saltarán por algo que funciona bien, y el cliente no sabrá qué hacer.',
      design: [
        'El adaptador captura la violación, mira SQLSTATE y nombre de la restricción, y lanza una excepción del dominio: SlotTakenException.',
        'El manejador global la convierte en problem+json (RFC 9457): 409, un type propio y estable, y la franja solicitada.',
        'Interbloqueo (40P01) y fallo de serialización (40001) son pasajeros: un reintento de la transacción completa con espera corta, y 503 si persiste.',
        'Cualquier otra violación de integridad es un fallo tuyo: 500, registrada y sin detalles en la respuesta.',
      ],
      gotchas: [
        'Spring traduce la violación de exclusión a una excepción general de integridad. No supongas el motivo: baja hasta el SQLSTATE de la causa.',
        'Tras un error, la transacción de PostgreSQL queda inservible. No puedes capturarlo y seguir consultando dentro de ella.',
        'No reveles de quién es la reserva que ocupa el hueco.',
        'El reintento va por fuera de @Transactional. Por dentro, reintentas en una transacción muerta.',
      ],
      check: [
        'Reservar una franja ocupada devuelve 409 con application/problem+json y el type documentado.',
        'Provocar otra violación (un CHECK) devuelve 500 sin nombres de tablas ni SQL.',
        'Un cliente puede distinguir «ocupado» de «fuera de horario» sin leer el texto.',
      ],
    },
    {
      id: 'disponibilidad',
      title: 'Calcular los huecos libres de un día',
      why: 'Es la consulta más frecuente: se mira la agenda muchas más veces de las que se reserva. También es donde las zonas horarias y el cambio de hora dejan de ser teoría.',
      design: [
        'GET /api/v1/resources/{id}/availability?date=2026-12-16&duration=PT1H. La fecha se interpreta en la zona del recurso.',
        'Cálculo en el dominio: horario de apertura del día menos reservas ordenadas, y huecos de al menos la duración pedida.',
        'La consulta trae solo las reservas que tocan ese día. El cálculo es un recorrido, sin más SQL.',
        'Caché corta (10 o 15 s) como Decorator del repositorio, invalidada al reservar o cancelar ese recurso.',
      ],
      gotchas: [
        'Un día no siempre dura 24 horas. En Madrid, el 29 de marzo de 2026 tiene 23 y el 25 de octubre, 25. Calcula el inicio del día siguiente, no sumes 24 horas.',
        'El 29 de marzo, las 2:30 no existen. Java te las convierte en las 3:30 sin avisar.',
        'Una reserva que empezó ayer y acaba hoy también ocupa hoy. Busca por solape, no por fecha de inicio.',
        'La disponibilidad es una foto: puede quedar vieja al instante. Quien manda es el POST, y el cliente debe contar con un 409.',
      ],
      check: [
        'Tests con los dos cambios de hora, un día cerrado, un día lleno y una reserva que cruza la medianoche.',
        'Los huecos y las reservas, juntos, cubren exactamente el horario de apertura.',
        'Tras reservar, la siguiente consulta ya no ofrece ese hueco, con la caché activa.',
      ],
    },
    {
      id: 'precios',
      title: 'Implementar precios con reglas combinables',
      why: 'Los precios cambian cada temporada, y siempre «solo un caso especial más». Si cada regla es una pieza que se suma a una lista, añadir otra no obliga a releer un método de cien líneas.',
      design: [
        'Interfaz PricingRule: recibe el contexto (recurso, franja, cliente) y el precio acumulado, y devuelve un ajuste con su motivo.',
        'Reglas: tarifa base por hora, suplemento por franja punta, descuento por antigüedad y promoción con fechas.',
        'Orden explícito y fijo. El resultado incluye el desglose, no solo el total.',
        'El precio calculado se guarda en la reserva y no se recalcula nunca.',
        'BigDecimal, con el redondeo al final y un modo escrito en el código.',
      ],
      gotchas: [
        'El orden importa: un 10 % antes o después de un suplemento fijo da otro total. Que lo decida la configuración, no el orden en que Spring encuentra los beans.',
        'Una reserva de 17:30 a 19:00 con la punta desde las 18:00 cruza dos tarifas. Reparte por tramos.',
        'Redondear en cada regla acumula céntimos. Una sola vez, al final.',
        'El precio lo calcula el servidor. Si el cliente manda uno, ignóralo o compáralo, pero nunca lo uses.',
      ],
      check: [
        'Test de tabla con cinco casos calculados a mano, incluido el que cruza dos tarifas.',
        'El desglose suma exactamente el total.',
        'Añadir una regla nueva no modifica ninguna clase existente, salvo la lista.',
      ],
    },
    {
      id: 'idempotencia',
      title: 'Implementar Idempotency-Key al crear',
      why: 'El móvil pierde la cobertura justo después de enviar, y el usuario vuelve a pulsar. Sin clave, la segunda petición recibe «ocupado»… por su propia reserva. Con clave, recibe la misma respuesta que la primera.',
      design: [
        'Cabecera Idempotency-Key obligatoria en el POST. Tabla con clave, titular, hash del cuerpo, código y respuesta.',
        'La clave se inserta al principio, en la misma transacción que la reserva. Si otra petición con la misma clave está en marcha, la segunda espera a que acabe.',
        'Repetida con el mismo cuerpo: la respuesta guardada, con el mismo código. Con otro cuerpo: 422.',
        'Única por (titular, clave), y se borra pasadas 24 horas.',
        'Solo se guardan las respuestas correctas. Un fallo deshace la transacción y libera la clave.',
      ],
      gotchas: [
        'Sin el titular en la clave, un usuario podría recibir la respuesta de otro.',
        'El hash se calcula sobre los datos ya interpretados. Con el texto original, un espacio de más cambia el resultado.',
        'Mantén siempre el mismo orden de bloqueos: primero la clave y luego el recurso. Dos órdenes distintos son un interbloqueo en espera.',
        'Guardar el 409 parece lógico, pero la transacción ya está rota cuando ocurre. Y al reintentar, quizá el hueco se haya liberado.',
      ],
      check: [
        'Diez peticiones simultáneas con la misma clave: una reserva y diez respuestas iguales, con el mismo identificador.',
        'Misma clave y otra franja: 422.',
        'Dos usuarios con la misma clave hacen dos reservas.',
      ],
    },
    {
      id: 'seguridad',
      title: 'Añadir autenticación con JWT y permisos por dueño',
      why: 'La plantilla viene sin autenticación a propósito. Saber quién eres es la parte fácil y la resuelve Spring. Lo que se olvida es comprobar que la reserva 123 es tuya: es el fallo más común en las API.',
      design: [
        'Spring Security como servidor de recursos OAuth2: valida firma, emisor, audiencia y caducidad del token. Tu servicio no guarda contraseñas.',
        'Para desarrollo, un par de claves local y un script que emite tokens. Nunca en el perfil de producción.',
        'Todo cerrado por defecto. Abiertos solo salud y documentación.',
        'El titular sale del token, jamás del cuerpo. El caso de uso recibe el usuario actual como argumento.',
        'La consulta filtra por titular en el SQL. Una reserva ajena devuelve 404, igual que una que no existe.',
        'Rol de gestor, que puede ver y cancelar las de su recurso.',
      ],
      gotchas: [
        'Un 403 confirma que esa reserva existe. Con 404 no regalas información.',
        'Desactivar CSRF es correcto en una API con cabecera Authorization y sin cookies. Si algún día usas cookies, deja de serlo.',
        'Los errores del filtro de seguridad no pasan por tu manejador de excepciones. Configúralos aparte, o el 401 saldrá con otro formato.',
        'Un identificador UUID dificulta adivinar, pero no sustituye a la comprobación.',
      ],
      check: [
        'Test que recorre todas las rutas sin token: 401 en todas menos las públicas.',
        'Token caducado, con otra firma y de otro emisor: 401 los tres.',
        'El 401 y el 404 usan problem+json, como el resto.',
      ],
    },
    {
      id: 'avisos',
      title: 'Enviar el correo de confirmación tras el commit',
      why: 'Si mandas el correo dentro de la transacción y luego falla, has confirmado una reserva que no existe. Y si el servidor de correo tarda, has tenido el recurso bloqueado todo ese rato.',
      design: [
        'El caso de uso publica un evento de dominio (reserva creada o cancelada). Un oyente lo recoge después del commit, en otro hilo.',
        'Puerto Notifier con un adaptador SMTP y un doble en memoria para los tests.',
        'Tiempo máximo en la conexión y en la lectura SMTP, y dos reintentos.',
        'Un fallo de correo se registra y se cuenta en una métrica. La reserva sigue siendo válida.',
        'Correo con la hora en la zona del recurso y un archivo .ics adjunto.',
      ],
      gotchas: [
        'Un oyente tras el commit que escribe en la base necesita una transacción nueva. En la antigua, sus cambios se pierden sin error.',
        'Si el proceso muere entre el commit y el envío, ese correo no sale. Aquí se acepta y se documenta; la solución completa es un outbox, que harás en order-saga.',
        'JavaMail no tiene tiempos máximos por defecto: espera para siempre.',
        'El nombre del recurso va en el asunto. Quita los saltos de línea o permitirás inyectar cabeceras.',
      ],
      check: [
        'Test: si la transacción se deshace, no se envía nada.',
        'Con el servidor de correo caído, reservar devuelve 201 igual de rápido.',
        'En el buzón de pruebas de Compose se ve el correo con la hora local correcta.',
      ],
    },
  ],
  testing: [
    {
      id: 'tests-nucleo',
      title: 'Completar los tests de dominio y casos de uso sin Spring',
      why: 'Arrancar Spring cuesta segundos; probar una regla, milisegundos. Si el núcleo es independiente de verdad, casi todos tus tests serán de los segundos y los ejecutarás sin pensarlo.',
      design: [
        'Casos de uso con repositorios en memoria escritos por ti, no con mocks. Se leen mejor y se reutilizan.',
        'Reloj fijo con Clock.fixed. Un ayudante para construir reservas con valores por defecto.',
        'Cubrir: fuera de horario, duración no permitida, antelación, cancelar a tiempo y tarde, y precio guardado.',
        'El repositorio en memoria también rechaza solapamientos. Un mismo test de contrato se ejecuta contra él y contra PostgreSQL.',
      ],
      gotchas: [
        'Un doble que acepta cualquier cosa da tests verdes y mentira. Por eso el contrato compartido.',
        'Verificar que «se llamó a save una vez» prueba la implementación. Comprueba el resultado.',
      ],
      check: [
        './mvnw test tarda menos de 10 s y no necesita Docker.',
        'El contrato pasa con las dos implementaciones.',
        'Cobertura de domain y application por encima del 90 %.',
      ],
    },
    {
      id: 'tests-concurrencia',
      title: 'Probar 200 peticiones simultáneas a la misma franja',
      why: 'Es la demostración del proyecto. Todo lo demás lo hace cualquier CRUD; esto prueba que el diseño aguanta justo en el momento en que los demás fallan.',
      design: [
        'Aplicación completa con Testcontainers en un puerto real y cliente HTTP con hilos virtuales.',
        'Un CountDownLatch para que las 200 salgan a la vez, cada una con su propia clave de idempotencia.',
        'Resultado exacto: un 201, 199 respuestas 409 y ningún 500 ni 503. En la base, una fila.',
        'Segunda prueba con franjas aleatorias que se cruzan: al final, ninguna pareja de reservas activas se solapa.',
        'Tercera: 200 peticiones a recursos distintos, para ver que no se estorban.',
      ],
      gotchas: [
        'El pool tiene 10 conexiones y 3 s de espera. Con 200 a la vez, si cada transacción tarda, las últimas reciben un error de conexión y no un 409. Ajusta la espera sabiendo por qué, no subas el pool a 200.',
        'Sin la salida simultánea, las peticiones llegan casi en fila y el test pasa aunque el diseño esté mal.',
        'Un reintento del cliente HTTP falsea las cuentas. Desactívalo.',
      ],
      check: [
        'Pasa 50 veces seguidas: @RepeatedTest(50).',
        'Quita el FOR UPDATE del recurso: aparecen interbloqueos y el test falla o se eterniza. Quita también la restricción: aparecen reservas dobles.',
        'Anota en el README el tiempo de las 200 peticiones.',
      ],
    },
    {
      id: 'tests-idempotencia',
      title: 'Probar la repetición de peticiones',
      why: 'La idempotencia tiene más estados de los que parece: repetida después, repetida a la vez, repetida tras un fallo y repetida con trampa. Cada uno es un test corto y ninguno se prueba bien a mano.',
      design: [
        'Secuencial: misma clave y cuerpo, misma respuesta y una sola reserva.',
        'Simultánea: diez a la vez con la misma clave.',
        'Tras un fallo: la primera recibe 409, se cancela la reserva que estorbaba y la repetición entra.',
        'Caída: cortar la aplicación entre la inserción y el commit. Al volver, la clave está libre.',
        'Y que un solo correo salga por reserva, aunque la petición se repita.',
      ],
      gotchas: [
        'Compara el cuerpo completo y el Location, no solo el código.',
        'Para el caso de la caída basta con una excepción forzada antes del commit. No hace falta matar el proceso.',
      ],
      check: [
        'Los cinco casos en verde, con un nombre que describe el escenario.',
        'Mover la inserción de la clave fuera de la transacción rompe al menos uno.',
        'La limpieza de claves viejas no borra las de hoy.',
      ],
    },
    {
      id: 'tests-permisos',
      title: 'Probar que nadie accede a reservas ajenas',
      why: 'Los permisos se rompen al añadir una ruta nueva y olvidar la comprobación. Un test que recorra todas las operaciones con el usuario equivocado te cubre también las que aún no existen.',
      design: [
        'Matriz: usuario dueño, otro usuario, gestor del recurso, gestor de otro recurso y anónimo, contra cada operación.',
        'Test parametrizado con el código esperado en cada casilla. La tabla es la documentación de permisos.',
        'Comprueba también los listados: que los ajenos no aparezcan, ni cambiando parámetros.',
        'Un test que lee las rutas registradas en Spring y falla si alguna no está en la matriz.',
      ],
      gotchas: [
        'Comprobar solo el código no basta: verifica que la reserva ajena sigue igual después del intento.',
        'El 404 por ajena y el 404 por inexistente deben ser idénticos, cuerpo incluido.',
        'Usa tokens firmados de verdad en al menos un test. Los atajos de prueba de Spring se saltan la validación.',
      ],
      check: [
        'Toda la matriz en verde.',
        'Añadir una ruta sin declararla en la matriz rompe el build.',
        'Quitar el filtro por titular del SQL rompe varias casillas.',
      ],
    },
    {
      id: 'carga',
      title: 'Medir con k6 y revisar las consultas lentas',
      why: 'Un p95 sin haberlo medido es una opinión. Con una carga parecida a la real verás qué consulta manda, y casi siempre es la de disponibilidad y no la que sospechabas.',
      design: [
        'Guion de k6 con una mezcla realista: 80 % disponibilidad, 15 % reservar y 5 % cancelar, repartido entre 50 recursos.',
        'Cien mil reservas cargadas antes, para que los índices trabajen.',
        'Umbrales dentro del guion: p95 menor de 100 ms y menos de un 1 % de errores. Los 409 no cuentan como error.',
        'pg_stat_statements activado en el Compose de carga. Después, EXPLAIN (ANALYZE, BUFFERS) de las tres consultas con más tiempo total.',
      ],
      gotchas: [
        'Si k6, la aplicación y la base comparten portátil, compiten por la CPU. Los números sirven para comparar cambios, no para presumir.',
        'Con una tabla vacía, PostgreSQL elige leerla entera y hace bien. Sin datos, el EXPLAIN no dice nada. Ejecuta ANALYZE tras la carga.',
        'Los primeros segundos miden el calentamiento de la JVM. Descártalos.',
        'Ordena las consultas por tiempo total y no por tiempo medio.',
      ],
      check: [
        'k6 run termina con todos los umbrales en verde, con 100 usuarios simultáneos.',
        'Ninguna consulta frecuente recorre la tabla entera.',
        'docs/rendimiento.md con los datos de antes y después de al menos una mejora.',
      ],
    },
  ],
  delivery: [
    {
      id: 'compose',
      title: 'Completar Compose con el servidor de correo de prueba',
      why: 'Quien evalúe el proyecto no configurará un SMTP. Con un buzón local, en dos minutos puede reservar y ver llegar el correo.',
      design: [
        'Servicio de correo de prueba (Mailpit), con su web en un puerto local y sin salida a Internet.',
        'Configuración de correo y de claves JWT por variables de entorno, documentadas en .env.example.',
        'Datos de ejemplo con un perfil demo: tres recursos, dos usuarios y algunas reservas.',
        'Un script que obtiene un token de demostración y hace el recorrido completo con curl.',
      ],
      gotchas: [
        'Publica los puertos solo en 127.0.0.1, como ya hace la plantilla.',
        'El perfil demo no puede activarse por error en producción. Que la aplicación no arranque con él si el emisor de tokens no es el local.',
        'La aplicación debe arrancar aunque el correo no esté: no es una dependencia de salud.',
      ],
      check: [
        'git clone, cp .env.example .env, docker compose up --build --wait y el script de demo funcionan en una máquina limpia.',
        'El correo aparece en el buzón.',
        'Parar el servicio de correo no cambia el estado de salud de la aplicación.',
      ],
    },
    {
      id: 'openapi',
      title: 'Documentar la API con OpenAPI y ejemplos',
      why: 'La especificación es el contrato con quien integra. Generada desde el código no se queda vieja; con ejemplos y errores bien descritos, sustituye a la mitad de las preguntas.',
      design: [
        'springdoc, en la versión compatible con Spring Boot 4. Documentación en /docs y especificación en /v3/api-docs.',
        'Cada operación: resumen, ejemplo de petición y respuesta, y todos sus códigos de error con su type.',
        'Documentar Idempotency-Key y el esquema de seguridad.',
        'La especificación se guarda en el repositorio. Un test falla si difiere de la generada: todo cambio de contrato se ve en la revisión.',
      ],
      gotchas: [
        'springdoc no adivina los errores de tu manejador global. Decláralos una vez, en un personalizador común.',
        'Las anotaciones de documentación, solo en el adaptador web. Si llegan al dominio, ArchUnit debe protestar.',
        'Los ejemplos con fechas fijas caducan si hay regla de antelación mínima. Usa fechas lejanas.',
      ],
      check: [
        'Desde /docs se puede autenticar y reservar sin otra herramienta.',
        'Un validador de OpenAPI pasa sin errores en el CI.',
        'Cambiar el nombre de un campo rompe el test de contrato.',
      ],
    },
    {
      id: 'readme',
      title: 'Escribir el README contando el problema de concurrencia',
      why: 'El CRUD no llama la atención; el problema sí. Cuenta primero cómo dos personas acaban con la misma pista, y después cómo lo evitas y cómo se demuestra.',
      design: [
        'Orden: el problema en un párrafo, línea de tiempo de la condición de carrera, la solución en dos capas, la prueba y cómo ejecutarlo.',
        'Tabla comparando las alternativas con cifras propias: solo restricción, bloqueo más restricción y SERIALIZABLE.',
        'Diagrama de la arquitectura hexagonal con los adaptadores reales.',
        'Límites: sin pagos, correo no garantizado ante una caída y reservas en serie por recurso.',
      ],
      gotchas: [
        'Mide las alternativas en tu equipo antes de publicarlas, y di en cuál.',
        'No hace falta enseñar todo el código: enlaza la migración, el caso de uso y el test.',
      ],
      check: [
        'Alguien que lee dos minutos entiende qué falla en «consulto y luego inserto».',
        'La orden que ejecuta el test de concurrencia está a la vista y funciona.',
        'Los criterios de aceptación del proyecto están revisados uno a uno.',
      ],
    },
  ],
}
