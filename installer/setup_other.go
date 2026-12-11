//go:build !(windows && amd64)

package main

import (
	"fmt"
	"os"
)

// (Built elsewhere only so the shared part can be tested; the installer itself is for 64-bit Windows.)
func main() {
	fmt.Fprintln(os.Stderr, "This installer is for Windows.")
	os.Exit(1)
}
