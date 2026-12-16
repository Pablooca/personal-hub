import source from './java.md?raw'
import type { CheatSheet } from './types.ts'

export const JAVA: CheatSheet = {
  id: 'java',
  pillar: 'reference',
  name: 'Java',
  version: '27 (LTS: 25)',
  refs: [
    ['API del JDK 27', 'https://docs.oracle.com/en/java/javase/27/docs/api/'],
    ['Tutoriales oficiales', 'https://dev.java/learn/'],
    ['Especificación del lenguaje', 'https://docs.oracle.com/javase/specs/'],
    ['Modelo de memoria (JLS 17)', 'https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html'],
    ['Hilos virtuales (JEP 444)', 'https://openjdk.org/jeps/444'],
    ['java.util.concurrent', 'https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html'],
    ['Apache Kafka', 'https://kafka.apache.org/documentation/'],
  ],
  source,
}
