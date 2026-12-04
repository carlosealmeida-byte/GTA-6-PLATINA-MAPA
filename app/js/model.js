/* Modelo de domínio: categorias, pontos, modos de filtro, requisitos e progresso. */
(function (App) {
  "use strict";
  const U = App.util;
  const D = window.GTA6_DATA;

  const STATUS = {
    fonte: { label: "Confirmado pela fonte", cls: "ok" },
    verificado: { label: "Verificado por você", cls: "ok" },
    nao_confirmado: { label: "Não confirmado", cls: "warn" },
    duvidoso: { label: "Duvidoso — pode não existir", cls: "bad" },
    duplicado: { label: "Duplicata provável", cls: "bad" },
  };

  const Model = {
    data: D,
    STATUS,
    groups: D.groups,
    cats: {},          // id -> categoria (com .group, .color)
    points: [],        // todos os pontos (embutidos + usuário)
    byId: {},
    byCat: {},
    reqs: D.completion100.requirements,
    trophies: D.trophies.items,
    relevance: {},     // catId -> {p100: [req], trophies: [trophy]}

    init() {
      D.groups.forEach((g) => g.categories.forEach((c) => {
        c.groupName = g.name;
        c.color = g.color;
        this.cats[c.id] = c;
        this.relevance[c.id] = { p100: [], trophies: [] };
      }));
      this.reqs.forEach((r) => (r.categories || []).forEach((cid) => this.relevance[cid] && this.relevance[cid].p100.push(r)));
      this.trophies.forEach((t) => (t.categories || []).forEach((cid) => this.relevance[cid] && this.relevance[cid].trophies.push(t)));
      this._buildAreaIndex();
      this.rebuildPoints();
    },

    rebuildPoints() {
      const builtin = window.GTA6_POINTS || [];
      const user = (App.Store.state.userPoints || []).map((p) => Object.assign({ src: "user" }, p));
      this.points = builtin.concat(user).filter((p) => this.cats[p.c]);
      this.byId = {};
      this.byCat = {};
      Object.keys(this.cats).forEach((id) => (this.byCat[id] = []));
      this.points.forEach((p) => {
        p._key = U.norm(p.n);
        this.byId[p.id] = p;
        this.byCat[p.c].push(p);
      });
    },

    isBad(p) { return p.s === "duvidoso" || p.s === "duplicado"; },

    /* ---------- modos ---------- */
    p100Categories() {
      const s = new Set();
      this.reqs.forEach((r) => r.mapRelevant && r.categories.forEach((c) => s.add(c)));
      return s;
    },
    trophyCategories() {
      const s = new Set();
      this.trophies.forEach((t) => (t.categories || []).forEach((c) => s.add(c)));
      return s;
    },
    /** Platina = troféus específicos + tudo do 100% (o troféu "A Long Road" exige 100%). */
    platinumCategories(extrasOnly) {
      const s = this.trophyCategories();
      if (!extrasOnly && this.trophies.some((t) => t.requires === "completion100")) this.p100Categories().forEach((c) => s.add(c));
      return s;
    },
    modeCategories(mode) {
      const st = App.Store.state;
      if (mode === "full") return new Set(Object.keys(this.cats));
      if (mode === "p100") return this.p100Categories();
      if (mode === "platinum") return this.platinumCategories(st.options.platExtras);
      return new Set(st.custom || Array.from(this.p100Categories()));
    },
    visibleCategories() { return this.modeCategories(App.Store.state.mode); },

    /** Ponto passa pelos filtros atuais? */
    pointVisible(p, cats) {
      const o = App.Store.state.options;
      if (!cats.has(p.c)) return false;
      if (o.hideDone && App.Store.isDone(p.id)) return false;
      if (o.hideDubious && this.isBad(p)) return false;
      return true;
    },

    catStats(cid) {
      const list = this.byCat[cid] || [];
      let done = 0;
      list.forEach((p) => App.Store.isDone(p.id) && done++);
      return { registered: list.length, done, expected: this.cats[cid].expectedMax };
    },

    /* ---------- requisitos ---------- */
    reqProgress(r) {
      const st = App.Store.state;
      const manual = st.reqManual[r.id];
      let fromMap = 0, registered = 0, expected = 0, setsTotal = 0;
      if (r.unit === "sets") {
        (r.categories || []).forEach((cid) => {
          const cs = this.catStats(cid);
          setsTotal++;
          registered += cs.registered;
          expected += cs.expected || 0;
          // Só conta a coleção como completa se todos os pontos esperados estiverem cadastrados e concluídos.
          if (cs.expected && cs.registered >= cs.expected && cs.done >= cs.expected) fromMap++;
        });
      } else if (r.target === "one-per-category") {
        (r.categories || []).forEach((cid) => {
          const cs = this.catStats(cid);
          registered += cs.registered;
          expected += 1;
          if (cs.done > 0) fromMap++;
        });
      } else {
        (r.categories || []).forEach((cid) => {
          const cs = this.catStats(cid);
          fromMap += cs.done;
          registered += cs.registered;
          expected += cs.expected || 0;
        });
      }
      let target = r.target;
      if (target === "all") target = expected || null;
      if (target === "one-per-category") target = (r.categories || []).length;
      const value = Math.max(fromMap, typeof manual === "number" ? manual : 0);
      return {
        value, fromMap, manual, registered, expected, target,
        of: r.of, setsTotal,
        complete: target != null ? value >= target : !!st.reqVerified[r.id + ":done"],
      };
    },

    /** Progresso geral de 100%: média das frações dos requisitos (cada requisito pesa igual). */
    overall100() {
      let sum = 0, n = 0, complete = 0;
      this.reqs.forEach((r) => {
        const p = this.reqProgress(r);
        const frac = p.target ? Math.min(1, p.value / p.target) : (p.complete ? 1 : 0);
        sum += frac; n++;
        if (p.complete) complete++;
      });
      return { frac: n ? sum / n : 0, complete, total: n };
    },

    /* ---------- busca ---------- */
    search(q, limit) {
      const nq = U.norm(q).trim();
      if (nq.length < 2) return [];
      const terms = nq.split(/\s+/);
      const out = [];
      Object.values(this.cats).forEach((c) => {
        const k = U.norm(c.name + " " + (c.en || ""));
        if (terms.every((t) => k.includes(t))) out.push({ type: "cat", cat: c, score: 0 });
      });
      for (const p of this.points) {
        if (terms.every((t) => p._key.includes(t))) {
          out.push({ type: "pt", p, score: p._key.startsWith(terms[0]) ? 1 : 2 });
          if (out.length > 400) break;
        }
      }
      out.sort((a, b) => a.score - b.score);
      return out.slice(0, limit || 40);
    },

    /* ---------- região (para agrupar rotas) ---------- */
    _buildAreaIndex() {
      this._area = new Map();
      (window.GTA6_POINTS || []).forEach((p) => {
        const parts = p.n.split(",").map((s) => s.trim()).filter(Boolean);
        if (parts.length < 2) return;
        const label = parts.slice(-2).join(", ");
        const k = Math.floor(p.x / 400) + "," + Math.floor(p.y / 400);
        if (!this._area.has(k)) this._area.set(k, []);
        this._area.get(k).push({ x: p.x, y: p.y, label });
      });
    },
    /** Rótulo de bairro/região mais próximo (via marcos do gtadb). */
    areaOf(x, y) {
      const cx = Math.floor(x / 400), cy = Math.floor(y / 400);
      let best = null, bd = Infinity;
      for (let r = 0; r <= 3 && !best; r++) {
        for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const arr = this._area.get(cx + dx + "," + (cy + dy));
          if (!arr) continue;
          arr.forEach((a) => { const d = (a.x - x) ** 2 + (a.y - y) ** 2; if (d < bd) { bd = d; best = a; } });
        }
      }
      return best ? best.label : "Leonida";
    },
  };

  App.Model = Model;
})(window.App);
