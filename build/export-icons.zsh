#!/bin/zsh
set -euo pipefail

cd "${0:A:h}"
ictool="$(xcode-select -p)/../Applications/Icon Composer.app/Contents/Executables/ictool"
tmp=$(mktemp -d "${TMPDIR:-/tmp}/zehin-icons.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R Zehin.icon "$tmp/Icon.icon"
mkdir "$tmp/compiled" "$tmp/previews"

render() {
  local rendition=$1 points=$2 scale=$3 output=$4
  local -a tint=()
  if [[ $rendition == Tinted* ]]; then
    tint=(--tint-color 0.085 --tint-strength 0.42)
  fi
  "$ictool" "$tmp/Icon.icon" --export-image --output-file "$output" \
    --platform macOS --design-generation 27 --rendition "$rendition" \
    --width "$points" --height "$points" --scale "$scale" "${tint[@]}"
}

for variant in Default Dark ClearLight ClearDark TintedLight TintedDark; do
  render "$variant" 512 2 "$tmp/previews/$variant.png"
done

# Match electron-builder's catalog name and deployment target.
xcrun actool "$tmp/Icon.icon" --compile "$tmp/compiled" --app-icon Icon \
  --output-partial-info-plist "$tmp/info.plist" --output-format human-readable-text \
  --include-all-app-icons --standalone-icon-behavior all --target-device mac \
  --platform macosx --minimum-deployment-target 26.0

# Verify the native ICNS includes all standard and Retina sizes with macOS margins.
iconutil -c iconset -o "$tmp/check.iconset" "$tmp/compiled/Icon.icns"
for name in icon_{16x16,32x32,128x128,256x256,512x512}{,@2x}.png; do
  [[ -s "$tmp/check.iconset/$name" ]] || { print -u2 "Missing $name in Zehin.icns"; exit 1; }
done

# ICO stores a directory of offsets followed by the original PNGs.
for px in 16 32 48 64; do
  render Default "$px" 1 "$tmp/$px.png"
done
python3 - "$tmp" <<'PYTHON'
from pathlib import Path
from struct import pack
import sys

root = Path(sys.argv[1])
sizes = (16, 32, 48, 64)
directory = pack("<HHH", 0, 1, len(sizes))
images = b""
for size in sizes:
    png = (root / f"{size}.png").read_bytes()
    offset = 6 + 16 * len(sizes) + len(images)
    directory += pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(png), offset)
    images += png
(root / "favicon.ico").write_bytes(directory + images)
PYTHON

mkdir -p ../public ../dist/icon-previews
cp "$tmp/previews/Default.png" Zehin-1024.png
cp "$tmp/compiled/Icon.icns" Zehin.icns
cp "$tmp/favicon.ico" ../public/favicon.ico
cp "$tmp/previews/"*.png ../dist/icon-previews/
