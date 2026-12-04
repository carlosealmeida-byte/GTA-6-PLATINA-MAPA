/* Mapa: Leaflet com sistema de coordenadas do jogo e camada de pontos em canvas.
 *
 * Coordenadas: usamos as coordenadas do GTA VI (metros) diretamente, como no gtadb.org:
 *   pixel_x = (x + 16384) * 2^z / 32      pixel_y = (16384 - y) * 2^z / 32
 * Em Leaflet: latlng = [y, x] num CRS.Simple com transformação (1/32, 512, -1/32, 512).
 */
(function (App) {
  "use strict";
  const U = App.util;

  // Faixas de tiles existentes por zoom (tile set "day" do gtadb: [[x0,y0],[x1,y1]]).
  const TILE_RANGES = {
    0: [[0, 0], [2, 3]], 1: [[1, 1], [5, 6]], 2: [[2, 2], [10, 12]], 3: [[4, 4], [20, 25]],
    4: [[8, 8], [41, 51]], 5: [[17, 17], [83, 103]], 6: [[34, 34], [167, 206]],
  };
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

  const GameCRS = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });

  const GameTiles = L.TileLayer.extend({
    getTileUrl(c) {
      const r = TILE_RANGES[c.z];
      if (!r || c.x < r[0][0] || c.x > r[1][0] || c.y < r[0][1] || c.y > r[1][1]) return BLANK;
      return `tiles/${c.z}/${c.z},${c.y},${c.x}.jpg`;
    },
  });

  /* ---------- camada de pontos em canvas ---------- */
  const PointLayer = L.Layer.extend({
    initialize() { this._items = []; this._screen = []; this.highlight = null; },
    onAdd(map) {
      this._map = map;
      const pane = map.getPane("points") || map.createPane("points");
      pane.style.zIndex = 450;
      pane.style.pointerEvents = "none";
      this._canvas = L.DomUtil.create("canvas", "point-canvas", pane);
      this._ctx = this._canvas.getContext("2d");
      map.on("move zoom resize viewreset", this._redraw, this);
      this._resize();
      this._redraw();
    },
    onRemove(map) {
      map.off("move zoom resize viewreset", this._redraw, this);
      L.DomUtil.remove(this._canvas);
    },
    setItems(items) { this._items = items; this._redraw(); },
    _resize() {
      const s = this._map.getSize(), dpr = window.devicePixelRatio || 1;
      this._canvas.width = s.x * dpr; this._canvas.height = s.y * dpr;
      this._canvas.style.width = s.x + "px"; this._canvas.style.height = s.y + "px";
      this._dpr = dpr;
    },
    _redraw() {
      if (!this._map) return;
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this._draw(); });
    },
    _draw() {
      const map = this._map, size = map.getSize();
      if (this._canvas.width !== Math.round(size.x * this._dpr)) this._resize();
      const tl = map.containerPointToLayerPoint([0, 0]);
      L.DomUtil.setPosition(this._canvas, tl);
      const ctx = this._ctx, dpr = this._dpr, z = map.getZoom();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.x, size.y);
      const pad = 30, screen = [];
      // Tamanho do selo cresce com o zoom, mas continua legível de longe.
      const S = z >= 5 ? 32 : z >= 3.5 ? 28 : z >= 2 ? 24 : 20;
      const clusterOn = App.Store.state.options.cluster !== false && z < CLUSTER_MAX_ZOOM;
      const marks = [], dots = [];
      for (const it of this._items) {
        const pt = map.latLngToContainerPoint([it.p.y, it.p.x]);
        if (pt.x < -pad || pt.y < -pad || pt.x > size.x + pad || pt.y > size.y + pad) continue;
        (it.p.c === "gtadb_landmark" ? dots : marks).push({ x: pt.x, y: pt.y, it });
      }
      ctx.textAlign = "center"; ctx.textBaseline = "middle";

      // 1) Marcos do gtadb: pontinhos; agrupados quando o mapa está afastado.
      const dotGroups = clusterOn && z < 4 ? clusterize(dots, 26) : dots.map((d) => ({ x: d.x, y: d.y, items: [d] }));
      for (const g of dotGroups) {
        if (g.items.length === 1) {
          const d = g.items[0], r = z >= 4 ? 4 : 3;
          ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
          ctx.fillStyle = d.it.done ? "#777" : "#eef1f6"; ctx.fill();
          ctx.lineWidth = 1.2; ctx.strokeStyle = "#1b2030"; ctx.stroke();
          screen.push({ x: d.x, y: d.y, r: 7, it: d.it });
        } else {
          // Grupo de marcos: discreto (sem número) para não competir com os selos das categorias.
          const r = 3.5 + Math.min(4, Math.log2(g.items.length) * 0.8);
          ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(238,241,246,.7)"; ctx.fill();
          ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(27,32,48,.8)"; ctx.stroke();
          screen.push({ x: g.x, y: g.y, r: r + 2, cluster: g.items.map((d) => d.it) });
        }
      }

      // Nomes de regiões (afastado) e bairros (perto), em maiúsculas condensadas, sem sobreposição.
      if (this.labels && App.Store.state.options.labels !== false) {
        const tier = z < 3 ? this.labels.regions : z < 6 ? this.labels.districts : null;
        if (tier) {
          const boxes = [];
          ctx.font = `600 ${z < 3 ? 13 : 12}px Oswald, "Arial Narrow", sans-serif`;
          ctx.lineJoin = "round";
          for (const lb of tier) {
            const pt = map.latLngToContainerPoint([lb.y, lb.x]);
            if (pt.x < -80 || pt.y < -20 || pt.x > size.x + 80 || pt.y > size.y + 20) continue;
            const w = ctx.measureText(lb.t).width, bx = [pt.x - w / 2 - 4, pt.y - 9, pt.x + w / 2 + 4, pt.y + 9];
            if (boxes.some((o) => !(bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]))) continue;
            boxes.push(bx);
            ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(15,17,24,.85)"; ctx.strokeText(lb.t, pt.x, pt.y);
            ctx.fillStyle = "#f4f1ea"; ctx.fillText(lb.t, pt.x, pt.y);
          }
        }
      }

      // 2) Selos das categorias; pontos próximos viram um grupo que se separa ao aproximar.
      const groups = clusterOn ? clusterize(marks, S * 0.95) : marks.map((m) => ({ x: m.x, y: m.y, items: [m] }));
      groups.sort((a, b) => a.y - b.y);
      const sel = this.selected;
      for (const g of groups) {
        if (g.items.length === 1) {
          const m = g.items[0], it = m.it, isSel = sel && sel.id === it.p.id;
          const state = it.done ? "done" : it.bad ? "bad" : "todo";
          const img = App.Icons.image(it.p.c, it.group, state, isSel);
          const s = (isSel ? S * 1.35 : S) * (img && img.isPack ? 1.25 : 1);
          ctx.globalAlpha = it.done ? 0.8 : 1;
          if (img) {
            ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
            ctx.drawImage(img, m.x - s / 2, m.y - s / 2, s, s);
            ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          } else {
            ctx.beginPath(); ctx.arc(m.x, m.y, s / 2.4, 0, Math.PI * 2); ctx.fillStyle = it.fill; ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = "#111"; ctx.stroke();
          }
          ctx.globalAlpha = 1;
          if (z >= 4.5 && it.num) {
            // Número do item dentro da categoria (o mesmo da lista no painel).
            const t = String(it.num), bx = m.x - s / 2 + 1, by = m.y - s / 2 + 1;
            ctx.font = '700 10px Oswald, "Arial Narrow", sans-serif';
            const w = Math.max(14, ctx.measureText(t).width + 7);
            ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.roundRect(bx - w / 2, by - 7, w, 14, 7); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#111"; ctx.fillText(t, bx, by + 0.5);
          }
          screen.push({ x: m.x, y: m.y, r: s / 2, it });
        } else {
          drawCluster(ctx, g, S);
          screen.push({ x: g.x, y: g.y, r: g.r + 2, cluster: g.items.map((m) => m.it) });
        }
      }
      if (this.highlight) {
        const pt = map.latLngToContainerPoint([this.highlight.y, this.highlight.x]);
        ctx.beginPath(); ctx.lineWidth = 3; ctx.strokeStyle = "#ffb547";
        ctx.arc(pt.x, pt.y, S * 0.75, 0, Math.PI * 2); ctx.stroke();
      }
      this._screen = screen;
    },
    /** O que está sob o clique: {it} (um ponto) ou {cluster: [...]}. Prioriza o desenhado por último. */
    hit(containerPoint) {
      for (let i = this._screen.length - 1; i >= 0; i--) {
        const s = this._screen[i];
        if ((s.x - containerPoint.x) ** 2 + (s.y - containerPoint.y) ** 2 <= (s.r + 3) ** 2) return s;
      }
      return null;
    },
  });

  const CLUSTER_MAX_ZOOM = 5.5;
  const LEONIDA = L.latLngBounds([-8800, -10200], [9300, 3600]);

  /** Rótulos: regiões (último trecho do endereço) e bairros (penúltimo), no ponto mediano. */
  function buildLabels() {
    const reg = new Map(), dis = new Map();
    const add = (m, k, p) => { if (!m.has(k)) m.set(k, []); m.get(k).push(p); };
    (window.GTA6_POINTS || []).forEach((p) => {
      const parts = p.n.split(",").map((s) => s.trim()).filter(Boolean);
      if (parts.length >= 2) add(reg, parts[parts.length - 1], p);
      if (parts.length >= 3) add(dis, parts[parts.length - 2], p);
    });
    const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
    const mk = (m, min) => Array.from(m.entries())
      .filter(([k, a]) => a.length >= min && k !== "Leonida" && !/^\d|Route|I-\d|US-|Ave$|St$|Dr$|Ln$|Ct$/.test(k))
      .sort((a, b) => b[1].length - a[1].length)
      .map(([k, a]) => ({ t: k.toUpperCase(), x: med(a.map((p) => p.x)), y: med(a.map((p) => p.y)) }));
    const uniq = (arr) => { const seen = new Set(); return arr.filter((l) => !seen.has(l.t) && seen.add(l.t)); };
    return { regions: mk(reg, 20), districts: uniq(mk(dis, 6).concat(mk(reg, 20))) };
  }

  /** Controles extras: tela cheia e "ver Leonida inteira". */
  const MapTools = L.Control.extend({
    options: { position: "topleft" },
    onAdd(map) {
      const d = L.DomUtil.create("div", "leaflet-bar map-tools");
      d.innerHTML = '<a href="#" role="button" title="Tela cheia" data-t="fs">⛶</a><a href="#" role="button" title="Ver Leonida inteira" data-t="fit">⌂</a>';
      L.DomEvent.disableClickPropagation(d);
      d.addEventListener("click", (e) => {
        e.preventDefault();
        const t = e.target.closest("[data-t]");
        if (!t) return;
        if (t.dataset.t === "fit") return map.fitBounds(LEONIDA);
        if (document.fullscreenElement) document.exitFullscreen();
        else (document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen() : Promise.reject()).catch(() => {});
      });
      return d;
    },
  });

  /** Agrupamento guloso por distância em tela (grade espacial para vizinhos). */
  function clusterize(pts, R) {
    const cell = new Map(), key = (x, y) => Math.floor(x / R) + "," + Math.floor(y / R);
    pts.forEach((p, i) => { const k = key(p.x, p.y); (cell.get(k) || cell.set(k, []).get(k)).push(i); });
    const used = new Uint8Array(pts.length), out = [];
    // Pendentes primeiro: o centro do grupo fica sobre o que ainda falta coletar.
    const order = pts.map((_, i) => i).sort((a, b) => (pts[a].it.done ? 1 : 0) - (pts[b].it.done ? 1 : 0));
    for (const i of order) {
      if (used[i]) continue;
      const p = pts[i], items = [p]; used[i] = 1;
      const cx = Math.floor(p.x / R), cy = Math.floor(p.y / R);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const arr = cell.get(cx + dx + "," + (cy + dy));
        if (!arr) continue;
        for (const j of arr) {
          if (used[j]) continue;
          const q = pts[j];
          if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 <= R * R) { used[j] = 1; items.push(q); }
        }
      }
      let sx = 0, sy = 0; items.forEach((q) => { sx += q.x; sy += q.y; });
      out.push({ x: sx / items.length, y: sy / items.length, items });
    }
    return out;
  }

  /** Grupo: selo redondo com a cor do grupo dominante, anel por grupos e contagem. */
  function drawCluster(ctx, g, S) {
    const n = g.items.length, byGroup = new Map();
    let done = 0;
    g.items.forEach((m) => { byGroup.set(m.it.group, (byGroup.get(m.it.group) || 0) + 1); if (m.it.done) done++; });
    const r = Math.min(S * 0.95, S * 0.55 + Math.log2(n) * 2.6);
    g.r = r;
    const sorted = Array.from(byGroup.entries()).sort((a, b) => b[1] - a[1]);
    const fill = App.Icons.GROUP_FILL[sorted[0][0]] || "#eee";
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
    ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
    ctx.fillStyle = done === n ? "#8b8f99" : fill; ctx.fill();
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // Anel com a proporção de cada família de ícones.
    if (sorted.length > 1) {
      let a0 = -Math.PI / 2;
      sorted.forEach(([gid, c]) => {
        const a1 = a0 + (c / n) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(g.x, g.y, r - 3, a0, a1);
        ctx.lineWidth = 5; ctx.strokeStyle = App.Icons.GROUP_FILL[gid] || "#ccc"; ctx.stroke();
        a0 = a1;
      });
    }
    ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = "#111"; ctx.stroke();
    ctx.font = `900 ${r > 16 ? 13 : 11}px "Arial Black",Arial,sans-serif`;
    ctx.fillStyle = "#111";
    ctx.fillText(n > 999 ? "999+" : String(n), g.x, g.y + 1);
    if (done && done < n) {
      // Mini indicador do quanto já foi concluído no grupo.
      ctx.beginPath(); ctx.arc(g.x, g.y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + (done / n) * Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = "#2ecc71"; ctx.stroke();
    }
  }

  const MapView = {
    map: null,
    layer: null,
    toLatLng(x, y) { return L.latLng(y, x); },
    fromLatLng(ll) { return { x: ll.lng, y: ll.lat }; },

    init() {
      const map = L.map("map", {
        crs: GameCRS, minZoom: 0, maxZoom: 8, zoomSnap: 0.5, zoomDelta: 0.5, wheelPxPerZoomLevel: 90,
        attributionControl: true, zoomControl: true, preferCanvas: true,
        maxBounds: L.latLngBounds([-14000, -15000], [15000, 8000]), maxBoundsViscosity: 0.6,
      });
      map.attributionControl.setPrefix(false);
      new GameTiles("", {
        minZoom: 0, maxZoom: 8, minNativeZoom: 0, maxNativeZoom: 6, tileSize: 256, noWrap: true,
        attribution: 'Tiles: <a href="https://map.gtadb.org" target="_blank">gtadb.org</a> (CC BY 4.0) · Leaflet',
        keepBuffer: 4,
      }).addTo(map);
      this.layer = new PointLayer().addTo(map);
      this.layer.labels = buildLabels();
      new MapTools().addTo(map);
      const v = App.Store.state.view;
      if (v) map.setView([v.y, v.x], v.z); else map.setView([1000, -3800], 1);

      map.on("moveend", U.debounce(() => {
        const c = map.getCenter();
        App.Store.state.view = { x: Math.round(c.lng), y: Math.round(c.lat), z: map.getZoom() };
        App.Store.touch("view");
      }, 600));

      const coords = document.getElementById("coords");
      const tip = L.DomUtil.create("div", "leaflet-tooltip leaflet-tooltip-top", map.getPanes().popupPane);
      tip.style.display = "none";
      map.on("mousemove", (e) => {
        coords.textContent = `X ${e.latlng.lng.toFixed(0)}  ·  Y ${e.latlng.lat.toFixed(0)}  ·  ${App.Model.areaOf(e.latlng.lng, e.latlng.lat)}`;
        const h = this.layer.hit(e.containerPoint), it = h && h.it;
        map.getContainer().style.cursor = h ? "pointer" : "";
        if (h && h.cluster) {
          tip.textContent = `${h.cluster.length} locais — clique para aproximar`;
          tip.style.display = "block";
          L.DomUtil.setPosition(tip, map.containerPointToLayerPoint([h.x, h.y]).add([-tip.offsetWidth / 2, -h.r - 26]));
        } else if (it) {
          tip.textContent = it.p.n;
          tip.style.display = "block";
          L.DomUtil.setPosition(tip, map.latLngToLayerPoint([it.p.y, it.p.x]).add([-tip.offsetWidth / 2, -24]));
        } else tip.style.display = "none";
      });
      map.on("mouseout", () => (tip.style.display = "none"));
      map.on("click", (e) => {
        const h = this.layer.hit(e.containerPoint);
        if (h && h.cluster && !App.Route.consumePick(e.latlng)) {
          const b = L.latLngBounds(h.cluster.map((it) => [it.p.y, it.p.x]));
          if (b.getNorthEast().distanceTo(b.getSouthWest()) < 30) map.setView(b.getCenter(), Math.min(map.getMaxZoom(), map.getZoom() + 2));
          else map.fitBounds(b.pad(0.35), { maxZoom: Math.max(map.getZoom() + 1, CLUSTER_MAX_ZOOM) });
          return;
        }
        App.events.mapClick(e, h && h.it ? h.it.p : null);
      });
      map.on("popupclose", () => { this.layer.selected = null; this.layer._redraw(); });
      App.Icons.setOnLoad(U.debounce(() => this.layer._redraw(), 30));
      map.on("contextmenu", (e) => App.events.mapContext(e));
      this.map = map;
    },

    /** Redesenha os pontos visíveis com base no modelo/filtros. */
    render(cats) {
      const M = App.Model, S = App.Store, items = [];
      if (!this._num || this._numFor !== M.points) {
        this._num = new Map(); this._numFor = M.points;
        Object.values(M.byCat).forEach((list) => list.forEach((p, i) => this._num.set(p.id, i + 1)));
      }
      for (const p of M.points) {
        if (!M.pointVisible(p, cats)) continue;
        const c = M.cats[p.c];
        items.push({ p, num: p.c === "gtadb_landmark" ? 0 : this._num.get(p.id), group: c.group, fill: App.Icons.GROUP_FILL[c.group] || c.color, done: S.isDone(p.id), bad: M.isBad(p) });
      }
      this.layer.setItems(items);
      return items.length;
    },

    focus(p, zoom) {
      this.map.flyTo([p.y, p.x], Math.max(this.map.getZoom(), zoom || 5), { duration: 0.6 });
      this.layer.highlight = p;
      setTimeout(() => { if (this.layer.highlight === p) { this.layer.highlight = null; this.layer._redraw(); } }, 4000);
    },
  };

  App.MapView = MapView;
  App.GameCRS = GameCRS;
})(window.App);
