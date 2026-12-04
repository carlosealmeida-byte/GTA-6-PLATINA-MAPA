package main

// Atualização automática.
//
// Cada versão publicada no GitHub tem dist/versao.json:
//
//	{"versao":"1.3.0","data":"2026-12-04","notas":["..."],
//	 "instaladores":{"normal":{"url":"...","sha256":"..."},"pessoal":{"url":"...","sha256":"..."}}}
//
// O launcher compara com a própria versão; se houver uma mais nova, baixa o instalador da sua
// edição, confere o SHA-256, executa-o em modo silencioso por cima da instalação atual (que
// preserva progresso.json, backups/ e pacotes/) e encerra. O instalador reabre o programa.

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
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
	out := map[string]any{"atual": versao, "edicao": edicaoID(), "suporta": runtime.GOOS == "windows"}
	m, err := buscarManifesto(r.URL.Query().Get("forcar") == "1")
	if err != nil {
		out["erro"] = err.Error()
	} else if versao != "dev" && maisNova(m.Versao, versao) {
		if _, ok := m.Instaladores[edicaoID()]; ok {
			out["disponivel"] = map[string]any{"versao": m.Versao, "data": m.Data, "notas": m.Notas}
		}
	}
	_ = json.NewEncoder(w).Encode(out)
}

// handleAtualizar: POST /api/atualizar -> baixa, confere e executa o instalador; depois encerra.
func handleAtualizar(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	fail := func(code int, err error) {
		w.WriteHeader(code)
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": false, "erro": err.Error()})
	}
	if r.Method != http.MethodPost {
		fail(http.StatusMethodNotAllowed, errors.New("use POST"))
		return
	}
	if runtime.GOOS != "windows" {
		fail(http.StatusNotImplemented, errors.New("atualização automática só no Windows; baixe a versão nova no GitHub"))
		return
	}
	cacheMu.Lock()
	if atualizando {
		cacheMu.Unlock()
		fail(http.StatusConflict, errors.New("atualização já em andamento"))
		return
	}
	atualizando = true
	cacheMu.Unlock()
	defer func() { cacheMu.Lock(); atualizando = false; cacheMu.Unlock() }()

	m, err := buscarManifesto(true)
	if err != nil {
		fail(http.StatusBadGateway, err)
		return
	}
	if !maisNova(m.Versao, versao) {
		fail(http.StatusConflict, errors.New("já está na versão mais recente"))
		return
	}
	inst, ok := m.Instaladores[edicaoID()]
	if !ok || !strings.HasPrefix(inst.URL, "https://") || len(inst.SHA256) != 64 {
		fail(http.StatusBadGateway, errors.New("instalador não encontrado no manifesto"))
		return
	}
	dst := filepath.Join(os.TempDir(), fmt.Sprintf("Leonida100-%s-%s.exe", edicaoID(), m.Versao))
	if err := baixarConferindo(inst.URL, inst.SHA256, dst); err != nil {
		fail(http.StatusBadGateway, err)
		return
	}
	// /S = silencioso; /D = pasta atual (precisa ser o último parâmetro, sem aspas).
	cmd := exec.Command(dst, "/S", "/D="+baseDir)
	if err := cmd.Start(); err != nil {
		fail(http.StatusInternalServerError, err)
		return
	}
	_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "versao": m.Versao})
	if f, ok := w.(http.Flusher); ok {
		f.Flush()
	}
	fmt.Println("Atualizando para a versão", m.Versao, "— o programa vai reabrir sozinho.")
	go func() { time.Sleep(800 * time.Millisecond); os.Exit(0) }()
}

func baixarConferindo(url, sha, dst string) error {
	c := &http.Client{Timeout: 10 * time.Minute}
	req, _ := http.NewRequest(http.MethodGet, url, nil)
	req.Header.Set("User-Agent", "Leonida100/"+versao)
	resp, err := c.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("download: HTTP %d", resp.StatusCode)
	}
	tmp := dst + ".part"
	f, err := os.Create(tmp)
	if err != nil {
		return err
	}
	h := sha256.New()
	_, err = io.Copy(io.MultiWriter(f, h), io.LimitReader(resp.Body, 512<<20))
	f.Close()
	if err != nil {
		os.Remove(tmp)
		return err
	}
	if got := hex.EncodeToString(h.Sum(nil)); !strings.EqualFold(got, sha) {
		os.Remove(tmp)
		return fmt.Errorf("assinatura SHA-256 não confere (arquivo corrompido ou adulterado)")
	}
	_ = os.Remove(dst)
	return os.Rename(tmp, dst)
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
