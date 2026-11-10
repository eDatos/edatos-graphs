#!/usr/bin/env bash
# Hook PreToolUse de los agentes del proyecto: bloquea `Write` y `Edit` fuera de las carpetas que se
# le pasan como argumentos, relativas a la raíz del repositorio.
#
# Lo declaran en el `hooks` de su cabecera:
#   - `code-reviewer`, que solo escribe su memoria (`.claude/agent-memory/code-reviewer/`). La
#     memoria de proyecto le habilita `Write` y `Edit` aunque su `tools` no los liste, y sin esta
#     guarda dejaría de ser un revisor que no toca el código.
#
# Claude Code pasa la llamada como JSON por la entrada estándar. Salir con 2 la bloquea, y el
# mensaje de stderr le llega al agente. **Cualquier otra salida la deja pasar**, así que la guarda
# falla en cerrado: si falta Python o no se entiende la llamada, sale con 2.
#
# El JSON y la ruta se tratan con `python3 -I` y no con `jq` ni `realpath -m`: en macOS `jq` no
# viene de serie (sin él la guarda dejaría pasar todo) y `realpath` no tiene `-m` (con él bloquearía
# todo). Es la misma guarda que usa edatos-statistical-resources-datasets-api.
#
# **No cubre lo que se escriba con Bash** (`sed -i`, `>`): eso lo prohíbe la instrucción de cada
# agente.
#
# Uso:  limitar-escritura.sh .claude/agent-memory/code-reviewer [otra/carpeta …]
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if ! command -v python3 > /dev/null 2>&1; then
  echo "Bloqueado: la guarda de escritura necesita python3 y no está instalado." >&2
  exit 2
fi

python3 -I -c '
import json, os, sys

repo = os.path.realpath(sys.argv[1])
permitidas = sys.argv[2:]
try:
    llamada = json.load(sys.stdin)
except ValueError:
    print("Bloqueado: la guarda de escritura no entiende la llamada.", file=sys.stderr)
    sys.exit(2)

ruta = (llamada.get("tool_input") or {}).get("file_path") or ""
if not ruta:
    sys.exit(0)

# Ruta absoluta y sin `..` ni enlaces, para que `.claude/agent-memory/../../src/App.js` no pase por
# estar «dentro». `realpath` admite rutas que aún no existen.
ruta = os.path.realpath(os.path.join(repo, ruta))
for permitida in permitidas:
    base = os.path.realpath(os.path.join(repo, permitida))
    if ruta.startswith(base + os.sep):
        sys.exit(0)

print("Bloqueado: este agente solo puede escribir en %s, y se intentó %s."
      % (" ".join(permitidas), os.path.relpath(ruta, repo)), file=sys.stderr)
sys.exit(2)
' "$REPO" "$@"
estado=$?
# Un fallo de Python que no sea el 0 o el 2 de arriba también bloquea.
[ "$estado" -eq 0 ] && exit 0
exit 2
