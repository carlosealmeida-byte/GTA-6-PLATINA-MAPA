#!/usr/bin/env python3
"""Monta os dados do app a partir de data-src/ e do banco aberto do gtadb.org,
validando tudo no caminho.

Entradas:
  data-src/sources.json       registro de fontes
  data-src/catalog.json       categorias + contagens públicas dos 3 mapas
  data-src/requirements.json  requisitos de 100% e troféus
  <gtadb>/map/data/6/landmarks.json   (CC BY 4.0)

Saídas:
  app/data/catalog.js   window.GTA6_DATA  (fontes, grupos, categorias, requisitos, troféus)
  app/data/points.js    window.GTA6_POINTS (pontos com coordenadas do jogo)
  docs/RELATORIO-VALIDACAO.md

Uso: python3 tools/build_data.py [caminho_para_clone_gtadb.org]
Sai com código 1 se houver erro de integridade (referência quebrada, id repetido...).
"""
import datetime
import json
import math
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GTADB = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(ROOT), "rolux", "gtadb.org")

# Extensão útil do mapa (mesma da grade de navegação): fora disso é erro de coordenada.
BOUNDS = {"xmin": -12288, "xmax": 5120, "ymin": -10240, "ymax": 12288}

# Tags "#..." do gtadb = classificação do local no jogo. Só mapeamos as inequívocas.
GTADB_TAG_TO_CATEGORY = {
    "#gas": "gas_station", "#guns": "ammunation", "#safehouse": "safehouse",
    "#curiosity": "waink_curiosity", "#sculpture": "waink_sculpture", "#landmark": "waink_landmark",
    "#modshop": "mod_shop", "#police": "police", "#hospital": "hospital",
    "#pay'n'spray": "pay_n_spray", "#carwash": "car_wash", "#tattoos": "tattoo", "#hair": "hair",
    "#shoes": "footwear", "#electronics": "electronics", "#bar": "bar", "#fastfood": "fast_food",
    "#liquor": "liquor", "#marina": "marina", "#airport": "airport", "#train": "train_station",
    "#metro": "train_station", "#metromover": "train_station", "#bus": "bus_stop", "#golf": "golf",
    "#gym": "gym", "#nightclub": "nightclub", "#fence": "fence", "#bank": "bank",
    "#supermarket": "convenience", "#clothes": "clothing", "#clothing": "clothing",
}
DUBIOUS_TAGS = ("//may-not-exist", "//doesnt_exist", "//doesnt-exist?", "//todo_not_here?")
DUPLICATE_TAG = re.compile(r"^//(duplicate-of-(\d+)|fixme-duplicate\?)$")

errors, warnings = [], []


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def count_status(counts):
    vals = [c for c in counts if c is not None]
    if len(vals) < 2:
        return "fonte-unica" if vals else "sem-dados"
    lo, hi = min(vals), max(vals)
    if lo == hi:
        return "consistente"
    return "divergencia-leve" if (hi - lo) / hi <= 0.15 else "divergencia-grave"


def build_catalog(sources, catalog, reqs):
    cat_ids, groups = set(), []
    for g in catalog["groups"]:
        for c in g["categories"]:
            if c["id"] in cat_ids:
                errors.append(f"categoria repetida: {c['id']}")
            cat_ids.add(c["id"])
            c["group"] = g["id"]
            c["countStatus"] = count_status(c["counts"])
            vals = [v for v in c["counts"] if v is not None]
            c["expectedMax"] = max(vals) if vals else None
        groups.append(g)
    for scope, items in (("100%", reqs["completion100"]["requirements"]), ("troféu", reqs["trophies"]["items"])):
        seen = set()
        for r in items:
            if r["id"] in seen:
                errors.append(f"requisito repetido: {r['id']}")
            seen.add(r["id"])
            for cid in r.get("categories", []):
                if cid not in cat_ids:
                    errors.append(f"{scope} {r['id']} aponta para categoria inexistente {cid}")
            for sid in r.get("sources", []):
                if sid not in sources:
                    errors.append(f"{scope} {r['id']} aponta para fonte inexistente {sid}")
    return cat_ids


def build_points(cat_ids):
    path = os.path.join(GTADB, "map", "data", "6", "landmarks.json")
    if not os.path.exists(path):
        errors.append(f"landmarks do gtadb não encontrados em {path}")
        return [], {}
    data = load(path)
    stats = Counter()
    points, issues = [], defaultdict(list)
    for lid, item in data.items():
        name, ig = item[0], item[1]
        tags = item[6]
        if not ig or len(ig) != 2:
            stats["sem_coordenada"] += 1
            issues["sem_coordenada"].append(f"{lid} {name}")
            continue
        x, y = round(ig[0], 1), round(ig[1], 1)
        if not (BOUNDS["xmin"] <= x <= BOUNDS["xmax"] and BOUNDS["ymin"] <= y <= BOUNDS["ymax"]):
            stats["fora_do_mapa"] += 1
            issues["fora_do_mapa"].append(f"{lid} {name} ({x}, {y})")
            continue
        cat = "gtadb_landmark"
        for t in tags:
            if t in GTADB_TAG_TO_CATEGORY:
                cat = GTADB_TAG_TO_CATEGORY[t]
                break
        if cat not in cat_ids:
            errors.append(f"mapeamento de tag aponta para categoria inexistente {cat}")
        status, note = "fonte", ""
        if any(t in DUBIOUS_TAGS for t in tags):
            status, note = "duvidoso", "gtadb marcou que o local pode não existir no jogo"
            issues["duvidoso"].append(f"{lid} {name}")
        dup = next((DUPLICATE_TAG.match(t) for t in tags if DUPLICATE_TAG.match(t)), None)
        if dup:
            status = "duplicado"
            note = f"gtadb marcou como duplicata de L{dup.group(2)}" if dup.group(2) else "gtadb suspeita de duplicata"
            issues["duplicado_fonte"].append(f"{lid} {name} -> {note}")
        if name.startswith("?"):
            name = "Prédio sem nome" + name[1:]
            stats["sem_nome"] += 1
        if status == "fonte" and name.rstrip().endswith("?"):
            status, note = "nao_confirmado", "nome no jogo não confirmado pelo gtadb"
            issues["nome_nao_confirmado"].append(f"{lid} {name}")
        rl = item[3].rstrip("?") if item[3] not in ("", "?") else ""
        desc = f"Equivalente real: {rl}" if rl else ""
        stats[status] += 1
        stats["cat:" + cat] += 1
        points.append({"id": f"gtadb:{lid}", "c": cat, "n": name.rstrip("?").strip(), "x": x, "y": y,
                       "s": status, "src": "gtadb", "ref": lid, "d": desc, "note": note,
                       "tags": [t for t in tags if not t.startswith("//")]})

    # Possíveis duplicatas: mesma categoria E mesmo nome real (não "?") a menos de 25 m.
    # Não removemos: o gtadb cataloga prédios distintos de um mesmo complexo; só avisamos.
    by_cell = defaultdict(list)
    for p in points:
        by_cell[(int(p["x"] // 100), int(p["y"] // 100))].append(p)
    for p in points:
        base = norm(p["n"].split(",")[0])
        if not base or p["s"] == "duplicado" or p["n"].startswith("Prédio sem nome"):
            continue
        cx, cy = int(p["x"] // 100), int(p["y"] // 100)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for q in by_cell[(cx + dx, cy + dy)]:
                    if q["id"] <= p["id"] or q["s"] == "duplicado" or q["c"] != p["c"]:
                        continue
                    d = math.hypot(p["x"] - q["x"], p["y"] - q["y"])
                    if d < 25 and norm(q["n"].split(",")[0]) == base:
                        issues["possivel_duplicata"].append(f"{p['id']} '{p['n']}' ~ {q['id']} '{q['n']}' ({d:.0f} m)")
                        q["note"] = (q["note"] + "; " if q["note"] else "") + f"possível duplicata de {p['id']} ({d:.0f} m)"
                        stats["possivel_duplicata"] += 1
    return points, {"stats": stats, "issues": issues}


def write_js(path, var, obj, header):
    with open(path, "w", encoding="utf-8") as f:
        f.write(f"// {header}\n// Gerado por tools/build_data.py em {datetime.date.today()} — não editar à mão.\n")
        f.write(f"window.{var} = ")
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")


def report(sources, catalog, reqs, points, pinfo):
    L = []
    L.append("# Relatório de validação dos dados\n")
    L.append(f"Gerado por `tools/build_data.py` em {datetime.date.today()}.\n")
    L.append("## 1. Integridade\n")
    L.append(f"- Erros: **{len(errors)}**" + ("" if not errors else "\n" + "\n".join(f"  - {e}" for e in errors)))
    L.append(f"- Avisos: **{len(warnings)}**" + ("" if not warnings else "\n" + "\n".join(f"  - {w}" for w in warnings)))
    st = pinfo.get("stats", Counter())
    L.append("\n## 2. Pontos importados do gtadb.org (CC BY 4.0)\n")
    L.append(f"- Pontos com coordenadas aceitos: **{len(points)}**")
    for k, label in (("fonte", "confirmados pela fonte"), ("nao_confirmado", "nome não confirmado"),
                     ("duvidoso", "duvidosos (podem não existir)"), ("duplicado", "duplicatas marcadas pela fonte"),
                     ("possivel_duplicata", "possíveis duplicatas (aviso, mantidas)"),
                     ("sem_nome", "prédios sem nome no jogo (local confirmado)"),
                     ("sem_coordenada", "descartados sem coordenada"), ("fora_do_mapa", "descartados fora do mapa")):
        L.append(f"- {label}: {st.get(k, 0)}")
    L.append("\nPontos por categoria (após mapeamento das tags `#` do gtadb):\n")
    L.append("| categoria | pontos |\n|---|---|")
    for k, v in sorted(((k[4:], v) for k, v in st.items() if k.startswith("cat:")), key=lambda kv: -kv[1]):
        L.append(f"| {k} | {v} |")
    for key, title in (("duvidoso", "Locais duvidosos"), ("duplicado_fonte", "Duplicatas marcadas pela fonte"),
                       ("possivel_duplicata", "Possíveis duplicatas (mesmo nome e categoria a < 25 m)"), ("nome_nao_confirmado", "Nome não confirmado (amostra)"),
                       ("sem_coordenada", "Sem coordenada (amostra)"), ("fora_do_mapa", "Fora do mapa")):
        items = pinfo.get("issues", {}).get(key, [])
        if items:
            L.append(f"\n### {title} ({len(items)})\n")
            L.extend(f"- {i}" for i in items[:40])
            if len(items) > 40:
                L.append(f"- … e mais {len(items) - 40}")
    L.append("\n## 3. Comparação de contagens entre os mapas\n")
    L.append("Contagens públicas por categoria lidas em 2026-12-04. IGN = MapGenie (mesmo banco).\n")
    L.append("| grupo | categoria | MapGenie/IGN | gta6map.io | GTABase | situação |\n|---|---|---|---|---|---|")
    for g in catalog["groups"]:
        for c in g["categories"]:
            if c["id"] in ("user_marker",):
                continue
            cs = ["—" if v is None else str(v) for v in c["counts"]]
            L.append(f"| {g['name']} | {c['name']} | {cs[0]} | {cs[1]} | {cs[2]} | {c['countStatus']} |")
    tally = Counter(c["countStatus"] for g in catalog["groups"] for c in g["categories"] if c["id"] != "user_marker")
    L.append("\nResumo: " + ", ".join(f"{k}: {v}" for k, v in tally.most_common()))
    L.append("\n## 4. Requisitos de 100% e troféus\n")
    L.append("Nenhum requisito foi verificado dentro do jogo. Confiança atribuída:\n")
    for r in reqs["completion100"]["requirements"]:
        tgt = "" if r.get("target") is None else f" — meta {r['target']}" + (f" de {r['of']}" if r.get("of") else "")
        L.append(f"- [100%] {r['name']}{tgt} · confiança **{r['confidence']}**" + (f" · {r['note']}" if r.get("note") else ""))
    for t in reqs["trophies"]["items"]:
        L.append(f"- [Troféu] {t['name']} — {t['desc']} · confiança **{t['confidence']}**" + (f" · {t['note']}" if t.get("note") else ""))
    known = len(reqs["completion100"]["requirements"])
    L.append(f"\n- Requisitos de 100% identificados: {known} de {reqs['completion100']['totalRequirementsReported']} relatados.")
    L.append(f"- Troféus identificados: {len(reqs['trophies']['items'])} de {reqs['trophies']['total']}.")
    with open(os.path.join(ROOT, "docs", "RELATORIO-VALIDACAO.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")


def main():
    sources = load(os.path.join(ROOT, "data-src", "sources.json"))["sources"]
    catalog = load(os.path.join(ROOT, "data-src", "catalog.json"))
    reqs = load(os.path.join(ROOT, "data-src", "requirements.json"))
    cat_ids = build_catalog(sources, catalog, reqs)
    points, pinfo = build_points(cat_ids)

    meta = {"built": str(datetime.date.today()), "game": "Grand Theft Auto VI", "map": "Leonida",
            "bounds": BOUNDS, "countSources": catalog["countSources"]}
    write_js(os.path.join(ROOT, "app", "data", "catalog.js"), "GTA6_DATA",
             {"meta": meta, "sources": sources, "groups": catalog["groups"],
              "completion100": reqs["completion100"], "trophies": reqs["trophies"]},
             "Catálogo de categorias, fontes e requisitos")
    write_js(os.path.join(ROOT, "app", "data", "points.js"), "GTA6_POINTS", points,
             "Pontos do mapa (gtadb.org, CC BY 4.0 — https://map.gtadb.org). Alterações: tags mapeadas para categorias do app.")
    report(sources, catalog, reqs, points, pinfo)
    st = pinfo.get("stats", Counter())
    print(f"categorias={len(cat_ids)} pontos={len(points)} duvidosos={st.get('duvidoso', 0)} "
          f"duplicados={st.get('duplicado', 0)} erros={len(errors)}")
    for e in errors:
        print("ERRO:", e)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
