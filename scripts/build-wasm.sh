#!/bin/sh
# Recompile the Blood software renderer to wasm32 and refresh the embedded binary.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)

if [ -z "${BLOOD_CC:-}" ] && ! command -v clang >/dev/null 2>&1; then
  for candidate in /nix/store/*-clang-2*/bin/clang-*; do
    [ -x "$candidate" ] && BLOOD_CC=$candidate && break
  done
fi
if [ -z "${BLOOD_WASM_LD:-}" ] && ! command -v wasm-ld >/dev/null 2>&1; then
  for candidate in /nix/store/*-lld-2*/bin/wasm-ld; do
    [ -x "$candidate" ] && BLOOD_WASM_LD=$candidate && break
  done
fi
export BLOOD_CC BLOOD_WASM_LD

mkdir -p "$root/dist"
(cd "$root/wasm" && blood check && blood build neweden.render --target wasm32-unknown-unknown --emit cdylib -o "$root/dist/neweden.wasm")
python3 - "$root" <<'PY'
import base64, hashlib, sys
from pathlib import Path
root = Path(sys.argv[1])
data = base64.b64encode((root / 'dist/neweden.wasm').read_bytes()).decode()
source = hashlib.sha256((root / 'wasm/render.blood').read_bytes()).hexdigest()
(root / 'scripts/wasm-binary.js').write_text('// render.blood sha256: ' + source + '\nwindow.NEW_EDEN_WASM_BASE64 = "' + data + '";\n')
PY
printf 'Built dist/neweden.wasm and scripts/wasm-binary.js\n'
