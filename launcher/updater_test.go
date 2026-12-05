package main

import "testing"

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
