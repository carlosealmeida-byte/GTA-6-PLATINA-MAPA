/* Inicialização e eventos globais. */
(function (App) {
  "use strict";
  const U = App.util;

  App.events = {
    mapClick(e, p) {
      if (App.Route.consumePick(e.latlng)) return;
      if (App.IO.capture.active) return App.IO.capturePoint(e.latlng);
      if (p) return this.openPoint(p, false);
      if (document.getElementById("opt-edit").checked) App.IO.openEditor(null, { x: e.latlng.lng, y: e.latlng.lat });
    },

    mapContext(e) {
      const x = e.latlng.lng, y = e.latlng.lat;
      const html = `<div class="pp"><h4>${U.esc(App.Model.areaOf(x, y))}</h4>
        <div class="meta">X ${x.toFixed(1)} · Y ${y.toFixed(1)}</div>
        <div class="actions">
          <button data-ctx="here">📍 Estou aqui</button>
          <button data-ctx="add">＋ Adicionar ponto</button>
          <button data-ctx="copy">Copiar coordenadas</button>
        </div></div>`;
      const pop = L.popup().setLatLng(e.latlng).setContent(html).openOn(App.MapView.map);
      const el = pop.getElement();
      el.querySelector('[data-ctx="here"]').onclick = () => { this.setPosition(x, y, "Marcado no mapa"); pop.close(); };
      el.querySelector('[data-ctx="add"]').onclick = () => { pop.close(); App.IO.openEditor(null, { x, y }); };
      el.querySelector('[data-ctx="copy"]').onclick = () => {
        const t = `${x.toFixed(1)}, ${y.toFixed(1)}`;
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => U.toast("Copiado: " + t), () => prompt("Coordenadas:", t));
      };
    },

    setPosition(x, y, label) {
      App.Store.state.lastPos = { x, y, label };
      App.Store.touch("pos");
      App.Route.renderStartInfo();
      App.Route.drawStart();
      U.toast("Posição registrada: ponto de partida das próximas rotas.");
    },

    openPoint(p, fly) {
      if (!p) return;
      const map = App.MapView.map;
      if (fly) App.MapView.focus(p, 5);
      App.MapView.layer.selected = p; App.MapView.layer._redraw();
      const open = () => {
        const pop = L.popup({ maxWidth: 340, autoPanPadding: [40, 40] }).setLatLng([p.y, p.x]).setContent(App.UI.popupHtml(p)).openOn(map);
        const el = pop.getElement();
        el.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
          const act = b.dataset.act;
          if (act === "done") { this.toggleDone(p); pop.setContent(App.UI.popupHtml(p)); open(); }
          else if (act === "here") { this.setPosition(p.x, p.y, p.n); pop.close(); }
          else if (act === "edit") { pop.close(); App.IO.openEditor(p); }
          else if (act === "del") { pop.close(); App.IO.deletePoint(p); }
          else if (act === "dup") { pop.close(); App.IO.openEditor(Object.assign({}, p, { src: "copy", n: p.n, ref: `cópia de ${p.id}` })); }
        }));
      };
      if (fly) setTimeout(open, 650); else open();
    },

    toggleDone(p) {
      const now = !App.Store.isDone(p.id);
      App.Store.setDone(p.id, now);
      App.Route.onDoneChanged(p, now);
    },
  };

  let renderQueued = false;
  function renderSoon(what) {
    if (what === "view" || what === "saved") { if (what === "saved") App.UI.renderSaveStatus(); return; }
    if (what === "points" || what === "replace" || what === "reset") {
      App.Model.rebuildPoints();
      App.Route.fillTargets();
      App.Route.draw(); App.Route.renderList();
    }
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      const vis = App.Model.visibleCategories();
      App.MapView.render(vis);
      App.UI.renderAll();
      App.UI.renderData();
    });
  }

  async function boot() {
    await App.Store.load();
    App.Model.init();
    App.MapView.init();
    App.UI.init();
    App.Route.init();
    App.IO.init();
    App.Store.onChange(renderSoon);
    renderSoon("init");
    App.Icons.setOnLoad(U.debounce(() => { App.MapView.layer._redraw(); renderSoon("icons"); }, 30));
    App.IO.loadIconPack();
    App.Update.init();
    document.getElementById("opt-hide-done").checked = !!App.Store.state.options.hideDone;
    document.getElementById("opt-hide-empty").checked = !!App.Store.state.options.hideEmpty;
    document.getElementById("opt-hide-dubious").checked = !!App.Store.state.options.hideDubious;
    window.addEventListener("beforeunload", () => App.Store.saveNow());
    window.__leonidaReady = true;
  }

  document.addEventListener("DOMContentLoaded", () => boot().catch((e) => {
    console.error(e);
    document.body.insertAdjacentHTML("afterbegin", `<div style="position:fixed;z-index:9999;background:#400;color:#fff;padding:10px">Erro ao iniciar: ${U.esc(e.message)}</div>`);
  }));
})(window.App);
