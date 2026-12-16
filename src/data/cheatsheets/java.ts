import type { CheatSheet } from './types.ts'

export const JAVA: CheatSheet = {
  id: 'java',
  name: 'Java',
  version: '27 (LTS: 25)',
  docs: 'https://docs.oracle.com/en/java/javase/27/',
  levels: {
    basico: [
      {
        title: 'Programa mínimo',
        code: String.raw`// Main.java  ->  java Main.java
void main() {
    IO.println("Hola");
    String name = IO.readln("Nombre: ");
    IO.println("Hola, " + name);
}`,
        note: 'Archivo compacto y main de instancia: definitivos desde Java 25.',
      },
      {
        title: 'Tipos, var y conversiones',
        code: String.raw`int n = 42;
long big = 1_000_000_000_000L;
double d = 3.14;
boolean ok = true;
var text = "inferido como String";

int parsed = Integer.parseInt("123");
String s = String.valueOf(n);
boolean same = "a".equals(s);   // no compares String con ==`,
      },
      {
        title: 'Control de flujo y switch',
        code: String.raw`for (int i = 0; i < 3; i++) IO.println(i);

int day = 3;
String kind = switch (day) {
    case 6, 7 -> "finde";
    default -> {
        String k = "laborable";
        yield k;
    }
};`,
      },
      {
        title: 'Arrays y colecciones',
        code: String.raw`import java.util.*;

int[] a = {3, 1, 2};
Arrays.sort(a);

List<String> names = new ArrayList<>(List.of("ana", "luis"));
Map<String, Integer> count = new HashMap<>();
for (String x : names) count.merge(x, 1, Integer::sum);`,
        note: 'List.of y Map.of devuelven colecciones inmutables.',
      },
      {
        title: 'Clases y excepciones',
        code: String.raw`class Account {
    private long cents;

    void deposit(long amount) {
        if (amount <= 0) throw new IllegalArgumentException("importe no válido");
        cents += amount;
    }
}

try {
    new Account().deposit(-1);
} catch (IllegalArgumentException e) {
    IO.println(e.getMessage());
}`,
      },
    ],
    intermedio: [
      {
        title: 'Records e interfaces selladas',
        code: String.raw`sealed interface Shape permits Circle, Rect {}
record Circle(double r) implements Shape {}
record Rect(double w, double h) implements Shape {
    Rect {                       // constructor compacto
        if (w < 0 || h < 0) throw new IllegalArgumentException();
    }
}`,
      },
      {
        title: 'Patrones en switch',
        code: String.raw`static double area(Shape s) {
    return switch (s) {
        case Circle(var r) when r == 0 -> 0;
        case Circle(var r) -> Math.PI * r * r;
        case Rect(var w, var h) -> w * h;
    };   // sin default: el compilador exige cubrir todo
}`,
      },
      {
        title: 'Streams',
        code: String.raw`import java.util.stream.*;

var byLength = Stream.of("uno", "dos", "tres")
    .filter(w -> !w.isBlank())
    .collect(Collectors.groupingBy(String::length));

int total = IntStream.rangeClosed(1, 10).sum();
var upper = Stream.of("a", "b").map(String::toUpperCase).toList();`,
      },
      {
        title: 'Optional y try-with-resources',
        code: String.raw`import java.io.*;
import java.nio.file.*;
import java.util.*;

Optional<String> name = Optional.ofNullable(System.getenv("USER"));
IO.println(name.map(String::toUpperCase).orElse("?"));

try (BufferedReader in = Files.newBufferedReader(Path.of("datos.txt"))) {
    in.lines().forEach(IO::println);
} catch (IOException e) {
    IO.println("No se pudo leer: " + e.getMessage());
}`,
      },
      {
        title: 'Genéricos con comodines',
        code: String.raw`// PECS: Producer Extends, Consumer Super
static <T> void copy(List<? extends T> src, List<? super T> dst) {
    for (T item : src) dst.add(item);
}

static <T extends Comparable<? super T>> T max(List<T> xs) {
    return Collections.max(xs);
}`,
      },
    ],
    avanzado: [
      {
        title: 'Hilos virtuales',
        code: String.raw`import java.util.concurrent.*;
import java.util.stream.IntStream;
import java.time.Duration;

try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    IntStream.range(0, 10_000).forEach(i -> executor.submit(() -> {
        Thread.sleep(Duration.ofSeconds(1));
        return i;
    }));
}   // close() espera a que terminen`,
        note: 'Para tareas que esperan E/S, no para cálculo intensivo.',
      },
      {
        title: 'CompletableFuture',
        code: String.raw`import java.util.concurrent.*;

var price = CompletableFuture.supplyAsync(() -> 100);
var tax = CompletableFuture.supplyAsync(() -> 21);

price.thenCombine(tax, Integer::sum)
     .orTimeout(2, TimeUnit.SECONDS)
     .exceptionally(e -> -1)
     .thenAccept(IO::println)
     .join();`,
      },
      {
        title: 'Scoped values',
        code: String.raw`static final ScopedValue<String> USER = ScopedValue.newInstance();

void main() {
    ScopedValue.where(USER, "ada").run(this::handle);
}

void handle() {
    IO.println(USER.get());
}`,
        note: 'Definitivos en Java 25. Alternativa inmutable y acotada a ThreadLocal.',
      },
      {
        title: 'Stream gatherers',
        code: String.raw`import java.util.stream.*;

var windows = Stream.of(1, 2, 3, 4, 5)
    .gather(Gatherers.windowSliding(3))
    .toList();   // [[1,2,3], [2,3,4], [3,4,5]]

var running = Stream.of(1, 2, 3)
    .gather(Gatherers.scan(() -> 0, Integer::sum))
    .toList();   // [1, 3, 6]`,
        note: 'Definitivos desde Java 24.',
      },
      {
        title: 'Primitivos en patrones (preview)',
        code: String.raw`// java --enable-preview Main.java
void main() {
    int code = 200;
    String msg = switch (code) {
        case 200 -> "OK";
        case int c when c >= 500 -> "error del servidor " + c;
        case int c -> "otro " + c;
    };
    IO.println(msg);
}`,
        note: 'Quinta preview en Java 27: puede cambiar. La concurrencia estructurada también sigue en preview.',
      },
    ],
  },
}
