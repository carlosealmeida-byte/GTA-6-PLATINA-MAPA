#!/usr/bin/env bash
# Gera uma versão nova: os dois .exe, os dois instaladores e dist/versao.json
# (lido pela atualização automática). Uso:
#   1. edite o arquivo VERSION (ex.: 1.3.1) e, se quiser, NOTAS.txt (uma novidade por linha)
#   2. tools/release.sh
#   3. git add -A && git commit && git push   (os programas instalados detectam a versão nova)
# Requisitos: go 1.24+, makensis, go-winres (go install github.com/tc-hib/go-winres@v0.3.3).
set -euo pipefail
export PATH="$PATH:$(go env GOPATH)/bin"
cd "$(dirname "$0")/.."
VER=$(tr -d ' \r\n' < VERSION)
RAW="https://github.com/carlosealmeida-byte/GTA-6-PLATINA-MAPA/raw/claude/vibrant-einstein-e44g9e/dist"
mkdir -p build/pessoal dist
# Recursos do .exe: ícone + nome/versão/descrição do produto (ajudam antivírus e o Windows a identificar o programa).
(cd launcher && rm -f rsrc_windows_*.syso && go-winres simply --icon ../branding/logo-256.png --manifest cli \
  --product-name "Leonida 100%" --file-description "Leonida 100% - mapa offline de GTA VI (servidor local)" \
  --product-version "$VER.0" --file-version "$VER.0" --copyright "MIT - Leonida 100% contributors" \
  --original-filename Leonida100.exe --arch amd64)

(cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath \
  -ldflags "-X main.versao=$VER" -o ../Leonida100.exe .)
(cd launcher && GOOS=windows GOARCH=amd64 go build -trimpath \
  -ldflags "-X main.versao=$VER -X main.portaPadrao=47319 -X main.autoIcones=1 -X 'main.edicao= (versão pessoal, ícones GTA)'" \
  -o ../build/pessoal/Leonida100.exe .)
makensis -V2 -DVERSION="$VER" installer/leonida100.nsi
makensis -V2 -DVERSION="$VER" -DPESSOAL installer/leonida100.nsi

python3 - "$VER" "$RAW" <<'PY'
import hashlib, json, os, sys, datetime
ver, raw = sys.argv[1], sys.argv[2]
def info(name):
    p = os.path.join("dist", name); h = hashlib.sha256(open(p, "rb").read()).hexdigest()
    return {"url": f"{raw}/{name}", "sha256": h, "bytes": os.path.getsize(p)}
notas = [l.strip() for l in open("NOTAS.txt", encoding="utf-8") if l.strip()] if os.path.exists("NOTAS.txt") else []
m = {"versao": ver, "data": str(datetime.date.today()), "notas": notas,
     "instaladores": {"normal": info("Leonida100-Instalador.exe"), "pessoal": info("Leonida100-Pessoal-Instalador.exe")}}
json.dump(m, open("dist/versao.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(json.dumps(m, ensure_ascii=False, indent=2))
PY
