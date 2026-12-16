## Configuración y secretos

La misma imagen sirve para todos los entornos: solo cambian las variables.

- [ ] Toda la configuración llega por variables de entorno
- [ ] Se valida al arrancar: si falta algo, el proceso no arranca
- [ ] Los secretos están en un gestor, no en el repositorio ni en la imagen
- [ ] Hay un secreto distinto por entorno y se sabe cómo rotarlo
- [ ] La historia de git está limpia de secretos

```bash
uvx pre-commit run gitleaks --all-files
docker run --rm -v "$PWD:/repo" ghcr.io/gitleaks/gitleaks:v8.30.1 git /repo     # toda la historia
docker history --no-trunc app | grep -iE 'token|password|secret'                # nada
```

## Errores y resiliencia

- [ ] Un manejador global registra lo inesperado y responde sin detalles internos
- [ ] Tiempos máximos en HTTP, base de datos y bloqueos
- [ ] Reintentos solo en operaciones idempotentes, con espera y azar
- [ ] Límites de tamaño en peticiones, archivos y páginas
- [ ] SIGTERM termina el trabajo en curso y sale con 0
- [ ] Se ha probado qué pasa con la base de datos caída

```bash
docker compose stop db
curl -s -o /dev/null -w '%{http_code}\n' localhost:8000/health/live     # 200: no hay que reiniciar
curl -s -o /dev/null -w '%{http_code}\n' localhost:8000/health/ready    # 5xx: no le mandes tráfico
docker compose start db                                                 # y se recupera solo
```

## Observabilidad

- [ ] Logs en JSON por la salida estándar, con `request_id`
- [ ] Sin contraseñas, tokens ni datos personales en los logs
- [ ] Métricas de tráfico, errores, latencia (p95) y saturación
- [ ] Comprobaciones separadas de vida y de disponibilidad
- [ ] Una alerta que llega a alguien y dice qué hacer

```bash
docker compose logs --no-log-prefix api | jq -c 'select(.level == "ERROR")'
docker compose logs --no-log-prefix api | jq -s '[.[] | .ms // empty] | sort | .[(length * 0.95 | floor)]'
```

## Datos

- [ ] Copia de seguridad automática, guardada fuera del servidor
- [ ] Restauración **probada**, y se sabe cuánto tarda
- [ ] Migraciones compatibles con la versión anterior
- [ ] El usuario de la aplicación no es superusuario ni dueño del esquema
- [ ] El total de conexiones de todos los procesos cabe en `max_connections`
- [ ] Se sabe qué datos personales hay y cuándo se borran

```sql
SELECT rolname, rolsuper, rolcreaterole FROM pg_roles WHERE rolcanlogin;
SELECT count(*) AS en_uso, current_setting('max_connections') AS maximo FROM pg_stat_activity;
```

## Tests y calidad

- [ ] Cobertura del 80 % o más en la lógica, y sin huecos en lo crítico
- [ ] Integración contra la base de datos real
- [ ] Un recorrido completo sobre la imagen que se va a desplegar
- [ ] Prueba de carga con el doble del tráfico esperado
- [ ] En C: sanitizers y, si lee entradas externas, fuzzing

```bash
uv run pytest --cov --cov-fail-under=80
docker run --rm --network host grafana/k6 run - < carga.js
```

## Imagen y seguridad

- [ ] Multi-stage, sin compiladores en la imagen final
- [ ] Usuario sin privilegios y sistema de archivos de solo lectura
- [ ] Límites de memoria y CPU
- [ ] Sin vulnerabilidades críticas con arreglo disponible
- [ ] HTTPS, y solo los puertos necesarios abiertos
- [ ] Autenticación y límite de peticiones por cliente

```bash
docker run --rm --read-only --tmpfs /tmp --cap-drop ALL --memory 512m app
docker scout cves --only-severity critical,high --only-fixed app
```

## Despliegue y vuelta atrás

Decide **antes** cómo se vuelve atrás y quién lo decide.

- [ ] Se despliega una etiqueta concreta, nunca `latest`
- [ ] Las migraciones van en un paso aparte, antes del código
- [ ] La versión anterior funciona con el esquema nuevo
- [ ] Volver atrás es una orden, y se ha probado
- [ ] Lo arriesgado va tras un feature flag
- [ ] No se despliega justo antes de irse

```bash
git tag -a v1.4.0 -m "v1.4.0" && git push origin v1.4.0
APP_VERSION=1.4.0 docker compose up -d --wait api      # image: ghcr.io/yo/app:${APP_VERSION}
APP_VERSION=1.3.2 docker compose up -d --wait api      # vuelta atrás
```

## Después de desplegar

- [ ] Versión correcta en marcha y comprobación de disponibilidad en verde
- [ ] El recorrido principal funciona, probado a mano
- [ ] Errores y latencia iguales que antes durante 30 minutos
- [ ] `README`, ADR y changelog al día

Si algo va mal: **primero vuelve atrás**, después investiga. Anota la hora, el síntoma, la causa y qué test lo habría evitado.
