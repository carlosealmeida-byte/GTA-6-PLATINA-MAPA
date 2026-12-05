/* Aviso de versão nova (quando aberto pelo programa instalado).
   Ao abrir, o launcher consulta dist/versao.json no GitHub. Se houver versão nova, mostramos um
   aviso com o link do instalador da sua edição. O programa NÃO baixa nem executa nada sozinho:
   esse comportamento faz antivírus confundirem o programa com malware. Instalar por cima
   preserva o progresso (progresso.json, backups/, pacotes/). */
(function (App) {
  "use strict";
  const U = App.util, $ = U.$, esc = U.esc;

  const Update = {
    info: null,

    async init() {
      const box = $("#update-settings");
      if (!App.Store.server) {
        box.innerHTML = '<p class="muted">O aviso de atualização funciona quando o mapa é aberto pelo programa instalado (Leonida100.exe).</p>';
        return;
      }
      const st = App.Store.state;
      if (st.options.notifyUpdate === undefined) st.options.notifyUpdate = true;
      box.innerHTML = `<p class="muted" id="ver-line">Verificando versão…</p>
        <label class="switch"><input type="checkbox" id="opt-notify-update" ${st.options.notifyUpdate ? "checked" : ""}> Avisar quando houver versão nova</label>
        <div class="row"><button class="small" id="btn-check-update">Verificar agora</button></div>`;
      $("#opt-notify-update").addEventListener("change", (e) => { st.options.notifyUpdate = e.target.checked; App.Store.touch("options"); });
      $("#btn-check-update").addEventListener("click", () => this.check(true, true));
      $("#upd-later").addEventListener("click", () => {
        $("#update-banner").hidden = true;
        if (this.info && this.info.disponivel) { st.options.skipVersion = this.info.disponivel.versao; App.Store.touch("options"); }
      });
      $("#upd-now").addEventListener("click", () => this.download());
      await this.check(false, false);
    },

    async check(force, manual) {
      try {
        const r = await fetch("api/versao" + (force ? "?forcar=1" : ""), { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = (this.info = await r.json());
        const ed = j.edicao === "pessoal" ? " (edição pessoal)" : "";
        $("#ver-line").innerHTML = `Versão instalada: <b>${esc(j.atual)}</b>${ed}.` +
          (j.disponivel ? ` Nova versão: <b>${esc(j.disponivel.versao)}</b>.` : j.erro ? " Não foi possível verificar agora." : " Você está na versão mais recente.");
        if (!j.disponivel) { if (manual) U.toast(j.erro ? "Sem conexão com o GitHub agora." : "Você já está na versão mais recente."); return; }
        const st = App.Store.state.options;
        if (!manual && (!st.notifyUpdate || st.skipVersion === j.disponivel.versao)) return;
        this.banner(`<b>Nova versão ${esc(j.disponivel.versao)} disponível</b>` + this.notes(j.disponivel));
      } catch (e) {
        $("#ver-line").textContent = "Não foi possível verificar atualizações agora.";
      }
    },

    notes(d) {
      return d.notas && d.notas.length ? `<ul>${d.notas.slice(0, 4).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "";
    },

    banner(html) {
      $("#upd-text").innerHTML = html;
      $("#upd-now").hidden = false;
      $("#update-banner").hidden = false;
    },

    async download() {
      const d = this.info && this.info.disponivel;
      if (!d) return;
      await App.Store.saveNow();
      const a = document.createElement("a");
      a.href = d.url; a.rel = "noopener";
      document.body.appendChild(a); a.click(); a.remove();
      $("#upd-text").innerHTML = `<b>Baixando a versão ${esc(d.versao)}…</b><ol>
        <li>Quando o download terminar, <b>feche a janela preta</b> do Leonida 100%.</li>
        <li>Execute o instalador baixado. Ele atualiza por cima e <b>mantém o seu progresso</b>.</li></ol>`;
      $("#upd-now").hidden = true;
    },
  };

  App.Update = Update;
})(window.App);
