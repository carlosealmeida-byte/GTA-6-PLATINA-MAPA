/* Importação/exportação e editor de pontos do usuário.
   Formatos aceitos na importação:
   - backup completo deste app (.json com "version" e "done")
   - pacote de pontos deste app: {"points":[{c,n,x,y,d,ref,s}]}  ou lista simples
   - CSV: categoria,nome,x,y[,fonte[,status[,descricao]]]
   - GeoJSON FeatureCollection (coordinates = [x, y] do jogo; properties.category/name)
   - coleção do markers.gtadb.org (.zip exportado ou o collection.json de dentro dele) */
(function (App) {
  "use strict";
  const U = App.util, $ = U.$, esc = U.esc;

  const VALID_STATUS = new Set(["verificado", "nao_confirmado", "duvidoso", "fonte"]);

  const IO = {
    init() {
      $("#btn-export").addEventListener("click", () => this.exportAll());
      $("#btn-import").addEventListener("click", () => $("#file-import").click());
      $("#file-import").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) this.importFile(f); });
      $("#btn-reset").addEventListener("click", () => {
        if (confirm("Apagar TODO o progresso, pontos criados e rotas? Exporte um backup antes.")) { App.Store.reset(); U.toast("Progresso apagado."); }
      });
      $("#opt-edit").addEventListener("change", (e) => {
        document.getElementById("app").classList.toggle("editing", e.target.checked);
        if (e.target.checked) U.toast("Modo de edição: clique no mapa para adicionar um ponto.");
      });
      const sel = $("#point-cat");
      sel.innerHTML = App.Model.groups.map((g) => `<optgroup label="${esc(g.name)}">${g.categories.filter((c) => c.id !== "gtadb_landmark").map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</optgroup>`).join("");
      this.loadPacks();
      this.initCapture();
      this.initIcons();
    },

    /* ---------- pacote de ícones local ---------- */
    PACK_KEY: "leonida100.iconpack.v1",
    async loadIconPack() {
      const st = App.Store.state;
      if (st.options.iconStyle === "own") return this.renderIconStatus();
      // 1) pasta icones/ servida pelo launcher (versão pessoal)
      if (/^https?:$/.test(location.protocol)) {
        try {
          const r = await fetch("icones/manifest.json", { cache: "no-store" });
          if (r.ok) { await App.Icons.usePack(await r.json(), "icones/atlas.png"); this._packFrom = "pasta icones/"; return this.renderIconStatus(); }
        } catch (e) { /* sem pasta */ }
      }
      // 2) pacote carregado antes neste navegador
      try {
        const saved = JSON.parse(localStorage.getItem(this.PACK_KEY) || "null");
        if (saved) { await App.Icons.usePack(saved.manifest, saved.atlas); this._packFrom = "salvo neste navegador"; }
      } catch (e) { console.warn("pacote de ícones salvo inválido", e); }
      this.renderIconStatus();
    },
    renderIconStatus() {
      const pk = App.Icons.pack, el = $("#icon-status");
      if (!el) return;
      if (pk) {
        const cov = App.Icons.coverage();
        el.innerHTML = `Usando <b>ícones do GTA</b> (pacote local v${esc(pk.version)}, ${esc(this._packFrom || "")}): ${cov.covered} de ${cov.total} categorias; as demais usam os selos próprios.`;
      } else if (App.Store.state.options.iconStyle === "own") {
        el.innerHTML = "Usando os <b>selos próprios</b> do Leonida 100% (você escolheu).";
      } else {
        el.innerHTML = "Usando os <b>selos próprios</b>. Para usar os ícones do GTA no seu computador, carregue um pacote local (<code>atlas.png</code> + <code>manifest.json</code>) — ele fica só neste PC.";
      }
      $("#btn-icons-toggle").textContent = pk ? "Usar selos próprios" : "Usar ícones do GTA";
    },
    initIcons() {
      $("#btn-icons-load").addEventListener("click", () => $("#file-icons").click());
      $("#file-icons").addEventListener("change", async (e) => {
        const files = Array.from(e.target.files); e.target.value = "";
        try {
          const mf = files.find((f) => /\.json$/i.test(f.name)), at = files.find((f) => /\.png$/i.test(f.name));
          if (!mf || !at) throw new Error("selecione os dois arquivos juntos: atlas.png e manifest.json");
          const manifest = JSON.parse(await mf.text());
          const atlas = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(at); });
          await App.Icons.usePack(manifest, atlas);
          this._packFrom = "carregado por você";
          try { localStorage.setItem(this.PACK_KEY, JSON.stringify({ manifest, atlas })); } catch (err) { U.toast("Pacote ativo, mas não coube no armazenamento do navegador."); }
          App.Store.state.options.iconStyle = "gta"; App.Store.touch("filters");
          this.renderIconStatus();
        } catch (err) { alert("Pacote de ícones: " + err.message); }
      });
      $("#btn-icons-toggle").addEventListener("click", async () => {
        const st = App.Store.state;
        if (App.Icons.pack) { st.options.iconStyle = "own"; App.Icons.clearPack(); }
        else { st.options.iconStyle = "gta"; await this.loadIconPack(); if (!App.Icons.pack) U.toast("Nenhum pacote de ícones encontrado. Use “Carregar pacote”."); }
        App.Store.touch("filters"); this.renderIconStatus();
      });
      const dl = $("#btn-icons-download");
      dl.hidden = !App.Store.server;
      dl.addEventListener("click", async () => {
        dl.disabled = true; U.toast("Baixando os ícones do GTA para a pasta icones/ do programa…", 8000);
        try {
          const r = await fetch("api/icones/baixar", { method: "POST" });
          const j = await r.json();
          if (!j.ok) throw new Error(j.erro || "falha");
          App.Store.state.options.iconStyle = "gta"; App.Store.touch("filters");
          await this.loadIconPack();
          U.toast("Ícones do GTA instalados (v" + j.versao + ").");
        } catch (e) { alert("Não foi possível baixar os ícones: " + e.message); }
        finally { dl.disabled = false; }
      });
      $("#btn-icons-forget").addEventListener("click", () => { try { localStorage.removeItem(this.PACK_KEY); } catch (e) {} U.toast("Pacote salvo removido deste navegador."); });
    },

    /* ---------- captura rápida ---------- */
    capture: { active: false, added: [] },
    initCapture() {
      const sel = $("#cap-cat");
      sel.innerHTML = App.Model.groups.map((g) => `<optgroup label="${esc(g.name)}">${g.categories.filter((c) => c.id !== "gtadb_landmark").map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</optgroup>`).join("");
      $("#btn-capture").addEventListener("click", () => this.startCapture());
      $("#cap-stop").addEventListener("click", () => this.stopCapture());
      $("#cap-undo").addEventListener("click", () => this.undoCapture());
      document.addEventListener("keydown", (e) => {
        if (!this.capture.active) return;
        if (e.key === "Escape") this.stopCapture();
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); this.undoCapture(); }
      });
    },
    startCapture(catId) {
      const vis = Array.from(App.Model.visibleCategories()).filter((c) => c !== "gtadb_landmark");
      if (catId) $("#cap-cat").value = catId;
      else if (this._lastCat) $("#cap-cat").value = this._lastCat;
      else if (vis[0]) $("#cap-cat").value = vis[0];
      this.capture = { active: true, added: [] };
      $("#cap-count").textContent = "0";
      $("#capture-bar").hidden = false;
      document.getElementById("app").classList.add("capturing");
      U.toast("Captura rápida ligada: clique no mapa onde está cada item.");
    },
    stopCapture() {
      if (!this.capture.active) return;
      const n = this.capture.added.length;
      this.capture.active = false;
      $("#capture-bar").hidden = true;
      document.getElementById("app").classList.remove("capturing");
      U.toast(n ? `${n} ponto(s) cadastrados.` : "Captura encerrada.");
    },
    capturePoint(ll) {
      const S = App.Store, M = App.Model, c = M.cats[$("#cap-cat").value];
      if (!c) return;
      this._lastCat = c.id;
      const x = Math.round(ll.lng * 10) / 10, y = Math.round(ll.lat * 10) / 10;
      const near = M.byCat[c.id].find((q) => Math.hypot(q.x - x, q.y - y) < 8);
      if (near) return U.toast(`Já existe "${near.n}" a ${Math.hypot(near.x - x, near.y - y).toFixed(1)} m — ignorado.`);
      const n = M.byCat[c.id].length + 1;
      const p = { id: U.uid("u"), c: c.id, n: `${c.name} ${n}`, x, y, d: "", s: $("#cap-status").value,
                  ref: "captura rápida " + new Date().toLocaleDateString("pt-BR") };
      S.state.userPoints.push(p);
      this.capture.added.push(p.id);
      $("#cap-count").textContent = this.capture.added.length;
      S.touch("points");
    },
    undoCapture() {
      const id = this.capture.added.pop();
      if (!id) return U.toast("Nada para desfazer.");
      const S = App.Store;
      S.state.userPoints = S.state.userPoints.filter((q) => q.id !== id);
      delete S.state.done[id];
      $("#cap-count").textContent = this.capture.added.length;
      S.touch("points");
    },

    exportAll() {
      const st = App.Store.state;
      const out = Object.assign({ app: "leonida100", exportedAt: new Date().toISOString() }, st);
      U.download(`leonida100-progresso-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(out, null, 1));
    },

    async importFile(file) {
      try {
        const name = file.name.toLowerCase();
        if (name.endsWith(".zip")) return this.importPoints(await this.readGtadbZip(file), "markers.gtadb.org: " + file.name);
        const text = await file.text();
        if (name.endsWith(".csv")) return this.importPoints(this.parseCsv(text), file.name);
        const json = JSON.parse(text);
        if (json && json.version && json.done && typeof json.done === "object") {
          if (!confirm("Este arquivo é um backup completo. Substituir o progresso atual por ele?")) return;
          App.Store.replace(json);
          return U.toast("Backup restaurado.");
        }
        if (json && json.type === "FeatureCollection") return this.importPoints(this.parseGeoJson(json), file.name);
        if (json && Array.isArray(json.markers)) return this.importPoints(this.parseGtadbCollection(json), "markers.gtadb.org: " + file.name);
        const arr = Array.isArray(json) ? json : json.points;
        if (Array.isArray(arr)) return this.importPoints(arr, file.name);
        throw new Error("formato não reconhecido");
      } catch (e) {
        console.error(e);
        alert("Não foi possível importar: " + e.message);
      }
    },

    /** Valida, deduplica e adiciona pontos. */
    importPoints(list, origin) {
      const M = App.Model, S = App.Store;
      const ok = [], rejected = [];
      const existing = M.points;
      list.forEach((raw, i) => {
        const p = {
          c: String(raw.c || raw.category || raw.categoria || "user_marker").trim(),
          n: String(raw.n || raw.name || raw.nome || "").trim(),
          x: Number(raw.x), y: Number(raw.y),
          d: String(raw.d || raw.description || raw.descricao || ""),
          ref: String(raw.ref || raw.source || raw.fonte || origin || ""),
          s: VALID_STATUS.has(raw.s || raw.status) ? (raw.s || raw.status) : "nao_confirmado",
        };
        if (p.s === "fonte") p.s = "nao_confirmado"; // só dados embutidos podem ser "confirmados pela fonte"
        if (!M.cats[p.c]) {
          const byName = Object.values(M.cats).find((c) => U.norm(c.name) === U.norm(p.c) || U.norm(c.en || "") === U.norm(p.c));
          p.c = byName ? byName.id : "user_marker";
        }
        if (!p.n) p.n = M.cats[p.c].name;
        const b = M.data.meta.bounds;
        if (!isFinite(p.x) || !isFinite(p.y)) return rejected.push(`linha ${i + 1}: coordenadas inválidas`);
        if (p.x < b.xmin || p.x > b.xmax || p.y < b.ymin || p.y > b.ymax) return rejected.push(`linha ${i + 1}: fora do mapa (${p.x}, ${p.y})`);
        const dup = existing.concat(ok).find((q) => q.c === p.c && Math.hypot(q.x - p.x, q.y - p.y) < 8);
        if (dup) return rejected.push(`linha ${i + 1}: duplicata de "${dup.n}" (${Math.hypot(dup.x - p.x, dup.y - p.y).toFixed(1)} m)`);
        p.id = U.uid("u");
        ok.push(p);
      });
      S.state.userPoints = (S.state.userPoints || []).concat(ok);
      S.touch("points");
      const msg = `${ok.length} ponto(s) importado(s)` + (rejected.length ? `, ${rejected.length} rejeitado(s)` : "") + ".";
      if (rejected.length) alert(msg + "\n\n" + rejected.slice(0, 25).join("\n") + (rejected.length > 25 ? `\n… e mais ${rejected.length - 25}` : ""));
      else U.toast(msg);
    },

    parseCsv(text) {
      const rows = text.split(/\r?\n/).filter((l) => l.trim());
      const parse = (line) => {
        const out = []; let cur = "", q = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
          else if (ch === '"') q = true; else if (ch === "," || ch === ";") { out.push(cur); cur = ""; } else cur += ch;
        }
        out.push(cur); return out.map((s) => s.trim());
      };
      let start = 0;
      const head = parse(rows[0]).map((h) => U.norm(h));
      if (head.includes("x") && head.includes("y")) start = 1;
      return rows.slice(start).map((l) => {
        const [c, n, x, y, ref, s, d] = parse(l);
        return { c, n, x: parseFloat(String(x).replace(",", ".")), y: parseFloat(String(y).replace(",", ".")), ref, s, d };
      });
    },

    parseGeoJson(fc) {
      return fc.features.filter((f) => f.geometry && f.geometry.type === "Point").map((f) => ({
        c: f.properties && (f.properties.category || f.properties.c), n: f.properties && (f.properties.name || f.properties.n),
        x: f.geometry.coordinates[0], y: f.geometry.coordinates[1], d: f.properties && f.properties.description, ref: f.properties && f.properties.source, s: f.properties && f.properties.status,
      }));
    },

    parseGtadbCollection(json) {
      return json.markers.filter((m) => (m.game == null || String(m.game) === "6") && Array.isArray(m.coordinates)).map((m) => ({
        c: m.type || (m.tags && m.tags[0]) || "user_marker", n: m.name || ("M" + m.id), x: m.coordinates[0], y: m.coordinates[1],
        d: (m.tags || []).join(", "), ref: "markers.gtadb.org M" + m.id,
      }));
    },

    /** Lê o collection.json de um .zip do markers.gtadb.org (STORE ou DEFLATE). */
    async readGtadbZip(file) {
      const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
      let eocd = -1;
      for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error("zip inválido");
      let off = dv.getUint32(eocd + 16, true);
      const count = dv.getUint16(eocd + 10, true);
      for (let k = 0; k < count; k++) {
        const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true);
        const nlen = dv.getUint16(off + 28, true), xlen = dv.getUint16(off + 30, true), clen = dv.getUint16(off + 32, true);
        const local = dv.getUint32(off + 42, true);
        const fname = new TextDecoder().decode(buf.subarray(off + 46, off + 46 + nlen));
        if (fname === "collection.json") {
          const lnl = dv.getUint16(local + 26, true), lxl = dv.getUint16(local + 28, true);
          const data = buf.subarray(local + 30 + lnl + lxl, local + 30 + lnl + lxl + csize);
          let text;
          if (method === 0) text = new TextDecoder().decode(data);
          else if (method === 8 && typeof DecompressionStream !== "undefined") {
            const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
            text = await new Response(s).text();
          } else throw new Error("compressão do zip não suportada");
          return this.parseGtadbCollection(JSON.parse(text));
        }
        off += 46 + nlen + xlen + clen;
      }
      throw new Error("collection.json não encontrado no zip");
    },

    /** Pacotes de pontos na pasta "pacotes/" ao lado do programa (só com o launcher). */
    async loadPacks() {
      const box = $("#packs");
      if (!App.Store.server) { box.innerHTML = ""; return; }
      try {
        const r = await fetch("api/packs", { cache: "no-store" });
        const list = r.ok ? await r.json() : [];
        if (!list.length) { box.innerHTML = '<p class="muted">Pasta <code>pacotes/</code>: coloque arquivos .json/.csv lá para importá-los com um clique.</p>'; return; }
        box.innerHTML = '<p class="muted">Pacotes encontrados em <code>pacotes/</code>:</p>' + list.map((f) => `<button class="small" data-pack="${esc(f)}">Importar ${esc(f)}</button>`).join(" ");
        box.querySelectorAll("[data-pack]").forEach((b) => b.addEventListener("click", async () => {
          const res = await fetch("pacotes/" + encodeURIComponent(b.dataset.pack));
          const blob = await res.blob();
          this.importFile(new File([blob], b.dataset.pack));
        }));
      } catch (e) { box.innerHTML = ""; }
    },

    /* ---------- editor ---------- */
    openEditor(p, at) {
      const dlg = document.getElementById("point-dialog"), f = document.getElementById("point-form");
      $("#point-dialog-title").textContent = p ? "Editar ponto" : "Novo ponto";
      f.n.value = p ? p.n : ""; f.c.value = p ? p.c : (this._lastCat || "user_marker");
      f.x.value = (p ? p.x : at.x).toFixed(1); f.y.value = (p ? p.y : at.y).toFixed(1);
      f.d.value = p ? p.d || "" : ""; f.ref.value = p ? p.ref || "" : ""; f.s.value = p ? (p.s === "fonte" ? "verificado" : p.s) : "verificado";
      dlg.returnValue = "";
      dlg.showModal();
      dlg.onclose = () => {
        if (dlg.returnValue !== "save") return;
        const S = App.Store, data = { n: f.n.value.trim(), c: f.c.value, x: parseFloat(f.x.value), y: parseFloat(f.y.value), d: f.d.value.trim(), ref: f.ref.value.trim(), s: f.s.value };
        this._lastCat = data.c;
        if (p && p.src === "user") Object.assign(S.state.userPoints.find((q) => q.id === p.id), data);
        else S.state.userPoints.push(Object.assign({ id: U.uid("u") }, data));
        S.touch("points");
        U.toast("Ponto salvo.");
      };
    },

    deletePoint(p) {
      if (!confirm(`Excluir "${p.n}"?`)) return;
      const S = App.Store;
      S.state.userPoints = S.state.userPoints.filter((q) => q.id !== p.id);
      delete S.state.done[p.id];
      S.touch("points");
    },
  };

  App.IO = IO;
})(window.App);
