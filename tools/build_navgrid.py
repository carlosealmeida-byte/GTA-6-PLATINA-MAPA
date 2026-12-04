#!/usr/bin/env python3
"""Gera a grade de navegação terra/água usada pelo otimizador de rotas.

Lê os tiles do mapa-base (gtadb.org, CC BY 4.0) no zoom 3 (1 px = 4 m no jogo),
classifica cada pixel como água ou terra pela cor e agrega em células de CELL m.
Uma célula é "terra" se pelo menos LAND_MIN da sua área for terra; assim pontes
finas (que aparecem como estrada clara sobre a água) continuam conectadas.

Saída: app/data/navgrid.js  ->  window.GTA6_NAVGRID = {x0, y0, cell, w, h, bits}
  x0, y0 : coordenada do jogo (x, y) do canto superior esquerdo da grade
  cell   : tamanho da célula em metros do jogo
  bits   : máscara de terra empacotada (1 bit por célula, linha a linha), base64

Uso: python3 tools/build_navgrid.py [pasta_tiles]
"""
import base64
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILES = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "app", "tiles")
Z = 3                 # zoom usado como fonte
M_PER_PX = 32 / 2**Z  # metros do jogo por pixel nesse zoom (= 4)
CELL = 64             # metros por célula da grade
LAND_MIN = 0.10       # fração mínima de terra para a célula contar como terra
X_RANGE = range(4, 21)   # colunas de tiles com conteúdo no zoom 3 (gtadb: [[4,4],[20,25]])
Y_RANGE = range(4, 26)


def is_water(r, g, b):
    # Água no estilo "day": azul-ciano saturado (b bem maior que r, g alto).
    return b - r > 55 and g - r > 40


def main():
    w_px = len(X_RANGE) * 256
    h_px = len(Y_RANGE) * 256
    mosaic = Image.new("RGB", (w_px, h_px), (32, 144, 176))
    for ty in Y_RANGE:
        for tx in X_RANGE:
            p = os.path.join(TILES, str(Z), f"{Z},{ty},{tx}.jpg")
            if os.path.exists(p):
                mosaic.paste(Image.open(p).convert("RGB"),
                             ((tx - X_RANGE.start) * 256, (ty - Y_RANGE.start) * 256))
    px_per_cell = int(CELL / M_PER_PX)
    gw, gh = w_px // px_per_cell, h_px // px_per_cell
    pix = mosaic.load()
    land = bytearray(gw * gh)
    for cy in range(gh):
        for cx in range(gw):
            n_land = 0
            for yy in range(cy * px_per_cell, (cy + 1) * px_per_cell, 2):
                for xx in range(cx * px_per_cell, (cx + 1) * px_per_cell, 2):
                    if not is_water(*pix[xx, yy]):
                        n_land += 1
            total = (px_per_cell // 2) ** 2
            land[cy * gw + cx] = 1 if n_land / total >= LAND_MIN else 0

    packed = bytearray((gw * gh + 7) // 8)
    for i, v in enumerate(land):
        if v:
            packed[i >> 3] |= 1 << (i & 7)

    # Canto superior esquerdo em coordenadas do jogo.
    # px = (x + 16384) * 2^z / 32  ->  x = px * 32 / 2^z - 16384 ;  y = 16384 - py * 32 / 2^z
    x0 = X_RANGE.start * 256 * M_PER_PX - 16384
    y0 = 16384 - Y_RANGE.start * 256 * M_PER_PX
    out = {
        "x0": x0, "y0": y0, "cell": CELL, "w": gw, "h": gh,
        "landCells": sum(land),
        "source": "Derivado dos tiles 'day' de gtadb.org (CC BY 4.0), zoom 3",
        "bits": base64.b64encode(bytes(packed)).decode("ascii"),
    }
    dst = os.path.join(ROOT, "app", "data", "navgrid.js")
    with open(dst, "w", encoding="utf-8") as f:
        f.write("// Gerado por tools/build_navgrid.py — não editar à mão.\n")
        f.write("window.GTA6_NAVGRID = " + json.dumps(out) + ";\n")
    print(f"grade {gw}x{gh} células de {CELL} m, terra={sum(land)} ({sum(land)/len(land):.1%}) -> {dst}")

    # Pré-visualização para conferência manual.
    prev = Image.new("RGB", (gw, gh))
    prev.putdata([(200, 190, 150) if v else (30, 110, 150) for v in land])
    prev.save(os.path.join(ROOT, "docs", "navgrid-preview.png"))


if __name__ == "__main__":
    main()
