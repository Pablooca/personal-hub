import source from './recipes-java.md?raw'
import type { CheatSheet } from './types.ts'

export const RECIPES_JAVA: CheatSheet = {
  id: 'recipes-java',
  pillar: 'recipes',
  name: 'Java',
  title: 'Recetas de Java',
  version: '25 y Spring Boot 4.2',
  refs: [
    ['Spring Boot', 'https://docs.spring.io/spring-boot/index.html'],
    ['API de Java 25', 'https://docs.oracle.com/en/java/javase/25/docs/api/'],
    ['Spring para Kafka', 'https://docs.spring.io/spring-kafka/reference/'],
    ['Patrón outbox', 'https://microservices.io/patterns/data/transactional-outbox.html'],
    ['RFC 9457', 'https://www.rfc-editor.org/rfc/rfc9457.html'],
  ],
  source,
}
