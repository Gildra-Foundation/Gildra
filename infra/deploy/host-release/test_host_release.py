import ast
import json
import os
import re
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import Mock

HERE = Path(__file__).resolve().parent


class HostReleaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def test_reuse_requires_exact_inputs_and_immutable_image(self):
        tree = ast.parse((HERE / 'release.py').read_text())
        fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'reuse_candidate')
        candidate = dict(revision='abc', build_key='key', previous_image='old',
                         image='gildra-web:test', image_id='sha256:new')
        image = dict(Id='sha256:new', Config={'Labels': {
            'org.opencontainers.image.revision': 'abc', 'net.gildra.patch': 'test'}})
        (self.root / 'candidate.json').write_text(json.dumps(candidate))
        docker = Mock(return_value=json.dumps([image]))
        namespace = dict(STATE=self.root, json=json, subprocess=subprocess, label='test',
                         docker=docker, read=lambda _: candidate)
        exec(compile(ast.Module(body=[fn], type_ignores=[]), '<reuse>', 'exec'), namespace)
        reuse = namespace['reuse_candidate']
        self.assertTrue(reuse('abc', {'Image': 'old'}, 'key'))
        for rev, base, key in [('other', 'old', 'key'), ('abc', 'changed', 'key'), ('abc', 'old', 'changed')]:
            docker.reset_mock()
            self.assertFalse(reuse(rev, {'Image': base}, key))
            docker.assert_not_called()
        for field, value in [('Id', 'sha256:other'), ('Config', {'Labels': {}})]:
            docker.return_value = json.dumps([{**image, field: value}])
            self.assertFalse(reuse('abc', {'Image': 'old'}, 'key'))
        docker.side_effect = subprocess.CalledProcessError(1, ['docker'])
        self.assertFalse(reuse('abc', {'Image': 'old'}, 'key'))
        (self.root / 'candidate.json').unlink()
        self.assertFalse(reuse('abc', {'Image': 'old'}, 'key'))

    def test_smoke_covers_all_routes_and_drains_failed_batch(self):
        source = (HERE / 'switch-lib.sh').read_text()
        functions = source[source.index('drain_smoke() {'):source.index('\n# The manifest with')]
        web = (HERE / 'deploy-web.sh').read_text()
        functions += web[web.index('\nsmoke() {'):web.index('\nbegin ')]
        curl = self.root / 'curl'
        curl.write_text('''#!/usr/bin/env python3
import fcntl,json,os,sys,time
from pathlib import Path
p=Path(os.environ['COUNTS'])
def update(delta):
 with open(str(p)+'.lock','w') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  s=json.loads(p.read_text()) if p.exists() else {'active':0,'peak':0,'urls':[]}
  s['active']+=delta
  s['peak']=max(s['peak'],s['active'])
  if delta>0:s['urls'].append(sys.argv[-1])
  p.write_text(json.dumps(s))
update(1)
time.sleep(0.05)
update(-1)
sys.exit(1 if sys.argv[-1]==os.environ.get('FAIL_URL') else 0)
''')
        curl.chmod(0o755)
        script = 'set -euo pipefail\nca=unused\nsmoke_pids=()\n' + functions + '\nsmoke\n'
        counts = self.root / 'counts.json'
        env = {**os.environ, 'PATH': str(self.root) + ':' + os.environ['PATH'], 'COUNTS': str(counts)}
        for failed in [False, True]:
            counts.unlink(missing_ok=True)
            env['FAIL_URL'] = 'https://wowarcana.com/ru' if failed else ''
            result = subprocess.run(['bash', '-c', script], env=env, capture_output=True, timeout=15)
            self.assertEqual(result.returncode, 1 if failed else 0, result.stderr.decode())
            state = json.loads(counts.read_text())
            self.assertEqual(state['active'], 0, 'must drain before rollback')
            self.assertLessEqual(state['peak'], 4)
            self.assertGreater(state['peak'], 1)
            if not failed:
                self.assertEqual(len(state['urls']), 32)
                self.assertIn('https://api.wowarcana.com/readyz', state['urls'])
            else:
                self.assertEqual(len(state['urls']), 4)

    def test_rollback_waits_for_smoke_children(self):
        source = (HERE / 'switch-lib.sh').read_text()
        drain = source[source.index('drain_smoke() {'):source.index('\n# GET every URL')]
        on_exit = source[source.index('on_exit() {'):source.index('\n# <image> <expected')]
        marker = self.root / 'child-finished'
        script = ('set -euo pipefail\narmed=true\npatch=test\nsmoke_pids=()\n'
                  + drain + on_exit +
                  '\nrollback() { test -f "$MARKER"; }\nbridge_down() { :; }\n'
                  '(sleep 0.1; touch "$MARKER") &\nsmoke_pids+=("$!")\n'
                  'trap on_exit EXIT\nexit 1\n')
        result = subprocess.run(['bash', '-c', script],
                                env={**os.environ, 'MARKER': str(marker)}, timeout=5)
        self.assertEqual(result.returncode, 1, 'rollback must wait for pending children')
        self.assertTrue(marker.exists())

    def functions(self, *names, **namespace):
        tree = ast.parse((HERE / 'release.py').read_text())
        body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in names]
        self.assertEqual(len(body), len(names))
        exec(compile(ast.Module(body=body, type_ignores=[]), '<release>', 'exec'), namespace)
        return namespace

    def test_build_report_reads_times_and_broad_patterns(self):
        report = self.functions('seconds', 'build_report', re=re)['build_report']
        warning = ("#20 119.4 ./apps/web/lib/og/atlasOg.tsx:{line}:3\n"
                   "#20 119.4 Warning: The file pattern ('/ROOT/apps/web/public/' <dynamic>) matches {n} files in [project]/apps/web\n")
        log = ('#20 727.7 ✓ Compiled successfully in 12.0min\n'
               '#20 760.1 ✓ Generating static pages using 6 workers (1598/1598) in 26.4s\n'
               + warning.format(line=44, n=129160) + warning.format(line=44, n=129160) + warning.format(line=41, n=516640))
        self.assertEqual(report(log), {'compile': 720.0, 'pages': 26.4, 'broad_patterns': [
            './apps/web/lib/og/atlasOg.tsx:41 (516640 files)', './apps/web/lib/og/atlasOg.tsx:44 (129160 files)']})
        plain = '✓ Compiled successfully in 900ms\n  Generating static pages using 6 workers (399/1598) \n'
        self.assertEqual(report(plain), {'compile': 0.9, 'broad_patterns': []})
        self.assertEqual(report('npm error'), {'broad_patterns': []})

    def test_build_reuses_before_the_lock_and_rechecks_live_after_it(self):
        source = (HERE / 'release.py').read_text()
        build = source[source.index('\ndef build():'):source.index('\nPREPARED_HOURS')]
        reuse, lock, checkout = (build.index(x) for x in ['if reuse_candidate(', '= build_lock()', 'checkout(rev)'])
        self.assertLess(reuse, lock)
        self.assertEqual(build.count('live_base(rev)'), 2)
        self.assertLess(lock, build.rindex('live_base(rev)'))
        self.assertLess(build.rindex('live_base(rev)'), checkout)
        self.assertLess(build.index("save('build-phases.json', {**phases"), build.index("assert not phases['broad_patterns']"))
        self.assertLess(build.index("assert not phases['broad_patterns']"), build.index("save('candidate.json'"))

    def test_second_release_waits_for_the_first(self):
        import fcntl, io, threading, contextlib
        def namespace(name):
            return self.functions('queue', BUILD=self.root, label=name, os=os, fcntl=fcntl,
                                  utc=lambda: 'now', print=lambda *a, **k: said.append(a[0]))['queue']
        said = []
        first = namespace('first')()
        self.assertIn('first pid', (self.root / 'release.lock').read_text())
        done = []
        thread = threading.Thread(target=lambda: done.append(namespace('second')()), daemon=True)
        thread.start()
        thread.join(0.3)
        self.assertTrue(thread.is_alive(), 'the second release must wait')
        self.assertEqual(len(said), 1)
        self.assertIn('first pid', said[0])
        first.close()
        thread.join(5)
        self.assertFalse(thread.is_alive())
        self.assertIn('second pid', (self.root / 'release.lock').read_text())
        self.assertNotIn('first', (self.root / 'release.lock').read_text())
        done[0].close()

    def test_second_release_process_waits_for_the_first(self):
        import sys, time
        tree = ast.parse((HERE / 'release.py').read_text())
        fn = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'queue')
        program = ('import fcntl, os, sys, time\nfrom pathlib import Path\n'
                   'BUILD = Path(sys.argv[1]); label = sys.argv[2]; utc = lambda: "now"\n'
                   + ast.unparse(fn) +
                   '\nheld = queue()\nprint(label, "runs", flush=True)\ntime.sleep(float(sys.argv[3]))\nprint(label, "ends", flush=True)\n')
        log = self.root / 'order.log'
        with open(log, 'w') as out:
            first = subprocess.Popen([sys.executable, '-c', program, str(self.root), 'first', '1.0'], stdout=out)
            time.sleep(0.4)
            second = subprocess.Popen([sys.executable, '-c', program, str(self.root), 'second', '0'], stdout=out)
            self.assertEqual(first.wait(10), 0)
            self.assertEqual(second.wait(10), 0)
        lines = log.read_text().splitlines()
        self.assertEqual(lines[0], 'first runs')
        self.assertIn('waiting for the release in progress: first pid', lines[1])
        self.assertEqual(lines[2:], ['first ends', 'second runs', 'second ends'])

    def all_steps(self, calls, **steps):
        """Run all_steps with recorders in place of the steps; queue() is the real one."""
        import fcntl
        namespace = dict(BUILD=self.root, label='test', os=os, fcntl=fcntl, utc=lambda: 'now', print=lambda *a, **k: None)
        namespace['prepared'] = steps.get('prepared', lambda: False)
        for name in ['build', 'candidate', 'check', 'remove_candidate', 'deploy']:
            namespace[name] = steps.get(name, lambda name=name: calls.append(name))
        namespace['observe'] = steps['observe']
        namespace['timed'] = lambda fn, name=None: fn()
        return self.functions('queue', 'prepare_web', 'release', 'all_steps', **namespace)['all_steps']

    def free(self, name):
        import fcntl
        with open(self.root / name, 'a+') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                return True
            except BlockingIOError:
                return False

    def test_next_build_may_start_after_the_production_check_but_deploys_wait(self):
        calls, seen = [], []

        def observe(checked):
            seen.append((self.free('release.lock'), self.free('production.lock')))
            checked()
            seen.append((self.free('release.lock'), self.free('production.lock')))
        self.all_steps(calls, observe=observe)()
        self.assertEqual(calls, ['build', 'candidate', 'check', 'remove_candidate', 'deploy'])
        self.assertEqual(seen, [(False, False), (True, False)])
        self.assertTrue(self.free('production.lock'))

    def test_a_release_prepared_ahead_only_deploys(self):
        calls = []
        self.all_steps(calls, prepared=lambda: True, observe=lambda checked: calls.append('observe'))()
        self.assertEqual(calls, ['deploy', 'observe'])

    def test_a_prepared_check_counts_only_for_the_same_image_checker_and_day(self):
        import datetime
        now = datetime.datetime.now(datetime.timezone.utc)
        record = {'image_id': 'sha256:a', 'checker': {'gate': 'one'}, 'at': now.isoformat()}
        (self.root / 'checked.json').write_text('')

        def fresh(image='sha256:a', checker='one', **changes):
            return self.functions('fresh', STATE=self.root, datetime=datetime, PREPARED_HOURS=12, checker=lambda: {'gate': checker},
                                  read=lambda _: {**record, **changes})['fresh']('checked.json', image)
        self.assertTrue(fresh())
        self.assertFalse(fresh(image='sha256:b'))
        self.assertFalse(fresh(checker='half'))
        self.assertFalse(fresh(at=(now - datetime.timedelta(hours=13)).isoformat()))
        (self.root / 'checked.json').unlink()
        self.assertFalse(fresh())

    def api_base(self, changed='', new_mod=None, config='GILDRA_API_JOBS', contains=0):
        mod = 'github.com/pressly/goose/v3 v3.27.1\n\tgithub.com/riverqueue/river v0.44.0\n'

        def git(*args):
            if args[0] == 'diff':
                return changed
            if args[0] in ('rev-parse', 'log'):
                return args[0]
            return config if args[1].endswith('config.go') else mod if args[1].startswith('live') or new_mod is None else new_mod
        return self.functions('contains', 'api_base', re=re, git=git, worktree='.', inspect=lambda _: {'Config': {'Labels': {'org.opencontainers.image.revision': 'live'}}},
                              subprocess=Mock(run=lambda *a, **k: Mock(returncode=contains)))['api_base']('new')

    def test_release_holds_live_by_hash_or_by_the_same_files(self):
        def contains(ancestor, trees):
            git = lambda *args: 'tree1' if args[0] == 'rev-parse' else trees
            return self.functions('contains', git=git, worktree='.', subprocess=Mock(run=lambda *a, **k: Mock(returncode=0 if ancestor else 1)))['contains']('new', 'live')
        self.assertTrue(contains(True, ''))
        self.assertTrue(contains(False, 'tree3\ntree1\ntree0'))
        self.assertFalse(contains(False, 'tree3\ntree2'))

    def test_api_release_refuses_anything_that_touches_the_database(self):
        self.assertEqual(self.api_base()[1], 'live')
        for refused in [dict(changed='backend/migrations/postgres/00186_x.sql'), dict(contains=1), dict(config=''),
                        dict(new_mod='github.com/pressly/goose/v3 v3.27.1\n\tgithub.com/riverqueue/river v0.45.0\n')]:
            with self.assertRaises(AssertionError, msg=refused):
                self.api_base(**refused)

    def test_api_answers_may_gain_fields_but_not_lose_them(self):
        compare = self.functions('shape', 'api_differences', json=json)['api_differences']
        live = {'/a': (200, '{"items": [{"id": 1, "name": null}, {"id": 2, "name": "x"}]}'), '/b': (404, 'no')}
        self.assertEqual(compare(live, {**live, '/a': (200, '{"items": [{"id": 5, "name": "y", "new": 1}]}')}), [])
        self.assertEqual(compare(live, {**live, '/a': (200, '{"items": [{"id": "5", "name": "y"}]}')}), ['/a: lost .items[].id:number'])
        self.assertEqual(compare(live, {**live, '/b': (500, '')}), ['/b: 404 on production, 500 on the candidate'])

    def test_manifest_keeps_the_lines_of_other_services(self):
        source = (HERE / 'switch-lib.sh').read_text()
        function = source[source.index('write_manifest() {'):source.index('\nrollback() {')]
        manifest = self.root / 'current-release.env'
        before = 'API_IMAGE=api:1\nAPI_DEPLOYED_AT=x\nWEB_IMAGE=web:1\n\nCONSOLE_IMAGE=c:1\n'

        def write(prefix, lines):
            manifest.write_text(before)
            script = f'set -euo pipefail\nmanifest={manifest}\nprefix={prefix}\n{function}\nwrite_manifest\n'
            return subprocess.run(['bash', '-c', script], input=lines, text=True, capture_output=True).returncode
        self.assertEqual(write('API', 'API_IMAGE=api:2\nWEB_IMAGE=ignored\n'), 0)
        self.assertEqual(manifest.read_text(), 'WEB_IMAGE=web:1\n\nCONSOLE_IMAGE=c:1\nAPI_IMAGE=api:2\n')
        self.assertEqual(manifest.stat().st_mode & 0o777, 0o600)
        for nothing in ['', 'API_IMAGE=\n']:
            self.assertNotEqual(write('API', nothing), 0)
            self.assertEqual(manifest.read_text(), before)

    def deploy_script(self, service, broken=''):
        """Run a whole deploy script against a fake docker that remembers which image serves."""
        root = self.root / 'gildra'
        root.mkdir(exist_ok=True)
        for old in root.glob('test-label-previous.env'):
            old.unlink()
        before = 'API_IMAGE=api:old\nWEB_IMAGE=web:old\nCONSOLE_IMAGE=c:1\n'
        (root / 'current-release.env').write_text(before)
        (root / 'serving').write_text(f'{service}:old')
        variable = service.upper() + '_IMAGE'
        for name, body in {
            'docker': f'''case "$*" in
  "image inspect"*net.gildra.patch*) echo test-label;;
  "image inspect"*revision*) echo rev-new;;
  *" up -d "*) echo "${variable}" > "$ROOT/serving"; [ "${variable}" != "$BAD_UP" ];;
  *" ps -q "*) echo id;;
  *Config.Image*) cat "$ROOT/serving";;
  *Health.Status*) echo healthy;;
  *IPAddress*) echo 10.0.0.9;;
  *State.Pid*) echo 4242;;
  *State.Running*) echo true;;
esac''',
            # The smoke requests fail while the new image serves; removed routes answer 404.
            'curl': '''case "$*" in
  *http_code*) printf 404;;
  *--retry*) [ "$(cat "$ROOT/serving")" != "$BAD_SMOKE" ];;
esac''', 'nsenter': ':', 'sleep': ':',
        }.items():
            (self.root / name).write_text('#!/bin/bash\n' + body + '\n')
            (self.root / name).chmod(0o755)
        new, old = f'{service}:new', f'{service}:old'
        result = subprocess.run(['bash', str(HERE / f'deploy-{service}.sh'), new, 'test-label', old], capture_output=True, text=True, timeout=60,
                                env={**os.environ, 'PATH': str(self.root) + ':' + os.environ['PATH'], 'ROOT': str(root), 'GILDRA_ROOT': str(root),
                                     'GILDRA_LOCK': str(root / 'lock'), 'BAD_UP': new if broken == 'up' else '-', 'BAD_SMOKE': new if broken == 'smoke' else '-'})
        return result, (root / 'serving').read_text().strip(), (root / 'current-release.env').read_text(), before

    def test_deploy_scripts_release_or_restore_production(self):
        for service in ['web', 'api']:
            result, serving, manifest, before = self.deploy_script(service)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(serving, f'{service}:new')
            other = 'API_IMAGE=api:old' if service == 'web' else 'WEB_IMAGE=web:old'
            for line in [f'{service.upper()}_IMAGE={service}:new', f'{service.upper()}_SOURCE_REVISION=rev-new', other, 'CONSOLE_IMAGE=c:1']:
                self.assertIn(line, manifest.splitlines())
            self.assertNotIn(f'{service}:old', manifest)
            for broken in ['up', 'smoke']:
                result, serving, manifest, before = self.deploy_script(service, broken)
                self.assertEqual(result.returncode, 1, (service, broken, result.stderr))
                self.assertIn('rollback verified', result.stderr)
                self.assertEqual(serving, f'{service}:old')
                self.assertEqual(sorted(manifest.splitlines()), sorted(before.splitlines()))

    def test_failed_check_removes_the_candidate_and_never_deploys(self):
        calls = []

        def check():
            raise SystemExit('site check failed')
        with self.assertRaises(SystemExit):
            self.all_steps(calls, check=check, observe=lambda checked: calls.append('observe'))()
        self.assertEqual(calls, ['build', 'candidate', 'remove_candidate'])

    def test_observe_lets_the_next_build_only_after_a_clean_site_check(self):
        from concurrent.futures import ThreadPoolExecutor
        from unittest.mock import MagicMock
        for problem in [None, SystemExit('problems')]:
            clock, calls = iter(range(0, 1000, 30)), []

            def site_check(*args):
                if problem:
                    raise problem
            run = self.functions('observe', ThreadPoolExecutor=ThreadPoolExecutor, site_check=site_check, STATE=self.root,
                                 GATE=('one', 'other'), SERVICE='web', RECORD='candidate.json', PLAN='deploy-plan.json', claim=lambda: calls.append('claim'), time=MagicMock(monotonic=lambda: next(clock)), verify=lambda: calls.append('verify'),
                                 unlock=lambda: calls.append('unlock'), save=lambda *a: calls.append('saved'), utc=lambda: 'now',
                                 read=lambda _: {'backup': 'b'}, print=lambda *a: None)['observe']
            if problem:
                with self.assertRaises(SystemExit):
                    run(lambda: calls.append('next'))
                self.assertNotIn('next', calls)
                self.assertNotIn('saved', calls)
            else:
                run(lambda: calls.append('next'))
                self.assertIn('next', calls)
                self.assertEqual(calls[-1], 'saved')
            self.assertIn('unlock', calls)
            self.assertGreaterEqual(calls.count('verify'), 4)

    def test_identity_ignores_mount_order_but_not_mounts(self):
        import hashlib
        identity = self.functions('identity', json=json, sha=lambda b: hashlib.sha256(b).hexdigest())['identity']
        a, b = ({'Type': 'bind', 'Source': s, 'RW': True} for s in ['/var/a', '/var/b'])
        row = lambda *mounts: {'HostConfig': {}, 'Config': {'Env': ['A=1']}, 'NetworkSettings': {'Networks': {}}, 'Mounts': list(mounts)}
        self.assertEqual(identity(row(a, b)), identity(row(b, a)))
        self.assertNotEqual(identity(row(a, b)), identity(row(a)))
        self.assertNotEqual(identity(row(a, b)), identity(row(a, {**b, 'RW': False})))

    def test_build_plan_follows_free_memory(self):
        plan = self.functions('build_plan')['build_plan']
        self.assertEqual(plan(13000, False), (6, True))
        self.assertEqual(plan(9000, False), (6, False))
        self.assertEqual(plan(7000, False), (4, False))
        self.assertEqual(plan(5000, False), (2, False))
        self.assertEqual(plan(20000, True), (2, False))

    def dev_switch(self, fail_on=''):
        dev = self.root / 'dev'
        dev.mkdir(exist_ok=True)
        (dev / '.env').write_text('DEV_WEB_IMAGE=old:1\nARTICLE_OWNER_HASH=x\n')
        (self.root / 'docker').write_text('''#!/bin/bash
case "$*" in
  "image inspect"*) echo rev1;;
  "compose up"*) image=$(sed -n 's/^DEV_WEB_IMAGE=//p' .env); echo "$image" >> "$CALLS"; [ "$image" != "$FAIL_ON" ];;
esac''')
        (self.root / 'curl').write_text('#!/bin/bash\n')
        for name in ['docker', 'curl']:
            (self.root / name).chmod(0o755)
        calls = self.root / 'dev-calls'
        calls.write_text('')
        result = subprocess.run(['bash', str(HERE / 'switch-dev-web.sh'), 'new:1', 'rev1', str(dev)], capture_output=True, text=True, timeout=20,
                                env={**os.environ, 'PATH': str(self.root) + ':' + os.environ['PATH'], 'CALLS': str(calls), 'FAIL_ON': fail_on})
        return result, calls.read_text().split(), (dev / '.env').read_text()

    def test_dev_switch_restores_the_previous_image_on_failure(self):
        result, calls, env = self.dev_switch()
        self.assertEqual((result.returncode, calls), (0, ['new:1']), result.stderr)
        self.assertEqual(env, 'DEV_WEB_IMAGE=new:1\nARTICLE_OWNER_HASH=x\n')
        result, calls, env = self.dev_switch(fail_on='new:1')
        self.assertEqual((result.returncode, calls), (1, ['new:1', 'old:1']))
        self.assertEqual(env, 'DEV_WEB_IMAGE=old:1\nARTICLE_OWNER_HASH=x\n')

    def switch(self, service='web', port=3000, probe='/', extra='', warm='', **env):
        """Run switch_service from switch-lib.sh with docker, nsenter, curl and sleep replaced by recorders."""
        source = (HERE / 'switch-lib.sh').read_text()
        functions = source[source.index('with_image() {'):source.index('\ndrain_smoke() {')]
        log = self.root / 'calls.log'
        log.write_text('')
        for name, body in {
            'docker': '''case "$*" in
  *"compose run"*) [ -z "${FAIL_RUN:-}" ] || exit 1;;
  *"compose up"*) [ -z "${FAIL_UP:-}" ] || exit 1;;
  *"compose ps -q nginx"*) echo nginx-id;;
  *IPAddress*) echo 10.0.0.9;;
  *State.Pid*) echo 4242;;
  *State.Running*) echo true;;
  "inspect gildra-"*"-bridge") [ -n "${BRIDGE:-}" ] || exit 1;;
esac''',
            'curl': '[ -z "${FAIL_CURL:-}" ] && { [ -z "${FAIL_WARM:-}" ] || [[ "$*" != *"$FAIL_WARM"* ]]; }', 'nsenter': ':', 'sleep': ':',
        }.items():
            stub = self.root / name
            stub.write_text('#!/bin/bash\necho "' + name + ' $*" >> "$CALLS"\n' + body + '\n')
            stub.chmod(0o755)
        script = ('set -euo pipefail\npatch=test\n'
                  f'service={service} port={port} probe={probe} prefix={service.upper()} bridge=gildra-{service}-bridge bridge_env=({extra}) warm=({warm})\n'
                  'compose() { docker compose "$@"; }\n'
                  + functions + '\nswitch_service new-image\n')
        result = subprocess.run(['bash', '-c', script], capture_output=True, text=True, timeout=30,
                                env={**os.environ, 'PATH': str(self.root) + ':' + os.environ['PATH'], 'CALLS': str(log), **env})
        return result, log.read_text().splitlines()

    def test_switch_keeps_a_second_container_serving_while_the_service_is_replaced(self):
        result, calls = self.switch()
        self.assertEqual(result.returncode, 0, result.stderr)
        steps = [max(i for i, c in enumerate(calls) if key in c) for key in [
            'compose run -d --no-deps --pull never --use-aliases --name gildra-web-bridge web',
            'curl --silent --fail --max-time 15 --output /dev/null http://10.0.0.9:3000/',
            'compose up -d --no-deps --no-build --pull never --wait --wait-timeout 180 web',
            'iptables -I INPUT -p tcp --dport 3000 --syn -j REJECT --reject-with tcp-reset',
            'docker stop --time 20 gildra-web-bridge',
            'docker rm -f gildra-web-bridge',
            'ip neigh flush to 10.0.0.9',
            'exec nginx-id nginx -s reload',
        ]]
        self.assertEqual(steps, sorted(steps))
        self.assertEqual(calls[0], 'docker rm -f gildra-web-bridge')  # a leftover of an interrupted deploy
        reloads = [i for i, c in enumerate(calls) if c.endswith('nginx -s reload')]
        self.assertEqual(len(reloads), 3)  # old + bridge, new + bridge, new
        self.assertEqual(steps[7], reloads[2])
        self.assertTrue(steps[1] < reloads[0] < steps[2] < reloads[1] < steps[3] and steps[6] < reloads[2])

    def test_api_switch_probes_readiness_and_keeps_jobs_off_in_the_second_container(self):
        source = (HERE / 'deploy-api.sh').read_text()
        self.assertIn('service=api port=8080 probe=/readyz prefix=API bridge_env=(-e GILDRA_API_JOBS=off)', source)
        result, calls = self.switch('api', 8080, '/readyz', '-e GILDRA_API_JOBS=off')
        self.assertEqual(result.returncode, 0, result.stderr)
        for call in ['compose run -d --no-deps --pull never --use-aliases --name gildra-api-bridge -e GILDRA_API_JOBS=off api',
                     'http://10.0.0.9:8080/readyz', '--wait --wait-timeout 180 api', '--dport 8080']:
            self.assertTrue([c for c in calls if call in c], call)

    def test_switch_leaves_production_alone_when_the_new_image_does_not_start(self):
        for failure in ['FAIL_RUN', 'FAIL_CURL']:
            result, calls = self.switch(GILDRA_BRIDGE_WAIT='1', **{failure: '1'})
            self.assertEqual(result.returncode, 1)
            self.assertIn('did not start next to production', result.stderr)
            self.assertFalse([c for c in calls if 'compose up' in c or 'nginx -s reload' in c or 'docker stop' in c], failure)

    def test_api_switch_loads_the_memory_index_before_each_container_is_relied_on(self):
        release, deploy = (HERE / 'release.py').read_text(), (HERE / 'deploy-api.sh').read_text()
        path = re.search(r"^API_WARM = '(.+)'$", release, re.M)[1]
        self.assertIn(f'warm=("{path}")', deploy)
        result, calls = self.switch('api', 8080, '/readyz', warm=f'"{path}"')
        self.assertEqual(result.returncode, 0, result.stderr)
        warmed = [i for i, c in enumerate(calls) if c.endswith(':8080' + path)]
        reloads = [i for i, c in enumerate(calls) if c.endswith('nginx -s reload')]
        self.assertEqual(len(warmed), 2)
        self.assertTrue(warmed[0] < reloads[0] < reloads[1] < warmed[1] < calls.index('docker stop --time 20 gildra-api-bridge'))
        result, calls = self.switch('api', 8080, '/readyz', warm=f'"{path}"', GILDRA_BRIDGE_WAIT='1', FAIL_WARM='transmog')
        self.assertEqual(result.returncode, 1)
        self.assertFalse([c for c in calls if 'compose up' in c or 'nginx -s reload' in c])

    def test_rollback_and_exit_remove_the_second_container(self):
        source = (HERE / 'switch-lib.sh').read_text()
        rollback = source[source.index('\nrollback() {'):source.index('\non_exit() {')]
        self.assertLess(rollback.index('switch_service "$previous" ||'), rollback.index('{ recreate "$previous" && reload_nginx && bridge_down; }'))
        self.assertLess(rollback.index('bridge_down'), rollback.index('healthy "$previous"'))
        on_exit = source[source.index('\non_exit() {'):source.index('\n# <image> <expected')]
        self.assertLess(on_exit.index('rollback ||'), on_exit.index('bridge_down || true'))
        for script in ['deploy-web.sh', 'deploy-api.sh']:
            self.assertIn('switch_service "$image"\nhealthy "$image"\nsmoke', (HERE / script).read_text())

    def test_no_automatic_cache_prune_and_observation_retained(self):
        source = (HERE / 'release.py').read_text()
        self.assertNotIn("docker('builder', 'prune'", source)
        self.assertIn('while time.monotonic() - start < 120:', source)


if __name__ == '__main__':
    unittest.main()
