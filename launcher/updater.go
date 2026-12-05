package main

// Atualização automática.
//
// Cada versão publicada no GitHub tem dist/versao.json:
//
//	{"versao":"1.3.0","data":"2026-12-04","notas":["..."],
//	 "instaladores":{"normal":{"url":"...","sha256":"..."},"pessoal":{"url":"...","sha256":"..."}}}
//
// O launcher compara com a própria versão e, se houver uma mais nova, o mapa avisa e oferece o
// link do instalador da sua edição. O launcher NÃO baixa nem executa programas sozinho
// (esse padrão faz antivírus confundirem o programa com malware); quem instala é você.

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

var (
	versao   = "dev" // -X main.versao=1.3.0
	canalURL = "https://raw.githubusercontent.com/carlosealmeida-byte/GTA-6-PLATINA-MAPA/claude/vibrant-einstein-e44g9e/dist/versao.json"
)

type instalador struct {
	URL    string `json:"url"`
	SHA256 string `json:"sha256"`
	Bytes  int64  `json:"bytes"`
}

type manifestoVersao struct {
	Versao       string                `json:"versao"`
	Data         string                `json:"data"`
	Notas        []string              `json:"notas"`
	Instaladores map[string]instalador `json:"instaladores"`
}

var (
	cacheMu     sync.Mutex
	cacheVer    *manifestoVersao
	cacheErr    error
	cacheEm     time.Time
	atualizando bool
)

func edicaoID() string {
	if autoIcones == "1" {
		return "pessoal"
	}
	return "normal"
}

// maisNova compara versões no formato 1.2.3 (partes numéricas).
func maisNova(a, b string) bool {
	pa, pb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < len(pa) || i < len(pb); i++ {
		var x, y int
		if i < len(pa) {
			x, _ = strconv.Atoi(pa[i])
		}
		if i < len(pb) {
			y, _ = strconv.Atoi(pb[i])
		}
		if x != y {
			return x > y
		}
	}
	return false
}

func buscarManifesto(forcar bool) (*manifestoVersao, error) {
	cacheMu.Lock()
	defer cacheMu.Unlock()
	if !forcar && time.Since(cacheEm) < 30*time.Minute && (cacheVer != nil || cacheErr != nil) {
		return cacheVer, cacheErr
	}
	c := &http.Client{Timeout: 15 * time.Second}
	req, _ := http.NewRequest(http.MethodGet, canalURL+"?t="+strconv.FormatInt(time.Now().Unix(), 10), nil)
	req.Header.Set("User-Agent", "Leonida100/"+versao)
	resp, err := c.Do(req)
	if err == nil {
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			err = fmt.Errorf("HTTP %d", resp.StatusCode)
		}
	}
	var m manifestoVersao
	if err == nil {
		err = json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&m)
	}
	cacheEm = time.Now()
	if err != nil {
		cacheVer, cacheErr = nil, err
		return nil, err
	}
	cacheVer, cacheErr = &m, nil
	return &m, nil
}

// handleVersao: GET /api/versao[?forcar=1] -> versão atual e, se houver, a disponível.
func handleVersao(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	out := map[string]any{"atual": versao, "edicao": edicaoID()}
	m, err := buscarManifesto(r.URL.Query().Get("forcar") == "1")
	if err != nil {
		out["erro"] = err.Error()
	} else if versao != "dev" && maisNova(m.Versao, versao) {
		if inst, ok := m.Instaladores[edicaoID()]; ok && strings.HasPrefix(inst.URL, "https://") {
			out["disponivel"] = map[string]any{"versao": m.Versao, "data": m.Data, "notas": m.Notas, "url": inst.URL, "sha256": inst.SHA256}
		}
	}
	_ = json.NewEncoder(w).Encode(out)
}

// avisarAtualizacao mostra no console, ao abrir, se há versão nova.
func avisarAtualizacao() {
	if versao == "dev" {
		return
	}
	m, err := buscarManifesto(false)
	if err == nil && maisNova(m.Versao, versao) {
		fmt.Printf("Nova versão disponível: %s (você tem %s). O mapa oferece a atualização.\n", m.Versao, versao)
	}
}
