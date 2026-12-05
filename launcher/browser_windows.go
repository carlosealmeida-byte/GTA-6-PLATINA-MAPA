//go:build windows

package main

import (
	"fmt"
	"syscall"
	"unsafe"
)

// openBrowser abre a URL no navegador padrão pela função oficial do Windows (ShellExecuteW).
func openBrowser(url string) {
	shell32 := syscall.NewLazyDLL("shell32.dll")
	proc := shell32.NewProc("ShellExecuteW")
	verb, _ := syscall.UTF16PtrFromString("open")
	target, _ := syscall.UTF16PtrFromString(url)
	r, _, _ := proc.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	if r <= 32 {
		fmt.Println("Abra no navegador:", url)
	}
}
