/* Otimizador de rotas (Problema do Caixeiro-Viajante) para coleta de itens em Leonida.
 *
 * Tudo vive dentro de GTA6SolverFactory para que a MESMA função possa rodar:
 *   - num Web Worker criado a partir de Blob (funciona até abrindo o index.html direto),
 *   - na thread principal (fallback),
 *   - no Node, para os testes automatizados (tools/test-route.js).
 *
 * Pipeline:
 *   1. Matriz de distâncias
 *      - "air":  distância euclidiana (helicóptero/avião).
 *      - "land": menor caminho na grade terra/água (Dijkstra 8-vizinhos, células de 64 m).
 *                Terra custa 1/m, água custa WATER_COST/m (nadar/barco é mais lento e
 *                obriga a contornar). Pontes aparecem como terra na grade.
 *                Acima de MAX_DIJKSTRA pontos usa linha reta com penalidade de água amostrada.
 *   2. Construção: vizinho mais próximo, testando vários inícios quando o início é livre.
 *   3. Melhoria local: 2-opt + Or-opt (move blocos de 1–3 itens, nas duas orientações).
 *   4. Busca local iterada (ILS): perturbações aleatórias + nova melhoria, mantendo a melhor.
 *   5. Meta parcial (ex.: 100 de 125): remove iterativamente o item cuja retirada mais
 *      encurta a rota e reotimiza — descarta os itens "fora de mão".
 */
(function (root) {
  "use strict";

  function GTA6SolverFactory() {
    var WATER_COST = 4;
    var MAX_DIJKSTRA = 350;

    /* ------------------------------------------------------------------ grade */
    function decodeGrid(g) {
      if (!g) return null;
      if (g.land) return g;
      var bin;
      if (typeof atob === "function") {
        var s = atob(g.bits);
        bin = new Uint8Array(s.length);
        for (var i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
      } else {
        bin = new Uint8Array(Buffer.from(g.bits, "base64"));
      }
      var n = g.w * g.h, land = new Uint8Array(n);
      for (var k = 0; k < n; k++) land[k] = (bin[k >> 3] >> (k & 7)) & 1;
      return { x0: g.x0, y0: g.y0, cell: g.cell, w: g.w, h: g.h, land: land };
    }

    function cellOf(G, x, y) {
      var cx = Math.floor((x - G.x0) / G.cell), cy = Math.floor((G.y0 - y) / G.cell);
      cx = Math.max(0, Math.min(G.w - 1, cx));
      cy = Math.max(0, Math.min(G.h - 1, cy));
      return cy * G.w + cx;
    }
    function cellCenter(G, idx) {
      var cx = idx % G.w, cy = (idx / G.w) | 0;
      return [G.x0 + (cx + 0.5) * G.cell, G.y0 - (cy + 0.5) * G.cell];
    }
    function isLandAt(G, x, y) { return G.land[cellOf(G, x, y)] === 1; }

    /* Heap binário mínimo sobre arrays tipados (índice de célula + chave). */
    function Heap(cap) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
    Heap.prototype.push = function (key, val) {
      var i = this.n++, k = this.k, v = this.v;
      while (i > 0) { var p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
      k[i] = key; v[i] = val;
    };
    Heap.prototype.pop = function () {
      var k = this.k, v = this.v, top = v[0], lastK = k[--this.n], lastV = v[this.n], i = 0, n = this.n;
      this.topKey = k[0];
      while (true) {
        var l = 2 * i + 1; if (l >= n) break;
        var r = l + 1, c = (r < n && k[r] < k[l]) ? r : l;
        if (k[c] >= lastK) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lastK; v[i] = lastV;
      return top;
    };

    var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
    var DL = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

    function stepCost(G, a, b, len) {
      var ca = G.land[a] ? 1 : WATER_COST, cb = G.land[b] ? 1 : WATER_COST;
      return len * G.cell * 0.5 * (ca + cb);
    }

    /** Dijkstra de uma célula para todas (ou até assentar todas as células-alvo).
        isTarget/nTargets permitem parar cedo: sem isso o mar aberto (~3/4 da grade) seria
        explorado inteiro a cada ponto. */
    function dijkstra(G, src, dist, heap, isTarget, nTargets, done) {
      dist.fill(Infinity);
      dist[src] = 0; heap.n = 0; heap.push(0, src);
      var W = G.w, H = G.h, left = nTargets || 0;
      if (done) done.fill(0);
      while (heap.n) {
        var u = heap.pop(), du = heap.topKey;
        if (du > dist[u]) continue;
        if (isTarget && isTarget[u] && !done[u]) { done[u] = 1; if (--left <= 0) break; }
        var ux = u % W, uy = (u / W) | 0;
        for (var d = 0; d < 8; d++) {
          var vx = ux + DX[d], vy = uy + DY[d];
          if (vx < 0 || vy < 0 || vx >= W || vy >= H) continue;
          var v = vy * W + vx, nd = du + stepCost(G, u, v, DL[d]);
          if (nd < dist[v]) { dist[v] = nd; heap.push(nd, v); }
        }
      }
      return dist;
    }

    /** A* entre duas células; devolve polilinha [[x,y],...] em coordenadas do jogo. */
    function legPath(G, ax, ay, bx, by) {
      var s = cellOf(G, ax, ay), t = cellOf(G, bx, by);
      if (s === t) return [[ax, ay], [bx, by]];
      var n = G.w * G.h, g = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1);
      var heap = new Heap(n * 4), W = G.w, H = G.h, tx = t % W, ty = (t / W) | 0;
      function h(i) { var dx = Math.abs(i % W - tx), dy = Math.abs(((i / W) | 0) - ty); return G.cell * (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)); }
      g[s] = 0; heap.push(h(s), s);
      while (heap.n) {
        var u = heap.pop();
        if (u === t) break;
        var ux = u % W, uy = (u / W) | 0;
        for (var d = 0; d < 8; d++) {
          var vx = ux + DX[d], vy = uy + DY[d];
          if (vx < 0 || vy < 0 || vx >= W || vy >= H) continue;
          var v = vy * W + vx, nd = g[u] + stepCost(G, u, v, DL[d]);
          if (nd < g[v]) { g[v] = nd; from[v] = u; heap.push(nd + h(v), v); }
        }
      }
      var cells = [], c = t;
      while (c !== -1 && c !== s) { cells.push(c); c = from[c]; }
      cells.reverse();
      var pts = [[ax, ay]];
      // Simplifica: mantém só as células onde a direção muda.
      var prevDir = null;
      for (var i = 0; i < cells.length - 1; i++) {
        var a = cells[i], b = cells[i + 1], dir = (b - a);
        if (dir !== prevDir) pts.push(cellCenter(G, a));
        prevDir = dir;
      }
      pts.push([bx, by]);
      return pts;
    }

    /** Linha reta com penalidade pelo trecho sobre a água (amostragem a cada meia célula). */
    function penalizedLine(G, a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
      if (!G || L === 0) return L;
      var steps = Math.max(1, Math.ceil(L / (G.cell / 2))), water = 0;
      for (var i = 0; i <= steps; i++) {
        if (!isLandAt(G, a[0] + dx * i / steps, a[1] + dy * i / steps)) water++;
      }
      var wf = water / (steps + 1);
      return L * (1 + (WATER_COST - 1) * wf);
    }

    /* ------------------------------------------------------------- matriz */
    function buildMatrix(coords, mode, G, onProgress) {
      var n = coords.length, D = new Float64Array(n * n), method;
      if (mode === "land" && G && n <= MAX_DIJKSTRA) {
        method = "land-dijkstra";
        var N = G.w * G.h, dist = new Float64Array(N), heap = new Heap(N * 8);
        var cells = coords.map(function (c) { return cellOf(G, c[0], c[1]); });
        var isTarget = new Uint8Array(N), done = new Uint8Array(N), nT = 0;
        cells.forEach(function (c) { if (!isTarget[c]) { isTarget[c] = 1; nT++; } });
        for (var i = 0; i < n; i++) {
          dijkstra(G, cells[i], dist, heap, isTarget, nT, done);
          for (var j = 0; j < n; j++) {
            if (i === j) continue;
            // Custo na grade + correção pela distância real até o centro da célula.
            var e = Math.hypot(coords[i][0] - coords[j][0], coords[i][1] - coords[j][1]);
            D[i * n + j] = Math.max(e, dist[cells[j]]);
          }
          if (onProgress && (i % 10 === 0)) onProgress(i / n);
        }
        // Simetriza (pequenas assimetrias vêm do arredondamento para células).
        for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
          var m = Math.min(D[a * n + b], D[b * n + a]); D[a * n + b] = D[b * n + a] = m;
        }
      } else if (mode === "land" && G) {
        method = "land-penalized-line";
        for (var p = 0; p < n; p++) for (var q = p + 1; q < n; q++) {
          var v = penalizedLine(G, coords[p], coords[q]); D[p * n + q] = D[q * n + p] = v;
        }
      } else {
        method = "air-euclidean";
        for (var r = 0; r < n; r++) for (var s = r + 1; s < n; s++) {
          var w = Math.hypot(coords[r][0] - coords[s][0], coords[r][1] - coords[s][1]); D[r * n + s] = D[s * n + r] = w;
        }
      }
      return { D: D, n: n, method: method };
    }

    /* ---------------------------------------------------------------- TSP */
    function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

    function makeCtx(M, closed, fixedStart) {
      var D = M.D, n = M.n;
      function d(a, b) { return (a < 0 || b < 0) ? 0 : D[a * n + b]; }
      function cost(o) {
        var c = 0;
        for (var i = 0; i + 1 < o.length; i++) c += D[o[i] * n + o[i + 1]];
        if (closed && o.length > 1) c += D[o[o.length - 1] * n + o[0]];
        return c;
      }
      function nextOf(o, k) { return k + 1 < o.length ? o[k + 1] : (closed ? o[0] : -1); }
      return { d: d, cost: cost, nextOf: nextOf, closed: closed, fixed: fixedStart, n: n };
    }

    function nearestNeighbor(ctx, nodes, first) {
      var left = nodes.filter(function (x) { return x !== first; }), o = [first];
      while (left.length) {
        var cur = o[o.length - 1], bi = 0, bd = Infinity;
        for (var i = 0; i < left.length; i++) { var dd = ctx.d(cur, left[i]); if (dd < bd) { bd = dd; bi = i; } }
        o.push(left[bi]); left.splice(bi, 1);
      }
      return o;
    }

    /** 2-opt (primeira melhoria) — inverte o trecho o[i..j]. */
    function twoOpt(ctx, o) {
      var m = o.length, improved = true, d = ctx.d, any = false;
      var iMin = (ctx.fixed || ctx.closed) ? 1 : 0;
      while (improved) {
        improved = false;
        for (var i = iMin; i < m - 1; i++) {
          var a = i > 0 ? o[i - 1] : -1, b = o[i];
          for (var j = i + 1; j < m; j++) {
            var c = o[j], e = j + 1 < m ? o[j + 1] : (ctx.closed ? o[0] : -1);
            if (ctx.closed && i === 1 && j === m - 1) continue; // inversão total = mesma volta
            var delta = d(a, c) + d(b, e) - d(a, b) - d(c, e);
            if (delta < -1e-7) {
              for (var x = i, y = j; x < y; x++, y--) { var t = o[x]; o[x] = o[y]; o[y] = t; }
              b = o[i]; improved = true; any = true;
            }
          }
        }
      }
      return any;
    }

    /** Or-opt: move blocos de 1..3 itens para a melhor posição (com ou sem inversão). */
    function orOpt(ctx, o) {
      var d = ctx.d, any = false, improved = true;
      var lock = (ctx.fixed || ctx.closed) ? 1 : 0;
      while (improved) {
        improved = false;
        outer:
        for (var L = 1; L <= 3; L++) {
          for (var i = lock; i + L <= o.length; i++) {
            var m = o.length;
            var prev = i > 0 ? o[i - 1] : -1, s0 = o[i], sL = o[i + L - 1];
            var next = i + L < m ? o[i + L] : (ctx.closed ? o[0] : -1);
            var gain = d(prev, s0) + d(sL, next) - d(prev, next);
            if (gain <= 1e-7) continue;
            var rest = o.slice(0, i).concat(o.slice(i + L)), seg = o.slice(i, i + L);
            var bestAdd = gain - 1e-7, bestPos = -2, bestRev = false;
            var rm = rest.length;
            for (var q = lock - 1; q < rm; q++) {
              var u = q >= 0 ? rest[q] : -1;
              var v = q + 1 < rm ? rest[q + 1] : (ctx.closed ? rest[0] : -1);
              if (u === -1 && v === -1) continue;
              var base = d(u, v);
              var add1 = d(u, s0) + d(sL, v) - base;
              if (add1 < bestAdd) { bestAdd = add1; bestPos = q; bestRev = false; }
              if (L > 1) {
                var add2 = d(u, sL) + d(s0, v) - base;
                if (add2 < bestAdd) { bestAdd = add2; bestPos = q; bestRev = true; }
              }
            }
            if (bestPos !== -2) {
              if (bestRev) seg.reverse();
              var no = rest.slice(0, bestPos + 1).concat(seg, rest.slice(bestPos + 1));
              for (var k = 0; k < no.length; k++) o[k] = no[k];
              improved = true; any = true;
              break outer;
            }
          }
        }
      }
      return any;
    }

    function localSearch(ctx, o) {
      var guard = 0;
      do { twoOpt(ctx, o); guard++; } while (orOpt(ctx, o) && guard < 200);
      return o;
    }

    /** Perturbação: "double bridge" (troca 3 cortes) respeitando o primeiro nó fixo. */
    function kick(o, lock, rand) {
      var m = o.length;
      if (m - lock < 8) { var i = lock + Math.floor(rand() * (m - lock - 1)); var t = o[i]; o[i] = o[i + 1]; o[i + 1] = t; return o; }
      var span = m - lock;
      var p = [1 + Math.floor(rand() * (span - 3)), 0, 0];
      p[1] = p[0] + 1 + Math.floor(rand() * (span - p[0] - 2));
      p[2] = p[1] + 1 + Math.floor(rand() * (span - p[1] - 1));
      var A = o.slice(0, lock + p[0]), B = o.slice(lock + p[0], lock + p[1]), C = o.slice(lock + p[1], lock + p[2]), E = o.slice(lock + p[2]);
      return A.concat(C, B, E);
    }

    function now() { return (typeof performance !== "undefined" ? performance : Date).now(); }

    /**
     * opts: { coords: [[x,y],...], start: [x,y]|null, closed: bool, mode: "land"|"air",
     *         limit: int|null, grid: navgrid, timeBudgetMs, seed }
     * Retorna { order: índices em coords, legs: [distância por trecho], cost, baselines, method, ms }
     */
    function solve(opts, onProgress) {
      var t0 = now();
      var G = decodeGrid(opts.grid);
      var coords = opts.coords.slice(), hasStart = !!opts.start;
      if (hasStart) coords.push(opts.start);
      var npts = opts.coords.length;
      if (npts === 0) return { order: [], legs: [], cost: 0, method: "vazio", ms: 0, baselines: {} };
      var M = buildMatrix(coords, opts.mode, G, function (f) { onProgress && onProgress("distancias", f); });
      var S = hasStart ? npts : -1;
      var ctx = makeCtx(M, !!opts.closed, hasStart);
      var nodes = []; for (var i = 0; i < npts; i++) nodes.push(i);
      var rand = rng(opts.seed || 12345);

      // Linha de base 1: ordem em que os itens estão cadastrados (o que você faria sem planejar).
      var listed = hasStart ? [S].concat(nodes) : nodes.slice();
      var baseListed = ctx.cost(listed);

      // Construção: vizinho mais próximo. Sem início fixo, testa vários inícios.
      var best = null, bestC = Infinity;
      if (hasStart) {
        best = nearestNeighbor(ctx, [S].concat(nodes), S); bestC = ctx.cost(best);
      } else {
        var tries = Math.min(npts, 12);
        for (var tI = 0; tI < tries; tI++) {
          var first = tI === 0 ? extremeNode(coords, nodes) : nodes[Math.floor(rand() * npts)];
          var o = nearestNeighbor(ctx, nodes, first), c = ctx.cost(o);
          if (c < bestC) { bestC = c; best = o; }
        }
      }
      var baseNN = bestC;
      onProgress && onProgress("otimizando", 0);
      localSearch(ctx, best); bestC = ctx.cost(best);

      // Busca local iterada com orçamento de tempo.
      var budget = opts.timeBudgetMs != null ? opts.timeBudgetMs : Math.min(2500, 300 + npts * 6);
      var lock = (ctx.fixed || ctx.closed) ? 1 : 0, iter = 0, tEnd = now() + budget;
      while (npts >= 5 && now() < tEnd) {
        var cand = kick(best.slice(), lock, rand);
        localSearch(ctx, cand);
        var cc = ctx.cost(cand);
        if (cc < bestC - 1e-6) { best = cand; bestC = cc; }
        iter++;
      }

      // Meta parcial: visitar só "limit" itens.
      var limit = opts.limit && opts.limit < npts ? opts.limit : null;
      if (limit) {
        // Remove trechos contíguos (1..déficit itens) com a maior economia POR ITEM removido.
        // Remover só um item de um aglomerado distante quase não economiza (os vizinhos estão
        // perto); remover o aglomerado inteiro elimina a viagem até lá.
        var o2 = best.slice();
        while (o2.length - (hasStart ? 1 : 0) > limit) {
          var deficit = o2.length - (hasStart ? 1 : 0) - limit;
          var bk = -1, bL = 1, bRatio = -Infinity;
          for (var k = lock; k < o2.length; k++) {
            var pv = k > 0 ? o2[k - 1] : -1, inner = 0;
            for (var Lr = 1; Lr <= deficit && k + Lr <= o2.length; Lr++) {
              if (Lr > 1) inner += ctx.d(o2[k + Lr - 2], o2[k + Lr - 1]);
              var last = o2[k + Lr - 1], nx = ctx.nextOf(o2, k + Lr - 1);
              if (ctx.closed && k + Lr === o2.length) nx = o2[0];
              var g = ctx.d(pv, o2[k]) + inner + ctx.d(last, nx) - ctx.d(pv, nx);
              var ratio = g / Lr;
              if (ratio > bRatio) { bRatio = ratio; bk = k; bL = Lr; }
            }
          }
          o2.splice(bk, bL);
          localSearch(ctx, o2);
        }
        best = o2; bestC = ctx.cost(best);
      }

      // Monta resultado (sem o nó de partida).
      var legs = [], order = [];
      for (var z = 0; z < best.length; z++) {
        var node = best[z];
        if (node === S) continue;
        order.push(node);
        legs.push(z > 0 ? ctx.d(best[z - 1], node) : 0);
      }
      var closingLeg = ctx.closed && best.length > 1 ? ctx.d(best[best.length - 1], best[0]) : 0;
      return {
        order: order, legs: legs, closingLeg: closingLeg, cost: bestC, method: M.method,
        baselines: { listed: limit ? null : baseListed, nearestNeighbor: limit ? null : baseNN },
        iterations: iter, ms: Math.round(now() - t0),
      };
    }

    function extremeNode(coords, nodes) {
      var bi = nodes[0], bv = Infinity;
      nodes.forEach(function (i) { var v = coords[i][0] + coords[i][1]; if (v < bv) { bv = v; bi = i; } });
      return bi;
    }

    return {
      solve: solve, legPath: function (g, a, b) { var G = decodeGrid(g); return G ? legPath(G, a[0], a[1], b[0], b[1]) : [a, b]; },
      decodeGrid: decodeGrid, penalizedLine: penalizedLine, WATER_COST: WATER_COST, MAX_DIJKSTRA: MAX_DIJKSTRA,
      _internals: { makeCtx: makeCtx, buildMatrix: buildMatrix, twoOpt: twoOpt, orOpt: orOpt, nearestNeighbor: nearestNeighbor },
    };
  }

  root.GTA6SolverFactory = GTA6SolverFactory;
  if (typeof module !== "undefined" && module.exports) module.exports = GTA6SolverFactory;
})(typeof window !== "undefined" ? window : this);
