#!/usr/bin/env bash
set -euo pipefail

EXT_DEST="$HOME/.local/share/gnome-shell/extensions/jacobos-timer@local"

if command -v gnome-extensions >/dev/null 2>&1; then
  gnome-extensions disable jacobos-timer@local 2>/dev/null || true
fi

if [ -L "$EXT_DEST" ] || [ -e "$EXT_DEST" ]; then
  rm -rf "$EXT_DEST"
  echo "GNOME-Extension 'jacobos-timer@local' wurde entfernt."
else
  echo "Extension war nicht installiert ($EXT_DEST nicht gefunden)."
fi
