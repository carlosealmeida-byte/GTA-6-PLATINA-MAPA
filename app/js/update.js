/* Atualização automática (só quando aberto pelo launcher do Windows).
   Ao abrir: pergunta ao launcher se há versão nova (ele lê dist/versao.json no GitHub).
   Com "Atualizar automaticamente" ligado, baixa e instala na hora; o programa reabre sozinho
   e o progresso (progresso.json) é preservado pelo instalador. */
(function (App) {
  "use strict";
  const U = App.util, $ = U.$, esc = U.esc;

  const Update = {
    info: null,

    async init() {
      const box = $("#update-settings");
      if (!App.Store.server) {
        box.innerHTML = '<p class="muted">A atualização automática funciona quando o mapa é aberto pelo programa instalado (Leonida100.exe).</p>';
        return;
      }
      const st = App.Store.state;
      if (st.options.autoUpdate === undefined) st.options.autoUpdate = true;
      box.innerHTML = `<p class="muted" id="ver-line">Verificando versão…</p>
        <label class="switch"><input type="checkbox" id="opt-autoupdate" ${st.options.autoUpdate ? "checked" : ""}> Atualizar automaticamente ao abrir</label>
        <div class="row"><button class="small" id="btn-check-update">Verificar agora</button></div>`;
      $("#opt-autoupdate").addEventListener("change", (e) => { st.options.autoUpdate = e.target.checked; App.Store.touch("options"); });
      $("#btn-check-update").addEventListener("click", () => this.check(true, true));
      $("#upd-later").addEventListener("click", () => ($("#update-banner").hidden = true));
      $("#upd-now").addEventListener("click", () => this.install());
      await this.check(false, false);
    },

    async check(force, manual) {
      try {
        const r = await fetch("api/versao" + (force ? "?forcar=1" : ""), { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = (this.info = await r.json());
        const ed = j.edicao === "pessoal" ? " (edição pessoal)" : "";
        $("#ver-line").innerHTML = `Versão instalada: <b>${esc(j.atual)}</b>${ed}.` +
          (j.disponivel ? ` Nova versão: <b>${esc(j.disponivel.versao)}</b>.` : j.erro ? ` Não foi possível verificar agora (${esc(j.erro)}).` : " Você está na versão mais recente.");
        if (!j.disponivel) { if (manual) U.toast(j.erro ? "Sem conexão com o GitHub agora." : "Você já está na versão mais recente."); return; }
        if (!j.suporta) return this.banner(`Nova versão ${j.disponivel.versao} disponível no GitHub.`, false);
        if (App.Store.state.options.autoUpdate && !manual) return this.install();
        this.banner(`Nova versão <b>${esc(j.disponivel.versao)}</b> disponível` + this.notes(j.disponivel), true);
      } catch (e) {
        $("#ver-line").textContent = "Não foi possível verificar atualizações agora.";
      }
    },

    notes(d) {
      return d.notas && d.notas.length ? `<ul>${d.notas.slice(0, 4).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "";
    },

    banner(html, canInstall, busy) {
      const b = $("#update-banner");
      $("#upd-text").innerHTML = html;
      $("#upd-now").hidden = !canInstall || busy;
      $("#upd-later").hidden = busy;
      b.classList.toggle("busy", !!busy);
      b.hidden = false;
    },

    async install() {
      const d = this.info && this.info.disponivel;
      if (!d) return;
      await App.Store.saveNow(); // garante o progresso gravado antes de fechar
      this.banner(`Baixando e instalando a versão <b>${esc(d.versao)}</b>… O mapa reabre sozinho em instantes; seu progresso fica salvo.`, false, true);
      try {
        const r = await fetch("api/atualizar", { method: "POST" });
        const j = await r.json();
        if (!j.ok) throw new Error(j.erro || "falha");
      } catch (e) {
        return this.banner(`Não foi possível atualizar agora: ${esc(e.message)}`, true);
      }
      // O programa fecha, o instalador roda e reabre o programa: espera ele voltar e recarrega.
      const t0 = Date.now();
      const poll = async () => {
        try {
          const r = await fetch("api/versao?forcar=1", { cache: "no-store" });
          if (r.ok) { const j = await r.json(); if (j.atual === d.versao) return location.reload(); }
        } catch (e) { /* ainda instalando */ }
        if (Date.now() - t0 > 180000) return this.banner("A instalação está demorando. Abra o Leonida 100% pelo atalho da área de trabalho.", false);
        setTimeout(poll, 1500);
      };
      setTimeout(poll, 3000);
    },
  };

  App.Update = Update;
})(window.App);
