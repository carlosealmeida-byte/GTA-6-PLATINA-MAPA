#!/usr/bin/env bash
# Monta a VERSÃO PESSOAL do Leonida 100%: mesmo programa, com os ícones do GTA VI
# (icon-set público usado pelo mapa do MapGenie) embutidos para uso local.
#
# Os ícones são baixados no momento da montagem para build/pessoal/ (fora do git) e
# NUNCA são adicionados ao repositório nem ao instalador público.
#
# Requisitos: bash, curl, go 1.24+, makensis (NSIS 3).
# Uso: tools/build_personal.sh [versão_do_icon_set]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=build/pessoal
mkdir -p "$OUT/icones"

VER="${1:-}"
if [ -z "$VER" ]; then
  # Descobre a versão atual do icon-set na página pública do mapa; senão usa a última conhecida.
  VER=$(curl -fsSL -A "Mozilla/5.0" https://mapgenie.io/grand-theft-auto-6/maps/leonida \
        | grep -oE 'icon-set/build/v[0-9]+' | head -1 | grep -oE '[0-9]+$' || true)
  VER="${VER:-195}"
fi
BASE="https://media.mapgenie.io/v2/assets/prod/games/grand-theft-auto-6/icon-set/build/v${VER}"
echo "icon-set v${VER}"
curl -fsSL -A "Mozilla/5.0" "$BASE/manifest.json" -o "$OUT/icones/manifest.json"
curl -fsSL -A "Mozilla/5.0" "$BASE/atlas.png"     -o "$OUT/icones/atlas.png"

(cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath \
  -ldflags "-s -w -X main.portaPadrao=47319 -X 'main.edicao= (versão pessoal, ícones GTA)'" \
  -o "../$OUT/Leonida100.exe" .)

makensis -V2 -DPESSOAL installer/leonida100.nsi
ls -la "$OUT"/Leonida100-Pessoal-Instalador.exe
