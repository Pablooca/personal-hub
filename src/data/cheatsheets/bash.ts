import type { CheatSheet } from './types.ts'

// Normal template literals: every "${" is written "\${" and every backslash is doubled.
export const BASH: CheatSheet = {
  id: 'bash',
  name: 'Bash',
  version: '5.3',
  docs: 'https://www.gnu.org/software/bash/manual/',
  levels: {
    basico: [
      {
        title: 'Script y variables',
        code: `#!/usr/bin/env bash
name="Ada"                 # sin espacios junto al =
readonly MAX=10
echo "Hola, \${name}"
today=$(date +%F)
echo "$today: $((MAX * 2))"`,
        note: 'Entrecomilla siempre las variables: "$var".',
      },
      {
        title: 'Argumentos y códigos de salida',
        code: `echo "script: $0, primero: \${1:-nada}, total: $#"
for arg in "$@"; do echo "$arg"; done

mkdir -p out && echo ok || echo fallo
echo "salida anterior: $?"`,
        note: 'a && b || c no es un if/else: c también se ejecuta si falla b.',
      },
      {
        title: 'Condiciones',
        code: `if [[ -f config.txt ]]; then
  echo "existe"
elif [[ -d config ]]; then
  echo "es carpeta"
fi

[[ $name == A* ]] && echo "empieza por A"
(( $# > 2 )) && echo "muchos argumentos"`,
      },
      {
        title: 'Bucles',
        code: `for f in *.txt; do
  [[ -e $f ]] || continue       # si no hay ninguno
  echo "$f"
done

for ((i = 0; i < 3; i++)); do echo "$i"; done

while IFS= read -r line; do
  echo "> $line"
done < datos.txt`,
      },
      {
        title: 'Redirecciones y tuberías',
        code: `cmd > out.log 2>&1        # salida y errores al mismo archivo
cmd >> out.log            # añadir
echo "error" >&2          # escribir en stderr
grep -c "x" <<< "xyz"     # here string
sort datos.txt | uniq -c | sort -rn | head -5`,
      },
    ],
    intermedio: [
      {
        title: 'Modo estricto y limpieza',
        code: `set -euo pipefail

tmp=$(mktemp -d)
cleanup() { rm -rf -- "$tmp"; }
trap cleanup EXIT`,
        note: 'set -e tiene excepciones (condiciones, lado izquierdo de && y ||): comprueba lo importante a mano.',
      },
      {
        title: 'Funciones',
        code: `log() { printf '%s %s\\n' "$(date +%T)" "$*" >&2; }

die() {
  log "ERROR: $1"
  exit "\${2:-1}"
}

double() {
  local n=$1
  echo $((n * 2))
}
result=$(double 21)`,
      },
      {
        title: 'Expansión de parámetros',
        code: `path="/tmp/informe.tar.gz"
echo "\${path##*/}"      # informe.tar.gz
echo "\${path%/*}"       # /tmp
echo "\${path%%.*}"      # /tmp/informe
echo "\${path/tmp/var}"  # sustituir
echo "\${#path}"         # longitud
echo "\${USER_X:-anon}"  # valor por defecto
: "\${HOME:?falta HOME}" # abortar si está vacía`,
      },
      {
        title: 'Arrays',
        code: `files=("a b.txt" c.txt)
files+=(d.txt)
echo "\${#files[@]}"
for f in "\${files[@]}"; do echo "$f"; done

declare -A age=([ana]=30 [luis]=25)   # Bash 4+
for k in "\${!age[@]}"; do echo "$k=\${age[$k]}"; done

mapfile -t lines < datos.txt          # Bash 4+`,
        note: 'El /bin/bash de macOS es 3.2: no tiene declare -A ni mapfile.',
      },
      {
        title: 'Opciones con getopts',
        code: `verbose=0 out=""
while getopts ":vo:h" opt; do
  case $opt in
    v) verbose=1 ;;
    o) out=$OPTARG ;;
    h) echo "uso: $0 [-v] [-o archivo]"; exit 0 ;;
    :) echo "-$OPTARG necesita un valor" >&2; exit 2 ;;
    *) echo "opción desconocida: -$OPTARG" >&2; exit 2 ;;
  esac
done
shift $((OPTIND - 1))`,
      },
    ],
    avanzado: [
      {
        title: 'Trabajos en paralelo',
        code: `pids=()
for host in a b c; do
  ping -c1 "$host" > "$host.log" 2>&1 &
  pids+=($!)
done

fail=0
for pid in "\${pids[@]}"; do
  wait "$pid" || fail=1
done

# hasta 4 a la vez
printf '%s\\0' *.log | xargs -0 -n1 -P4 gzip`,
      },
      {
        title: 'Sustitución de procesos',
        code: `diff <(sort a.txt) <(sort b.txt)

count=0
while read -r _; do
  ((++count))
done < <(find . -type f)
echo "$count"     # con una tubería, count se perdería en la subshell`,
      },
      {
        title: 'Expresiones regulares',
        code: `re='^([0-9]{4})-([0-9]{2})-([0-9]{2})$'
if [[ 2026-12-16 =~ $re ]]; then
  echo "año \${BASH_REMATCH[1]}, mes \${BASH_REMATCH[2]}"
fi`,
        note: 'Guarda la expresión en una variable y no la entrecomilles a la derecha de =~.',
      },
      {
        title: 'Transformaciones y esperas',
        code: `s="hola mundo"
echo "\${s^^}"        # HOLA MUNDO   (4.0+)
echo "\${s@Q}"        # 'hola mundo' (4.4+)
echo "\${s@U}"        # HOLA MUNDO   (5.1+)

sleep 2 & sleep 1 &
wait -n -p done_pid   # el primero que acabe (5.1+)
echo "$done_pid"`,
      },
      {
        title: 'Novedades de 5.3',
        code: `# Sustitución de comandos sin subshell
v=\${ echo hola; }
n=\${| REPLY=$((6 * 7)); }     # el resultado se toma de REPLY
echo "$v $n"

GLOBSORT=-mtime               # los más recientes primero
ls -d -- *`,
        note: 'Fallan en versiones anteriores, incluido el Bash 3.2 de macOS.',
      },
    ],
  },
}
