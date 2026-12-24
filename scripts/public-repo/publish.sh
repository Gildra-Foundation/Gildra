# Publishes a part of this repository as a public one: export → compare with a clone → check → commit → push.
# Sourced by scripts/{components,assets,farsight}-repo/sync.sh, which set:
#   name        what the messages call it, and the repository under github.com/Gildra-Foundation
#   inputs      what goes there (paths): must be committed first, the public commit names its revision
#   export_to   function: writes the public files into a folder, fails when something must not be published
#   check_in    function (optional): checks run in the clone before the push
#
#   sync.sh             at the end of a release; does nothing when nothing changed
#   sync.sh --dry-run   show what would change; no commit, no push
#   sync.sh --no-check  skip check_in
# Needs `gh` with write access. PUBLIC_REMOTE replaces the address (a local bare repository in tests), PUBLIC_CLONE the clone's folder.
set -euo pipefail

repo="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
branch=main
# Credentials of `gh` for this command only; nothing is written to the git configuration.
remote_git() { git -c credential.helper= -c credential.helper='!gh auth git-credential' "$@"; }

publish() {
  local dry=0 check=1 argument
  for argument in "$@"; do
    case "$argument" in
      --dry-run) dry=1 ;;
      --no-check) check=0 ;;
      *) echo "unknown option $argument" >&2; exit 2 ;;
    esac
  done
  local remote="${PUBLIC_REMOTE:-https://github.com/Gildra-Foundation/$name.git}"
  local clone="${PUBLIC_CLONE:-${XDG_CACHE_HOME:-$HOME/.cache}/gildra-$name-repo}"

  if [[ -n "$(git -C "$repo" status --porcelain -- "${inputs[@]}")" ]]; then
    echo "$name sync: commit these first, the public commit names their revision:" >&2
    git -C "$repo" status --short -- "${inputs[@]}" >&2
    [[ $dry == 1 ]] || exit 1
  fi
  local sha; sha="$(git -C "$repo" rev-parse --short=12 HEAD)"

  mkdir -p "$(dirname "$clone")"
  exec 9>"$clone.lock"
  flock -w 120 9 || { echo "$name sync: another sync is running" >&2; exit 1; }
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

  export_to "$clone"
  git -C "$clone" add --all
  if git -C "$clone" diff --cached --quiet; then echo "$name sync: nothing changed"; return; fi
  git -C "$clone" diff --cached --shortstat
  if [[ $dry == 1 ]]; then git -C "$clone" diff --cached --name-status; return; fi
  if [[ $check == 1 ]] && declare -F check_in >/dev/null; then (cd "$clone" && check_in); fi

  # The commit is public: it carries the GitHub account's private address, never the machine's git identity.
  local login address
  login="$(gh api user --jq .login)"
  address="$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
  git -C "$clone" -c user.name="$login" -c user.email="$address" commit --quiet -m "Sync from Gildra $sha"
  remote_git -C "$clone" push --quiet origin "$branch"
  echo "$name sync: pushed $(git -C "$clone" rev-parse --short HEAD) (Gildra $sha)"
  if declare -F after_push >/dev/null; then after_push; fi
}
