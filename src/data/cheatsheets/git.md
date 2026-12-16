## Órdenes diarias

Git guarda **instantáneas** (commits). Una rama es solo un puntero a un commit, y `HEAD` indica dónde estás. Antes de un commit, los cambios pasan por el área de preparación (index).

| Quiero | Orden |
| --- | --- |
| Crear una rama y cambiarme | `git switch -c feat/login` |
| Preparar solo parte de un archivo | `git add -p` |
| Descartar cambios sin preparar | `git restore archivo` |
| Sacar algo del área de preparación | `git restore --staged archivo` |
| Guardar a medias, con archivos nuevos | `git stash push -u -m "a medias"` |
| Traer lo nuevo sin commits de merge | `git pull --rebase` |
| Ver qué voy a subir | `git log @{u}.. --oneline` |

```bash
git status -sb
git add -p && git commit -m "feat(auth): permite iniciar sesión con passkey"
git fetch --prune
git log --graph --oneline --decorate --all -20
git diff main...HEAD          # lo que aporta esta rama desde que salió de main
```

## Trunk-Based o GitFlow

La pregunta es **cuántas versiones mantienes a la vez**. Si solo hay una en producción, usa Trunk-Based.

| | Trunk-Based | GitFlow |
| --- | --- | --- |
| Ramas largas | Solo `main` | `main` y `develop`, más `release/*` y `hotfix/*` |
| Vida de una rama | Horas o pocos días | Días o semanas |
| Trabajo a medias | Oculto con un feature flag | En su rama |
| Encaja en | Web, APIs, proyectos propios | Software instalado, varias versiones con soporte |
| Exige | CI rápido y fiable | Disciplina con los merges a dos ramas |
| Coste típico | Flags que nadie borra | Conflictos grandes y tardíos |

Punto medio: Trunk-Based con **etiquetas** para las versiones y una rama `release/1.4` solo si hay que parchear una antigua.

```bash
# Ciclo Trunk-Based con GitHub
git switch -c fix/total-iva main
git commit -am "fix(billing): redondea el IVA por línea"
git push -u origin HEAD
gh pr create --fill
gh pr merge --squash --auto --delete-branch    # se une solo cuando pasa el CI

# Parche a una versión antigua: se arregla en main y se copia
git switch release/1.4
git cherry-pick -x 3f2a91c
```

## Conventional Commits

Formato: `tipo(ámbito): qué hace`, en presente y sin punto final. Sirve para generar el changelog y decidir la versión.

| Tipo | Para | Versión (SemVer) |
| --- | --- | --- |
| `feat` | Función nueva | Sube MINOR |
| `fix` | Corrección | Sube PATCH |
| `feat!` o pie `BREAKING CHANGE:` | Rompe la compatibilidad | Sube MAJOR |
| `perf`, `refactor` | Rendimiento; cambio interno | Normalmente PATCH o nada |
| `test`, `docs`, `build`, `ci`, `chore` | Sin efecto en producción | Nada |

```text
fix(orders): evita cobrar dos veces al reintentar

El cliente reintentaba tras un timeout aunque el cobro ya constaba.
Se guarda la clave de idempotencia en la misma transacción.

Refs: #142
```

## Limpiar la historia: rebase -i

Reescribe commits **que aún no ha usado nadie más**. Nunca sobre `main` compartida.

| Verbo | Efecto |
| --- | --- |
| `pick` | Dejarlo igual |
| `reword` | Cambiar el mensaje |
| `edit` | Parar para modificarlo o dividirlo |
| `squash` / `fixup` | Unirlo al anterior, con o sin su mensaje |
| `drop` | Borrarlo |
| `exec` | Ejecutar una orden entre commits |

```bash
git commit --fixup 3f2a91c            # corrige ese commit
git rebase -i --autosquash main       # lo coloca y lo une solo
git rebase -i --exec "make check" main   # comprueba que TODOS los commits pasan

# Conflicto
git status                            # qué archivos
git add resuelto.py && git rebase --continue
git rebase --abort                    # volver al principio

git push --force-with-lease           # falla si alguien subió algo entretanto
```

## Encontrar el commit culpable: bisect

Búsqueda binaria: 1000 commits son unas 10 pruebas. Automatízalo con un script que devuelva **0** si va bien, **1 a 127** si falla y **125** si ese commit no se puede probar.

```bash
git bisect start HEAD v1.4.0          # malo, bueno
git bisect run sh -c 'make build || exit 125; ./test_total.sh'
git bisect log > bisect.txt
git bisect reset

# Otras formas de investigar
git log -S "calcular_iva" --oneline           # cuándo apareció o desapareció un texto
git log -L :total:src/billing.py              # historia de una función
git blame -w -C -L 40,60 src/billing.py       # ignora espacios y código movido
```

## Deshacer y recuperar

Casi nada se pierde: `git reflog` recuerda dónde ha estado `HEAD` (90 días por defecto). Lo que nunca se guardó en un commit ni en un stash sí se pierde.

| Situación | Orden |
| --- | --- |
| Deshacer un commit ya publicado | `git revert <sha>` |
| Deshacer el último, conservando los cambios | `git reset --soft HEAD~1` |
| Volver atrás y borrar los cambios | `git reset --hard <sha>` |
| Cambiar el último mensaje o añadir un archivo | `git commit --amend` |
| Recuperar una rama borrada | `git switch -c rescate <sha del reflog>` |

```bash
git reflog -10
git switch -c rescate HEAD@{3}
git fsck --lost-found                 # último recurso: objetos sin referencia
```

Un secreto publicado está **comprometido**: primero revócalo, y después limpia la historia con `git filter-repo`.

## Hooks con pre-commit

Los hooks evitan el error antes de que llegue al CI. El CI sigue siendo necesario: un hook se salta con `--no-verify`.

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v6.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-added-large-files
        args: [--maxkb=1024]
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.30.1
    hooks:
      - id: gitleaks
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.7
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format
  - repo: https://github.com/compilerla/conventional-pre-commit
    rev: v4.5.0
    hooks:
      - id: conventional-pre-commit
        stages: [commit-msg]
```

```bash
uvx pre-commit install --install-hooks -t pre-commit -t commit-msg
uvx pre-commit run --all-files
uvx pre-commit autoupdate
```

## Configuración recomendada

Se aplica una vez por equipo, en `~/.gitconfig`.

```bash
git config --global init.defaultBranch main
git config --global pull.rebase true
git config --global rebase.autosquash true
git config --global rebase.updateRefs true        # mueve también las ramas apiladas
git config --global push.autoSetupRemote true
git config --global fetch.prune true
git config --global rerere.enabled true           # recuerda cómo resolviste un conflicto
git config --global merge.conflictStyle zdiff3    # enseña también la versión original
git config --global diff.algorithm histogram
git config --global branch.sort -committerdate
git config --global core.excludesFile ~/.gitignore_global
```

## Versiones, worktrees y archivos grandes

Una versión es una **etiqueta anotada** e inmutable: si hay un error, se publica otra. Un worktree da una segunda carpeta de trabajo sin clonar de nuevo.

```bash
git tag -a v1.5.0 -m "v1.5.0" && git push origin v1.5.0
gh release create v1.5.0 --generate-notes

git worktree add ../hotfix release/1.4
git worktree remove ../hotfix

git lfs install && git lfs track "*.parquet"      # antes de añadir el primer archivo
git clone --filter=blob:none URL                  # clon rápido: descarga contenido bajo demanda
```
