## Antes de escribir código

Media hora aquí ahorra días. Si no sabes contestar, el primer entregable es un prototipo para averiguarlo.

- [ ] Una frase: qué problema resuelve y para quién
- [ ] Qué queda **fuera** de la primera versión
- [ ] Cómo sabré que funciona: una medida concreta
- [ ] El riesgo técnico mayor, y cómo probarlo primero
- [ ] Arquitectura elegida con la guía de Arquitectura, en un ADR

## Repositorio el día 1

Con una plantilla, casi todo viene hecho. Comprueba la lista igualmente.

- [ ] Creado desde una plantilla y con su nombre puesto
- [ ] `README` con qué es, cómo se arranca y cómo se prueba
- [ ] Licencia, si va a ser público
- [ ] `.gitignore` y `.editorconfig`
- [ ] Versión del lenguaje y dependencias fijadas en un archivo de bloqueo
- [ ] `.env.example` con todas las variables y ningún valor real
- [ ] Carpeta `docs/adr/` con la primera decisión

```bash
gh repo create mi-proyecto --private --clone --template Pablooca/template-python-hpc
cd mi-proyecto && python3 scripts/rename.py mi-proyecto
uv lock && make setup && make check
git add -A && git commit -m "chore: proyecto inicial" && git push
```

## Calidad automática desde el principio

Añadirla después, con cientos de avisos acumulados, cuesta diez veces más.

- [ ] Una sola orden hace todas las comprobaciones: `make check` o `./mvnw verify`
- [ ] Formateador y linter sin avisos
- [ ] Tipos en modo estricto
- [ ] Un test de verdad, no un `assert True`
- [ ] Hooks de `pre-commit`, con detección de secretos
- [ ] CI en verde con las mismas órdenes que en local
- [ ] Dependabot activado

```bash
uvx pre-commit install --install-hooks -t pre-commit -t commit-msg
uvx pre-commit run --all-files
gh run watch
```

## Proteger la rama principal

En repositorios privados, las reglas de rama requieren un plan de pago de GitHub.

- [ ] El CI debe pasar antes de unir
- [ ] Sin `push --force` ni borrado de `main`
- [ ] Solo squash, y borrar la rama al unir
- [ ] Aviso de secretos activado, si el repositorio es público

```bash
gh repo edit --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false \
  --delete-branch-on-merge --enable-auto-merge
gh api "repos/{owner}/{repo}/rulesets" --method POST --input - <<'JSON'
{ "name": "main", "target": "branch", "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [{ "context": "check" }] } }
  ] }
JSON
```

El `context` es el nombre del job del CI. Sin él, la regla bloquearía todo.

## Primera semana

Un **esqueleto que anda**: la función más pequeña que atraviesa todas las capas y llega a desplegarse.

- [ ] Un caso de uso completo, de la entrada a la base de datos
- [ ] Desplegado en algún sitio, aunque sea con un solo botón
- [ ] Logs que permiten seguir una petición
- [ ] Tareas siguientes en la ficha de Proyectos, por fases
