## Qué es Bash y cómo ejecuta una orden

Bash es un **intérprete de órdenes** y un lenguaje de scripting para automatizar tareas uniendo programas. Antes de ejecutar una línea, la **expande** en orden: llaves, `~`, variables y sustituciones, **división en palabras** y **comodines**. Las comillas controlan ese proceso: es la clave del lenguaje.

- `"dobles"`: expanden `$var` pero no dividen ni aplican comodines.
- `'simples'`: texto literal.
- Sin comillas: el valor se parte por espacios. Entrecomilla siempre.

El `/bin/bash` de macOS es la versión **3.2**; las funciones de Bash 4 o posteriores se indican abajo.

```bash
#!/usr/bin/env bash
# guardar como script.sh
bash --version
chmod +x script.sh && ./script.sh
bash -n script.sh      # solo comprueba la sintaxis
bash -x script.sh      # traza cada orden
```

## Moverse y manejar archivos

Las órdenes básicas del sistema. `man orden` o `orden --help` explican cada una. Ojo: `rm` no tiene papelera.

```bash
pwd; cd ~/proyectos; cd -
ls -lah
mkdir -p a/b/c
cp -r origen destino
mv viejo nuevo
rm -i archivo; rm -r carpeta
cat f; less f; head -n 5 f; tail -f app.log
wc -l f
du -sh *; df -h
chmod u+x script.sh; chmod 644 f
chown usuario:grupo f
ln -s /ruta/real enlace
tar -czf copia.tar.gz carpeta/
tar -xzf copia.tar.gz
echo {1..5} img{01..03}.png
```

## Variables y entorno

No hay espacios alrededor de `=`. Las variables son cadenas salvo en contexto aritmético. `export` las pasa a los procesos hijos. `$( )` captura la salida de una orden.

```bash
name="Ada"
readonly MAX=10
echo "Hola, ${name}"
today=$(date +%F)
export API_URL="http://localhost"
LANG=C sort datos.txt            # solo para esa orden
unset name
printf '%-10s|%05d|%.2f\n' "Ada" 42 3.14159
read -r -p "Nombre: " user
read -r -s -p "Clave: " secret; echo
```

## Argumentos y códigos de salida

Cada orden devuelve un código: **0 es éxito**, cualquier otro es fallo. `&&` ejecuta si fue bien y `||` si fue mal. Usa `"$@"` para pasar los argumentos sin romperlos.

```bash
echo "script: $0, primero: ${1:-nada}, total: $#"
for arg in "$@"; do echo "$arg"; done
shift                      # descarta $1
mkdir -p out && echo ok
grep -q root /etc/passwd || echo "no está"
echo "salida anterior: $?"
echo "PID: $$, último en segundo plano: $!"
exit 0
```

`a && b || c` no es un if/else: `c` también se ejecuta si falla `b`.

## Condiciones

`if` evalúa el **código de salida** de una orden. `[[ ]]` comprueba cadenas y archivos; `(( ))` hace aritmética.

- Archivos: `-e` existe, `-f` archivo, `-d` carpeta, `-s` no vacío, `-x` ejecutable.
- Cadenas: `-z` vacía, `-n` no vacía, `==` (admite patrones), `<`, `>`.
- Números: `-eq -ne -lt -le -gt -ge`, o los operadores normales dentro de `(( ))`.

```bash
if [[ -f config.txt && -r config.txt ]]; then
  echo "existe"
elif [[ -d config ]]; then
  echo "es carpeta"
else
  echo "nada"
fi

[[ $name == A* ]] && echo "empieza por A"
(( $# > 2 )) && echo "muchos argumentos"

case "${1:-}" in
  start|run) echo "arrancar" ;;
  *.log)     echo "es un log" ;;
  "")        echo "uso: $0 start" ;;
  *)         echo "desconocido" ;;
esac
```

## Bucles y aritmética

`for` recorre palabras; `while read` procesa líneas. No recorras la salida de `ls`: usa comodines. La aritmética es **solo entera**; para decimales usa `bc` o `awk`.

```bash
for f in *.txt; do
  [[ -e $f ]] || continue          # si no hay ninguno
  echo "$f"
done

for ((i = 0; i < 3; i++)); do echo "$i"; done

n=0
until (( n >= 3 )); do (( ++n )); done

while IFS= read -r line || [[ -n $line ]]; do
  echo "> $line"
done < datos.txt

echo $(( (7 + 3) * 2 / 3 )) $(( 7 % 3 )) $(( 2 ** 8 ))
echo "scale=4; 10 / 3" | bc
awk 'BEGIN { printf "%.4f\n", 10/3 }'
```

## Redirecciones y tuberías

Cada proceso tiene entrada (0), salida (1) y errores (2). Una **tubería** `|` conecta la salida de uno con la entrada del siguiente; ambos corren a la vez.

```bash
cmd > out.log 2>&1        # salida y errores al archivo
cmd >> out.log            # añadir
cmd 2> /dev/null          # descartar errores
echo "error" >&2
cmd | tee salida.txt      # ver y guardar
grep -c x <<< "xyz"       # here string

cat > conf.ini <<EOF
user=$USER
EOF

cat <<'EOF'
$esto no se expande
EOF
```

## Procesar texto: grep, sed, awk y compañía

Es el punto fuerte de la shell. `grep` busca líneas, `sed` las transforma, `awk` trabaja por columnas. `sed -i` difiere entre GNU y macOS.

```bash
grep -rniE 'error|fallo' logs/
grep -v '^#' conf            # líneas que no empiezan por #
grep -oE '[0-9]+' f          # solo lo que coincide

sed 's/viejo/nuevo/g' f
sed -n '10,20p' f
sed '/^$/d' f
sed -i.bak 's/a/b/' f        # funciona en GNU y macOS

awk -F, '{ print $1, $3 }' t.csv
awk -F, 'NR > 1 { s[$1] += $2 } END { for (k in s) print k, s[k] }' t.csv
awk '$3 > 100' t.txt

sort f | uniq -c | sort -rn | head -5
cut -d: -f1 /etc/passwd
tr '[:lower:]' '[:upper:]' < f
paste a b; comm -12 <(sort a) <(sort b)

find . -type f -name '*.log' -mtime +7 -size +1M
find . -name '*.tmp' -print0 | xargs -0 rm --
curl -fsS https://example.com -o page.html
jq -r '.items[].name' data.json        # requiere jq
```

## Funciones

Reciben argumentos como un script (`$1`, `$@`). `return` solo devuelve un código; para devolver datos, **imprímelos** y captúralos. Declara las variables con `local`.

```bash
log() { printf '%s %s\n' "$(date +%T)" "$*" >&2; }

die() {
  log "ERROR: $1"
  exit "${2:-1}"
}

double() {
  local n=$1
  echo $(( n * 2 ))
}
result=$(double 21)

is_even() { (( $1 % 2 == 0 )); }
is_even "$result" && log "par"

source ./lib.sh              # cargar funciones de otro archivo
```

## Expansión de parámetros

Permite manipular cadenas sin lanzar programas. `#` recorta por delante y `%` por detrás; doblados, recortan lo máximo.

```bash
path="/tmp/informe.tar.gz"
echo "${path##*/}"       # informe.tar.gz
echo "${path%/*}"        # /tmp
echo "${path%%.*}"       # /tmp/informe
echo "${path##*.}"       # gz
echo "${path/tmp/var}"   # sustituir
echo "${#path}"          # longitud
echo "${path:0:4}"       # subcadena
echo "${USER_X:-anon}"   # valor por defecto
: "${HOME:?falta HOME}"  # abortar si está vacía

s="hola mundo"
echo "${s^^}"            # HOLA MUNDO   (4.0+)
echo "${s@Q}"            # 'hola mundo' (4.4+)
```


| Forma | Resultado |
| --- | --- |
| `${v:-x}` | `x` si `v` está vacía o no existe |
| `${v:=x}` | Igual, y además se la asigna |
| `${v:?msg}` | Error y salida si falta |
| `${v:+x}` | `x` solo si `v` tiene valor |
| `${v#p}` `${v##p}` | Quita el prefijo más corto / más largo |
| `${v%p}` `${v%%p}` | Quita el sufijo más corto / más largo |
| `${v/a/b}` `${v//a/b}` | Sustituye la primera / todas |

```bash
for f in fotos/*.jpeg; do
  [[ -e $f ]] || continue
  mv -- "$f" "${f%.jpeg}.jpg"          # renombrar en bloque
done
: "${PORT:=8080}"                      # valor por defecto, asignado
echo "puerto $PORT${DEBUG:+ (depuración)}"
```

## Arrays

Indexados desde 0. Usa `"${a[@]}"` con comillas para conservar cada elemento. Los **asociativos** son de Bash 4.

```bash
files=("a b.txt" c.txt)
files+=(d.txt)
echo "${#files[@]}" "${files[0]}" "${files[@]:1:2}"
for f in "${files[@]}"; do echo "$f"; done
unset 'files[1]'
echo "${!files[@]}"              # índices: 0 2

declare -A age=([ana]=30 [luis]=25)     # 4+
age[eva]=41
for k in "${!age[@]}"; do echo "$k=${age[$k]}"; done
[[ -v age[ana] ]] && echo "está"

mapfile -t lines < datos.txt             # 4+
IFS=, read -r -a parts <<< "a,b,c"
```

## Modo estricto, errores y limpieza

`set -e` sale al fallar una orden, `-u` al usar una variable no definida y `pipefail` hace que una tubería falle si falla cualquier parte. `trap` ejecuta código al salir o al recibir una señal. `set -e` tiene excepciones (condiciones, `&&`, `||`): comprueba lo importante.

```bash
set -euo pipefail

tmp=$(mktemp -d)
cleanup() { rm -rf -- "$tmp"; }
trap cleanup EXIT
trap 'echo "fallo en línea $LINENO" >&2' ERR
trap 'echo "interrumpido"; exit 130' INT TERM

retry() {
  local i
  for i in 1 2 3; do
    "$@" && return 0
    sleep "$i"
  done
  return 1
}
retry curl -fsS https://example.com > "$tmp/page"
```

## Opciones y plantilla de script

`getopts` procesa opciones cortas. Esta plantilla sirve de punto de partida para cualquier herramienta.

```bash
#!/usr/bin/env bash
set -euo pipefail

usage() { echo "uso: $0 [-v] [-o salida] archivo..." >&2; exit 2; }

verbose=0 out=/dev/stdout
while getopts ":vo:h" opt; do
  case $opt in
    v) verbose=1 ;;
    o) out=$OPTARG ;;
    *) usage ;;
  esac
done
shift $((OPTIND - 1))
(( $# > 0 )) || usage

for f in "$@"; do
  [[ -r $f ]] || { echo "no puedo leer $f" >&2; exit 1; }
  (( verbose )) && echo "procesando $f" >&2
  wc -l < "$f"
done > "$out"
```

## Procesos, señales y trabajos en segundo plano

Al ejecutar un programa, la shell se **duplica** (`fork`) y el hijo se sustituye por él (`exec`). El hijo hereda el entorno exportado y los descriptores abiertos, pero **nada de lo que cambie vuelve al padre**. `( )`, `$( )` y cada tramo de una tubería son subshells: sus variables se pierden.

`&` lanza en segundo plano, `$!` da su PID y `wait` espera y devuelve su código de salida.

| Señal | Número | Efecto |
| --- | --- | --- |
| `TERM` | 15 | Pide terminar; la que envía `kill` por defecto |
| `INT` | 2 | `Ctrl+C` |
| `HUP` | 1 | Se cerró el terminal; muchos servicios recargan su configuración |
| `KILL` | 9 | Muerte inmediata, sin limpieza: último recurso |

```bash
sleep 100 &
jobs -l                      # trabajos de esta shell
kill %1                      # o kill "$!"
ps aux | grep '[p]ython'     # el corchete evita encontrarse a sí mismo
pgrep -fl servidor
nohup ./servidor.sh > s.log 2>&1 &     # sobrevive al cierre del terminal

# Al recibir una señal, terminar también a los hijos
trap 'trap - TERM; kill 0' INT TERM    # 0 = todo el grupo de procesos

( x=1 ); echo "${x:-vacía}"            # vacía: era una subshell
```

## Paralelismo con & y wait

Es la forma más simple: lanza varias órdenes y espera. Guarda cada PID para saber **cuál falló**, porque `wait` sin argumentos devuelve siempre 0. Sin límite, mil tareas son mil procesos a la vez: limita con `wait -n` (Bash 4.3+) o con `xargs -P`.

- La salida de varias tareas se **mezcla**: manda cada una a su archivo.
- Para cálculo, tantas tareas como núcleos. Para red, más, pero sin saturar al servidor.

```bash
cores=$(nproc 2>/dev/null || sysctl -n hw.ncpu)     # Linux o macOS

work() { sleep 0.1; [[ $1 != b ]]; }                # la tarea «b» falla

pids=() names=()
for name in a b c; do
  work "$name" > "$name.log" 2>&1 &
  pids+=("$!") names+=("$name")
done
fail=0
for i in "${!pids[@]}"; do
  wait "${pids[i]}" || { echo "falló ${names[i]}" >&2; fail=1; }
done
echo "resultado: $fail"

# Como mucho $cores a la vez (Bash 4.3+)
running=0
for name in {1..20}; do
  if (( running >= cores )); then wait -n || true; running=$(( running - 1 )); fi
  work "$name" &
  running=$(( running + 1 ))
done
wait
```

## Paralelismo con xargs -P y GNU parallel

`xargs` convierte líneas en argumentos; `-P N` ejecuta N procesos a la vez y `-n 1` pasa un argumento a cada uno. Usa siempre `-0` con `find -print0` para aguantar espacios y saltos de línea. Si alguna orden falla, `xargs` devuelve 123.

**GNU parallel** (se instala aparte) agrupa la salida de cada tarea, reintenta, muestra el progreso, reanuda y reparte entre máquinas por SSH.

| Necesidad | xargs | parallel |
| --- | --- | --- |
| Viene instalado | Sí | No |
| Salida sin mezclar | No | Sí, por defecto |
| Mantener el orden | No | `-k` |
| Reanudar o reintentar | No | `--joblog`, `--resume`, `--retries` |
| Varias máquinas | No | `-S host1,host2` |

```bash
find . -name '*.log' -print0 | xargs -0 -n 1 -P 4 gzip

# Varias órdenes por elemento: el dato va como argumento, nunca dentro del texto del script
find . -name '*.txt' -print0 |
  xargs -0 -n 1 -P 4 bash -c 'n=$(wc -l < "$1"); printf "%s %s\n" "$n" "$1"' _

# Con una función propia
count() { wc -w < "$1"; }
export -f count
printf '%s\0' *.txt | xargs -0 -n 1 -P 4 bash -c 'count "$1"' _
```

```bash
parallel -j 4 gzip ::: *.log
parallel -k 'echo {1}-{2}' ::: a b ::: 1 2          # todas las combinaciones, en orden
parallel convert {} {.}.png ::: *.jpg               # {.} quita la extensión
parallel --joblog j.log --resume --retries 3 ./procesar.sh {} :::: lista.txt
parallel --bar -j 80% ./simular --semilla {} ::: {1..100}
parallel --pipe --block 50M grep -c ERROR < enorme.log     # parte la entrada en trozos
parallel -S nodo1,nodo2 --transferfile {} --return {.}.out --cleanup './calc {} > {.}.out' ::: *.in
```

## Coordinar procesos: candados y tuberías con nombre

Varios procesos que escriben en el mismo sitio necesitan coordinarse. «Comprobar si existe y luego crear» es una **carrera**. Son atómicos `mkdir`, `ln` y `mv` dentro del mismo sistema de archivos, además de `flock` (Linux).

Escribe los resultados en un archivo temporal y renómbralo al final: nadie leerá un archivo a medias. Una **tubería con nombre** (`mkfifo`) comunica procesos sin parentesco.

```bash
# Evitar dos ejecuciones a la vez, portable: mkdir crea o falla, sin término medio
lock=/tmp/mi-tarea.lock
if ! mkdir "$lock" 2>/dev/null; then
  echo "ya se está ejecutando" >&2
  exit 1
fi
trap 'rmdir "$lock"' EXIT

# Publicar de forma atómica
out=informe.csv
tmp=$(mktemp "$out.XXXXXX")
printf 'a,b\n1,2\n' > "$tmp"
mv -- "$tmp" "$out"

# Tubería con nombre: un productor y un consumidor
fifo=$(mktemp -u)
mkfifo "$fifo"
printf '%s\n' uno dos tres > "$fifo" &
while read -r x; do echo "recibido $x"; done < "$fifo"
rm -- "$fifo"
```

```bash
# Linux: flock suelta el candado solo, aunque el proceso muera
exec 9> /var/lock/mi-tarea.lock
flock -n 9 || { echo "ya se está ejecutando" >&2; exit 1; }

# Sección crítica corta entre tareas paralelas
( flock 8; echo "$resultado" >> total.txt ) 8> total.lock
```

## Trabajos en un clúster con Slurm

En un clúster no ejecutas en el nodo de acceso: describes el trabajo y pides recursos, y **Slurm** lo pone en cola y lo lanza cuando hay sitio. Las líneas `#SBATCH` son opciones de `sbatch` y deben ir **antes** de la primera orden.

| Opción | Significado |
| --- | --- |
| `--nodes` | Máquinas |
| `--ntasks` | Procesos (rangos de MPI) |
| `--cpus-per-task` | Núcleos por proceso (hilos de OpenMP) |
| `--mem` / `--mem-per-cpu` | Memoria por nodo / por núcleo |
| `--time` | Límite `D-HH:MM:SS`; al superarlo, se corta |
| `--gres=gpu:1` | Recursos como GPU |
| `--array=1-100%10` | 100 trabajos iguales, 10 a la vez como mucho |

- `srun` lanza los procesos dentro de lo reservado; sin él, el script solo corre en el primer nodo.
- Pide un tiempo realista: los trabajos cortos se cuelan antes en los huecos.
- Las particiones, cuentas y módulos dependen de cada centro.

```bash
#!/usr/bin/env bash
#SBATCH --job-name=simulacion
#SBATCH --partition=normal
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=4
#SBATCH --cpus-per-task=8
#SBATCH --mem=32G
#SBATCH --time=02:00:00
#SBATCH --output=%x-%j.out
set -euo pipefail

module load openmpi
export OMP_NUM_THREADS=$SLURM_CPUS_PER_TASK
echo "trabajo $SLURM_JOB_ID en $SLURM_JOB_NODELIST"
srun --cpus-per-task="$SLURM_CPUS_PER_TASK" ./simular datos.bin   # 8 procesos x 8 hilos
```

```bash
#!/usr/bin/env bash
#SBATCH --array=1-100%10
#SBATCH --cpus-per-task=1
#SBATCH --time=00:20:00
#SBATCH --output=logs/%A_%a.out
# Cada tarea procesa una línea distinta de la lista. La carpeta logs debe existir antes.
input=$(sed -n "${SLURM_ARRAY_TASK_ID}p" lista.txt)
srun ./procesar "$input" > "resultados/${SLURM_ARRAY_TASK_ID}.txt"
```

```bash
job=$(sbatch --parsable preparar.sh)
job=$(sbatch --parsable --dependency=afterok:"$job" calcular.sh)    # solo si fue bien
sbatch --dependency=afterany:"$job" resumen.sh
squeue -u "$USER"                          # en cola y en marcha
scancel "$job"
sacct -j "$job" --format=JobID,State,Elapsed,MaxRSS,ExitCode        # uso real de recursos
srun --pty --cpus-per-task=4 --mem=8G --time=1:00:00 bash           # sesión interactiva
sinfo                                      # particiones y nodos
```

## Subshells, sustitución de procesos y regex

`<( )` presenta la salida de una orden como si fuera un archivo, y evita perder variables en una tubería. `=~` compara con expresiones regulares extendidas.

```bash
diff <(sort a.txt) <(sort b.txt)

count=0
while read -r _; do (( ++count )); done < <(find . -type f)
echo "$count"

( cd /tmp && ls )        # no cambia tu directorio

re='^([0-9]{4})-([0-9]{2})-([0-9]{2})$'
if [[ 2026-12-16 =~ $re ]]; then
  echo "año ${BASH_REMATCH[1]}, mes ${BASH_REMATCH[2]}"
fi

exec 3> registro.log     # descriptor propio
echo "inicio" >&3
exec 3>&-
```

## Automatización y red

`cron` ejecuta tareas periódicas (minuto, hora, día, mes, día de la semana). `ssh` ejecuta órdenes en otra máquina y `rsync` sincroniza.

```bash
crontab -e
# 30 2 * * * /home/ana/backup.sh >> /home/ana/backup.log 2>&1

ssh ana@servidor 'uptime'
scp f ana@servidor:/tmp/
rsync -avz --delete web/ ana@servidor:/var/www/   # --delete borra en destino
ss -tlnp                 # puertos (Linux)
lsof -i :8080            # quién usa un puerto
```


### La misma orden en varias máquinas

`ssh` devuelve el código de salida de la orden remota (255 si falla la conexión). Dentro de un `while read`, pon `ssh -n`: si no, se traga el resto de la lista. `BatchMode` evita que se quede esperando una contraseña.

```bash
hosts=(nodo1 nodo2 nodo3)
for h in "${hosts[@]}"; do
  ssh -n -o BatchMode=yes -o ConnectTimeout=5 "$h" 'uptime' > "estado-$h.txt" 2>&1 &
done
wait
grep -H load estado-*.txt

printf '%s\n' "${hosts[@]}" | xargs -P 10 -I{} rsync -az ./app/ {}:/opt/app/
```

## Novedades de Bash 5.3

No funcionan en versiones anteriores, incluido el Bash 3.2 de macOS.

```bash
v=${ echo hola; }             # sustitución sin subshell
n=${| REPLY=$((6 * 7)); }     # el resultado sale de REPLY
echo "$v $n"
GLOBSORT=-mtime               # comodines: más recientes primero
ls -d -- *
```

## Trampas habituales

| Escribes | Problema | Correcto |
| --- | --- | --- |
| `rm $f` | Se parte por espacios y expande `*` | `rm -- "$f"` |
| `for f in $(ls)` | Rompe nombres con espacios | `for f in *` |
| `cat f` con tubería a `while read` | Las variables mueren en la subshell | `while read ...; done < f` |
| `[ $a = b ]` | Error si `a` está vacía | `[[ $a == b ]]` |
| `cd dir; rm -rf *` | Si falla `cd`, borra donde estés | `cd dir && rm -rf -- ./*` |
| `local x=$(cmd)` | Oculta el fallo de `cmd` | `local x; x=$(cmd)` |
| `(( n++ ))` con `set -e` y `n=0` | Devuelve 1 y aborta | `n=$(( n + 1 ))` |
| `rm -rf "$dir/"` con `dir` vacía | Borra la raíz | `rm -rf -- "${dir:?}/"` |

Pasa **ShellCheck** a todos tus scripts: detecta casi todo lo anterior.

```bash
shellcheck script.sh

demo() {
  local out
  out=$(false) || { echo "ahora sí detecto el fallo"; return 0; }
  echo "$out"
}
demo

total=0
while read -r n; do total=$(( total + n )); done < <(printf '%s\n' 1 2 3)
echo "$total"                  # 6: no se pierde
```
