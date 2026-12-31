#!/usr/bin/env bash
# Render artwork/ellie-icon.svg to opaque PNGs in public/. Run from project root.
# Needs Google Chrome (faithful SVG rendering) and ImageMagick.
set -euo pipefail
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p tmp/icon

render() { # svg png
    "$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
        --user-data-dir="$PWD/tmp/icon/chrome" --window-size=1024,1024 \
        --screenshot="$PWD/$2" "file://$PWD/$1"
}

shrink() { # png size output
    magick "$1" -filter Lanczos -resize "$2x$2" -alpha off -strip "PNG24:$3"
}

render artwork/ellie-icon.svg tmp/icon/master.png
for size in 32 180 192 512; do
    shrink tmp/icon/master.png "$size" "public/ellie-$size.png"
done

# Zoom out to leave room for circular launcher masks around the tail and beak.
sed 's/viewBox="0 0 1024 1024"/viewBox="-241 -241 1506 1506"/' \
    artwork/ellie-icon.svg >tmp/icon/maskable.svg
render tmp/icon/maskable.svg tmp/icon/maskable.png
shrink tmp/icon/maskable.png 512 public/ellie-maskable.png
