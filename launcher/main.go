// Launcher do Leonida 100%: serve a pasta app/ em http://127.0.0.1, salva o progresso
// em progresso.json ao lado do executável e abre o navegador. Sem dependências externas.
//
// Compilar (Windows): GOOS=windows GOARCH=amd64 go build -ldflags "-s -w" -o ../Leonida100.exe .
package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Ajustáveis na compilação (-ldflags "-X main.portaPadrao=47319 -X main.edicao=..."),
// usados pela versão pessoal para não conflitar com a versão normal.
var (
	portaPadrao = "47318" // fixa: o navegador guarda o progresso por origem (host:porta)
	edicao      = ""
	// "1" na versão pessoal: na primeira execução baixa os ícones do GTA VI para icones/
	// (o instalador não leva as imagens; elas vão direto da fonte pública para o seu PC).
	autoIcones = ""
)

const (
	maxStateSize = 32 << 20
	stateFile    = "progresso.json"
	packsDir     = "pacotes"
	backupsDir   = "backups"
)

var baseDir string

func main() {
	defPort, _ := strconv.Atoi(portaPadrao)
	if defPort == 0 {
		defPort = 47318
	}
	port := flag.Int("porta", defPort, "porta local")
	noBrowser := flag.Bool("sem-navegador", false, "não abrir o navegador automaticamente")
	flag.Parse()

	var err error
	baseDir, err = findBase()
	if err != nil {
		fail(err)
	}
	_ = os.MkdirAll(filepath.Join(baseDir, packsDir), 0o755)

	if autoIcones == "1" {
		if _, err := os.Stat(filepath.Join(baseDir, "icones", "manifest.json")); err != nil {
			fmt.Println("Primeira execução: baixando os ícones do GTA para", filepath.Join(baseDir, "icones"), "…")
			if v, err := baixarIcones(); err != nil {
				fmt.Println("Aviso: não foi possível baixar os ícones agora (", err, "). O mapa usa os selos próprios;")
				fmt.Println("tente de novo em Dados > Ícones > Baixar ícones do GTA.")
			} else {
				fmt.Println("Ícones do GTA instalados (icon-set v" + v + ").")
			}
		}
	}

	addr := fmt.Sprintf("127.0.0.1:%d", *port)
	url := fmt.Sprintf("http://%s/", addr)

	ln, err := net.Listen("tcp", addr)
	if err != nil {
		// Porta ocupada: se for outra instância nossa, só abre o navegador.
		if isOurs(url) {
			fmt.Println("O mapa já está aberto em", url)
			if !*noBrowser {
				openBrowser(url)
			}
			return
		}
		fail(fmt.Errorf("não foi possível usar a porta %d (%v). Tente: Leonida100.exe -porta 47319", *port, err))
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/ping", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Leonida", "1")
		fmt.Fprint(w, "leonida100")
	})
	mux.HandleFunc("/api/state", handleState)
	mux.HandleFunc("/api/packs", handlePacks)
	mux.HandleFunc("/api/versao", handleVersao)
	mux.HandleFunc("/api/atualizar", handleAtualizar)
	mux.HandleFunc("/api/icones/baixar", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			http.Error(w, "use POST", http.StatusMethodNotAllowed)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		v, err := baixarIcones()
		if err != nil {
			w.WriteHeader(http.StatusBadGateway)
			_ = json.NewEncoder(w).Encode(map[string]any{"ok": false, "erro": err.Error()})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "versao": v})
	})
	// Pacote local de ícones (opcional): <pasta do programa>/icones/manifest.json + atlas.png
	mux.Handle("/icones/", http.StripPrefix("/icones/", noDirListing(http.FileServer(http.Dir(filepath.Join(baseDir, "icones"))))))
	mux.Handle("/pacotes/", http.StripPrefix("/pacotes/", noDirListing(http.FileServer(http.Dir(filepath.Join(baseDir, packsDir))))))
	mux.Handle("/", cacheHeaders(noDirListing(http.FileServer(http.Dir(filepath.Join(baseDir, "app"))))))

	srv := &http.Server{Handler: guard(mux, *port), ReadHeaderTimeout: 10 * time.Second}
	fmt.Println("==============================================")
	fmt.Println("  Leonida 100% — Mapa de Platina do GTA VI" + edicao + "  v" + versao)
	fmt.Println("==============================================")
	fmt.Println("Endereço:  ", url)
	fmt.Println("Progresso: ", filepath.Join(baseDir, stateFile))
	fmt.Println("Pacotes:   ", filepath.Join(baseDir, packsDir))
	fmt.Println("Feche esta janela (ou Ctrl+C) para encerrar.")
	if !*noBrowser {
		go func() { time.Sleep(300 * time.Millisecond); openBrowser(url) }()
	}
	go avisarAtualizacao()
	go func() {
		c := make(chan os.Signal, 1)
		signal.Notify(c, os.Interrupt)
		<-c
		fmt.Println("\nEncerrando…")
		_ = srv.Close()
	}()
	if err := srv.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
		fail(err)
	}
}

// findBase procura a pasta que contém app/index.html: ao lado do executável, no diretório
// atual ou um nível acima (útil com "go run" dentro de launcher/).
func findBase() (string, error) {
	var cands []string
	if exe, err := os.Executable(); err == nil {
		if real, err := filepath.EvalSymlinks(exe); err == nil {
			exe = real
		}
		cands = append(cands, filepath.Dir(exe))
	}
	if wd, err := os.Getwd(); err == nil {
		cands = append(cands, wd, filepath.Dir(wd))
	}
	for _, c := range cands {
		if _, err := os.Stat(filepath.Join(c, "app", "index.html")); err == nil {
			return c, nil
		}
	}
	return "", fmt.Errorf("pasta app/ não encontrada. Mantenha o executável na mesma pasta que a pasta app/ (procurado em: %s)", strings.Join(cands, ", "))
}

// guard aceita só pedidos endereçados a 127.0.0.1/localhost (bloqueia DNS rebinding) e,
// para escritas, só da própria origem.
func guard(next http.Handler, port int) http.Handler {
	okHosts := map[string]bool{fmt.Sprintf("127.0.0.1:%d", port): true, fmt.Sprintf("localhost:%d", port): true}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !okHosts[r.Host] {
			http.Error(w, "host não permitido", http.StatusForbidden)
			return
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			o := r.Header.Get("Origin")
			if o != "" && o != "http://"+r.Host {
				http.Error(w, "origem não permitida", http.StatusForbidden)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func handleState(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Leonida", "1")
	w.Header().Set("Cache-Control", "no-store")
	path := filepath.Join(baseDir, stateFile)
	switch r.Method {
	case http.MethodGet:
		b, err := os.ReadFile(path)
		if errors.Is(err, os.ErrNotExist) {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write(b)
	case http.MethodPut:
		if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
			http.Error(w, "esperado application/json", http.StatusUnsupportedMediaType)
			return
		}
		body, err := io.ReadAll(io.LimitReader(r.Body, maxStateSize+1))
		if err != nil || len(body) > maxStateSize {
			http.Error(w, "corpo inválido ou grande demais", http.StatusRequestEntityTooLarge)
			return
		}
		var probe map[string]any
		if err := json.Unmarshal(body, &probe); err != nil || probe["version"] == nil {
			http.Error(w, "JSON de progresso inválido", http.StatusBadRequest)
			return
		}
		backupDaily(path)
		tmp := path + ".tmp"
		if err := os.WriteFile(tmp, body, 0o644); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		if err := os.Rename(tmp, path); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	default:
		w.Header().Set("Allow", "GET, PUT")
		http.Error(w, "método não permitido", http.StatusMethodNotAllowed)
	}
}

// backupDaily guarda uma cópia por dia do progresso anterior em backups/ (mantém 14 dias).
func backupDaily(path string) {
	b, err := os.ReadFile(path)
	if err != nil {
		return
	}
	dir := filepath.Join(baseDir, backupsDir)
	_ = os.MkdirAll(dir, 0o755)
	name := filepath.Join(dir, "progresso-"+time.Now().Format("2006-01-02")+".json")
	if _, err := os.Stat(name); err == nil {
		return
	}
	_ = os.WriteFile(name, b, 0o644)
	entries, _ := filepath.Glob(filepath.Join(dir, "progresso-*.json"))
	sort.Strings(entries)
	for len(entries) > 14 {
		_ = os.Remove(entries[0])
		entries = entries[1:]
	}
}

func handlePacks(w http.ResponseWriter, r *http.Request) {
	entries, _ := os.ReadDir(filepath.Join(baseDir, packsDir))
	out := []string{}
	for _, e := range entries {
		n := strings.ToLower(e.Name())
		if !e.IsDir() && (strings.HasSuffix(n, ".json") || strings.HasSuffix(n, ".csv") || strings.HasSuffix(n, ".geojson") || strings.HasSuffix(n, ".zip")) {
			out = append(out, e.Name())
		}
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(out)
}

func noDirListing(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/") && r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		h.ServeHTTP(w, r)
	})
}

func cacheHeaders(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/tiles/") {
			w.Header().Set("Cache-Control", "public, max-age=604800")
		} else {
			w.Header().Set("Cache-Control", "no-cache")
		}
		h.ServeHTTP(w, r)
	})
}

func isOurs(url string) bool {
	c := http.Client{Timeout: 2 * time.Second}
	resp, err := c.Get(url + "api/ping")
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	return resp.Header.Get("X-Leonida") == "1"
}

func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	case "darwin":
		cmd = exec.Command("open", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	if err := cmd.Start(); err != nil {
		fmt.Println("Abra no navegador:", url)
	}
}

func fail(err error) {
	log.Println("ERRO:", err)
	if runtime.GOOS == "windows" {
		fmt.Println("Pressione Enter para fechar.")
		_, _ = fmt.Scanln()
	}
	os.Exit(1)
}

// baixarIcones busca o conjunto público de ícones do GTA VI (o mesmo usado pelo mapa do MapGenie)
// e grava icones/manifest.json + icones/atlas.png ao lado do programa, só para uso local.
func baixarIcones() (string, error) {
	c := &http.Client{Timeout: 30 * time.Second}
	get := func(url string, max int64) ([]byte, error) {
		req, _ := http.NewRequest(http.MethodGet, url, nil)
		req.Header.Set("User-Agent", "Mozilla/5.0 (Leonida100 local)")
		resp, err := c.Do(req)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			return nil, fmt.Errorf("HTTP %d em %s", resp.StatusCode, url)
		}
		return io.ReadAll(io.LimitReader(resp.Body, max))
	}
	ver := "195"
	if page, err := get("https://mapgenie.io/grand-theft-auto-6/maps/leonida", 8<<20); err == nil {
		if m := regexp.MustCompile(`icon-set/build/v([0-9]+)`).FindSubmatch(page); m != nil {
			ver = string(m[1])
		}
	}
	base := "https://media.mapgenie.io/v2/assets/prod/games/grand-theft-auto-6/icon-set/build/v" + ver + "/"
	man, err := get(base+"manifest.json", 4<<20)
	if err != nil {
		return "", err
	}
	var probe struct {
		Glyphs     map[string]any `json:"glyphs"`
		Categories map[string]any `json:"categories"`
	}
	if json.Unmarshal(man, &probe) != nil || len(probe.Glyphs) == 0 || len(probe.Categories) == 0 {
		return "", errors.New("manifest.json inesperado")
	}
	atlas, err := get(base+"atlas.png", 16<<20)
	if err != nil {
		return "", err
	}
	if len(atlas) < 8 || string(atlas[1:4]) != "PNG" {
		return "", errors.New("atlas.png inválido")
	}
	dir := filepath.Join(baseDir, "icones")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	for name, data := range map[string][]byte{"atlas.png": atlas, "manifest.json": man} {
		tmp := filepath.Join(dir, name+".tmp")
		if err := os.WriteFile(tmp, data, 0o644); err != nil {
			return "", err
		}
		if err := os.Rename(tmp, filepath.Join(dir, name)); err != nil {
			return "", err
		}
	}
	return ver, nil
}
