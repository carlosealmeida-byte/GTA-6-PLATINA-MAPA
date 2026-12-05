//go:build !windows

package main

import (
	"fmt"
	"os/exec"
	"runtime"
)

func openBrowser(url string) {
	cmd := exec.Command("xdg-open", url)
	if runtime.GOOS == "darwin" {
		cmd = exec.Command("open", url)
	}
	if err := cmd.Start(); err != nil {
		fmt.Println("Abra no navegador:", url)
	}
}
