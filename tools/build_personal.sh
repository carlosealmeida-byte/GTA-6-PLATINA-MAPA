#!/usr/bin/env bash
# Monta a VERSÃO PESSOAL do Leonida 100% (dist/Leonida100-Pessoal-Instalador.exe):
# mesmo programa, instalada em pasta própria e na porta 47319. Na primeira execução o
# programa baixa os ícones do GTA VI (icon-set público usado pelo mapa do MapGenie) para a
# pasta icones\ do seu PC. O instalador NÃO contém essas imagens.
# Requisitos: go 1.24+, makensis (NSIS 3).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=build/pessoal
mkdir -p "$OUT"
(cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath \
  -ldflags "-s -w -X main.portaPadrao=47319 -X main.autoIcones=1 -X 'main.edicao= (versão pessoal, ícones GTA)'" \
  -o "../$OUT/Leonida100.exe" .)
makensis -V2 -DPESSOAL installer/leonida100.nsi
ls -la dist/Leonida100-Pessoal-Instalador.exe
