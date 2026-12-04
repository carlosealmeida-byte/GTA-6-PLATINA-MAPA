package main

import (
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestMaisNova(t *testing.T) {
	casos := []struct {
		a, b string
		want bool
	}{
		{"1.3.0", "1.2.9", true}, {"1.10.0", "1.9.9", true}, {"1.3", "1.3.0", false},
		{"1.3.0", "1.3.0", false}, {"1.2.0", "1.3.0", false}, {"2.0.0", "1.99.99", true},
	}
	for _, c := range casos {
		if got := maisNova(c.a, c.b); got != c.want {
			t.Errorf("maisNova(%s,%s)=%v, queria %v", c.a, c.b, got, c.want)
		}
	}
}

func TestBaixarConferindo(t *testing.T) {
	corpo := []byte("instalador de teste")
	soma := sha256.Sum256(corpo)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { _, _ = w.Write(corpo) }))
	defer srv.Close()
	dir := t.TempDir()
	ok := filepath.Join(dir, "ok.exe")
	if err := baixarConferindo(srv.URL, hex.EncodeToString(soma[:]), ok); err != nil {
		t.Fatalf("download válido falhou: %v", err)
	}
	if b, _ := os.ReadFile(ok); string(b) != string(corpo) {
		t.Fatal("conteúdo diferente")
	}
	ruim := filepath.Join(dir, "ruim.exe")
	if err := baixarConferindo(srv.URL, "00"+hex.EncodeToString(soma[:])[2:], ruim); err == nil {
		t.Fatal("aceitou assinatura errada")
	}
	if _, err := os.Stat(ruim); err == nil {
		t.Fatal("deixou arquivo adulterado no disco")
	}
}
