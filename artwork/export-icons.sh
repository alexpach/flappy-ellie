#!/usr/bin/env bash
# Render artwork/ellie-icon.svg to opaque PNGs in public/. Run from project root.
# Needs Google Chrome (faithful SVG rendering) and ImageMagick.
set -euo pipefail
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p tmp/icon
"$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --user-data-dir="$PWD/tmp/icon/chrome" --window-size=1024,1024 \
    --screenshot="$PWD/tmp/icon/master.png" "file://$PWD/artwork/ellie-icon.svg"
for size in 32 180 192 512; do
    magick tmp/icon/master.png -filter Lanczos -resize "${size}x${size}" \
        -alpha off -strip "PNG24:public/ellie-$size.png"
done

# Leave room for circular and other launcher masks around the tail and beak.
magick public/ellie-512.png -virtual-pixel edge -distort SRT 0.68,0 \
    -alpha off -strip PNG24:public/ellie-maskable.png
