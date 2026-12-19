#!/bin/zsh
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
APP_DIR="$SCRIPT_DIR/dist/demo-v1/mac-arm64"
APP="$APP_DIR/Zehin.app"
if [[ ! -d "$APP" && -d "$APP_DIR/Learning.app" ]]; then
  APP="$APP_DIR/Learning.app"
fi

if [[ ! -d "$APP" ]]; then
  print -u2 "Demo app not found: $APP"
  exit 1
fi

DEMO_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/learning-demo.XXXXXXXX")"
print "Demo data directory: $DEMO_ROOT"
unset ELECTRON_RUN_AS_NODE
export LEARNING_ROOT="$DEMO_ROOT"
exec "$APP/Contents/MacOS/${APP:t:r}"
