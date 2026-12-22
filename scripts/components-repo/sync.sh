#!/usr/bin/env bash
# Publishes the kit to github.com/Gildra-Foundation/components: export → compare with a clone → commit → push.
#
#   scripts/components-repo/sync.sh             at the end of a release
#   scripts/components-repo/sync.sh --dry-run   show what would change; no commit, no push
#   scripts/components-repo/sync.sh --no-check  skip the typecheck and the gallery build that run before the push
#
# Does nothing when the kit has not changed. Stops when the kit has uncommitted changes, when the export guard finds something
# that must not be published, when typecheck or gallery build fails, or when the push is refused. Needs `gh` with write access to the repository.
# COMPONENTS_REMOTE replaces the address (a local bare repository in tests), COMPONENTS_CLONE the clone's folder.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
remote="${COMPONENTS_REMOTE:-https://github.com/Gildra-Foundation/components.git}"
clone="${COMPONENTS_CLONE:-${XDG_CACHE_HOME:-$HOME/.cache}/gildra-components-repo}"
branch=main
dry=0 check=1
for argument in "$@"; do
  case "$argument" in
    --dry-run) dry=1 ;;
    --no-check) check=0 ;;
    *) echo "unknown option $argument" >&2; exit 2 ;;
  esac
done

inputs=(packages/atlas-ui apps/web/app/styles/atlas-theme.css scripts/components-repo LICENSE)
if [[ -n "$(git -C "$repo" status --porcelain -- "${inputs[@]}")" ]]; then
  echo "components sync: commit the kit first, the public commit names its revision:" >&2
  git -C "$repo" status --short -- "${inputs[@]}" >&2
  [[ $dry == 1 ]] || exit 1
fi
sha="$(git -C "$repo" rev-parse --short=12 HEAD)"

# Credentials of `gh` for this command only; nothing is written to the git configuration.
remote_git() { git -c credential.helper= -c credential.helper='!gh auth git-credential' "$@"; }

mkdir -p "$(dirname "$clone")"
exec 9>"$clone.lock"
flock -w 120 9 || { echo "components sync: another sync is running" >&2; exit 1; }

if [[ -d "$clone/.git" && "$(git -C "$clone" remote get-url origin)" == "$remote" ]]; then
  remote_git -C "$clone" fetch --quiet --prune origin
else
  rm -rf -- "$clone"
  remote_git clone --quiet "$remote" "$clone" 2> >(grep -v 'empty repository' >&2)
fi
if git -C "$clone" rev-parse --quiet --verify "origin/$branch" >/dev/null; then
  git -C "$clone" checkout --quiet --force -B "$branch" "origin/$branch"
else
  git -C "$clone" symbolic-ref HEAD "refs/heads/$branch"
fi

node "$here/export.mjs" --out "$clone" --strict
git -C "$clone" add --all
if git -C "$clone" diff --cached --quiet; then
  echo "components sync: nothing changed"
  exit 0
fi
git -C "$clone" diff --cached --shortstat
if [[ $dry == 1 ]]; then
  git -C "$clone" diff --cached --name-status
  exit 0
fi
if [[ $check == 1 ]]; then
  (cd "$clone" && npm ci --no-audit --no-fund --silent && npm run --silent typecheck && npm run --silent build)
fi

# The commit is public: it carries the GitHub account's private address, never the machine's git identity.
login="${COMPONENTS_GIT_NAME:-$(gh api user --jq .login)}"
address="${COMPONENTS_GIT_EMAIL:-$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')}"
git -C "$clone" -c user.name="$login" -c user.email="$address" commit --quiet -m "Sync from Gildra $sha"
remote_git -C "$clone" push --quiet origin "$branch"
echo "components sync: pushed $(git -C "$clone" rev-parse --short HEAD) (Gildra $sha)"
