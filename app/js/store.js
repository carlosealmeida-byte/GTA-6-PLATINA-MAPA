/* Estado do usuário + salvamento automático.
   Duas camadas: localStorage (sempre) e, quando aberto pelo launcher (http://127.0.0.1),
   o arquivo progresso.json ao lado do executável via /api/state. Vence o mais recente. */
(function (App) {
  "use strict";
  const KEY = "leonida100.state.v1";
  const listeners = [];

  function blank() {
    return {
      version: 1,
      updatedAt: 0,
      done: {},            // pointId -> timestamp de conclusão
      userPoints: [],      // pontos criados/importados pelo usuário
      reqManual: {},       // requisito -> contador manual digitado do jogo
      reqVerified: {},     // requisito -> true quando o usuário conferiu no jogo
      mode: "p100",
      custom: null,        // lista de categorias no modo personalizado
      options: { hideDone: false, hideEmpty: true, hideDubious: false },
      lastPos: null,       // {x, y, label}
      route: null,         // última rota calculada (sobrevive ao fechar)
      view: null,          // {x, y, z}
    };
  }

  const Store = {
    state: blank(),
    server: false,
    lastSaved: null,
    lastError: null,

    async load() {
      let local = null;
      try { local = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { local = null; }
      let remote = null;
      if (/^https?:$/.test(location.protocol)) {
        try {
          const r = await fetch("api/state", { cache: "no-store" });
          if (r.ok) { this.server = true; const t = await r.text(); remote = t.trim() ? JSON.parse(t) : null; }
          else if (r.status === 204 || r.status === 404) { this.server = r.headers.get("X-Leonida") === "1"; }
        } catch (e) { /* sem launcher: só localStorage */ }
      }
      const pick = [local, remote].filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      this.state = Object.assign(blank(), pick || {});
      this.state.options = Object.assign(blank().options, this.state.options || {});
      return this.state;
    },

    onChange(fn) { listeners.push(fn); },

    /** Marca alteração e agenda salvamento. what = rótulo para os ouvintes. */
    touch(what) {
      this.state.updatedAt = Date.now();
      this._saveSoon();
      listeners.forEach((fn) => { try { fn(what); } catch (e) { console.error(e); } });
    },

    _saveSoon: App.util.debounce(function () { Store.saveNow(); }, 400),

    async saveNow() {
      const json = JSON.stringify(this.state);
      try { localStorage.setItem(KEY, json); } catch (e) { this.lastError = "localStorage cheio: " + e.message; }
      if (this.server) {
        try {
          const r = await fetch("api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: json });
          if (!r.ok) throw new Error("HTTP " + r.status);
          this.lastError = null;
        } catch (e) { this.lastError = "Falha ao gravar progresso.json: " + e.message; }
      }
      this.lastSaved = new Date();
      listeners.forEach((fn) => { try { fn("saved"); } catch (e) { console.error(e); } });
    },

    isDone(id) { return !!this.state.done[id]; },

    setDone(id, on) {
      if (on) this.state.done[id] = Date.now(); else delete this.state.done[id];
      this.touch("done");
    },

    reset() {
      const keepView = this.state.view;
      this.state = blank();
      this.state.view = keepView;
      this.touch("reset");
    },

    replace(newState) {
      this.state = Object.assign(blank(), newState);
      this.state.options = Object.assign(blank().options, this.state.options || {});
      this.touch("replace");
    },
  };

  App.Store = Store;
})(window.App);
