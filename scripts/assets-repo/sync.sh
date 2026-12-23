#!/usr/bin/env bash
# Publishes the site's own artwork to github.com/Gildra-Foundation/asset: export, compare with a clone, commit, push.
#   scripts/assets-repo/sync.sh [--dry-run]
# What goes there is listed in sources.json. The repository is public: only artwork made for this site belongs in it.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
remote="${ASSETS_REMOTE:-https://github.com/Gildra-Foundation/asset.git}"
clone="${ASSETS_CLONE:-${XDG_CACHE_HOME:-$HOME/.cache}/gildra-asset-repo}"
# Credentials of `gh` for this command only; nothing is written to the git configuration.
remote_git() { git -c credential.helper= -c credential.helper='!gh auth git-credential' "$@"; }

mkdir -p "$(dirname "$clone")"
exec 9>"$clone.lock"
flock -w 120 9 || { echo "assets sync: another sync is running" >&2; exit 1; }
[[ -d "$clone/.git" ]] || remote_git clone --quiet "$remote" "$clone"
[[ "$(git -C "$clone" remote get-url origin)" == "$remote" ]] || { echo "assets sync: $clone belongs to another remote" >&2; exit 1; }
remote_git -C "$clone" fetch --quiet --prune origin
if git -C "$clone" rev-parse --quiet --verify origin/main >/dev/null; then git -C "$clone" checkout --quiet --force -B main origin/main; else git -C "$clone" symbolic-ref HEAD refs/heads/main; fi

node "$here/export.mjs" "$clone"
if grep -rlE '/home/[a-z]+/' "$clone" --exclude-dir=.git; then echo "assets sync: a file names a path of this machine" >&2; exit 1; fi
git -C "$clone" add --all
if git -C "$clone" diff --cached --quiet; then echo "assets sync: nothing changed"; exit 0; fi
git -C "$clone" diff --cached --shortstat
[[ "${1:-}" == --dry-run ]] && exit 0

# The commit is public: it carries the GitHub account's private address, never the machine's git identity.
login="$(gh api user --jq .login)"
address="$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
git -C "$clone" -c user.name="$login" -c user.email="$address" commit --quiet -m "Artwork of the site at $(git -C "$here" rev-parse --short=12 HEAD)"
remote_git -C "$clone" push --quiet origin main
echo "assets sync: pushed $(git -C "$clone" rev-parse --short HEAD)"
# The catalogue of the components shows this artwork: build it again.
[[ "$remote" == *Gildra-Foundation/asset.git ]] && gh workflow run ci.yml --repo Gildra-Foundation/components >/dev/null && echo "assets sync: components.wowarcana.com is being rebuilt"
exit 0
