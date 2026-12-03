#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXT_SRC="$SCRIPT_DIR/jacobos-timer@local"
EXT_DIR="$HOME/.local/share/gnome-shell/extensions"
EXT_DEST="$EXT_DIR/jacobos-timer@local"

mkdir -p "$EXT_DIR"
ln -sfn "$EXT_SRC" "$EXT_DEST"
echo "Symlink erstellt: $EXT_DEST -> $EXT_SRC"

if command -v gnome-extensions >/dev/null 2>&1; then
  if gnome-extensions enable jacobos-timer@local 2>/dev/null; then
    echo "GNOME-Extension 'jacobos-timer@local' wurde aktiviert!"
  else
    echo ""
    echo "Hinweis: Die laufende GNOME-Shell-Session kennt die neue Extension noch nicht."
    echo "Bitte melde dich einmal kurz ab und wieder an (Wayland), und führe danach aus:"
    echo "  gnome-extensions enable jacobos-timer@local"
  fi
else
  echo "Hinweis: 'gnome-extensions' CLI nicht gefunden. Aktiviere 'JacobOS Focus Timer' über die Extensions-App nach einem Re-Login."
fi
