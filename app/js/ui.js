/* Painel lateral: modos, filtros por categoria, progresso, busca, legenda, popups. */
(function (App) {
  "use strict";
  const U = App.util, $ = U.$, $$ = U.$$, esc = U.esc;

  const MODE_HINT = {
    full: "Mostra todos os pontos cadastrados, inclusive serviços, lojas e marcos.",
    p100: "Só categorias ligadas a requisitos de 100% (segundo guias da comunidade).",
    platinum: "Requisitos dos troféus. Como o troféu “A Long Road” exige 100%, a Platina inclui tudo do Modo 100%.",
    custom: "Você escolhe as categorias. Marcar/desmarcar uma categoria em outro modo cria um filtro personalizado.",
  };

  const UI = {
    openGroups: new Set(["collectibles", "cards", "stunts", "waink"]),

    init() {
      // abas
      $$(".tab").forEach((b) => b.addEventListener("click", () => this.showTab(b.dataset.tab)));
      // modos
      $$("[data-mode]").forEach((b) => b.addEventListener("click", () => { this.setMode(b.dataset.mode); $("#myfilters").hidden = true; }));
      $("#btn-myfilters").addEventListener("click", (e) => { e.stopPropagation(); $("#myfilters").hidden = !$("#myfilters").hidden; });
      document.addEventListener("click", (e) => { if (!e.target.closest(".dd")) $("#myfilters").hidden = true; });
      const S = App.Store;
      const bindOpt = (id, key) => {
        const el = document.getElementById(id);
        el.checked = !!S.state.options[key];
        el.addEventListener("change", () => { S.state.options[key] = el.checked; S.touch("filters"); });
      };
      bindOpt("opt-hide-done", "hideDone");
      bindOpt("opt-hide-empty", "hideEmpty");
      bindOpt("opt-hide-dubious", "hideDubious");
      if (S.state.options.cluster === undefined) S.state.options.cluster = true;
      bindOpt("opt-cluster", "cluster");
      bindOpt("opt-plat-extras", "platExtras");
      $("#btn-all-on").addEventListener("click", () => this.setCustom(Object.keys(App.Model.cats)));
      $("#btn-all-off").addEventListener("click", () => this.setCustom([]));

      $$("#progress-scope button").forEach((b) => b.addEventListener("click", () => {
        $$("#progress-scope button").forEach((x) => x.classList.toggle("active", x === b));
        this.progressScope = b.dataset.scope;
        this.renderProgress();
      }));
      this.progressScope = "p100";
      // colapsar painel
      const collapse = (on) => {
        document.getElementById("app").classList.toggle("collapsed", on);
        $("#btn-expand-sidebar").hidden = !on;
        setTimeout(() => App.MapView.map.invalidateSize(), 250);
      };
      $("#btn-collapse").addEventListener("click", () => collapse(true));
      $("#btn-expand-sidebar").addEventListener("click", () => collapse(false));
      $("#btn-legend").addEventListener("click", () => $("#legend").classList.toggle("min"));
      this.initSearch();
    },

    showTab(name) {
      $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
      $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));
    },

    setMode(mode) {
      const S = App.Store;
      if (mode === "custom" && !S.state.custom) S.state.custom = Array.from(App.Model.modeCategories(S.state.mode));
      S.state.mode = mode;
      S.touch("filters");
    },

    setCustom(list) {
      App.Store.state.custom = list;
      App.Store.state.mode = "custom";
      App.Store.touch("filters");
    },

    toggleCats(ids, on) {
      const cur = App.Model.visibleCategories();
      ids.forEach((id) => (on ? cur.add(id) : cur.delete(id)));
      this.setCustom(Array.from(cur));
    },

    /* ---------- render geral ---------- */
    renderAll() {
      const st = App.Store.state;
      $$("[data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === st.mode));
      const hint = { platinum: "Modo Platina" + (st.options.platExtras ? " · só o que vai além do 100%" : " (inclui o 100%)"), custom: "Filtro personalizado" }[st.mode];
      $("#mode-hint").textContent = hint || "";
      $("#mode-hint").hidden = !hint;
      this.renderTree();
      this.renderOverall();
      this.renderProgress();
      this.renderLegend();
    },

    relevanceBadges(cid) {
      const rel = App.Model.relevance[cid], out = [];
      rel.p100.forEach((r) => {
        const t = r.target == null ? "" : r.of && r.of !== r.target ? `${r.target} de ${r.of}` : `${r.target}`;
        out.push(`<span class="badge b-req" title="${esc(r.name)} — confiança ${r.confidence}">100%: ${esc(t || "sim")}${r.unit === "sets" ? " coleções" : ""}</span>`);
      });
      rel.trophies.forEach((t) => out.push(`<span class="badge trophy" title="${esc(t.desc)} — confiança ${t.confidence}">🏆 ${esc(t.name)}</span>`));
      if (!rel.p100.length && !rel.trophies.length) out.push('<span class="badge opt">opcional</span>');
      return out.join("");
    },

    /** Painel de categorias no estilo dos mapas de fã do GTA: trilho de atalhos por grupo,
        títulos condensados com "olho", linhas com contador e lista expansível dos itens. */
    renderTree() {
      const M = App.Model, S = App.Store, vis = M.visibleCategories();
      const hideEmpty = S.state.options.hideEmpty && S.state.mode !== "custom";
      this.openCats = this.openCats || new Set();
      const eye = (on) => on
        ? '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 5C6.5 5 2.7 9.4 1.5 12c1.2 2.6 5 7 10.5 7s9.3-4.4 10.5-7C21.3 9.4 17.5 5 12 5zm0 11.5a4.5 4.5 0 110-9 4.5 4.5 0 010 9zm0-2.3a2.2 2.2 0 100-4.4 2.2 2.2 0 000 4.4z"/></svg>'
        : '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M2.3 3.7l1.4-1.4 18 18-1.4 1.4-3.4-3.4A11.6 11.6 0 0112 19C6.5 19 2.7 14.6 1.5 12c.7-1.5 2.1-3.4 4.1-4.9zM12 5c5.5 0 9.3 4.4 10.5 7-.6 1.3-1.6 2.8-3 4.1l-3.3-3.3A4.5 4.5 0 0011.2 7.5L8.8 5.1A11 11 0 0112 5z"/></svg>';
      const rail = [], html = [];
      M.groups.forEach((g) => {
        const cats = g.categories.filter((c) => !(hideEmpty && !M.byCat[c.id].length && !vis.has(c.id)));
        if (!cats.length) return;
        let reg = 0, done = 0;
        cats.forEach((c) => { const s = M.catStats(c.id); reg += s.registered; done += s.done; });
        const anyOn = cats.some((c) => vis.has(c.id));
        const rep = cats.find((c) => M.byCat[c.id].length) || cats[0];
        rail.push(`<button class="rail-btn ${anyOn ? "" : "off"}" data-rail="${g.id}" title="${esc(g.name)}">${App.Icons.html(rep.id, g.id, 22)}</button>`);
        html.push(`<section class="group ${this.openGroups.has(g.id) ? "" : "closed"}" id="grp-${g.id}" data-g="${g.id}">
          <header class="group-head">
            <span class="gname">${esc(g.name)}</span>
            <span class="cnt">${done}/${reg}</span>
            <button class="eye ${anyOn ? "" : "off"}" data-eye="${g.id}" title="${anyOn ? "Ocultar grupo" : "Mostrar grupo"}">${eye(anyOn)}</button>
            <span class="chev">⌃</span>
          </header><div class="cats">`);
        cats.forEach((c) => {
          const s = M.catStats(c.id), on = vis.has(c.id), open = this.openCats.has(c.id);
          const cntWarn = c.countStatus === "divergencia-grave" ? '<span class="badge bad" title="Os mapas de referência divergem muito na contagem">contagens divergem</span>' : "";
          const missing = c.expectedMax && s.registered < c.expectedMax ? `<span class="badge warn" title="Pontos com coordenadas ainda não cadastrados">${s.registered}/${c.expectedMax} cadastrados</span>` : "";
          html.push(`<div class="cat-row ${on ? "" : "off"} ${s.registered ? "" : "empty"}" data-row="${c.id}" title="${esc(c.note || "")}">
            <button class="cat-main" data-cat="${c.id}">${App.Icons.html(c.id, g.id, 24)}<span class="label">${esc(c.name)}</span></button>
            <span class="meta">${s.done}/${s.registered || (c.expectedMax ? "0" : "0")}</span>
            <button class="exp ${open ? "open" : ""}" data-expand="${c.id}" title="Detalhes e lista de itens">▾</button>
            ${open ? `<div class="badges">${this.relevanceBadges(c.id)}${cntWarn}</div>` + this.itemsList(c.id) : ""}
          </div>`);
        });
        html.push("</div></section>");
      });
      const tree = $("#category-tree");
      tree.innerHTML = html.join("");
      $("#group-rail").innerHTML = rail.join("");
      $$(".group-head", tree).forEach((h) => h.addEventListener("click", (e) => {
        if (e.target.closest("[data-eye]")) return;
        const g = h.parentElement.dataset.g;
        this.openGroups.has(g) ? this.openGroups.delete(g) : this.openGroups.add(g);
        h.parentElement.classList.toggle("closed");
      }));
      $$("[data-eye]", tree).forEach((b) => b.addEventListener("click", () => {
        const g = M.groups.find((x) => x.id === b.dataset.eye);
        const on = !g.categories.some((c) => vis.has(c.id));
        this.toggleCats(g.categories.map((c) => c.id), on);
      }));
      $$("[data-cat]", tree).forEach((b) => b.addEventListener("click", () => this.toggleCats([b.dataset.cat], !vis.has(b.dataset.cat))));
      $$("[data-expand]", tree).forEach((b) => b.addEventListener("click", () => {
        const id = b.dataset.expand;
        this.openCats.has(id) ? this.openCats.delete(id) : this.openCats.add(id);
        this.renderTree();
      }));
      $$("[data-item]", tree).forEach((li) => li.addEventListener("click", (e) => {
        const p = M.byId[li.dataset.item];
        if (e.target.closest("[data-itemdone]")) return App.events.toggleDone(p);
        if (!vis.has(p.c)) this.toggleCats([p.c], true);
        App.events.openPoint(p, true);
      }));
      $$("[data-rail]", $("#group-rail")).forEach((b) => b.addEventListener("click", () => {
        const id = b.dataset.rail;
        this.openGroups.add(id);
        const el = document.getElementById("grp-" + id);
        el.classList.remove("closed");
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }));
    },

    /** Lista dos itens de uma categoria (numerados como no mapa). */
    itemsList(cid) {
      const M = App.Model, S = App.Store, list = M.byCat[cid], max = 400;
      if (!list.length) return '<ol class="items"><li class="more">Nenhum ponto com coordenadas ainda — use a captura rápida (aba Dados).</li></ol>';
      const rows = list.slice(0, max).map((p, i) => {
        const d = S.isDone(p.id);
        return `<li data-item="${esc(p.id)}" class="${d ? "done" : ""}"><span class="n">${i + 1}</span><span class="t">${esc(p.n)}</span>
          <button class="small chk ${d ? "on" : ""}" data-itemdone="1" title="${d ? "Desmarcar" : "Marcar como concluído"}">${d ? "✓" : ""}</button></li>`;
      });
      const more = list.length > max ? `<li class="more">… e mais ${list.length - max} (use a busca)</li>` : "";
      return `<ol class="items">${rows.join("")}${more}</ol>`;
    },

    renderOverall() {
      const M = App.Model, S = App.Store, vis = M.visibleCategories();
      let reg = 0, done = 0;
      vis.forEach((cid) => { const s = M.catStats(cid); reg += s.registered; done += s.done; });
      const o = M.overall100();
      $("#overall-progress").innerHTML = `
        <div class="lbl"><span>Pontos no filtro atual</span><b>${done} / ${reg}</b></div>
        <div class="bar"><i style="width:${U.pct(done, reg)}%"></i></div>
        <div class="lbl" style="margin-top:6px"><span>Estimativa de 100% (${o.complete}/${o.total} requisitos)</span><b>${(o.frac * 100).toFixed(1).replace(".", ",")}%</b></div>
        <div class="bar"><i style="width:${o.frac * 100}%"></i></div>`;
    },

    renderProgress() {
      const M = App.Model, S = App.Store, list = $("#progress-list");
      const html = [];
      if (this.progressScope === "p100") {
        html.push(`<p class="muted">${M.reqs.length} de ${M.data.completion100.totalRequirementsReported} requisitos relatados pelos guias foram identificados. Menu no jogo: ${esc(M.data.completion100.menuPath)}.</p>`);
        M.reqs.forEach((r) => html.push(this.reqCard(r, "p100")));
      } else {
        const tr = M.data.trophies;
        html.push(`<p class="muted">${tr.total} troféus (${esc(tr.breakdown)}). Apenas ${tr.items.length} foram identificados com descrição nas fontes consultadas; os demais (muitos ocultos) não estão catalogados.</p>`);
        tr.items.forEach((t) => html.push(this.reqCard(t, "trophy")));
      }
      list.innerHTML = html.join("");
      $$("[data-manual]", list).forEach((inp) => inp.addEventListener("change", () => {
        const v = inp.value === "" ? undefined : Math.max(0, parseInt(inp.value, 10) || 0);
        if (v === undefined) delete S.state.reqManual[inp.dataset.manual]; else S.state.reqManual[inp.dataset.manual] = v;
        S.touch("progress");
      }));
      $$("[data-verify]", list).forEach((cb) => cb.addEventListener("change", () => {
        S.state.reqVerified[cb.dataset.verify] = cb.checked; S.touch("progress");
      }));
      $$("[data-mdone]", list).forEach((cb) => cb.addEventListener("change", () => {
        S.state.reqVerified[cb.dataset.mdone + ":done"] = cb.checked; S.touch("progress");
      }));
      $$("[data-route-req]", list).forEach((b) => b.addEventListener("click", () => App.Route.prepareFromRequirement(b.dataset.routeReq)));
    },

    reqCard(r, scope) {
      const M = App.Model, S = App.Store, esc_ = esc;
      let prog = null;
      if (scope === "p100" || (r.categories && r.categories.length && r.target != null)) prog = M.reqProgress(r);
      if (r.requires === "completion100") {
        const o = M.overall100(); prog = { value: Math.round(o.frac * 1000) / 10, target: 100, complete: o.frac >= 1, registered: 0, expected: 0 };
      }
      const verified = !!S.state.reqVerified[r.id];
      const conf = `<span class="badge conf-${r.confidence}">confiança ${r.confidence}</span>`;
      const ver = verified ? '<span class="badge ok">confirmado por você</span>' : "";
      let barHtml = "", valHtml = "", controls = "";
      if (prog && prog.target) {
        barHtml = `<div class="bar ${prog.complete ? "ok" : ""}"><i style="width:${U.pct(prog.value, prog.target)}%"></i></div>`;
        valHtml = `${prog.value} / ${prog.target}${r.of && r.of !== prog.target ? ` (de ${r.of})` : ""}${r.unit === "sets" ? " coleções" : ""}`;
        if (r.categories && r.categories.length && r.requires !== "completion100") {
          controls += `<span class="muted">No mapa: ${prog.registered}/${prog.expected || "?"} pontos cadastrados</span>`;
        }
        if (r.requires !== "completion100") {
          controls += `<label>Contador do jogo <input type="number" min="0" data-manual="${r.id}" value="${S.state.reqManual[r.id] != null ? S.state.reqManual[r.id] : ""}" placeholder="—"></label>`;
        }
      } else {
        controls += `<label class="switch"><input type="checkbox" data-mdone="${r.id}" ${S.state.reqVerified[r.id + ":done"] ? "checked" : ""}> Concluído</label>`;
      }
      controls += `<label class="switch"><input type="checkbox" data-verify="${r.id}" ${verified ? "checked" : ""}> Confirmei no jogo</label>`;
      if (r.categories && r.categories.some((c) => M.byCat[c] && M.byCat[c].length)) {
        controls += `<button class="small" data-route-req="${r.id}">Rota</button>`;
      }
      const title = scope === "trophy" ? `🏆 ${esc_(r.name)} <span class="muted">(${esc_(r.grade)})</span>` : esc_(r.name);
      const desc = scope === "trophy" ? `<div class="note">${esc_(r.desc)}</div>` : "";
      return `<div class="req ${prog && prog.complete ? "done" : ""}">
        <div class="top"><span class="t">${title}</span><span class="v">${valHtml}</span></div>
        ${desc}${barHtml}
        <div>${conf} ${ver}</div>
        ${r.note ? `<div class="note">${esc_(r.note)}</div>` : ""}
        <div class="controls">${controls}</div>
      </div>`;
    },

    renderLegend() {
      const M = App.Model, vis = M.visibleCategories(), rows = [];
      const shown = M.groups.filter((g) => g.categories.some((c) => vis.has(c.id) && M.byCat[c.id].length));
      shown.forEach((g) => {
        const c = g.categories.find((x) => vis.has(x.id) && M.byCat[x.id].length);
        rows.push(`<div class="legend-row">${App.Icons.html(c.id, g.id, 20)}${esc(g.name)}</div>`);
      });
      const any = shown[0] ? shown[0].categories.find((x) => M.byCat[x.id].length) : null;
      if (any) {
        rows.push(`<div class="legend-row">${App.Icons.html("user_marker", "services", 20, "done", true)}Concluído (cinza + ✓)</div>`);
        rows.push(`<div class="legend-row">${App.Icons.html("user_marker", "services", 20, "bad", true)}Duvidoso / duplicata (“?”)</div>`);
      }
      rows.push('<div class="legend-row"><span class="cl-demo">12</span>Grupo de pontos (clique para aproximar)</div>');
      rows.push('<div class="legend-note">Formas: ● colecionável · ■ atividade/serviço · ◆ roubo · ⬣ gangue</div>');
      $("#legend-body").innerHTML = rows.join("");
    },

    /* ---------- busca ---------- */
    initSearch() {
      const input = $("#search"), box = $("#search-results");
      let results = [], sel = -1;
      const render = () => {
        if (!results.length) { box.hidden = !input.value.trim(); box.innerHTML = input.value.trim().length >= 2 ? '<div class="res">Nada encontrado.</div>' : ""; return; }
        box.hidden = false;
        box.innerHTML = results.map((r, i) => {
          if (r.type === "cat") return `<div class="res ${i === sel ? "sel" : ""}" data-i="${i}">${App.Icons.html(r.cat.id, r.cat.group, 24)}<div>${esc(r.cat.name)} <span class="badge">categoria</span><small>${esc(r.cat.groupName)} · ${App.Model.byCat[r.cat.id].length} pontos</small></div></div>`;
          const c = App.Model.cats[r.p.c];
          return `<div class="res ${i === sel ? "sel" : ""}" data-i="${i}">${App.Icons.html(c.id, c.group, 24, App.Store.isDone(r.p.id) ? "done" : "todo")}<div>${esc(r.p.n)}${App.Store.isDone(r.p.id) ? " ✓" : ""}<small>${esc(c.name)}</small></div></div>`;
        }).join("");
        $$(".res[data-i]", box).forEach((el) => el.addEventListener("mousedown", (e) => { e.preventDefault(); choose(+el.dataset.i); }));
      };
      const choose = (i) => {
        const r = results[i];
        if (!r) return;
        box.hidden = true;
        if (r.type === "cat") {
          const vis = App.Model.visibleCategories();
          if (!vis.has(r.cat.id)) this.toggleCats([r.cat.id], true);
          this.openGroups.add(r.cat.group);
          this.showTab("filters");
          this.renderTree();
          const pts = App.Model.byCat[r.cat.id];
          if (pts.length) App.MapView.map.fitBounds(L.latLngBounds(pts.map((p) => [p.y, p.x])).pad(0.1));
        } else App.events.openPoint(r.p, true);
      };
      input.addEventListener("input", U.debounce(() => { results = App.Model.search(input.value); sel = -1; render(); }, 120));
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { sel = Math.min(results.length - 1, sel + 1); render(); e.preventDefault(); }
        else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); render(); e.preventDefault(); }
        else if (e.key === "Enter") choose(sel >= 0 ? sel : 0);
        else if (e.key === "Escape") { box.hidden = true; input.blur(); }
      });
      input.addEventListener("blur", () => setTimeout(() => (box.hidden = true), 150));
      input.addEventListener("focus", () => results.length && render());
      document.addEventListener("keydown", (e) => {
        if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") { e.preventDefault(); input.focus(); }
      });
    },

    /* ---------- popup de ponto ---------- */
    popupHtml(p) {
      const M = App.Model, S = App.Store, c = M.cats[p.c], st = M.STATUS[p.s] || M.STATUS.fonte;
      const done = S.isDone(p.id);
      const src = M.data.sources[p.src] || M.data.sources.user;
      let srcLine = esc(src.name);
      if (p.src === "gtadb") srcLine = `<a href="https://github.com/rolux/gtadb.org/blob/main/map/data/6/landmarks.json" target="_blank" rel="noopener">gtadb.org</a> · id ${esc(p.ref)} (CC BY 4.0)`;
      else if (p.ref) srcLine += " · " + (/^https?:\/\//.test(p.ref) ? `<a href="${esc(p.ref)}" target="_blank" rel="noopener">${esc(p.ref)}</a>` : esc(p.ref));
      const inRoute = App.Route.indexOf(p.id);
      return `<div class="pp">
        <h4>${esc(p.n)}</h4>
        <div class="cat-line">${App.Icons.html(p.c, c.group, 26, done ? "done" : "todo")} <span>${esc(c.name)} · ${esc(c.groupName)}</span></div>
        <div>${this.relevanceBadges(p.c)} <span class="badge ${st.cls}">${esc(st.label)}</span>${inRoute >= 0 ? ` <span class="badge">rota nº ${inRoute + 1}</span>` : ""}</div>
        ${p.d ? `<div class="desc">${esc(p.d)}</div>` : ""}
        ${p.note ? `<div class="meta">⚠ ${esc(p.note)}</div>` : ""}
        <div class="meta">Fonte: ${srcLine}</div>
        <div class="meta">Coordenadas: X ${p.x.toFixed(1)} · Y ${p.y.toFixed(1)} · ${esc(M.areaOf(p.x, p.y))}</div>
        ${done ? `<div class="meta">Concluído em ${new Date(S.state.done[p.id]).toLocaleString("pt-BR")}</div>` : ""}
        <div class="actions">
          <button class="done-btn ${done ? "undo" : ""}" data-act="done">${done ? "Desmarcar" : "✓ Concluído"}</button>
          <button data-act="here">Estou aqui</button>
          ${p.src === "user" ? '<button data-act="edit">Editar</button><button data-act="del">Excluir</button>' : '<button data-act="dup">Copiar como meu</button>'}
        </div>
      </div>`;
    },

    /* ---------- aba Dados ---------- */
    renderData() {
      const M = App.Model, S = App.Store;
      const counts = {};
      M.points.forEach((p) => (counts[p.s] = (counts[p.s] || 0) + 1));
      const user = M.points.filter((p) => p.src === "user").length;
      const catTotals = { consistente: 0, "divergencia-leve": 0, "divergencia-grave": 0, "fonte-unica": 0 };
      Object.values(M.cats).forEach((c) => { if (catTotals[c.countStatus] != null) catTotals[c.countStatus]++; });
      const withPts = Object.values(M.cats).filter((c) => M.byCat[c.id].length && c.id !== "gtadb_landmark").length;
      $("#data-quality").innerHTML = [
        ["Pontos no mapa", M.points.length],
        ["…do gtadb.org (CC BY 4.0)", M.points.length - user],
        ["…criados/importados por você", user],
        ["Confirmados pela fonte", counts.fonte || 0],
        ["Verificados por você no jogo", counts.verificado || 0],
        ["Não confirmados", counts.nao_confirmado || 0],
        ["Duvidosos", counts.duvidoso || 0],
        ["Duplicatas prováveis", counts.duplicado || 0],
        ["Categorias com pontos (exceto marcos)", withPts + " de " + (Object.keys(M.cats).length - 2)],
        ["Contagens iguais nos 3 mapas", catTotals.consistente],
        ["Divergência leve (≤15%)", catTotals["divergencia-leve"]],
        ["Divergência grave", catTotals["divergencia-grave"]],
        ["Só um mapa lista", catTotals["fonte-unica"]],
      ].map(([k, v]) => `<div class="dq-item"><span>${k}</span><b>${v}</b></div>`).join("") +
        '<p class="muted">Relatório completo: <code>docs/RELATORIO-VALIDACAO.md</code> e <code>docs/ANALISE-FONTES.md</code>.</p>';
      $("#sources-list").innerHTML = Object.entries(M.data.sources).filter(([id]) => id !== "user").map(([id, s]) =>
        `<div class="src"><b>${esc(s.name)}</b><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>${s.license ? ` · ${esc(s.license)}` : ""}<p>${esc(s.notes || "")}</p></div>`).join("");
      this.renderSaveStatus();
    },

    renderSaveStatus() {
      const S = App.Store;
      const where = S.server ? "arquivo <code>progresso.json</code> (pasta do programa) + navegador" : "armazenamento do navegador (abra pelo launcher para salvar também em arquivo)";
      const when = S.lastSaved ? S.lastSaved.toLocaleTimeString("pt-BR") : "—";
      $("#save-status").innerHTML = `Salvamento automático em ${where}. Último: ${when}.` + (S.lastError ? ` <span style="color:var(--bad)">${esc(S.lastError)}</span>` : "");
    },
  };

  App.UI = UI;
})(window.App);
