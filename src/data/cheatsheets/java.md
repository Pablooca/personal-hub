## Cómo funciona Java

Java es de **tipado estático** y orientado a objetos. `javac` compila a **bytecode** (`.class`) que ejecuta la **JVM** en cualquier sistema; el compilador JIT traduce a código nativo lo que más se usa. El **recolector de basura** libera la memoria. El JDK incluye compilador y herramientas. La LTS actual es Java 25.

```bash
javac Main.java && java Main
java Main.java                       # ejecuta sin compilar a mano
jshell                               # consola interactiva
jar --create --file app.jar --main-class Main *.class
java -jar app.jar
```


**Qué ocurre por debajo.** La JVM empieza **interpretando** el bytecode; los métodos que se repiten mucho pasan por dos compiladores JIT (C1, rápido, y C2, muy optimizado). Por eso un programa necesita **calentar** y medir con un cronómetro a mano engaña: usa JMH.

| Zona de memoria | Contenido | Alcance |
| --- | --- | --- |
| Montón (heap) | Objetos y arrays | Todos los hilos; lo limpia el recolector |
| Pila (stack) | Variables locales y llamadas | Una por hilo |
| Metaspace | Clases y métodos | Todos los hilos |

Java pasa **siempre por valor**: de un objeto se copia la referencia. Puedes modificar el objeto recibido, pero reasignar el parámetro no afecta a quien llamó.

```java
static void change(int[] a, int n) {
    a[0] = 99;              // se ve fuera: mismo array
    a = new int[]{1};       // no se ve fuera: solo cambia la copia de la referencia
    n = 99;                 // no se ve fuera
}

void main() {
    int[] a = {0};
    int n = 0;
    change(a, n);
    IO.println(a[0] + " " + n);          // 99 0
    var rt = Runtime.getRuntime();
    IO.println(rt.availableProcessors() + " núcleos, " + rt.maxMemory() / (1 << 20) + " MiB como máximo");
}
```

## Programa, tipos y operadores

Hay tipos **primitivos** (`byte`, `short`, `int`, `long`, `float`, `double`, `char`, `boolean`), que guardan el valor, y **referencias** (todo lo demás), que apuntan a un objeto y pueden ser `null`. Cada primitivo tiene su envoltorio (`Integer`...). `var` infiere el tipo de una variable local. `final` impide reasignar.

Desde Java 25 un archivo puede tener un `main` sin declarar clase.

```java
void main() {
    int n = 42;
    long big = 1_000_000_000_000L;
    double d = 7 / 2;                 // 3.0: división entera
    var text = "hola";                // String
    final int MAX = 10;

    IO.println(7 % 3);
    IO.println((int) 3.9);            // 3: trunca
    IO.println(Integer.MAX_VALUE + 1);          // desborda en silencio
    IO.println(Math.addExact(1, 2));            // lanza si desborda
    IO.println(Integer.parseInt("123") + 1);

    Integer a = 1000, b = 1000;
    IO.println(a.equals(b));          // true; con == compararías referencias

    String name = IO.readln("Nombre: ");
    IO.println("Hola, " + name);
}
```

La forma clásica, válida en cualquier versión:

```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hola " + (args.length > 0 ? args[0] : "mundo"));
    }
}
```

## Cadenas, arrays y control de flujo

`String` es **inmutable**: cada cambio crea otra. Para concatenar en bucle usa `StringBuilder`. Compara con `equals`, nunca con `==`. Los arrays tienen tamaño fijo y comprueban los límites.

```java
void main() {
    String s = "  Hola Mundo ".strip();
    IO.println(s.length() + " " + s.charAt(0) + " " + s.substring(0, 4));
    IO.println(s.toUpperCase() + " " + s.contains("Mun") + " " + s.indexOf('o'));
    IO.println(String.join("-", s.split("\\s+")));
    IO.println("%s tiene %d años (%.1f)".formatted("Ada", 36, 2.5));

    var sb = new StringBuilder();
    for (int i = 0; i < 3; i++) sb.append(i);

    String json = """
        {"name": "Ada"}
        """;

    int[] a = {3, 1, 2};
    java.util.Arrays.sort(a);
    for (int x : a) IO.println(x);
    int[][] grid = new int[3][4];

    int day = 3;
    String kind = switch (day) {
        case 6, 7 -> "finde";
        default -> {
            String k = "laborable";
            yield k;
        }
    };
    int i = 0;
    while (i < 3) i++;
    IO.println(sb + json + kind + grid[0].length);
}
```

## Clases y objetos

Una clase define **campos**, **constructores** y **métodos**. La **encapsulación** oculta los datos (`private`) y expone operaciones que mantienen las reglas. `static` pertenece a la clase, no a cada objeto. La visibilidad va de `private` a sin modificador (paquete), `protected` y `public`.

```java
public class Account {
    private static int created = 0;
    private final String owner;
    private long cents;

    public Account(String owner) {
        this(owner, 0);
    }

    public Account(String owner, long cents) {
        this.owner = owner;
        this.cents = cents;
        created++;
    }

    public void deposit(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("importe no válido");
        cents += amount;
    }

    public long balance() { return cents; }
    public static int created() { return created; }

    @Override
    public String toString() { return owner + ": " + cents; }
}
```

## Herencia, interfaces y polimorfismo

`extends` hereda de **una** clase; `implements` cumple **varias** interfaces. El **polimorfismo** ejecuta el método del tipo real del objeto. Prefiere composición a herencia. Si redefines `equals`, redefine `hashCode`: las colecciones dependen de ambos.

```java
interface Shape {
    double area();
    default String describe() { return "figura de " + area(); }
}

abstract class Base implements Shape {
    protected final String name;
    Base(String name) { this.name = name; }
}

final class Square extends Base {
    private final double side;

    Square(double side) {
        super("cuadrado");
        this.side = side;
    }

    @Override public double area() { return side * side; }

    @Override public boolean equals(Object o) {
        return o instanceof Square s && s.side == side;
    }

    @Override public int hashCode() { return Double.hashCode(side); }
}
```

## Records, enums, sellados y patrones

Un `record` es una clase inmutable de datos con constructor, accesores, `equals`, `hashCode` y `toString` ya hechos. `sealed` limita quién puede implementar, y así el `switch` puede comprobar que cubres todos los casos.

```java
sealed interface Shape permits Circle, Rect {}
record Circle(double r) implements Shape {}
record Rect(double w, double h) implements Shape {
    Rect {                                   // constructor compacto
        if (w < 0 || h < 0) throw new IllegalArgumentException();
    }
}

enum Status {
    OPEN("abierto"), DONE("hecho");
    final String label;
    Status(String label) { this.label = label; }
}

static double area(Shape s) {
    return switch (s) {
        case Circle(var r) when r == 0 -> 0;
        case Circle(var r) -> Math.PI * r * r;
        case Rect(var w, var h) -> w * h;
    };                                       // sin default: exhaustivo
}

void main() {
    Object o = "texto";
    if (o instanceof String t && !t.isEmpty()) IO.println(t.length());
    IO.println(area(new Rect(2, 3)));
    for (Status st : Status.values()) IO.println(st + " " + st.label);
    IO.println(Status.valueOf("DONE"));
}
```

## Excepciones

Las **comprobadas** (`IOException`) hay que capturarlas o declararlas con `throws`; las **no comprobadas** (`RuntimeException`) indican errores de programación. `try-with-resources` cierra automáticamente lo que implemente `AutoCloseable`. No captures y calles.

```java
import java.io.*;
import java.nio.file.*;

class ConfigException extends Exception {
    ConfigException(String msg, Throwable cause) { super(msg, cause); }
}

String load(Path path) throws ConfigException {
    try (BufferedReader in = Files.newBufferedReader(path)) {
        return in.readLine();
    } catch (NoSuchFileException e) {
        return "";
    } catch (IOException e) {
        throw new ConfigException("no se pudo leer " + path, e);
    } finally {
        IO.println("fin");
    }
}

void main() throws ConfigException {
    IO.println(load(Path.of("no-existe.txt")).isEmpty());   // true
}
```

## Colecciones y genéricos

- `ArrayList`: acceso por índice O(1). `ArrayDeque`: pila y cola.
- `HashMap`/`HashSet`: O(1) de media, sin orden. `LinkedHashMap`: orden de inserción.
- `TreeMap`/`TreeSet`: ordenados, O(log n). `PriorityQueue`: saca el menor.
- `List.of`, `Map.of` y `Set.of` son inmutables.

Los **genéricos** dan seguridad de tipos en compilación. Regla PECS: si la colección produce, `? extends T`; si consume, `? super T`.

```java
import java.util.*;

static <T extends Comparable<? super T>> T max(List<? extends T> xs) {
    T best = xs.getFirst();
    for (T x : xs) if (x.compareTo(best) > 0) best = x;
    return best;
}

void main() {
    List<String> names = new ArrayList<>(List.of("luis", "ana"));
    names.add("eva");
    names.sort(Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
    names.removeIf(n -> n.startsWith("e"));

    Map<String, Integer> count = new HashMap<>();
    for (String w : "a b a".split(" ")) count.merge(w, 1, Integer::sum);
    count.computeIfAbsent("z", k -> 0);
    for (var e : count.entrySet()) IO.println(e.getKey() + "=" + e.getValue());

    Deque<Integer> stack = new ArrayDeque<>();
    stack.push(1); stack.pop();
    stack.offer(2); stack.poll();

    var pq = new PriorityQueue<Integer>(Comparator.reverseOrder());
    pq.add(1); pq.add(5);
    IO.println(pq.poll() + " " + max(names));
}
```


Los genéricos se **borran** al compilar: en ejecución, `List<String>` y `List<Integer>` son la misma clase. Por eso no existen `new T()` ni `new T[n]`, ni puedes comprobar `x instanceof List<String>` con un `Object`.

**Trampa**: modificar una colección mientras la recorres con `for` lanza `ConcurrentModificationException`. Usa `removeIf` o el `remove` del iterador. Y `List<Integer>.remove(1)` borra por **índice**; para borrar el valor, `remove(Integer.valueOf(1))`.

```java
import java.util.*;

void main() {
    var xs = new ArrayList<>(List.of(5, 1, 7));
    xs.remove(1);                           // índice 1
    xs.remove(Integer.valueOf(5));          // el valor 5
    IO.println(xs);                         // [7]
    try {
        for (Integer x : xs) xs.add(x);
    } catch (ConcurrentModificationException e) {
        IO.println("modificada mientras se recorría");
    }
}
```

## Lambdas y streams

Una **interfaz funcional** tiene un solo método abstracto: `Function`, `Predicate`, `Consumer`, `Supplier`. Una lambda la implementa. Un **stream** es una tubería: origen, operaciones intermedias **perezosas** y una operación terminal. No se reutiliza.

```java
import java.util.*;
import java.util.function.*;
import java.util.stream.*;

record Sale(String city, int amount) {}

void main() {
    Function<Integer, Integer> twice = x -> x * 2;
    Predicate<String> empty = String::isEmpty;

    var sales = List.of(new Sale("Lugo", 10), new Sale("Vigo", 30), new Sale("Lugo", 5));

    Map<String, Integer> byCity = sales.stream()
        .collect(Collectors.groupingBy(Sale::city, Collectors.summingInt(Sale::amount)));

    var top = sales.stream()
        .filter(s -> s.amount() > 5)
        .sorted(Comparator.comparingInt(Sale::amount).reversed())
        .map(Sale::city)
        .distinct()
        .toList();

    int total = IntStream.rangeClosed(1, 10).sum();
    int sum = sales.stream().map(Sale::amount).reduce(0, Integer::sum);
    Optional<Sale> first = sales.stream().findFirst();

    var windows = Stream.of(1, 2, 3, 4)
        .gather(Gatherers.windowSliding(3))      // Java 24+
        .toList();

    IO.println(byCity + " " + top + " " + total + " " + sum + " " + twice.apply(3)
        + empty.test("") + first.map(Sale::city).orElse("?") + windows);
}
```

## Archivos, fechas, paquetes y herramientas

`java.nio.file` maneja rutas y archivos; `java.time` tiene fechas inmutables. El nombre del **paquete** coincide con las carpetas. Para dependencias y pruebas se usa Maven o Gradle, con JUnit.

```java
import java.io.IOException;
import java.nio.file.*;
import java.time.*;
import java.util.List;

void main() throws IOException {
    Path p = Path.of("datos.txt");
    Files.write(p, List.of("uno", "dos"));
    Files.writeString(p, "tres\n", StandardOpenOption.APPEND);
    for (String line : Files.readAllLines(p)) IO.println(line);
    try (var lines = Files.lines(p)) {                // perezoso
        IO.println(lines.count());
    }
    try (var paths = Files.walk(Path.of("."))) {
        paths.filter(Files::isRegularFile).forEach(IO::println);
    }
    IO.println(LocalDate.now().plusDays(7));
    IO.println(Duration.between(Instant.now(), Instant.now().plusSeconds(90)));
}
```

```java
// src/test/java/CalcTest.java
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CalcTest {
    @Test void adds() { assertEquals(4, 2 + 2); }
    @Test void fails() { assertThrows(ArithmeticException.class, () -> { int x = 1 / 0; }); }
}
```


### Proyecto con Maven

La estructura es fija: `src/main/java`, `src/main/resources` y `src/test/java`. `mvn test` ejecuta las pruebas y `mvn package` crea el `.jar` en `target/`.

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.ejemplo</groupId>
  <artifactId>app</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.release>25</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.13.4</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
</project>
```

## Concurrencia: la teoría

Un programa Java es un proceso con varios **hilos** que comparten el montón. Un hilo pasa por los estados `NEW`, `RUNNABLE`, `BLOCKED` (espera un monitor), `WAITING` o `TIMED_WAITING` y `TERMINATED`.

| Problema | Qué ocurre | Defensa |
| --- | --- | --- |
| Carrera | Varios hilos modifican estado sin coordinarse | Lock, atómico, inmutabilidad |
| Visibilidad | Un hilo no ve el cambio de otro | `volatile`, lock |
| Interbloqueo | Espera circular de locks | Orden fijo, `tryLock` con tiempo |
| Inanición | Un hilo nunca consigue el recurso | Lock justo, pools separados |

Cómo elegir:

- **Cálculo**: un pool con tantos hilos como núcleos, fork/join o `parallelStream()`.
- **Espera de E/S**: hilos virtuales, uno por tarea.
- **Encadenar resultados**: `CompletableFuture`.
- **Varias máquinas**: HTTP, sockets o mensajería.

La mejor defensa es **no compartir estado mutable**: `record`, colecciones inmutables y paso de mensajes. El siguiente programa falla a propósito: `value++` son tres pasos (leer, sumar y escribir).

```java
class Unsafe { int value; }

void main() throws InterruptedException {
    var u = new Unsafe();
    Runnable job = () -> { for (int i = 0; i < 100_000; i++) u.value++; };
    var a = new Thread(job, "a");
    var b = new Thread(job, "b");
    IO.println(a.getState());               // NEW
    a.start(); b.start();
    a.join(); b.join();
    IO.println(a.getState());               // TERMINATED
    IO.println(u.value + " (debería ser 200000)");
}
```

## El modelo de memoria (JMM) y volatile

El compilador, el JIT y la CPU reordenan instrucciones y guardan valores en registros y cachés. El **modelo de memoria de Java** define cuándo una escritura es **visible** para otro hilo: solo si hay una relación **happens-before** entre ambas.

| Acción | Ocurre antes que |
| --- | --- |
| Una instrucción | Las siguientes del mismo hilo |
| Soltar un monitor o un lock | Tomarlo después |
| Escribir una variable `volatile` | Leer después ese valor |
| `t.start()` | Todo lo que hace `t` |
| Todo lo que hace `t` | El retorno de `t.join()` |
| Meter en una colección concurrente | Sacar ese elemento |
| Completar una tarea | El retorno de su `get()` |

La relación es **transitiva**: lo que escribiste antes del `volatile` también queda visible. Los campos `final` son visibles sin más al terminar el constructor, siempre que no dejes escapar `this` durante la construcción.

- `volatile` da visibilidad y orden, **no** atomicidad: sirve para banderas y para publicar objetos inmutables.
- Sin `volatile`, un bucle `while (!stop) {}` puede no terminar nunca: el JIT puede leer el campo una sola vez.

```java
import java.lang.invoke.*;

class Config {
    private record Data(String url, int retries) {}        // inmutable
    private volatile Data data = new Data("localhost", 3);

    void reload(String url, int retries) { data = new Data(url, retries); }

    String describe() {
        Data d = data;                       // una sola lectura: ambos campos coherentes
        return d.url() + "/" + d.retries();
    }
}

static class Lazy {                                 // comprobación doble
    private static volatile Lazy instance;   // sin volatile estaría roto
    static Lazy get() {
        Lazy l = instance;
        if (l == null) synchronized (Lazy.class) {
            l = instance;
            if (l == null) instance = l = new Lazy();
        }
        return l;
    }
}

static class Simple {                               // mejor: la JVM lo inicializa una vez y con seguridad
    private static class Holder { static final Simple IT = new Simple(); }
    static Simple get() { return Holder.IT; }
}

static class Flag {                                 // órdenes más débiles, como en C11
    private int payload;
    private boolean ready;
    private static final VarHandle READY;
    static {
        try { READY = MethodHandles.lookup().findVarHandle(Flag.class, "ready", boolean.class); }
        catch (ReflectiveOperationException e) { throw new ExceptionInInitializerError(e); }
    }
    void publish(int x) { payload = x; READY.setRelease(this, true); }
    Integer read() { return (boolean) READY.getAcquire(this) ? payload : null; }
}

static volatile boolean stop;

void main() throws InterruptedException {
    var t = new Thread(() -> { while (!stop) Thread.onSpinWait(); });
    t.start();
    stop = true;
    t.join();                                // termina gracias a volatile
    var c = new Config();
    c.reload("servidor", 5);
    var f = new Flag();
    f.publish(42);
    IO.println(c.describe() + " " + (Lazy.get() == Lazy.get()) + " " + (Simple.get() != null) + " " + f.read());
}
```

## Hilos, synchronized y locks

`synchronized` usa el monitor de un objeto: solo un hilo entra a la vez. `volatile` da visibilidad, pero **no** hace atómico `x++`. `ReentrantLock` añade intento con tiempo límite; `ReadWriteLock` separa lectores y escritores. Una interrupción es una petición cooperativa de parar.

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;

class Counter {
    private int value;
    synchronized void inc() { value++; }
    synchronized int get() { return value; }
}

void main() throws InterruptedException {
    var c = new Counter();
    var atomic = new AtomicLong();
    var fast = new LongAdder();                 // mejor con mucha contención
    var lock = new ReentrantLock();

    Runnable job = () -> {
        for (int i = 0; i < 10_000; i++) {
            c.inc();
            atomic.incrementAndGet();
            fast.increment();
            lock.lock();
            try { /* sección crítica */ } finally { lock.unlock(); }
        }
    };
    var t1 = new Thread(job);
    var t2 = Thread.ofPlatform().name("w2").start(job);
    t1.start();
    t1.join();
    t2.join();
    IO.println(c.get() + " " + atomic.get() + " " + fast.sum());

    if (lock.tryLock(1, TimeUnit.SECONDS)) lock.unlock();

    var t3 = Thread.ofPlatform().start(() -> {
        try { Thread.sleep(10_000); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    });
    t3.interrupt();
}
```


### Atómicos, wait/notify y condiciones

Las clases de `java.util.concurrent.atomic` usan **comparar e intercambiar** (CAS): reintentan sin bloquear. `updateAndGet` puede ejecutar su función varias veces, así que no debe tener efectos secundarios. Dos operaciones atómicas seguidas **no** forman una operación atómica.

`wait` suelta el monitor y duerme; `notifyAll` despierta a los que esperan. Siempre dentro de `synchronized` y en un `while`. Con `ReentrantLock` se usan `Condition`, que permiten colas de espera separadas. En código nuevo, lo normal es una `BlockingQueue`.

```java
import java.util.*;
import java.util.concurrent.atomic.*;
import java.util.concurrent.locks.*;

class Buffer<T> {
    private final Deque<T> items = new ArrayDeque<>();
    private final int max;
    private final ReentrantLock lock = new ReentrantLock();
    private final Condition notFull = lock.newCondition(), notEmpty = lock.newCondition();

    Buffer(int max) { this.max = max; }

    void put(T x) throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (items.size() == max) notFull.await();
            items.addLast(x);
            notEmpty.signal();
        } finally { lock.unlock(); }
    }

    T take() throws InterruptedException {
        lock.lockInterruptibly();
        try {
            while (items.isEmpty()) notEmpty.await();
            T x = items.removeFirst();
            notFull.signal();
            return x;
        } finally { lock.unlock(); }
    }
}

record Range(int lo, int hi) {}

void main() throws InterruptedException {
    var buffer = new Buffer<Integer>(2);
    var producer = new Thread(() -> {
        try { for (int i = 1; i <= 5; i++) buffer.put(i); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    });
    producer.start();
    int sum = 0;
    for (int i = 0; i < 5; i++) sum += buffer.take();
    IO.println(sum);                                 // 15

    var max = new AtomicInteger();
    for (int x : new int[]{3, 9, 4}) max.accumulateAndGet(x, Math::max);
    // Dos valores que cambian juntos: un objeto inmutable en una sola referencia
    var range = new AtomicReference<>(new Range(0, 10));
    range.updateAndGet(r -> new Range(r.lo() + 1, r.hi() + 1));
    IO.println(max.get() + " " + range.get());
}
```

## Executors, futuros y coordinación

No crees un hilo por tarea a mano: envíala a un **ExecutorService**, que reutiliza hilos. Un `Future` representa un resultado pendiente; `CompletableFuture` permite encadenar. Coordinadores: `CountDownLatch` (esperar N sucesos), `Semaphore` (limitar), `BlockingQueue` (productor y consumidor).

```java
import java.util.*;
import java.util.concurrent.*;

void main() throws Exception {
    int cores = Runtime.getRuntime().availableProcessors();
    try (var pool = Executors.newFixedThreadPool(cores)) {
        List<Callable<Integer>> tasks = new ArrayList<>();
        for (int i = 0; i < 8; i++) { int n = i; tasks.add(() -> n * n); }
        for (Future<Integer> f : pool.invokeAll(tasks)) IO.println(f.get());
    }

    var price = CompletableFuture.supplyAsync(() -> 100);
    var tax = CompletableFuture.supplyAsync(() -> 21);
    price.thenCombine(tax, Integer::sum)
         .orTimeout(2, TimeUnit.SECONDS)
         .exceptionally(e -> -1)
         .thenAccept(IO::println)
         .join();

    BlockingQueue<Integer> queue = new ArrayBlockingQueue<>(10);
    var done = new CountDownLatch(1);
    Thread.startVirtualThread(() -> {
        try {
            for (int x; (x = queue.take()) >= 0; ) IO.println("consumido " + x);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        done.countDown();
    });
    for (int i = 0; i < 3; i++) queue.put(i);
    queue.put(-1);
    done.await();

    var map = new ConcurrentHashMap<String, Integer>();
    map.merge("k", 1, Integer::sum);             // atómico
    var permits = new Semaphore(3);
    permits.acquire();
    try { IO.println(map); } finally { permits.release(); }
}
```


### Dimensionar, cerrar y encadenar

- `newCachedThreadPool` crea hilos sin límite y `newFixedThreadPool` tiene una cola sin límite: con carga alta agotan la memoria. En servidores define un `ThreadPoolExecutor` con cola acotada y política de rechazo.
- `submit` **guarda** la excepción en el `Future`: si nunca llamas a `get`, no te enteras.
- No esperes dentro de un pool el resultado de otra tarea del **mismo** pool: si todos los hilos esperan, se bloquea.
- `close()` (Java 19+) espera a que acabe todo. `shutdownNow()` interrumpe.

En `CompletableFuture`: `thenApply` transforma, `thenCompose` encadena otra operación asíncrona, `thenCombine` une dos, `allOf` espera a todas y `anyOf` a la primera. Las versiones `Async` sin executor usan el pool común: para E/S pasa el tuyo.

```java
import java.util.*;
import java.util.concurrent.*;

CompletableFuture<String> user(int id, Executor ex) {
    return CompletableFuture.supplyAsync(() -> "usuario" + id, ex);
}

CompletableFuture<Integer> orders(String user, Executor ex) {
    return CompletableFuture.supplyAsync(() -> {
        if (user.endsWith("3")) throw new IllegalStateException("sin datos de " + user);
        return user.length();
    }, ex);
}

void main() {
    try (var io = Executors.newVirtualThreadPerTaskExecutor()) {
        List<CompletableFuture<Integer>> all = new ArrayList<>();
        for (int id = 1; id <= 4; id++)
            all.add(user(id, io)
                .thenCompose(u -> orders(u, io))             // depende del anterior
                .completeOnTimeout(0, 2, TimeUnit.SECONDS)
                .handle((n, error) -> error == null ? n : -1));
        CompletableFuture.allOf(all.toArray(CompletableFuture[]::new)).join();
        IO.println(all.stream().map(CompletableFuture::join).toList());   // [8, 8, -1, 8]
    }

    // Pool de producción: cola acotada; si se llena, ejecuta quien envía (frena la entrada)
    try (var pool = new ThreadPoolExecutor(2, 4, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100), new ThreadPoolExecutor.CallerRunsPolicy());
         var timer = Executors.newScheduledThreadPool(1)) {
        pool.submit(() -> IO.println("en el pool"));
        timer.schedule(() -> IO.println("más tarde"), 50, TimeUnit.MILLISECONDS);
    }
}
```

## Hilos virtuales

Un **hilo de plataforma** es un hilo del sistema: reserva en torno a 1 MB de pila y conviene tener cientos, no millones. Un **hilo virtual** (Java 21) lo gestiona la JVM: se **monta** sobre un hilo portador para ejecutar y se desmonta al bloquearse en E/S, `sleep` o un lock. Puedes escribir código bloqueante sencillo y atender miles de conexiones.

- No aceleran el cálculo: hay tantos portadores como núcleos.
- **No los metas en un pool**: crea uno por tarea. Para limitar el acceso a un recurso, usa un `Semaphore`.
- Desde Java 24, bloquearse dentro de `synchronized` ya no retiene el portador; en 21-23 sí, y ahí conviene `ReentrantLock`. El código nativo lo sigue reteniendo.
- Cuidado con `ThreadLocal` pesados: se multiplican por cada hilo. Los **scoped values** (Java 25) comparten un dato inmutable con las llamadas interiores.

```java
import java.time.*;
import java.util.concurrent.*;
import java.util.stream.IntStream;

static final ScopedValue<String> USER = ScopedValue.newInstance();

void main() throws Exception {
    var start = Instant.now();
    var db = new Semaphore(500);                 // la base solo admite 500 a la vez
    try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
        var results = IntStream.range(0, 5_000).mapToObj(i -> executor.submit(() -> {
            db.acquire();
            try {
                Thread.sleep(Duration.ofMillis(50));     // simula una consulta
                return i;
            } finally { db.release(); }
        })).toList();
        long sum = 0;
        for (var f : results) sum += f.get();
        IO.println(sum);                         // 12497500
    }
    IO.println(Duration.between(start, Instant.now()).toMillis() + " ms");   // en torno a 500

    ScopedValue.where(USER, "ada").run(() -> IO.println(USER.get()));
}
```

## Concurrencia estructurada

Trata varias subtareas como **una unidad**: nacen y mueren dentro de un bloque. Si una falla, se cancelan las demás; si se interrumpe la madre, también. Ninguna queda huérfana y los volcados de hilos muestran la jerarquía.

Sigue en **preview**: se compila y ejecuta con `--enable-preview`, y su API ha cambiado entre versiones. Este ejemplo está probado con Java 26. El **joiner** decide la política:

- Por defecto: espera a todas y lanza excepción si alguna falla.
- `Joiner.anySuccessfulOrThrow()`: se queda con la primera que acabe bien y cancela el resto.
- `Joiner.allSuccessfulOrThrow()`: devuelve todos los resultados.

```bash
java --enable-preview --source 26 Main.java
```

```java
// requiere --enable-preview
import java.util.concurrent.*;
import java.util.concurrent.StructuredTaskScope.Joiner;

record Page(String user, int orders) {}

Page load() throws InterruptedException {
    try (var scope = StructuredTaskScope.open()) {
        var user = scope.fork(() -> "ada");            // cada una en un hilo virtual
        var orders = scope.fork(() -> { Thread.sleep(20); return 3; });
        scope.join();                                  // espera; lanza si alguna falla
        return new Page(user.get(), orders.get());
    }
}

String fastest() throws InterruptedException {
    try (var scope = StructuredTaskScope.open(Joiner.<String>anySuccessfulOrThrow())) {
        scope.fork(() -> { Thread.sleep(500); return "réplica lenta"; });
        scope.fork(() -> { Thread.sleep(10); return "réplica rápida"; });
        return scope.join();                           // la otra se cancela
    }
}

void main() throws Exception {
    IO.println(load());
    IO.println(fastest());
}
```

## Fork/join y streams paralelos

**Fork/join** divide un problema en dos hasta que cada parte es pequeña. Cada hilo tiene su cola de tareas y, cuando se queda sin trabajo, **roba** de la cola de otro: así se equilibra solo.

`parallelStream()` usa el `ForkJoinPool` común, **compartido por toda la JVM**, con un hilo menos que núcleos. Nunca metas E/S ahí: frenarías al resto del programa.

- Compensa con muchos elementos, coste alto por elemento y una fuente fácil de partir: arrays, `ArrayList` e `IntStream.range` sí; `LinkedList` e `iterate`, no.
- Las funciones no deben tocar estado compartido. La operación de `reduce` debe ser **asociativa** y su valor inicial, neutro.
- `forEach` no respeta el orden; `forEachOrdered` sí, a costa de velocidad. `limit` y `sorted` paralelizan mal.
- Umbral razonable: que cada hoja tarde entre decenas y cientos de microsegundos.

```java
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.*;

class MergeSort extends RecursiveAction {
    private final int[] a, tmp;
    private final int lo, hi;
    MergeSort(int[] a, int[] tmp, int lo, int hi) { this.a = a; this.tmp = tmp; this.lo = lo; this.hi = hi; }

    @Override protected void compute() {
        if (hi - lo <= 8192) { Arrays.sort(a, lo, hi); return; }      // umbral
        int mid = (lo + hi) >>> 1;
        invokeAll(new MergeSort(a, tmp, lo, mid), new MergeSort(a, tmp, mid, hi));
        System.arraycopy(a, lo, tmp, lo, hi - lo);
        for (int i = lo, j = mid, k = lo; k < hi; k++)
            a[k] = j >= hi || (i < mid && tmp[i] <= tmp[j]) ? tmp[i++] : tmp[j++];
    }
}

static boolean prime(int n) {
    return n > 1 && IntStream.rangeClosed(2, (int) Math.sqrt(n)).noneMatch(d -> n % d == 0);
}

void main() {
    int[] a = new Random(1).ints(1_000_000).toArray();
    int[] expected = a.clone();
    Arrays.parallelSort(expected);                        // el que trae el JDK
    try (var pool = new ForkJoinPool(4)) {                // pool propio, no el común
        pool.invoke(new MergeSort(a, new int[a.length], 0, a.length));
    }
    IO.println(Arrays.equals(a, expected));               // true

    IO.println(IntStream.range(0, 200_000).parallel().filter(v -> prime(v)).count());   // 17984

    // MAL:  var out = new ArrayList<Integer>(); stream.parallel().forEach(out::add);
    List<Integer> squares = IntStream.range(0, 1000).parallel().map(i -> i * i).boxed().toList();
    Map<Integer, Long> byDigit = IntStream.range(0, 1000).parallel().boxed()
        .collect(Collectors.groupingByConcurrent(i -> i % 10, Collectors.counting()));
    IO.println(squares.size() + " " + byDigit.get(3));    // 1000 100
}
```

## Distribuido: sockets TCP

En un sistema distribuido los procesos solo se comunican por mensajes y la red puede fallar. Pon **tiempos límite**, reintenta con espera creciente y diseña operaciones **idempotentes**. TCP es un flujo: delimita los mensajes (aquí, por líneas). Un hilo virtual por cliente escala muy bien.

```java
import java.io.*;
import java.net.*;
import java.util.concurrent.*;

void serve(Socket client) {
    try (client;
         var in = new BufferedReader(new InputStreamReader(client.getInputStream()));
         var out = new PrintWriter(client.getOutputStream(), true)) {
        client.setSoTimeout(30_000);
        for (String line; (line = in.readLine()) != null; ) out.println("eco: " + line);
    } catch (IOException e) {
        IO.println("cliente perdido: " + e.getMessage());
    }
}

void main() throws IOException {
    try (var server = new ServerSocket(9000);
         var pool = Executors.newVirtualThreadPerTaskExecutor()) {
        while (true) {
            Socket client = server.accept();
            pool.submit(() -> serve(client));
        }
    }
}
```

```java
// Cliente.java
import java.io.*;
import java.net.*;

void main() throws IOException {
    try (var s = new Socket()) {
        s.connect(new InetSocketAddress("localhost", 9000), 5000);
        s.setSoTimeout(5000);
        var out = new PrintWriter(s.getOutputStream(), true);
        var in = new BufferedReader(new InputStreamReader(s.getInputStream()));
        out.println("hola");
        IO.println(in.readLine());
    }
}
```

## Distribuido: HTTP

El JDK trae un cliente HTTP moderno (`java.net.http`) y un servidor sencillo (`com.sun.net.httpserver`), suficiente para servicios pequeños. En producción se usa Spring Boot, Quarkus o similar.

```java
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.concurrent.Executors;

void main() throws Exception {
    var server = HttpServer.create(new InetSocketAddress(8080), 0);
    server.createContext("/ping", ex -> {
        byte[] body = "{\"ok\":true}".getBytes();
        ex.getResponseHeaders().set("Content-Type", "application/json");
        ex.sendResponseHeaders(200, body.length);
        try (var out = ex.getResponseBody()) { out.write(body); }
    });
    server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
    server.start();

    try (var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()) {
        var req = HttpRequest.newBuilder(URI.create("http://localhost:8080/ping"))
            .timeout(Duration.ofSeconds(5))
            .build();
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                IO.println(client.send(req, BodyHandlers.ofString()).body());
                break;
            } catch (java.io.IOException e) {
                Thread.sleep(1000L << attempt);
            }
        }
    }
    server.stop(0);
}
```

## Distribuido: consultar muchos servicios a la vez

El patrón **dispersar y reunir** (scatter-gather) lanza peticiones a varios nodos y combina las respuestas. En una red real hay que protegerse:

- **Tiempo límite** por petición y para el conjunto.
- **Reintentos** solo para operaciones idempotentes, con espera exponencial y algo de aleatoriedad.
- **Resultado parcial**: decide qué haces si falta un nodo.
- **Cortacircuitos**: tras varios fallos seguidos, deja de llamar un rato para que el servicio se recupere.

```java
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

static HttpServer node(int id, AtomicInteger failures) throws Exception {
    var s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    s.createContext("/parte", ex -> {
        boolean fail = failures.getAndDecrement() > 0;        // falla las primeras veces
        byte[] body = String.valueOf(id * 10).getBytes();
        ex.sendResponseHeaders(fail ? 503 : 200, body.length);
        try (var out = ex.getResponseBody()) { out.write(body); }
    });
    s.start();
    return s;
}

static CompletableFuture<Integer> fetch(HttpClient http, URI uri, int attempts) {
    var req = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(2)).build();
    return http.sendAsync(req, BodyHandlers.ofString())
        .thenApply(r -> {
            if (r.statusCode() != 200) throw new CompletionException(new java.io.IOException("HTTP " + r.statusCode()));
            return Integer.parseInt(r.body());
        })
        .exceptionallyCompose(e -> {
            if (attempts <= 1) return CompletableFuture.failedFuture(e);
            long wait = (100L << (3 - attempts)) + ThreadLocalRandom.current().nextLong(50);
            var later = CompletableFuture.delayedExecutor(wait, TimeUnit.MILLISECONDS);
            return CompletableFuture.supplyAsync(() -> null, later)
                .thenCompose(x -> fetch(http, uri, attempts - 1));
        });
}

void main() throws Exception {
    var nodes = List.of(node(1, new AtomicInteger(0)), node(2, new AtomicInteger(1)), node(3, new AtomicInteger(99)));
    try (var http = HttpClient.newHttpClient()) {
        var parts = nodes.stream()
            .map(n -> URI.create("http://127.0.0.1:" + n.getAddress().getPort() + "/parte"))
            .map(u -> fetch(http, u, 3)
                .thenApply(Optional::of)
                .exceptionally(e -> Optional.empty()))        // nodo caído: resultado parcial
            .toList();
        var values = parts.stream().map(CompletableFuture::join).flatMap(Optional::stream).toList();
        IO.println(values + " de " + nodes.size() + " nodos");  // [10, 20] de 3 nodos
    }
    nodes.forEach(n -> n.stop(0));
}
```

## Distribuido: mensajería

Una **cola** o un **registro de eventos** (Kafka, RabbitMQ, ActiveMQ) desacopla a quien produce de quien consume: si el consumidor cae, los mensajes esperan. En Kafka un **tema** se divide en **particiones**; el orden solo se garantiza dentro de una, y los mensajes con la misma clave van a la misma. Cada partición la lee un único consumidor del grupo: así se reparte la carga.

La entrega habitual es **al menos una vez**: tras un fallo, un mensaje puede llegar dos veces. El consumidor debe ser **idempotente**: guarda los identificadores ya tratados, idealmente en la misma transacción que el resultado.

```java
// Las mismas ideas en una sola JVM: particiones por clave y descarte de repetidos
import java.util.*;
import java.util.concurrent.*;

record Event(String id, String key, int amount) {}

void main() throws Exception {
    int partitions = 3;
    List<BlockingQueue<Optional<Event>>> topic = new ArrayList<>();
    for (int i = 0; i < partitions; i++) topic.add(new LinkedBlockingQueue<>(100));
    Map<String, Integer> balance = new ConcurrentHashMap<>();
    Set<String> seen = ConcurrentHashMap.newKeySet();

    try (var consumers = Executors.newVirtualThreadPerTaskExecutor()) {
        for (var partition : topic) consumers.submit(() -> {
            for (Optional<Event> m; (m = partition.take()).isPresent(); ) {
                Event e = m.get();
                if (seen.add(e.id())) balance.merge(e.key(), e.amount(), Integer::sum);
            }
            return null;
        });
        var events = List.of(new Event("1", "ana", 10), new Event("2", "luis", 5),
                             new Event("1", "ana", 10), new Event("3", "ana", -4));   // el 1 llega dos veces
        for (Event e : events) topic.get(Math.floorMod(e.key().hashCode(), partitions)).put(Optional.of(e));
        for (var partition : topic) partition.put(Optional.empty());                  // fin
    }
    IO.println(new TreeMap<>(balance));                 // {ana=6, luis=5}
}
```

```java
// Con Kafka (dependencia org.apache.kafka:kafka-clients)
var props = new Properties();
props.put("bootstrap.servers", "localhost:9092");
props.put("group.id", "cobros");
props.put("enable.auto.commit", "false");
props.put("key.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");
props.put("value.deserializer", "org.apache.kafka.common.serialization.StringDeserializer");

try (var consumer = new KafkaConsumer<String, String>(props)) {
    consumer.subscribe(List.of("pedidos"));
    while (true) {
        for (var r : consumer.poll(Duration.ofMillis(500))) process(r.key(), r.value());
        consumer.commitSync();        // confirmar DESPUÉS de procesar: al menos una vez
    }
}
```

## Distribuido: RMI y arquitecturas

**RMI** permite llamar a métodos de un objeto en otra JVM; los argumentos se serializan. Úsalo solo en redes de confianza. Hoy es más común HTTP/REST o gRPC entre servicios, colas como Kafka para desacoplar, y Spark o Flink para procesar datos en clúster.

- **Teorema CAP**: ante una partición de red hay que elegir entre consistencia y disponibilidad.
- **Entrega al menos una vez**: el receptor debe deduplicar.
- **Consenso** (Raft, Paxos): varios nodos acuerdan un valor aunque alguno falle.

```java
import java.rmi.*;
import java.rmi.registry.*;
import java.rmi.server.UnicastRemoteObject;

interface Greeter extends Remote {
    String greet(String name) throws RemoteException;
}

class GreeterImpl implements Greeter {
    public String greet(String name) { return "Hola, " + name; }
}

void main(String[] args) throws Exception {
    if (args.length > 0 && args[0].equals("server")) {
        var impl = new GreeterImpl();
        var stub = (Greeter) UnicastRemoteObject.exportObject(impl, 0);
        LocateRegistry.createRegistry(1099).rebind("greeter", stub);
        Thread.currentThread().join();          // mantener vivo
    } else {
        var g = (Greeter) LocateRegistry.getRegistry("localhost").lookup("greeter");
        IO.println(g.greet("Ada"));
    }
}
```

## La JVM y diagnóstico

El montón se divide en generaciones; G1 es el recolector por defecto y ZGC reduce las pausas. Un `OutOfMemoryError` suele ser una colección que crece sin límite.

```bash
java -Xms256m -Xmx2g -XX:+UseZGC Main.java
jps                                  # procesos Java
jstack <pid>                         # pilas de hilos, detecta interbloqueos
jcmd <pid> GC.heap_info
java -XX:+FlightRecorder -XX:StartFlightRecording=duration=30s,filename=app.jfr Main
```
