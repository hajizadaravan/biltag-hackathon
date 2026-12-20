#!/bin/zsh
# Opens the demo build with a fresh data folder.
#   Demo.command            clean session, for the live adaptive lesson
#   Demo.command --seeded   one finished Python lesson and one lesson in progress
# The interface starts in Turkish and the teaching language on Auto. Both can be
# changed in Settings during the demo. A normal install is not affected.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
APP="$SCRIPT_DIR/dist/demo-v1/mac-arm64/Zehin.app"
EXEC="$APP/Contents/MacOS/Zehin"

SEEDED=0
for arg in "$@"; do
  case "$arg" in
    --seeded) SEEDED=1 ;;
    *) print -u2 "Unknown option: $arg"; exit 2 ;;
  esac
done

if [[ ! -x "$EXEC" ]]; then
  print -u2 "Demo app not found: $APP"
  print -u2 "Build it with: npm run demo:build"
  exit 1
fi

DEMO_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/learning-demo.XXXXXXXX")"
print '{"interfaceLanguage":"tr","defaultLearningLanguage":"auto"}' > "$DEMO_ROOT/languages.json"
unset ELECTRON_RUN_AS_NODE

print "App: $APP"
print "Built: $(stat -f '%Sm' -t '%Y-%m-%d %H:%M' "$APP/Contents/Resources/app.asar")"
print "Demo data directory: $DEMO_ROOT"

if (( SEEDED )); then
  export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
  print "Preparing lessons..."
  node "$SCRIPT_DIR/demo-seed.cjs" "$DEMO_ROOT" "$EXEC"
fi

export LEARNING_ROOT="$DEMO_ROOT"
exec "$EXEC"
