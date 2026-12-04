#!/usr/bin/env node
/* Testes do otimizador de rotas. Uso: node tools/test-route.js
   Verifica validade, otimalidade em instâncias pequenas (força bruta), ganho sobre
   ordens ingênuas, comportamento terrestre (água/pontes) e meta parcial. */
"use strict";
const path = require("path");
const fs = require("fs");
const Factory = require(path.join(__dirname, "..", "app", "js", "route-solver.js"));
const S = Factory();

// Carrega a grade real gerada por build_navgrid.py.
const navSrc = fs.readFileSync(path.join(__dirname, "..", "app", "data", "navgrid.js"), "utf8");
const GRID = JSON.parse(navSrc.slice(navSrc.indexOf("{"), navSrc.lastIndexOf("}") + 1));
const G = S.decodeGrid(GRID);

let failures = 0;
function check(name, cond, info) {
  console.log((cond ? "  ok   " : "  FALHA") + " " + name + (info ? "  — " + info : ""));
  if (!cond) failures++;
}
function rand(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function isPerm(order, n) { const s = new Set(order); return order.length === n && s.size === n && order.every((i) => i >= 0 && i < n); }
function pathCost(coords, order, start, closed) {
  const seq = (start ? [start] : []).concat(order.map((i) => coords[i]));
  let c = 0;
  for (let i = 0; i + 1 < seq.length; i++) c += Math.hypot(seq[i][0] - seq[i + 1][0], seq[i][1] - seq[i + 1][1]);
  if (closed && seq.length > 1) c += Math.hypot(seq[seq.length - 1][0] - seq[0][0], seq[seq.length - 1][1] - seq[0][1]);
  return c;
}
function permutations(a) {
  if (a.length <= 1) return [a];
  const out = [];
  a.forEach((x, i) => permutations(a.slice(0, i).concat(a.slice(i + 1))).forEach((p) => out.push([x].concat(p))));
  return out;
}
const km = (m) => (m / 1000).toFixed(2) + " km";

console.log("1) Validade e ganho — 200 pontos aleatórios (aéreo)");
{
  const r = rand(7), coords = [];
  for (let i = 0; i < 200; i++) coords.push([-9000 + r() * 12000, -8000 + r() * 18000]);
  const res = S.solve({ coords, start: [0, 0], closed: false, mode: "air", timeBudgetMs: 800 });
  check("ordem é uma permutação válida", isPerm(res.order, 200));
  check("custo informado confere com a geometria", Math.abs(pathCost(coords, res.order, [0, 0], false) - res.cost) < 1e-6 * res.cost);
  const gainListed = 1 - res.cost / res.baselines.listed, gainNN = 1 - res.cost / res.baselines.nearestNeighbor;
  check("muito melhor que a ordem cadastrada", gainListed > 0.7, `rota ${km(res.cost)} vs ordem cadastrada ${km(res.baselines.listed)} (−${(gainListed * 100).toFixed(1)}%)`);
  check("melhor que o vizinho mais próximo", gainNN > 0.05, `vs vizinho mais próximo ${km(res.baselines.nearestNeighbor)} (−${(gainNN * 100).toFixed(1)}%)`);
  check("termina dentro do orçamento", res.ms < 3000, res.ms + " ms, " + res.iterations + " iterações ILS");
}

console.log("2) Otimalidade — comparação com força bruta (n = 8)");
for (const [label, closed, start] of [["caminho aberto, início fixo", false, [100, 100]], ["volta fechada", true, null], ["início livre", false, null]]) {
  let worst = 0;
  for (let t = 0; t < 6; t++) {
    const r = rand(100 + t), coords = [];
    for (let i = 0; i < 8; i++) coords.push([r() * 4000, r() * 4000]);
    const res = S.solve({ coords, start, closed, mode: "air", timeBudgetMs: 50, seed: t + 1 });
    let opt = Infinity;
    const idx = [...Array(8).keys()];
    for (const p of permutations(idx)) opt = Math.min(opt, pathCost(coords, p, start, closed));
    worst = Math.max(worst, res.cost / opt - 1);
  }
  check(label + ": ótimo em 6 instâncias", worst < 1e-9, "pior desvio " + (worst * 100).toFixed(3) + "%");
}

console.log("3) Agrupamento — 4 bairros distantes, 25 itens cada, cadastrados embaralhados");
{
  const r = rand(42), centers = [[-8000, 8000], [3000, 9000], [-7000, -7000], [2500, -6000]], coords = [], home = [];
  for (let i = 0; i < 100; i++) { const c = centers[i % 4]; coords.push([c[0] + (r() - 0.5) * 1500, c[1] + (r() - 0.5) * 1500]); home.push(i % 4); }
  const res = S.solve({ coords, start: [-8000, 8000], closed: false, mode: "air", timeBudgetMs: 600 });
  let switches = 0;
  for (let i = 1; i < res.order.length; i++) if (home[res.order[i]] !== home[res.order[i - 1]]) switches++;
  check("visita cada bairro uma única vez (3 travessias)", switches === 3, "travessias = " + switches);
  check("economia sobre a ordem cadastrada", res.cost < res.baselines.listed * 0.2, `${km(res.cost)} vs ${km(res.baselines.listed)}`);
}

console.log("4) Deslocamento terrestre na grade real de Leonida");
{
  // Dois pontos em terra: o custo terrestre nunca é menor que a linha reta.
  const a = [-3500, 2000], b = [-2000, 500];
  check("grade carregada", G && G.w > 100 && G.h > 100, `${G.w}x${G.h} células de ${G.cell} m`);
  const landA = G.land[(Math.floor((G.y0 - a[1]) / G.cell)) * G.w + Math.floor((a[0] - G.x0) / G.cell)];
  check("ponto de teste no continente é terra", landA === 1);
  const res = S.solve({ coords: [a, b], start: null, closed: false, mode: "land", grid: GRID, timeBudgetMs: 0 });
  check("terrestre ≥ linha reta", res.cost >= Math.hypot(a[0] - b[0], a[1] - b[1]) - 1, `${km(res.cost)} vs ${km(Math.hypot(a[0] - b[0], a[1] - b[1]))}`);
  // Mar aberto: atravessar custa ~WATER_COST vezes mais que por terra.
  const sea1 = [-12000, 0], sea2 = [-12000, 4000];
  const resSea = S.solve({ coords: [sea1, sea2], start: null, closed: false, mode: "land", grid: GRID, timeBudgetMs: 0 });
  check("água é penalizada", resSea.cost > 3.5 * 4000, `${km(resSea.cost)} para 4 km de mar`);
  // Caminho desenhado começa e termina nos pontos.
  const poly = S.legPath(GRID, a, b);
  check("polilinha do trecho liga os dois pontos", poly.length >= 2 && poly[0][0] === a[0] && poly[poly.length - 1][1] === b[1], poly.length + " vértices");
  // Desempenho com 300 pontos em terra (Dijkstra completo).
  const r = rand(3), pts = [];
  while (pts.length < 300) { const p = [-9000 + r() * 13000, -8000 + r() * 18000]; const ci = Math.floor((G.y0 - p[1]) / G.cell) * G.w + Math.floor((p[0] - G.x0) / G.cell); if (G.land[ci]) pts.push(p); }
  const big = S.solve({ coords: pts, start: pts[0], closed: false, mode: "land", grid: GRID, timeBudgetMs: 500 });
  check("300 pontos por terra: válido e via Dijkstra", isPerm(big.order, 300) && big.method === "land-dijkstra", `${big.method}, ${big.ms} ms`);
  check("300 pontos por terra: ganho sobre vizinho mais próximo", big.cost <= big.baselines.nearestNeighbor, `${km(big.cost)} vs ${km(big.baselines.nearestNeighbor)}`);
}

console.log("5) Meta parcial — 100 de 125");
{
  const r = rand(9), coords = [];
  for (let i = 0; i < 115; i++) coords.push([-4000 + r() * 6000, -2000 + r() * 6000]); // núcleo
  for (let i = 0; i < 10; i++) coords.push([4500 + r() * 400, 11000 + r() * 400]);     // 10 itens muito longe
  const full = S.solve({ coords, start: [-1000, 1000], closed: false, mode: "air", timeBudgetMs: 300 });
  const part = S.solve({ coords, start: [-1000, 1000], closed: false, mode: "air", limit: 100, timeBudgetMs: 300 });
  check("visita exatamente 100", part.order.length === 100 && new Set(part.order).size === 100);
  const farKept = part.order.filter((i) => i >= 115).length;
  check("descarta os itens fora de mão", farKept === 0, farKept + " itens distantes mantidos");
  check("rota parcial bem mais curta", part.cost < full.cost * 0.85, `${km(part.cost)} vs ${km(full.cost)} (todos)`);
}

console.log(failures ? `\n${failures} FALHA(S)` : "\nTodos os testes passaram.");
process.exit(failures ? 1 : 0);
