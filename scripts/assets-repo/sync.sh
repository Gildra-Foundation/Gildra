#!/usr/bin/env bash
# Publishes the site's own artwork to github.com/Gildra-Foundation/asset. Options and steps: scripts/public-repo/publish.sh.
# What goes there is listed in sources.json. The repository is public: only artwork made for this site belongs in it.
name=asset
inputs=(scripts/assets-repo)
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$here/../public-repo/publish.sh"
export_to() {
  node "$here/export.mjs" "$1"
  if grep -rlE '/home/[a-z]+/' "$1" --exclude-dir=.git; then echo "asset sync: a file names a path of this machine" >&2; exit 1; fi
}
# The catalogue of the components shows this artwork: build it again.
after_push() { gh workflow run ci.yml --repo Gildra-Foundation/components >/dev/null && echo "asset sync: components.wowarcana.com is being rebuilt"; }
publish "$@"
