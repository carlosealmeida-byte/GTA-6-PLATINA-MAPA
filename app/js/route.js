/* Planejador de rotas: escolha do que coletar, execução do otimizador (Web Worker),
   desenho no mapa, lista ordenada por região e recálculo automático. */
(function (App) {
  "use strict";
  const U = App.util, $ = U.$, $$ = U.$$, esc = U.esc;
  const SPEED = { land: 20, air: 45 };   // m/s médios estimados (carro no trânsito / helicóptero)
  const STOP_SEC = 40;                    // tempo estimado em cada parada
  const MAX_POINTS = 1500;

  let worker = null, jobId = 0, layerGroup = null, pickHandler = null;

  function getWorker() {
    if (worker !== null) return worker;
    try {
      const src = `var api=(${window.GTA6SolverFactory.toString()})();
        onmessage=function(e){var m=e.data;try{
          var res=api.solve(m.opts,function(stage,f){postMessage({id:m.id,progress:stage,f:f});});
          var paths=null;
          if(m.opts.mode==="land"&&m.opts.grid){
            var seq=(m.opts.start?[m.opts.start]:[]).concat(res.order.map(function(i){return m.opts.coords[i];}));
            if(m.opts.closed&&seq.length>1)seq.push(seq[0]);
            var G=api.decodeGrid(m.opts.grid);paths=[];
            for(var i=0;i+1<seq.length;i++)paths.push(api.legPath(G,seq[i],seq[i+1]));
          }
          postMessage({id:m.id,result:res,paths:paths});
        }catch(err){postMessage({id:m.id,error:String(err&&err.stack||err)});}};`;
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    } catch (e) {
      console.warn("Web Worker indisponível; calculando na thread principal.", e);
      worker = false;
    }
    return worker;
  }

  function runSolver(opts, onProgress) {
    return new Promise((resolve, reject) => {
      const w = getWorker();
      if (!w) {
        setTimeout(() => {
          try {
            const api = window.GTA6SolverFactory();
            const res = api.solve(opts);
            let paths = null;
            if (opts.mode === "land" && opts.grid) {
              const seq = (opts.start ? [opts.start] : []).concat(res.order.map((i) => opts.coords[i]));
              if (opts.closed && seq.length > 1) seq.push(seq[0]);
              paths = [];
              for (let i = 0; i + 1 < seq.length; i++) paths.push(api.legPath(opts.grid, seq[i], seq[i + 1]));
            }
            resolve({ result: res, paths });
          } catch (e) { reject(e); }
        }, 30);
        return;
      }
      const id = ++jobId;
      w.onmessage = (e) => {
        const m = e.data;
        if (m.id !== jobId) return; // resposta de um cálculo antigo
        if (m.progress) onProgress && onProgress(m.progress, m.f);
        else if (m.error) reject(new Error(m.error));
        else resolve({ result: m.result, paths: m.paths });
      };
      w.postMessage({ id, opts });
    });
  }

  const Route = {
    init() {
      layerGroup = L.layerGroup().addTo(App.MapView.map);
      $("#btn-route").addEventListener("click", () => this.compute());
      $("#btn-route-clear").addEventListener("click", () => this.clear());
      $("#route-target").addEventListener("change", () => this.onTargetChange());
      $("#route-start").addEventListener("change", () => {
        if ($("#route-start").value === "pick") this.pickStart(); else this.renderStartInfo();
      });
      $("#btn-pick-cancel").addEventListener("click", () => this.cancelPick());
      this.fillTargets();
      const r = App.Store.state.route;
      if (r && r.cfg) this.restoreCfg(r.cfg);
      this.renderStartInfo();
      if (r && r.ids && r.ids.length) { this.draw(); this.renderList(); }
    },

    /* ---------- alvo ---------- */
    targets: [],
    fillTargets() {
      const M = App.Model, T = [];
      T.push({ key: "visible", label: "Categorias visíveis no filtro atual", cats: () => Array.from(M.visibleCategories()).filter((c) => c !== "gtadb_landmark") });
      const hasPts = (cats) => cats.some((c) => M.byCat[c] && M.byCat[c].length);
      M.reqs.forEach((r) => {
        if (!r.mapRelevant || !hasPts(r.categories)) return;
        T.push({ key: "req:" + r.id, label: `100%: ${r.name}`, cats: () => r.categories, req: r });
      });
      M.trophies.forEach((t) => {
        if (!t.categories || !t.categories.length || !hasPts(t.categories)) return;
        T.push({ key: "tro:" + t.id, label: `Troféu: ${t.name}`, cats: () => t.categories, req: t });
      });
      M.groups.forEach((g) => {
        const cats = g.categories.map((c) => c.id);
        if (g.id === "places" || !hasPts(cats)) return;
        T.push({ key: "grp:" + g.id, label: `Grupo: ${g.name}`, cats: () => cats });
      });
      T.push({ key: "pick", label: "Escolher categorias…", cats: () => $$("#route-cats input:checked").map((i) => i.value) });
      this.targets = T;
      const sel = $("#route-target"), cur = sel.value;
      sel.innerHTML = T.map((t) => `<option value="${esc(t.key)}">${esc(t.label)}</option>`).join("");
      if (cur && T.some((t) => t.key === cur)) sel.value = cur;
      // lista de categorias com pontos para "Escolher categorias…"
      const box = $("#route-cats"), prev = new Set($$("#route-cats input:checked").map((i) => i.value));
      box.innerHTML = Object.values(M.cats).filter((c) => M.byCat[c.id].length).map((c) =>
        `<label><input type="checkbox" value="${c.id}" ${prev.has(c.id) ? "checked" : ""}> ${App.Icons.html(c.id, c.group, 18)} ${esc(c.name)} <span class="muted">(${M.byCat[c.id].length})</span></label>`).join("");
      this.onTargetChange();
    },
    onTargetChange() {
      const t = this.currentTarget();
      $("#route-cats").hidden = !t || t.key !== "pick";
      const lim = $("#route-limit");
      lim.placeholder = "todos";
      if (t && t.req) {
        const r = t.req, p = App.Model.reqProgress(r);
        if (typeof p.target === "number" && r.unit !== "sets" && r.target !== "one-per-category") {
          const remaining = Math.max(0, p.target - p.value);
          lim.placeholder = `todos (faltam ${remaining} p/ meta)`;
        }
      }
    },
    currentTarget() { return this.targets.find((t) => t.key === $("#route-target").value); },
    prepareFromRequirement(reqId) {
      const key = this.targets.find((t) => t.key === "req:" + reqId) ? "req:" + reqId : "tro:" + reqId;
      if (!this.targets.find((t) => t.key === key)) return U.toast("Nenhum ponto cadastrado para esse requisito ainda.");
      $("#route-target").value = key;
      this.onTargetChange();
      App.UI.showTab("route");
    },

    /* ---------- partida ---------- */
    pickStart() {
      $("#pick-banner").hidden = false;
      pickHandler = (ll) => {
        App.Store.state.lastPos = { x: ll.lng, y: ll.lat, label: "Escolhido no mapa" };
        App.Store.touch("pos");
        this.cancelPick();
        $("#route-start").value = "last";
        this.renderStartInfo();
        this.drawStart();
      };
    },
    cancelPick() {
      pickHandler = null; $("#pick-banner").hidden = true;
      if ($("#route-start").value === "pick") $("#route-start").value = "last";
      this.renderStartInfo();
    },
    consumePick(ll) { if (!pickHandler) return false; pickHandler(ll); return true; },
    renderStartInfo() {
      const lp = App.Store.state.lastPos, mode = $("#route-start").value;
      let txt = "";
      if (mode === "last") txt = lp ? `Partida: ${esc(lp.label || "posição registrada")} — X ${lp.x.toFixed(0)}, Y ${lp.y.toFixed(0)} (${esc(App.Model.areaOf(lp.x, lp.y))}).`
        : "Nenhuma posição registrada ainda: use “Estou aqui” num ponto, clique com o botão direito no mapa, ou escolha no mapa. Sem posição, o início fica livre.";
      if (mode === "free") txt = "O otimizador escolhe o melhor ponto inicial.";
      $("#route-startinfo").innerHTML = txt;
    },

    /* ---------- cálculo ---------- */
    collect(cfg) {
      const M = App.Model, S = App.Store;
      const cats = new Set(cfg.cats);
      return M.points.filter((p) => cats.has(p.c) && (!cfg.onlyPending || !S.isDone(p.id)) && (!cfg.skipBad || !M.isBad(p)));
    },
    readCfg() {
      const t = this.currentTarget();
      return {
        target: t ? t.key : "visible", label: t ? t.label : "",
        cats: t ? t.cats() : [],
        start: $("#route-start").value, closed: $("#route-end").value === "closed",
        travel: $("#route-travel").value, limit: parseInt($("#route-limit").value, 10) || null,
        onlyPending: $("#route-only-pending").checked, auto: $("#route-auto").checked, skipBad: $("#route-skip-dubious").checked,
      };
    },
    restoreCfg(c) {
      if (this.targets.some((t) => t.key === c.target)) $("#route-target").value = c.target;
      $("#route-start").value = c.start === "pick" ? "last" : c.start || "last";
      $("#route-end").value = c.closed ? "closed" : "open";
      $("#route-travel").value = c.travel || "land";
      $("#route-limit").value = c.limit || "";
      $("#route-only-pending").checked = c.onlyPending !== false;
      $("#route-auto").checked = c.auto !== false;
      $("#route-skip-dubious").checked = c.skipBad !== false;
      this.onTargetChange();
    },

    async compute(cfgOverride) {
      const cfg = cfgOverride || this.readCfg();
      const pts = this.collect(cfg);
      const status = $("#route-status");
      if (!pts.length) {
        status.textContent = cfg.onlyPending ? "Nada pendente com coordenadas nessas categorias." : "Nenhum ponto com coordenadas nessas categorias.";
        return;
      }
      if (pts.length > MAX_POINTS) { status.textContent = `São ${pts.length} pontos; o limite é ${MAX_POINTS}. Restrinja as categorias.`; return; }
      const lp = App.Store.state.lastPos;
      const start = cfg.start === "last" && lp ? [lp.x, lp.y] : null;
      const opts = {
        coords: pts.map((p) => [p.x, p.y]), start, closed: cfg.closed, mode: cfg.travel,
        limit: cfg.limit && cfg.limit < pts.length ? cfg.limit : null,
        grid: cfg.travel === "land" ? window.GTA6_NAVGRID : null,
      };
      $("#btn-route").disabled = true;
      status.textContent = `Calculando rota para ${pts.length} itens…`;
      try {
        const { result, paths } = await runSolver(opts, (stage, f) => {
          status.textContent = stage === "distancias" ? `Calculando distâncias por terra… ${Math.round(f * 100)}%` : "Otimizando a ordem…";
        });
        App.Store.state.route = {
          cfg, ids: result.order.map((i) => pts[i].id), legs: result.legs, closingLeg: result.closingLeg,
          cost: result.cost, method: result.method, baselines: result.baselines, ms: result.ms,
          start: start ? { x: start[0], y: start[1] } : null, paths, total: pts.length, at: Date.now(),
        };
        App.Store.touch("route");
        status.textContent = "";
        this.draw(); this.renderList();
        if (!cfgOverride) this.fit();
      } catch (e) {
        console.error(e);
        status.textContent = "Erro ao calcular: " + e.message;
      } finally { $("#btn-route").disabled = false; }
    },

    clear() {
      App.Store.state.route = null; App.Store.touch("route");
      layerGroup.clearLayers(); $("#route-list").innerHTML = ""; $("#route-summary").innerHTML = ""; $("#route-status").textContent = "";
      this.drawStart();
    },

    indexOf(id) { const r = App.Store.state.route; return r && r.ids ? r.ids.indexOf(id) : -1; },
    nextIndex() { const r = App.Store.state.route; if (!r) return -1; return r.ids.findIndex((id) => !App.Store.isDone(id)); },

    /* ---------- desenho ---------- */
    drawStart() {
      if (this._startMarker) { this._startMarker.remove(); this._startMarker = null; }
      const lp = App.Store.state.lastPos;
      if (!lp) return;
      this._startMarker = L.marker([lp.y, lp.x], { icon: L.divIcon({ className: "", html: '<div class="start-pin" title="Minha posição"></div>', iconSize: [18, 18] }), zIndexOffset: 1000, interactive: false }).addTo(App.MapView.map);
    },
    draw() {
      layerGroup.clearLayers();
      this.drawStart();
      const r = App.Store.state.route, M = App.Model;
      if (!r || !r.ids || !r.ids.length) return;
      const pts = r.ids.map((id) => M.byId[id]).filter(Boolean);
      const seq = (r.start ? [[r.start.y, r.start.x]] : []).concat(pts.map((p) => [p.y, p.x]));
      if (r.cfg.closed && seq.length > 1) seq.push(seq[0]);
      const next = this.nextIndex();
      const offset = r.start ? 1 : 0;
      for (let i = 0; i + 1 < seq.length; i++) {
        const line = r.paths && r.paths[i] ? r.paths[i].map((c) => [c[1], c[0]]) : [seq[i], seq[i + 1]];
        const tgt = i + 1 - offset;                     // índice do item no fim deste trecho
        const legDone = next < 0 ? true : tgt < next;   // trechos já percorridos
        L.polyline(line, { color: legDone ? "#888" : "#ff5fa2", weight: legDone ? 3 : 4, opacity: legDone ? 0.5 : 0.9, dashArray: r.cfg.travel === "air" ? "8 6" : null, interactive: false }).addTo(layerGroup);
      }
      if (pts.length <= 800) {
        pts.forEach((p, i) => {
          const done = App.Store.isDone(p.id);
          const m = L.marker([p.y, p.x], {
            icon: L.divIcon({ className: "", html: `<div class="route-num ${done ? "done" : ""} ${i === next ? "next" : ""}">${i + 1}</div>`, iconSize: [24, 24] }),
            zIndexOffset: i === next ? 900 : 500,
          }).addTo(layerGroup);
          m.on("click", () => App.events.openPoint(p, false));
        });
      }
    },
    fit() {
      const r = App.Store.state.route;
      if (!r || !r.ids.length) return;
      const ll = r.ids.map((id) => App.Model.byId[id]).filter(Boolean).map((p) => [p.y, p.x]);
      if (r.start) ll.push([r.start.y, r.start.x]);
      App.MapView.map.fitBounds(L.latLngBounds(ll).pad(0.08));
    },

    renderList() {
      const r = App.Store.state.route, M = App.Model, S = App.Store;
      const list = $("#route-list"), sum = $("#route-summary");
      if (!r || !r.ids) { list.innerHTML = ""; sum.innerHTML = ""; return; }
      const pts = r.ids.map((id) => M.byId[id]).filter(Boolean);
      const done = pts.filter((p) => S.isDone(p.id)).length;
      const next = this.nextIndex();
      // Distância restante = soma dos trechos ainda não percorridos.
      let remaining = 0;
      r.legs.forEach((d, i) => { if (i >= Math.max(0, next) && next >= 0) remaining += d; });
      if (next >= 0 && r.cfg.closed) remaining += r.closingLeg || 0;
      const speed = SPEED[r.cfg.travel] || 20;
      const timeTotal = r.cost / speed + pts.length * STOP_SEC;
      const methodTxt = {
        "land-dijkstra": "por terra na grade de Leonida (água ×4, pontes contam como terra)",
        "land-penalized-line": "linha reta com penalidade de água (muitos pontos para o cálculo completo por terra)",
        "air-euclidean": "linha reta (voo)",
      }[r.method] || r.method;
      const b = r.baselines || {};
      const save = (base) => base ? `${U.fmtDist(base)} (economia de ${Math.round((1 - r.cost / base) * 100)}%)` : "—";
      sum.className = "route-summary";
      sum.innerHTML = `
        <div class="kv"><span>${esc(r.cfg.label || "")}</span></div>
        <div class="big">${U.fmtDist(r.cost)}</div>
        <div class="kv"><span>Itens na rota</span><b>${pts.length}${r.total > pts.length ? ` de ${r.total} (meta parcial)` : ""}</b></div>
        <div class="kv"><span>Coletados / restantes</span><b>${done} / ${pts.length - done}</b></div>
        <div class="kv"><span>Distância restante</span><b>${U.fmtDist(next < 0 ? 0 : remaining)}</b></div>
        <div class="kv"><span>Tempo estimado</span><b>${U.fmtTime(timeTotal)}</b></div>
        <div class="kv"><span>Na ordem cadastrada seria</span><b>${save(b.listed)}</b></div>
        <div class="kv"><span>Só “vizinho mais próximo”</span><b>${save(b.nearestNeighbor)}</b></div>
        <p class="muted">Distâncias aproximadas, ${esc(methodTxt)}. O tempo supõe ~${Math.round(speed * 3.6)} km/h e ${STOP_SEC}s por parada; trânsito, balsas, trens e teleportes não são considerados. Calculada em ${r.ms} ms.</p>
        <div class="row"><button class="small" id="btn-route-next">Ir para o próximo</button><button class="small" id="btn-route-fit">Ver rota inteira</button><button class="small" id="btn-route-recalc">Recalcular</button></div>`;
      $("#btn-route-next").onclick = () => { const i = this.nextIndex(); if (i >= 0) App.events.openPoint(pts[i], true); else U.toast("Rota concluída! 🎉"); };
      $("#btn-route-fit").onclick = () => this.fit();
      $("#btn-route-recalc").onclick = () => this.compute(Object.assign({}, r.cfg, { start: S.state.lastPos ? "last" : "free" }));
      const html = [];
      let lastArea = null;
      pts.forEach((p, i) => {
        const area = M.areaOf(p.x, p.y);
        if (area !== lastArea) { html.push(`<li class="region">${esc(area)}</li>`); lastArea = area; }
        const c = M.cats[p.c], isDone = S.isDone(p.id);
        html.push(`<li data-id="${esc(p.id)}" class="${isDone ? "done" : ""} ${i === next ? "next" : ""}">
          <span class="num">${i + 1}</span>
          <span class="rn">${App.Icons.html(p.c, c.group, 18)} ${esc(p.n)}<small>${esc(c.name)} · +${U.fmtDist(r.legs[i])}</small></span>
          <button class="small" data-toggle="${esc(p.id)}" title="${isDone ? "Desmarcar" : "Marcar como coletado"}">${isDone ? "↺" : "✓"}</button>
        </li>`);
      });
      list.innerHTML = html.join("");
      $$("li[data-id]", list).forEach((li) => li.addEventListener("click", (e) => {
        if (e.target.closest("[data-toggle]")) return;
        App.events.openPoint(M.byId[li.dataset.id], true);
      }));
      $$("[data-toggle]", list).forEach((bt) => bt.addEventListener("click", () => App.events.toggleDone(M.byId[bt.dataset.toggle])));
      const nextLi = $("li.next", list);
      if (nextLi && list.offsetParent) nextLi.scrollIntoView({ block: "nearest" });
    },

    /** Chamado quando um ponto é marcado/desmarcado. */
    onDoneChanged(p, nowDone) {
      const r = App.Store.state.route;
      if (!r || !r.ids || this.indexOf(p.id) < 0) return;
      if (nowDone && r.cfg.auto) {
        App.Store.state.lastPos = { x: p.x, y: p.y, label: p.n };
        clearTimeout(this._recalcT);
        // Agrupa marcações rápidas num único recálculo.
        this._recalcT = setTimeout(() => this.compute(Object.assign({}, r.cfg, { start: "last", limit: this.remainingLimit(r) })), 900);
      }
      this.draw(); this.renderList();
    },
    remainingLimit(r) {
      if (!r.cfg.limit) return null;
      const doneInRoute = r.ids.filter((id) => App.Store.isDone(id)).length;
      return Math.max(1, r.cfg.limit - doneInRoute);
    },
  };

  App.Route = Route;
})(window.App);
