/* Utilidades compartilhadas. Todo o app vive em window.App (scripts clássicos, sem build,
   para funcionar tanto via launcher http quanto abrindo index.html direto). */
window.App = window.App || {};
(function (App) {
  "use strict";

  App.util = {
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },

    esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },

    /** Normaliza texto para busca: sem acentos, minúsculo. */
    norm(s) {
      return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    },

    debounce(fn, ms) {
      let t;
      return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(this, a), ms); };
    },

    /** Distância em metros do jogo -> texto. */
    fmtDist(m) {
      if (m == null || !isFinite(m)) return "—";
      return m >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 1 : 2).replace(".", ",") + " km" : Math.round(m) + " m";
    },

    fmtTime(sec) {
      if (!isFinite(sec)) return "—";
      const m = Math.round(sec / 60);
      if (m < 60) return m + " min";
      return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
    },

    pct(a, b) { return b > 0 ? Math.min(100, (100 * a) / b) : 0; },

    toast(msg, ms) {
      const t = document.getElementById("toast");
      if (!t) return;
      t.textContent = msg;
      t.hidden = false;
      clearTimeout(App.util._toastT);
      App.util._toastT = setTimeout(() => (t.hidden = true), ms || 2600);
    },

    download(filename, text, type) {
      const blob = new Blob([text], { type: type || "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    },

    uid(prefix) {
      return (prefix || "u") + ":" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },
  };
})(window.App);
