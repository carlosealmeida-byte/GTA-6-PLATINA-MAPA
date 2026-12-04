#!/usr/bin/env bash
# Atalho: a versão pessoal agora é gerada junto com a normal por tools/release.sh.
exec "$(dirname "$0")/release.sh" "$@"
