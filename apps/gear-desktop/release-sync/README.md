# Production to Windows

The system timer on the Gildra host checks the health and OCI revision of
`gildra-web-1` twice, about two minutes apart. It accepts a SHA only if it is
in the published master history. GitHub merges that revision into
`desktop/gear-planner-windows` under the host's friend account. Already
included commits, including rollbacks, leave the desktop release unchanged.
The timer never writes to master, switches web images or deploys DEV.

The branch push starts gear-desktop.yml. Only a current branch head that
passes the Windows jobs can publish. If CI fails, rerun the failed jobs or
push a fix on the desktop branch. The marker tracks source integration,
not release success. If a merge conflicts, resolve it on the desktop branch.
The next timer tick will detect the included commit. Monitor with
`journalctl -u gildra-gear-sync.service` and GitHub Actions.

For host setup, run the tests, install sync.py as a root-owned file at
`/usr/local/lib/gildra-gear-sync/sync.py`, install the two units under
`/etc/systemd/system`, reload systemd and enable gildra-gear-sync.timer.
The friend account needs authenticated gh with merge permission. To stop
synchronization disable the timer with --now. State is under
`/var/lib/gildra-gear-sync`.
