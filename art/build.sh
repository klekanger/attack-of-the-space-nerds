#!/bin/sh
# Draws the artwork with Aseprite. Set ASEPRITE if the program is somewhere else.
# Usage: art/build.sh [group ...]   (ships, enemies, bosses, items, effects, backgrounds, screens)
set -e
ASEPRITE="${ASEPRITE:-$HOME/Development/aseprite/build/bin/aseprite}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ONLY="$(echo "$*" | tr ' ' ',')"
"$ASEPRITE" -b \
  --script-param root="$ROOT" \
  --script-param only="$ONLY" \
  ${PREVIEW:+--script-param preview="$PREVIEW"} \
  ${NAMES:+--script-param names="$NAMES"} \
  ${SCALE:+--script-param scale="$SCALE"} \
  --script "$ROOT/art/build.lua"
