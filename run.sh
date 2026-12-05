#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if command -v nix >/dev/null 2>&1; then
  exec nix --extra-experimental-features "nix-command flakes" run .
else
  export GTK_MODULES="gail:atk-bridge"
  exec python3 "$DIR/main.py"
fi
