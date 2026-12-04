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
      const pad = 20, screen = [];
      const big = z >= 2, R = z >= 4 ? 11 : z >= 2 ? 9 : 5;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      // Marcos do gtadb primeiro (por baixo), depois o resto.
      for (let pass = 0; pass < 2; pass++) {
        for (const it of this._items) {
          const small = it.p.c === "gtadb_landmark";
          if ((pass === 0) !== small) continue;
          const pt = map.latLngToContainerPoint([it.p.y, it.p.x]);
          if (pt.x < -pad || pt.y < -pad || pt.x > size.x + pad || pt.y > size.y + pad) continue;
          const r = small ? (z >= 4 ? 4 : z >= 2 ? 3 : 2) : R;
          screen.push({ x: pt.x, y: pt.y, r: Math.max(r, 6), it });
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          if (it.done) { ctx.fillStyle = "rgba(70,70,85,.75)"; }
          else ctx.fillStyle = small ? (z >= 3 ? "rgba(225,230,240,.9)" : "rgba(225,230,240,.55)") : it.color;
          ctx.fill();
          if (!small || z >= 4) {
            ctx.lineWidth = small ? 1 : 1.6;
            ctx.strokeStyle = it.done ? "#999" : small ? "#4a556b" : "#fff";
            ctx.stroke();
          }
          if (it.bad) {
            ctx.beginPath(); ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.strokeStyle = "#ff6b6b";
            ctx.arc(pt.x, pt.y, r + 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          }
          if (big && !small) {
            ctx.font = (z >= 4 ? 12 : 10) + "px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
            ctx.fillStyle = it.done ? "#ddd" : "#111";
            ctx.fillText(it.done ? "✓" : it.icon, pt.x, pt.y + 0.5);
          }
        }
      }
      if (this.highlight) {
        const pt = map.latLngToContainerPoint([this.highlight.y, this.highlight.x]);
        ctx.beginPath(); ctx.lineWidth = 3; ctx.strokeStyle = "#ffb547";
        ctx.arc(pt.x, pt.y, R + 6, 0, Math.PI * 2); ctx.stroke();
      }
      this._screen = screen;
    },
    /** Ponto mais próximo do clique (em pixels de tela). */
    hit(containerPoint, maxPx) {
      let best = null, bd = Infinity;
      for (const s of this._screen) {
        const d = (s.x - containerPoint.x) ** 2 + (s.y - containerPoint.y) ** 2;
        const lim = (maxPx || s.r + 3) ** 2;
        if (d <= lim && d < bd) { bd = d; best = s.it; }
      }
      return best;
    },
  });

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
        const it = this.layer.hit(e.containerPoint);
        map.getContainer().style.cursor = it ? "pointer" : "";
        if (it) {
          tip.textContent = it.p.n;
          tip.style.display = "block";
          L.DomUtil.setPosition(tip, map.latLngToLayerPoint([it.p.y, it.p.x]).add([-tip.offsetWidth / 2, -24]));
        } else tip.style.display = "none";
      });
      map.on("mouseout", () => (tip.style.display = "none"));
      map.on("click", (e) => {
        const it = this.layer.hit(e.containerPoint);
        App.events.mapClick(e, it ? it.p : null);
      });
      map.on("contextmenu", (e) => App.events.mapContext(e));
      this.map = map;
    },

    /** Redesenha os pontos visíveis com base no modelo/filtros. */
    render(cats) {
      const M = App.Model, S = App.Store, items = [];
      for (const p of M.points) {
        if (!M.pointVisible(p, cats)) continue;
        const c = M.cats[p.c];
        items.push({ p, color: c.color, icon: c.icon || "•", done: S.isDone(p.id), bad: M.isBad(p) });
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
