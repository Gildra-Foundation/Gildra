"""Follow successful web deployments without reading secrets or touching the web stack."""
from pathlib import Path
import json
import re
import subprocess

repo = "Gildra-Foundation/Gildra"
branch = "desktop/gear-planner-windows"
state = Path("/var/lib/gildra-gear-sync")


def api(endpoint, *fields):
    # No GitHub access as root. No checkout or execution of deployed code.
    args = ["/usr/sbin/runuser", "-u", "friend", "--", "/home/friend/.local/bin/gh",
            "api", f"repos/{repo}/{endpoint}"]
    for field in fields:
        args += ["-f", field]
    return json.loads(subprocess.check_output(args, timeout=60) or b"null")


def current():
    template = '{{.State.Health.Status}} {{index .Config.Labels "org.opencontainers.image.revision"}}'
    result = subprocess.check_output(["/usr/bin/docker", "inspect", "gildra-web-1",
                                      "--format", template], text=True, timeout=15).strip()
    match = re.fullmatch("healthy ([a-f0-9]{40})", result)
    return match[1] if match else None


def read(name):
    file = state / name
    return file.read_text().strip() if file.exists() else ""


def save(name, value):
    temp = state / (name + ".tmp")
    temp.write_text(value + "\n")
    temp.replace(state / name)


def sync():
    sha = current()
    if not sha or sha == read("synced"):
        if read("candidate"):
            save("candidate", "")
        return
    if sha != read("candidate"):
        save("candidate", sha)
        print("Waiting for another healthy check", sha)
        return
    # Only published production commits can feed the Windows branch.
    if api(f"compare/{sha}...master?per_page=1")["status"] not in ("ahead", "identical"):
        raise RuntimeError("Deployment is not in published master")
    head = api("git/ref/heads/" + branch)["object"]["sha"]
    included = api(f"compare/{sha}...{head}?per_page=1")["status"] in ("ahead", "identical")
    if current() != sha:
        return
    if not included:
        # A merge conflict fails closed. Never force-push or overwrite a desktop change.
        response = api("merges", "base=" + branch, "head=" + sha,
                       "commit_message=Sync Gildra Gear with healthy production " + sha)
        print("Windows CI triggered", (response or {}).get("sha"))
    else:
        print("Production already included in desktop", sha)
    save("synced", sha)
    save("candidate", "")


if __name__ == "__main__":
    sync()
