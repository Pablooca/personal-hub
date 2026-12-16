## Antes de pedir revisión

Revisa tu propio diff en GitHub antes que nadie: con otro formato se ven otros errores.

- [ ] Hace **una** cosa; los cambios de formato van aparte
- [ ] Menos de 400 líneas, sin contar las generadas
- [ ] La descripción dice qué cambia, por qué y cómo se ha probado
- [ ] Sin código comentado, `print` de depuración ni `TODO` sin dueño
- [ ] CI en verde

```bash
git fetch && git diff origin/main...HEAD --stat
git diff origin/main...HEAD | grep -nE '^\+.*(print\(|console\.log|System\.out|TODO|FIXME)'
gh pr create --fill --draft && gh pr view --web
```

## Corrección

Busca primero lo que haría daño en producción. El estilo es cosa del linter.

- [ ] Hace lo que dice la descripción
- [ ] Casos límite: vacío, uno, muchos, nulo, repetido, fuera de rango
- [ ] Errores: ninguno se traga en silencio y los mensajes ayudan
- [ ] Fechas con zona horaria; dinero sin coma flotante
- [ ] Compatible con los datos y los clientes que ya existen
- [ ] Repetir la operación no duplica nada

## Concurrencia y recursos

- [ ] El estado compartido está protegido o es inmutable
- [ ] Los bloqueos se cogen siempre en el mismo orden
- [ ] Archivos, conexiones y memoria se liberan también si hay un error
- [ ] Toda llamada externa tiene un tiempo máximo
- [ ] Colas, cachés y paralelismo tienen límite
- [ ] En C, pasa con ASan, UBSan y TSan

## Datos y rendimiento

- [ ] Sin consultas dentro de un bucle (N+1)
- [ ] Las consultas nuevas usan un índice: comprobado con `EXPLAIN`
- [ ] Las listas se paginan
- [ ] La migración funciona con la versión anterior del código
- [ ] Una mejora de rendimiento trae su medida, antes y después

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE customer = 'Ada' ORDER BY created_at DESC LIMIT 20;
```

## Seguridad

- [ ] Toda entrada se valida en el servidor
- [ ] SQL con parámetros, nunca concatenado
- [ ] Se comprueba que el recurso es de **ese** usuario, no solo que ha iniciado sesión
- [ ] Sin secretos ni datos personales en código, logs o mensajes de error
- [ ] Dependencias nuevas: necesarias, mantenidas y con licencia compatible

## Diseño y tests

- [ ] Los nombres explican el código sin comentarios
- [ ] Las dependencias apuntan hacia el dominio
- [ ] No hay abstracciones para un futuro hipotético
- [ ] Los tests fallan si se quita el cambio: compruébalo
- [ ] Prueban comportamiento y no detalles internos

```bash
# ¿El test nuevo detecta el fallo? Quita el arreglo y debe fallar
git stash push -- src/ && uv run pytest tests/test_nuevo.py; git stash pop
```

`git stash` solo guarda cambios sin commit. Si ya están en un commit, usa `git checkout main -- src/` y después `git checkout HEAD -- src/`.
