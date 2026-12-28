#!/bin/sh
# Builds dist/site/gen, the part of the website that makes maps from laser data. Run after `npm run build`.
#   sh tools/build_generator.sh [--models]      --models takes AutOmap's trained models along
# AutOmap comes from its own repository, always in the version below, so that changes there cannot change RouteLab.
# To move to a newer one: put its full commit id here, build, and run the tests in tests/generator.
# To try AutOmap from a folder on this computer: AUTOMAP_DIR=../automap npm run generator
set -eu
automap=https://github.com/runrah/automap.git
commit=31aa337c9a69571b62a14ddea5157b9727ded9e5   # AutOmap 0.12.1
root=$(cd "$(dirname "$0")/.." && pwd)
cache="$root/node_modules/.cache"
dir=${AUTOMAP_DIR:-$cache/automap-$commit}
if [ -z "${AUTOMAP_DIR-}" ] && [ ! -f "$dir/.complete" ]; then
  rm -rf "$dir"
  git init -q "$dir"
  git -C "$dir" fetch -q --depth 1 "$automap" "$commit"
  git -C "$dir" checkout -q --detach FETCH_HEAD
  touch "$dir/.complete"
fi
PYODIDE_CACHE="$cache" sh "$dir/browser/build.sh" "$root/dist/site/gen" "$@"
node "$root/tools/licences_page.mjs" "$root/dist/site/gen/licences.txt" generator
