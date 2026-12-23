#!/usr/bin/env python3
"""Release of one revision to wowarcana.com, web or API, end to end, without questions.

    python3 release.py <label> <worktree> <rev> <step>

steps: prepare | all | build | candidate | check | remove_candidate | deploy | observe | dev | api-prepare | api
  build      disk >= 25 GB, <rev> into the shared build checkout, pinned node image, docker build,
             build cache kept warm (no per-release prune); fails on a file pattern that makes
             later builds slow (see broad_patterns)
  candidate  run the image on 127.0.0.1:<port> next to production (read-only, own env)
  check      whole-site check of the candidate (site-check.cjs), fails on any problem; pictures of
             the pages with a problem only (SHOTS=1: of every page)
  deploy     prod locks, live == the image's base, deploy-web.sh (smoke, auto-rollback), verify
  observe    120 s of verify with the whole-site check of production running alongside, locks released
  all        build, candidate, check, remove_candidate, deploy, observe; one release at a time:
             a second `all` waits for the first and then checks that it still contains LIVE. It
             may build while the first is only being observed, and deploys after that observation
  prepare    build, candidate, check, remove_candidate ahead of the release, production untouched.
             Start it as soon as the release branch is committed: `all` of the same label and
             revision then only deploys and observes, as long as LIVE is still the same, the
             markers and the checker did not change, and the check is under 12 h old
  api-prepare  the API image of <rev>, go vet and go test beside it, then a candidate: the same
             answers as the live API and the whole-site check of the live web on top of it.
             Refuses a revision that touches migrations or the goose/river versions: the
             database is not part of this path
  api        api-prepare unless it is done, deploy-api.sh (no gap, auto-rollback), verify, observe
  dev        build <rev> for dev.wowarcana.com from the same checkout and cache and switch its web
             container; the previous image comes back if the new one does not become healthy

Runs as debian; docker and /opt/gildra go through `sudo -n`. State lives in
/home/debian/gildra-releases/<label>/ (candidate.json, deploy-plan.json, checks, reports,
timings.json: seconds per step; build-phases.json: lock wait, checkout, docker build, compile and
page generation).
Optional <state>/checks.tsv: one "path<TAB>substring" per line, checked on the candidate and on
production after the deploy (markers of this release, e.g. "/ru/wow/auction\tdata-auction-hub").
Rollback: the printed /opt/gildra/<label>-previous.env (deploy-web.sh rolls back by itself on failure).
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import datetime, fcntl, hashlib, json, os, re, secrets, shutil, socket, subprocess, sys, time

HERE = Path(__file__).resolve().parent
TEAM = '/home/debian/.codex/skills/gildra-engineering-symbiosis/scripts/team_state.py'
REMOTE = 'git@github.com:Gildra-Foundation/Gildra.git'
NODE = os.path.expanduser('~/.local/node-v22.23.2/bin')
PINNED = 'node@sha256:b6f26b36c8ff49624cfdac716b8ea1138d606df02586a77d364bb5536a634f85'
MANIFEST = '/opt/gildra/current-release.env'
MIN_FREE_GB = 25
# Shared by every release. BuildKit keys its copy of the build context by the directory name and
# resends only files whose time or size changed, so the checkout keeps one path and git rewrites
# only what differs from the previous build.
BUILD = Path('/home/debian/gildra-releases/.build')
SRC = BUILD / 'gildra-web-src'
# Do not prune after releases: that evicts reusable layers/cache mounts and
# adds cleanup latency. Host GC and the existing disk preflight bound usage.

label, worktree, rev_arg, step = (sys.argv[1:5] + [None] * 4)[:4]
if not step:
    sys.exit(__doc__)
assert re.fullmatch(r'[a-z0-9][a-z0-9-]{2,60}', label), 'label: lowercase-dashes, e.g. auction-filters-20261028'
STATE = Path('/home/debian/gildra-releases') / label
STATE.mkdir(parents=True, exist_ok=True)
SESSION = label + '-release'
CANDIDATE = 'gildra-candidate-' + label


def run(args, **kw):
    return subprocess.check_output(args, text=True, timeout=kw.pop('timeout', 300), **kw)


def docker(*args, **kw):
    return run(['sudo', '-n', 'docker', *args], **kw)


def inspect(name):
    return json.loads(docker('inspect', name))[0]


def sha(b):
    return hashlib.sha256(b).hexdigest()


def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')


def save(name, data):
    (STATE / name).write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def read(name):
    return json.loads((STATE / name).read_text())


def git(*args):
    return run(['git', '-C', worktree, *args]).strip()


def manifest():
    return run(['sudo', '-n', 'cat', MANIFEST])


def free_gb():
    return shutil.disk_usage('/').free / 1e9


def team(*args):
    env = {**os.environ, 'CODEX_PROJECT_REMOTE': REMOTE}
    return subprocess.run(['python3', TEAM, *args], cwd=worktree, env=env, text=True, capture_output=True, timeout=60)


def checks():
    f = STATE / 'checks.tsv'
    if not f.exists():
        return []
    return [tuple(line.split('\t', 1)) for line in f.read_text().splitlines() if '\t' in line and not line.startswith('#')]


# GATE: what is checked before the deploy (on the candidate) and after it (on production, during
# observation, without screenshots). fast (default): every template once before and once after —
# together English at 1440 and Russian at 390 for each. half: both of those before, the other two
# variants after. full: all four before. Use half or full for releases that touch shared layout.
GATES = {'fast': ('one', 'other'), 'half': ('half', 'rest'), 'full': ('full', 'rest')}
GATE = GATES[os.environ.get('GATE', 'fast')]


def site_check(base, out, matrix='full', shots='0'):
    out = Path(out)
    shutil.rmtree(out / 'shots', ignore_errors=True)  # pictures of an earlier attempt are not of this one
    out.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, 'BASE': base, 'OUT': str(out), 'MATRIX': matrix, 'SHOTS': shots,
           'PATH': NODE + ':' + os.environ['PATH']}
    script = str(HERE / 'site-check.cjs')
    for cmd in ['discover', 'capture']:
        # The slowest real check (GATE=full) takes about 5 minutes; a hung one must not hold the queue for an hour.
        subprocess.run(['node', script, cmd], cwd='/home/debian/Gildra-atlas', env=env, check=True, timeout=1200,
                       stdout=open(out / (cmd + '.log'), 'w'), stderr=subprocess.STDOUT)
    res = subprocess.run(['node', script, 'summary'], cwd='/home/debian/Gildra-atlas', env=env, text=True, capture_output=True)
    (out / 'summary.txt').write_text(res.stdout + res.stderr)
    print(res.stdout.strip())
    if res.returncode:
        sys.exit(f'site check failed: {out}/summary.txt, shots in {out}/shots')


def checkout(rev):
    common = git('rev-parse', '--path-format=absolute', '--git-common-dir')
    env = {**os.environ, 'GIT_DIR': common, 'GIT_WORK_TREE': str(SRC), 'GIT_INDEX_FILE': str(BUILD / 'index')}
    for _ in range(2):
        SRC.mkdir(parents=True, exist_ok=True)
        subprocess.run(['git', 'read-tree', '--reset', '-u', rev], env=env, cwd=SRC, check=True, timeout=1800)
        subprocess.run(['git', 'update-index', '-q', '--refresh'], env=env, cwd=SRC, timeout=600)
        changed = subprocess.run(['git', 'diff-files', '--quiet'], env=env, cwd=SRC, timeout=600).returncode
        extra = subprocess.check_output(['git', 'ls-files', '--others'], env=env, cwd=SRC, text=True, timeout=600)
        if not changed and not extra:
            return
        # Someone touched the checkout: start from an empty one.
        shutil.rmtree(SRC)
        (BUILD / 'index').unlink(missing_ok=True)
    sys.exit(f'{SRC} does not match {rev[:8]} after a clean checkout')


def seconds(text):
    """'850ms', '22.5s', '12.0min' from the next build log, in seconds."""
    value, unit = re.fullmatch(r'([\d.]+)(ms|s|min)', text).groups()
    return round(float(value) * {'ms': 0.001, 's': 1, 'min': 60}[unit], 1)


def build_report(log):
    """Compile and page generation time, and the file patterns Turbopack calls overly broad."""
    report = {}
    for name, pattern in [('compile', r'Compiled successfully in ([\d.]+(?:ms|s|min))'),
                          ('pages', r'Generating static pages[^\n]*\(\d+/\d+\) in ([\d.]+(?:ms|s|min))')]:
        found = re.findall(pattern, log)
        if found:
            report[name] = seconds(found[-1])
    broad = re.findall(r'(\./\S+:\d+):\d+\n(?:#\d+ [\d.]+ )?Warning: The file pattern [^\n]* matches (\d+) files', log)
    report['broad_patterns'] = sorted({f'{where} ({count} files)' for where, count in broad})
    return report


def contains(rev, live_rev):
    """Whether the release holds what runs now. The authors of old commits were rewritten on 2026-12-23, so a running
    image may carry a hash that is no longer in master: a commit of the release with exactly the same files counts too."""
    if subprocess.run(['git', '-C', worktree, 'merge-base', '--is-ancestor', live_rev, rev]).returncode == 0:
        return True
    tree = git('rev-parse', f'{live_rev}^{{tree}}').strip()
    return tree in git('log', '-4000', '--format=%T', rev).split()


def live_base(rev):
    """Production web right now; the release must contain its revision."""
    live = inspect('gildra-web-1')
    live_rev = (live['Config'].get('Labels') or {}).get('org.opencontainers.image.revision', '')
    if live_rev:
        assert contains(rev, live_rev), \
            f'{rev[:8]} does not contain LIVE {live_rev[:8]}: rebase on LIVE first'
    return live, live_rev


def build_key(rev, live):
    allowed = {'PLAUSIBLE_SCRIPT_URL', 'PLAUSIBLE_API_URL', 'PLAUSIBLE_SITE_DOMAIN', 'NEXT_PUBLIC_SENTRY_DSN'}
    env = {k: v for item in live['Config']['Env'] for k, v in [item.split('=', 1)] if k in allowed}
    return env, sha(json.dumps({'revision': rev, 'node': PINNED, 'env': env,
                                'recipe': sha(Path(__file__).read_bytes())}, sort_keys=True).encode())


def reuse_candidate(rev, live, key):
    """Reuse only the exact recorded image and inputs, never a mutable tag alone."""
    if not (STATE / 'candidate.json').exists():
        return False
    info = read('candidate.json')
    if (info.get('revision') != rev or info.get('build_key') != key
            or info.get('previous_image') != live['Image']):
        return False
    try:
        image = json.loads(docker('image', 'inspect', info['image']))[0]
    except subprocess.CalledProcessError:
        return False
    labels = image['Config'].get('Labels') or {}
    if (image['Id'] != info.get('image_id')
            or labels.get('org.opencontainers.image.revision') != rev
            or labels.get('net.gildra.patch') != label):
        return False
    print('Reusing verified image ' + info['image'])
    return True


def build_plan(available_mb, throttled):
    """Prerender workers, and whether the type check runs beside next build or before it.

    The build step peaks at about 2.1 GB plus 0.4 GB for each worker over two, the type check at
    about 3.5 GB. The host guard (gildra-build-guard) kills the largest step below 2.3 GB of free
    memory, so what is left after the peak must stay clear of that."""
    if throttled or available_mb < 6500:
        return 2, False
    if available_mb < 8000:
        return 4, False
    return 6, available_mb >= 11000


def host_capacity():
    available = int(re.search(r'MemAvailable:\s+(\d+)', Path('/proc/meminfo').read_text())[1]) // 1024
    try:
        throttled = time.time() - Path('/run/gildra-pressure/busy').stat().st_mtime < 35
    except OSError:
        throttled = False
    return available, throttled


def docker_build(image, rev, env, labels, log_name):
    """Build SRC as <image>; the caller holds the build lock. Returns seconds and the plan used."""
    dockerfile = (SRC / 'Dockerfile').read_text()
    assert 'FROM node:22.23.2-alpine' in dockerfile, 'Dockerfile base changed: update PINNED'
    (STATE / 'Dockerfile.pinned').write_text(dockerfile.replace('FROM node:22.23.2-alpine', 'FROM ' + PINNED))
    # The map tiles come from a prebuilt image keyed by their git tree and stay out of the context.
    extra = []
    if 'FROM scratch AS maps' in dockerfile:
        tiles = 'gildra-web-maps:' + git('rev-parse', rev + ':apps/web/public/maps')[:16]
        if subprocess.run(['sudo', '-n', 'docker', 'image', 'inspect', tiles], capture_output=True).returncode:
            subprocess.run(['sudo', '-n', 'docker', 'build', '-q', '-t', tiles, '-f', '-', str(SRC / 'apps/web/public/maps')],
                           input='FROM scratch\nCOPY . /\n', text=True, check=True, timeout=1800)
        ignore = (SRC / '.dockerignore').read_text() if (SRC / '.dockerignore').exists() else ''
        (STATE / 'Dockerfile.pinned.dockerignore').write_text(ignore.rstrip('\n') + '\napps/web/public/maps\n')
        extra = ['--build-context', 'maps=docker-image://' + tiles]
    available, throttled = host_capacity()
    workers, parallel = build_plan(available, throttled)
    plan = {'available_mb': available, 'throttled': throttled, 'workers': workers, 'parallel_typecheck': parallel}
    print(f'build plan: {plan}', flush=True)
    args = ['build', '--progress=plain', '-f', str(STATE / 'Dockerfile.pinned'), *extra,
            '--build-arg', f'GILDRA_BUILD_CPUS={workers}']  # 1619 pages: 27 s with 6 workers, 41 s with 2
    for k, v in sorted(env.items()):
        args += ['--build-arg', f'{k}={v}']
    # zstd level 3 instead of gzip for the new layers (≈400 MB a release): seconds instead of ~20 s.
    whole = [*args, '--output', f'type=image,name={image},compression=zstd,compression-level=3']
    for label_ in labels:
        whole += ['--label', label_]
    started = time.monotonic()
    with open(STATE / log_name, 'w') as log:
        # Short of memory: the type check first, on its own; the whole build then finds it cached.
        for command in ([] if parallel else [[*args, '--output', 'type=cacheonly', '--target', 'typecheck']]) + [whole]:
            subprocess.run(['sudo', '-n', 'docker', *command, str(SRC)], check=True, timeout=2400, stdout=log, stderr=subprocess.STDOUT)
            log.flush()
    return round(time.monotonic() - started, 3), plan


def build_lock():
    BUILD.mkdir(parents=True, exist_ok=True)
    lock = open(BUILD / 'lock', 'w')
    waiting = time.monotonic()
    fcntl.flock(lock, fcntl.LOCK_EX)  # one build at a time: the checkout is shared
    return lock, round(time.monotonic() - waiting, 3)


def build():
    rev = git('rev-parse', rev_arg)
    assert free_gb() >= MIN_FREE_GB, f'{free_gb():.1f} GB free < {MIN_FREE_GB}: wait (catalog import / other builds) or free space'
    assert not git('status', '--porcelain', '--untracked-files=no'), 'worktree has uncommitted changes: commit first'
    live, live_rev = live_base(rev)
    env, key = build_key(rev, live)
    # A finished image of this label needs no checkout: do not queue behind someone else's build.
    if reuse_candidate(rev, live, key):
        save('build-phases.json', {'lock_wait': 0.0, 'reused': True})
        return
    lock, waited = build_lock()
    phases = {'lock_wait': waited}
    # Production may have moved while this build waited: fail now, not after the build.
    live, live_rev = live_base(rev)
    env, key = build_key(rev, live)
    started = time.monotonic()
    checkout(rev)
    phases['checkout'] = round(time.monotonic() - started, 3)
    image = f'gildra-web:{label}-{rev[:12]}'
    phases['docker_build'], phases['plan'] = docker_build(
        image, rev, env, ['org.opencontainers.image.revision=' + rev, 'net.gildra.patch=' + label], 'build.log')
    lock.close()
    phases.update(build_report((STATE / 'build.log').read_text(errors='replace')))
    save('build-phases.json', {**phases, 'reused': False})
    # Such a pattern re-reads every matched file when any of them changes: with public/ (129 000
    # files) each release that touched an asset compiled for 12-15 minutes (2026-11-11).
    assert not phases['broad_patterns'] or os.environ.get('ALLOW_BROAD_PATTERNS') == '1', \
        'file pattern too broad, later builds will take minutes: ' + ', '.join(phases['broad_patterns']) + \
        '. Mark the path with /* turbopackIgnore: true */ (see apps/web/lib/og/atlasOg.tsx), commit and build again'
    info = json.loads(docker('image', 'inspect', image))[0]
    rec = {'image': image, 'image_id': info['Id'], 'revision': rev, 'previous_image': live['Image'],
           'previous_revision': live_rev, 'build_key': key, 'built_at': utc(), 'free_gb_after': round(free_gb(), 1)}
    save('candidate.json', rec)
    print(json.dumps(rec, indent=1))
    if phases.get('compile', 0) > 180:
        # Warm compile is 12-40 s, cold about 100 s: longer means the build cache was lost or the host is busy.
        print(f"slow compile: {phases['compile']:.0f} s (usual 12-40 s), see {STATE}/build.log")


PREPARED_HOURS = 12


def checker():
    """What the candidate was checked with: the gate, the markers of the release, the checker itself."""
    markers = STATE / 'checks.tsv'
    return {'gate': GATE[0], 'markers': sha(markers.read_bytes()) if markers.exists() else '',
            'checker': sha((HERE / 'site-check.cjs').read_bytes())}


def fresh(name, image_id):
    """<name> records a clean check of exactly this image with today's checker, not long ago."""
    if not (STATE / name).exists():
        return False
    record = read(name)
    age = datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(record['at'])
    return record['image_id'] == image_id and record['checker'] == checker() and age.total_seconds() < PREPARED_HOURS * 3600


def prepared():
    """`prepare` of this label already built and checked what is about to be released."""
    if not (STATE / 'checked.json').exists():
        return False
    rev = git('rev-parse', rev_arg)
    live, _ = live_base(rev)
    _, key = build_key(rev, live)
    return reuse_candidate(rev, live, key) and fresh('checked.json', read('candidate.json')['image_id'])


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    return port


def run_web_candidate(live, image, api=None):
    """<image> as a second web container on 127.0.0.1:<port>, reading the production API or <api>."""
    port = free_port()
    allowed = {'API_INTERNAL_URL', 'CATALOG_ACCESS_MODE', 'WOW_META_API_ENABLED'}
    env = {k: v for i in live['Config']['Env'] for k, v in [i.split('=', 1)] if k in allowed}
    env.update(SITE_PUBLIC_ORIGIN=f'http://127.0.0.1:{port}', AUTH_SECRET=secrets.token_urlsafe(48), AUTH_URL=f'http://127.0.0.1:{port}',
               BATTLENET_CLIENT_ID='local-verification', BATTLENET_CLIENT_SECRET='local-verification', SENTRY_TRACES_SAMPLE_RATE='0',
               PLAUSIBLE_SCRIPT_URL='', PLAUSIBLE_API_URL='', PLAUSIBLE_SITE_DOMAIN='')
    if api:
        env['API_INTERNAL_URL'] = api
    subprocess.run(['sudo', '-n', 'docker', 'rm', '-f', CANDIDATE], capture_output=True)
    docker('run', '-d', '--name', CANDIDATE, '--label', 'net.gildra.owner=' + SESSION, '--network', 'gildra_default', '--read-only',
           '--cap-drop=ALL', '--security-opt', 'no-new-privileges:true', '--memory', '2g', '--cpus', '4',
           '--tmpfs', '/tmp:rw,nosuid,nodev,size=64m', '--tmpfs', '/app/.next/cache:rw,nosuid,nodev,size=128m',
           '--env-file', '/dev/stdin', '-p', f'127.0.0.1:{port}:3000', image,
           input='\n'.join(f'{k}={v}' for k, v in env.items()) + '\n')
    wait_for(f'http://127.0.0.1:{port}/ru', CANDIDATE)
    return port


def wait_for(url, name):
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        if subprocess.run(['curl', '-sf', '--max-time', '20', '-o', '/dev/null', url], timeout=30).returncode == 0:
            return
        time.sleep(0.5)
    sys.exit(f'{name} did not answer {url} in 180 s: ' + docker('logs', '--tail', '40', name, stderr=subprocess.STDOUT))


def candidate():
    info = read('candidate.json')
    info['candidate_port'] = run_web_candidate(inspect('gildra-web-1'), info['image'])
    save('candidate.json', info)


def marker_check(base, curl_extra=()):
    bad = []
    for path, needle in checks():
        body = subprocess.run(['curl', '-s', '--max-time', '30', *curl_extra, base + path], capture_output=True, text=True).stdout
        if needle not in body:
            bad.append(f'{path} lacks {needle!r}')
    return bad


def check():
    info = read('candidate.json')
    base = f"http://127.0.0.1:{info['candidate_port']}"
    bad = marker_check(base)
    assert not bad, bad
    # Pictures only of the pages with a problem: a third of the check was spent on the rest.
    # SHOTS=1 pictures every page (a visual review of the candidate).
    site_check(base, STATE / 'candidate-check', GATE[0], os.environ.get('SHOTS', 'problems'))
    save('checked.json', {'image_id': info['image_id'], 'checker': checker(), 'at': utc()})


def remove_candidate(name=CANDIDATE):
    row = inspect(name)
    assert row['Config']['Labels'].get('net.gildra.owner') == SESSION
    docker('rm', '-f', name)
    print('candidate removed')


SERVICE = 'api' if step.startswith('api') else 'web'
LOCKS = ['prod:production', 'service:' + SERVICE, 'service:nginx']
LIVE = f'gildra-{SERVICE}-1'
PREFIX = SERVICE.upper() + '_'
RECORD = 'candidate.json' if SERVICE == 'web' else 'api-candidate.json'
PLAN = 'deploy-plan.json' if SERVICE == 'web' else 'api-deploy-plan.json'


def claim():
    team('register', '--session', SESSION, '--branch', git('rev-parse', '--abbrev-ref', 'HEAD'), '--scope', f'{SERVICE}-only release {label}', '--ttl', '7200')
    for r in LOCKS:
        res = team('claim', '--session', SESSION, '--resource', r, '--reason', f'{SERVICE}-only release {label}', '--ttl', '3600')
        if res.returncode:
            unlock()
            sys.exit(f'{r} is held by someone else, try later:\n{res.stdout}{res.stderr}')


def unlock():
    for r in LOCKS:
        team('unlock', '--session', SESSION, '--resource', r)
    team('release-session', '--session', SESSION)


def identity(row):
    host = {k: row['HostConfig'].get(k) for k in ['ReadonlyRootfs', 'Memory', 'NanoCpus', 'CapDrop', 'SecurityOpt', 'Tmpfs', 'PortBindings']}
    # Docker lists the same mounts in a different order after a container is recreated.
    mounts = sorted(row['Mounts'], key=lambda mount: json.dumps(mount, sort_keys=True))
    return {'env': sha(json.dumps(sorted(row['Config']['Env'])).encode()), 'mounts': mounts, 'host': host,
            'networks': sorted(row['NetworkSettings']['Networks'])}


def deploy():
    info = read(RECORD)
    claim()
    try:
        live = inspect(LIVE)
        assert live['State']['Health']['Status'] == 'healthy', f'production {SERVICE} is not healthy'
        prev = re.findall(rf'^{PREFIX}IMAGE=(.+)$', manifest(), re.M)
        assert len(prev) == 1
        assert json.loads(docker('image', 'inspect', prev[0]))[0]['Id'] == live['Image'] == info['previous_image'], \
            'LIVE changed since this image was built: rebase on the new LIVE and run build again'
        backup = f'/opt/gildra/{label}-previous.env'
        assert subprocess.run(['sudo', '-n', 'test', '-e', backup]).returncode != 0, f'{backup} exists: label already released, pick a new label'
        plan = {'image': info, 'previous_ref': prev[0], 'runtime_identity': identity(live), 'manifest_sha256': sha(manifest().encode()),
                'backup': backup, 'at': utc()}
        save(PLAN, plan)
        tsv = STATE / 'checks.tsv'
        markers = [str(tsv) if tsv.exists() else '/dev/null'] if SERVICE == 'web' else []
        subprocess.run(['sudo', '-n', 'bash', str(HERE / f'deploy-{SERVICE}.sh'), info['image'], label, prev[0], *markers],
                       check=True, timeout=900)
        verify()
    except BaseException:
        unlock()
        raise
    print(f'LIVE {info["image"]}; rollback: {backup}')


def verify():
    plan = read(PLAN)
    info = read(RECORD)
    live = inspect(LIVE)
    assert live['Image'] == info['image_id'] and live['State']['Health']['Status'] == 'healthy' and live['RestartCount'] == 0
    assert identity(live) == plan['runtime_identity'], f'{SERVICE} runtime config changed'
    before = run(['sudo', '-n', 'cat', plan['backup']]).splitlines()
    after = manifest().splitlines()
    assert [x for x in before if not x.startswith(PREFIX)] == [x for x in after if not x.startswith(PREFIX)], 'manifest lines of other services changed'
    bad = marker_check('https://wowarcana.com', ['--cacert', str(HERE / 'origin-ca.pem'), '--resolve', 'wowarcana.com:443:127.0.0.1'])
    assert not bad, bad
    logs = docker('logs', '--since', live['State']['StartedAt'], '--tail', '500', LIVE, stderr=subprocess.STDOUT)
    fatal = {p: logs.count(p) for p in ['FATAL', 'panic:', 'Uncaught', 'UnhandledPromiseRejection', 'TypeError:']}
    assert sum(fatal.values()) == 0, fatal


def observe(checked=lambda: None):
    """checked() is called when the site check is over and only the quiet watching remains."""
    claim()  # renews the locks of deploy, or takes them when the step runs on its own
    with ThreadPoolExecutor(1) as pool:
        shots = pool.submit(site_check, 'https://wowarcana.com', STATE / 'production-check', GATE[1], '0')
        shots.add_done_callback(lambda done: done.exception() or checked())
        try:
            start = time.monotonic()
            while time.monotonic() - start < 120:
                verify()
                time.sleep(15)
            verify()
            print('PASS 120 s observation')
        finally:
            unlock()
        shots.result()
    save('released.json' if SERVICE == 'web' else 'api-released.json', {**read(RECORD), 'released_at': utc(), 'rollback': read(PLAN)['backup']})


def timed(fn, name=None):
    start = time.monotonic()
    try:
        return fn()
    finally:
        f = STATE / 'timings.json'
        save('timings.json', {**(read('timings.json') if f.exists() else {}), name or fn.__name__: round(time.monotonic() - start)})


def queue(name='release.lock'):
    """One release at a time. release.lock: from the build to the end of the production site check;
    production.lock: from the deploy to the end of observation."""
    BUILD.mkdir(parents=True, exist_ok=True)
    path = BUILD / name
    lock = open(path, 'a+')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print('waiting for the release in progress: ' + path.read_text().strip(), flush=True)
        fcntl.flock(lock, fcntl.LOCK_EX)
    lock.seek(0)
    lock.truncate()
    lock.write(f'{label} pid {os.getpid()} since {utc()}\n')
    lock.flush()
    return lock


def prepare_web():
    timed(build); timed(candidate)
    try:
        timed(check)
    finally:
        remove_candidate()


def prepare():
    """Build and check ahead: one release at a time, so a release started meanwhile waits for it."""
    timed(queue)
    prepare_web()
    print(f'{label} is ready: `all` now only deploys it')


def release(is_ready, get_ready):
    held = timed(queue)
    if is_ready():
        print('built and checked ahead: deploying', flush=True)
    else:
        get_ready()
    production = queue('production.lock')  # the previous release may still be observed; both end with the process
    timed(deploy)

    def observe_and_let_the_next_build():
        observe(held.close)
    timed(observe_and_let_the_next_build, 'observe')
    production.close()


def all_steps():
    release(prepared, prepare_web)


DEV = '/opt/wowarcana-dev'


def dev():
    """Build <rev> with the dev arguments and switch only the web container of the dev site."""
    rev = git('rev-parse', rev_arg)
    assert free_gb() >= MIN_FREE_GB, f'{free_gb():.1f} GB free < {MIN_FREE_GB}'
    assert not git('status', '--porcelain', '--untracked-files=no'), 'worktree has uncommitted changes: commit first'
    lock, waited = build_lock()
    phases = {'lock_wait': waited}
    started = time.monotonic()
    checkout(rev)
    phases['checkout'] = round(time.monotonic() - started, 3)
    # Dev has no analytics and no client error reports (see /opt/wowarcana-dev/README.md).
    env = {'PLAUSIBLE_SCRIPT_URL': '', 'PLAUSIBLE_API_URL': '', 'PLAUSIBLE_SITE_DOMAIN': '', 'NEXT_PUBLIC_SENTRY_DSN': '',
           'GILDRA_DEV_DUNGEON_PREVIEWS': '1'}
    image = f'wowarcana-dev-web:{label}-{rev[:12]}'
    phases['docker_build'], phases['plan'] = docker_build(image, rev, env, ['org.opencontainers.image.revision=' + rev], 'dev-build.log')
    phases.update(build_report((STATE / 'dev-build.log').read_text(errors='replace')))
    lock.close()
    started = time.monotonic()
    result = subprocess.run(['sudo', '-n', 'bash', str(HERE / 'switch-dev-web.sh'), image, rev, DEV], timeout=600)
    phases['switch'] = round(time.monotonic() - started, 3)
    save('dev-phases.json', phases)
    if result.returncode:
        sys.exit('dev was not switched')
    print(json.dumps({'image': image, 'revision': rev, **phases}, indent=1))


API_CANDIDATE = CANDIDATE + '-api'
GO = os.path.expanduser('~/.local/go1.26.6/bin')
# What the site reads from the API, without a parameter taken from the data.
API_PATHS = [
    '/livez', '/readyz', '/v1/game/products', '/v1/game/entity-types', '/v1/game/coverage',
    '/v1/game/source-policies', '/v1/game/relation-types', '/v1/library/datasets', '/v1/game/entities?limit=5',
    '/v1/game/entity-summaries?limit=5', '/v1/meta/wow/tier-list', '/v1/meta/wow/tier-list/sim',
    '/v1/meta/wow/tier-list/contexts', '/v1/meta/wow/tier-list/sources', '/v1/meta/wow/mythic-plus/meta',
    '/v1/meta/wow/mythic-plus/stats', '/v1/meta/wow/mythic-plus/comps', '/v1/meta/wow/mythic-plus/leaderboard',
    '/v1/meta/wow/mythic-plus/runs', '/v1/platform/home', '/v1/wow/transmog/sets/3871',
    '/genshin-impact/v1/status', '/league-of-legends/v1/status',
]


# Answers the API keeps in memory: a fresh container gives 503 until they are loaded. deploy-api.sh
# waits for the same path before production relies on the new container.
API_WARM = '/v1/wow/transmog/sets?limit=1'


def api_base(rev):
    """The live API; the release must contain it and must not need anything from the database."""
    live = inspect('gildra-api-1')
    live_rev = live['Config']['Labels'].get('org.opencontainers.image.revision', '')
    assert live_rev and contains(rev, live_rev), \
        f'{rev[:8]} does not contain the LIVE API {live_rev[:8]}: rebase on it first'
    schema = git('diff', '--name-only', live_rev, rev, '--', 'backend/migrations', 'backend/entrypoint.sh')
    assert not schema, 'changes the database, use the full release:\n' + schema
    versions = [sorted(re.findall(r'github\.com/(?:pressly/goose|riverqueue)/\S+ v\S+', git('show', f'{r}:backend/go.mod'))) for r in (live_rev, rev)]
    assert versions[0] == versions[1], 'goose or river changed and may migrate the database: use the full release'
    assert 'GILDRA_API_JOBS' in git('show', rev + ':backend/internal/config/config.go'), 'a second copy of this API would run background jobs'
    return live, live_rev


def api_prepared():
    rev = git('rev-parse', rev_arg)
    live, _ = api_base(rev)
    if not (STATE / 'api-candidate.json').exists():
        return False
    info = read('api-candidate.json')
    known = subprocess.run(['sudo', '-n', 'docker', 'image', 'inspect', '--format', '{{.Id}}', info['image']], capture_output=True, text=True).stdout.strip()
    return (info['revision'] == rev and info['previous_image'] == live['Image'] and known == info['image_id']
            and fresh('api-checked.json', info['image_id']))


def api_tests():
    """go vet and every unit test of <rev>; the host's Go cache reruns only what the change touches."""
    env = {**os.environ, 'PATH': GO + ':' + os.environ['PATH']}
    with open(STATE / 'api-test.log', 'w') as log:
        for command in (['go', 'vet', './...'], ['go', 'test', './...']):
            subprocess.run(command, cwd=SRC / 'backend', env=env, check=True, timeout=1200, stdout=log, stderr=subprocess.STDOUT)


def api_build():
    rev = git('rev-parse', rev_arg)
    assert free_gb() >= MIN_FREE_GB, f'{free_gb():.1f} GB free < {MIN_FREE_GB}'
    assert not git('status', '--porcelain', '--untracked-files=no'), 'worktree has uncommitted changes: commit first'
    lock, _ = build_lock()
    live, live_rev = api_base(rev)
    checkout(rev)
    image = f'gildra-api:{label}-{rev[:12]}'
    with ThreadPoolExecutor(1) as pool:
        tests = pool.submit(timed, api_tests)
        with open(STATE / 'api-build.log', 'w') as log:
            subprocess.run(['sudo', '-n', 'docker', 'build', '--progress=plain', '-t', image, '--label', 'org.opencontainers.image.revision=' + rev,
                            '--label', 'net.gildra.patch=' + label, str(SRC / 'backend')], check=True, timeout=1800, stdout=log, stderr=subprocess.STDOUT)
        tests.result()
    lock.close()
    save('api-candidate.json', {'image': image, 'image_id': json.loads(docker('image', 'inspect', image))[0]['Id'], 'revision': rev,
                                'previous_image': live['Image'], 'previous_revision': live_rev, 'built_at': utc()})


def api_candidate():
    """The new API beside production: same settings and data, no background jobs, no admin bootstrap."""
    info, live = read('api-candidate.json'), inspect('gildra-api-1')
    env = dict(item.split('=', 1) for item in live['Config']['Env'])
    env.update(GILDRA_API_JOBS='off', SENTRY_DSN='', ADMIN_BOOTSTRAP_EMAIL='', ADMIN_BOOTSTRAP_PASSWORD='', DATABASE_MAX_CONNS='8')
    port = free_port()
    subprocess.run(['sudo', '-n', 'docker', 'rm', '-f', API_CANDIDATE], capture_output=True)
    mounts = [f"type=volume,src={m['Name']},dst={m['Destination']},readonly" for m in live['Mounts'] if m['Type'] == 'volume']
    docker('run', '-d', '--name', API_CANDIDATE, '--label', 'net.gildra.owner=' + SESSION, '--network', 'gildra_default', '--read-only', '--init',
           '--user', live['Config']['User'], '--security-opt', 'no-new-privileges:true', '--memory', '2g', '--cpus', '4',
           '--tmpfs', '/tmp:size=64m,mode=1777', *[x for m in mounts for x in ('--mount', m)],
           '--env-file', '/dev/stdin', '-p', f'127.0.0.1:{port}:8080', info['image'], input='\n'.join(f'{k}={v}' for k, v in env.items()) + '\n')
    wait_for(f'http://127.0.0.1:{port}/readyz', API_CANDIDATE)
    timed(lambda: wait_for(f'http://127.0.0.1:{port}{API_WARM}', API_CANDIDATE), 'api_warm')
    save('api-candidate.json', {**info, 'candidate_port': port})


def shape(value, path=''):
    """Every field of a JSON answer as path:type; the elements of a list count as one, null as unknown."""
    if isinstance(value, dict):
        return {path + ':object'}.union(*(shape(v, f'{path}.{k}') for k, v in value.items()))
    if isinstance(value, list):
        return {path + ':list'}.union(*(shape(v, path + '[]') for v in value))
    if value is None:
        return set()
    return {path + ':' + ('number' if type(value) in (int, float) else type(value).__name__)}


def api_differences(live, new):
    """Statuses that changed and fields of the live answers that the new ones lack; {path: (status, body)}."""
    problems = []
    for path, (status, body) in live.items():
        new_status, new_body = new[path]
        if new_status != status:
            problems.append(f'{path}: {status} on production, {new_status} on the candidate')
        elif status == 200:
            lost = shape(json.loads(body)) - shape(json.loads(new_body))
            problems += [f'{path}: lost {field}' for field in sorted(lost)[:10]]
    return problems


def api_answers(base):
    def get(path):
        out = subprocess.run(['curl', '-s', '--max-time', '30', '-w', '\n%{http_code}', base + path], capture_output=True, text=True).stdout
        body, _, status = out.rpartition('\n')
        return path, (int(status), body)
    with ThreadPoolExecutor(4) as pool:
        return dict(pool.map(get, API_PATHS))


def api_check():
    info, live = read('api-candidate.json'), inspect('gildra-api-1')
    address = live['NetworkSettings']['Networks']['gildra_default']['IPAddress']
    before = api_answers(f'http://{address}:8080')
    problems = api_differences(before, api_answers(f"http://127.0.0.1:{info['candidate_port']}"))
    working = sum(status == 200 for status, _ in before.values())
    assert working >= len(API_PATHS) * 0.8, f'only {working} of {len(API_PATHS)} sample paths answer on production: fix API_PATHS'
    print(f'{len(before)} API answers compared, {len(problems)} differences')
    if problems and os.environ.get('ALLOW_API_CHANGES') != '1':
        sys.exit('\n'.join(problems) + '\nIntended? Repeat with ALLOW_API_CHANGES=1')
    # The site as it is now on top of the new API.
    web = inspect('gildra-web-1')
    port = run_web_candidate(web, web['Config']['Image'], f'http://{API_CANDIDATE}:8080')
    try:
        site_check(f'http://127.0.0.1:{port}', STATE / 'api-check', GATE[0], os.environ.get('SHOTS', 'problems'))
    finally:
        remove_candidate()
    save('api-checked.json', {'image_id': info['image_id'], 'checker': checker(), 'at': utc()})


def prepare_api():
    api_base(git('rev-parse', rev_arg))  # refuse before the build
    timed(api_build)
    try:
        timed(api_candidate); timed(api_check)
    finally:
        remove_candidate(API_CANDIDATE)


def api_prepare():
    timed(queue)
    prepare_api()
    print(f'{label} is ready: `api` now only deploys it')


def api():
    release(api_prepared, prepare_api)


timed({'build': build, 'candidate': candidate, 'check': check, 'remove_candidate': remove_candidate,
       'deploy': deploy, 'verify': verify, 'observe': observe, 'prepare': prepare, 'all': all_steps, 'dev': dev,
       'api-prepare': api_prepare, 'api': api}[step])
