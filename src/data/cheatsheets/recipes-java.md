## Errores HTTP con formato estándar

Un solo sitio traduce excepciones a RFC 9457. Lo inesperado se registra entero y hacia fuera sale un mensaje genérico.

```java
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {      // ya cubre validación y JSON inválido
    private static final Logger log = LoggerFactory.getLogger(ApiErrors.class);

    static class ConflictException extends RuntimeException {
        ConflictException(String message) { super(message); }
    }

    @ExceptionHandler
    ProblemDetail conflict(ConflictException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler
    ProblemDetail unexpected(Exception e) {
        log.error("Error no controlado", e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno");
    }
}
```

## Configuración tipada

`@Validated` sobre un record: si falta un valor o está fuera de rango, la aplicación no arranca.

```java
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("payments")
record PaymentsProperties(
        @NotNull URI baseUrl,
        @DefaultValue("3s") Duration timeout,
        @DefaultValue("3") @Min(1) @Max(10) int attempts) {}
```

```yaml
# application.yaml; actívalo con @ConfigurationPropertiesScan
payments:
  base-url: ${PAYMENTS_URL}
  timeout: 2s
```

## Reintentos con espera exponencial y azar

Quien llama decide qué errores son pasajeros. Una interrupción nunca se reintenta.

```java
import java.time.Duration;
import java.util.concurrent.Callable;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Predicate;

final class Retry {
    static <T> T call(Callable<T> task, int attempts, Duration base, Predicate<Exception> retryable)
            throws Exception {
        for (int attempt = 1; ; attempt++) {
            try {
                return task.call();
            } catch (InterruptedException e) {
                throw e;
            } catch (Exception e) {
                if (attempt >= attempts || !retryable.test(e)) throw e;
                long cap = Math.min(base.toMillis() << Math.min(attempt, 16), 10_000);
                Thread.sleep(ThreadLocalRandom.current().nextLong(cap + 1));
            }
        }
    }

    public static void main(String[] args) throws Exception {
        var calls = new AtomicInteger();
        String result = call(() -> {
            if (calls.incrementAndGet() < 3) throw new java.io.IOException("caído");
            return "ok";
        }, 5, Duration.ofMillis(1), e -> e instanceof java.io.IOException);
        System.out.println(result + " en " + calls + " intentos");     // ok en 3 intentos
    }
}
```

## Muchas llamadas a la vez con hilos virtuales

Crear miles de hilos virtuales es barato; el servicio de destino, no. El `Semaphore` limita cuántas van a la vez.

```java
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.Semaphore;
import java.util.concurrent.atomic.AtomicInteger;

final class Parallel {
    /** Resultados en el orden de entrada. Si una falla, cancela el resto. */
    static <T> List<T> all(List<Callable<T>> tasks, int limit) throws InterruptedException, ExecutionException {
        var slots = new Semaphore(limit);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<T>> futures = new ArrayList<>();
            for (var task : tasks)
                futures.add(executor.submit(() -> {
                    slots.acquire();
                    try {
                        return task.call();
                    } finally {
                        slots.release();
                    }
                }));
            try {
                List<T> results = new ArrayList<>();
                for (var f : futures) results.add(f.get());
                return results;
            } catch (ExecutionException | InterruptedException e) {
                futures.forEach(f -> f.cancel(true));
                throw e;
            }
        }
    }

    public static void main(String[] args) throws Exception {
        var running = new AtomicInteger();
        var peak = new AtomicInteger();
        List<Callable<Integer>> tasks = new ArrayList<>();
        for (int i = 0; i < 200; i++) {
            int n = i;
            tasks.add(() -> {
                peak.accumulateAndGet(running.incrementAndGet(), Math::max);
                Thread.sleep(5);
                running.decrementAndGet();
                return n;
            });
        }
        System.out.println(all(tasks, 20).size() + " tareas, pico " + peak);   // pico <= 20
    }
}
```

## Cliente HTTP con tiempos máximos

Un cliente compartido, tiempo máximo de conexión **y** de petición, y comprobación del código: `HttpClient` no lanza nada con un 500.

```java
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;

final class Api {
    private static final HttpClient CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    static String get(URI uri) throws IOException, InterruptedException {
        var request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(10))
                .header("Accept", "application/json")
                .build();
        var response = CLIENT.send(request, BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2)
            throw new IOException("HTTP " + response.statusCode() + " en " + uri.getPath());
        return response.body();
    }
}
```

## Ejecutor limitado y parada ordenada

Un pool con cola **limitada** y `CallerRunsPolicy` frena a quien envía trabajo en vez de llenar la memoria.

```java
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.LongAdder;

final class Workers {
    static ThreadPoolExecutor create(int threads, int queue) {
        return new ThreadPoolExecutor(threads, threads, 0, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(queue), new CallerRunsPolicy());
    }

    static void stop(ThreadPoolExecutor pool) throws InterruptedException {
        pool.shutdown();                                        // no acepta más, termina lo pendiente
        if (!pool.awaitTermination(20, TimeUnit.SECONDS)) pool.shutdownNow();
    }

    public static void main(String[] args) throws Exception {
        var pool = create(4, 10);
        var done = new LongAdder();
        for (int i = 0; i < 1000; i++) pool.execute(done::increment);
        stop(pool);
        System.out.println(done.sum());                         // 1000
    }
}
```

En Spring Boot basta con `server.shutdown: graceful` y `spring.lifecycle.timeout-per-shutdown-phase`.

## Outbox: publicar sin perder eventos

El evento se guarda en la **misma transacción** que el cambio. Un proceso aparte lo publica; `SKIP LOCKED` permite varias instancias sin repartirse el trabajo a mano.

```java
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class Outbox {
    interface Publisher { void publish(UUID id, String type, String payload); }   // espera el acuse

    record Event(UUID id, String type, String payload) {}

    private final JdbcClient jdbc;
    private final Publisher publisher;

    Outbox(JdbcClient jdbc, Publisher publisher) {
        this.jdbc = jdbc;
        this.publisher = publisher;
    }

    /** Llámalo dentro de la transacción del caso de uso. */
    void add(String type, String payload) {
        jdbc.sql("INSERT INTO outbox (id, type, payload) VALUES (?, ?, ?::jsonb)")
                .params(UUID.randomUUID(), type, payload)
                .update();
    }

    @Scheduled(fixedDelay = 1000)
    @Transactional
    void publishPending() {
        var events = jdbc.sql("""
                        SELECT id, type, payload::text AS payload FROM outbox
                        WHERE published_at IS NULL ORDER BY seq LIMIT 100
                        FOR UPDATE SKIP LOCKED
                        """)
                .query(Event.class)
                .list();
        for (var e : events) {
            publisher.publish(e.id(), e.type(), e.payload());   // si falla, se reintenta todo el lote
            jdbc.sql("UPDATE outbox SET published_at = now() WHERE id = ?").param(e.id()).update();
        }
    }
}
```

```sql
CREATE TABLE outbox (
    seq          bigint GENERATED ALWAYS AS IDENTITY,
    id           uuid PRIMARY KEY,
    type         text NOT NULL,
    payload      jsonb NOT NULL,
    published_at timestamptz
);
CREATE INDEX outbox_pending_idx ON outbox (seq) WHERE published_at IS NULL;
```

Necesita `@EnableScheduling`. Un evento puede publicarse dos veces: el consumidor descarta por `id`. Con varias instancias, el orden global no está garantizado.

## Consumidor de Kafka idempotente

Confirma el mensaje **después** de procesarlo. Los repetidos se descartan con una tabla, en la misma transacción que el efecto.

```java
import java.util.UUID;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.TopicPartition;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.backoff.FixedBackOff;

@Component
class StockConsumer {
    private final JdbcClient jdbc;

    StockConsumer(JdbcClient jdbc) { this.jdbc = jdbc; }

    @KafkaListener(topics = "orders", groupId = "stock")
    @Transactional
    public void on(ConsumerRecord<String, String> message) {
        UUID id = UUID.fromString(message.key());
        int first = jdbc.sql("INSERT INTO processed_messages (id) VALUES (?) ON CONFLICT DO NOTHING")
                .param(id)
                .update();
        if (first == 0) return;                               // repetido
        jdbc.sql("UPDATE stock SET units = units - 1 WHERE sku = ?").param(message.value()).update();
    }
}

@Configuration
class KafkaErrors {
    @Bean
    DefaultErrorHandler errorHandler(KafkaOperations<Object, Object> kafka) {
        // 3 reintentos y a la cola de descartes: un mensaje malo no bloquea la partición
        var toDlt = new DeadLetterPublishingRecoverer(
                kafka, (r, e) -> new TopicPartition(r.topic() + ".DLT", r.partition()));
        return new DefaultErrorHandler(toDlt, new FixedBackOff(1000, 3));
    }
}
```

Esta clave sirve si cada pedido emite **un** evento. Si emite varios, usa el identificador del evento, no el del pedido.
