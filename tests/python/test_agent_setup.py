"""Isolated bootstrap regressions: no network, host installs, or real browser cache."""
import os
from pathlib import Path
import shutil
import subprocess
import sys

import pytest

ROOT = Path(__file__).resolve().parents[2]
SETUP = ROOT / 'scripts/setup-agent.sh'

# A tiny executable models tool success/failure and records observable setup work.
# Archives contain executable launchers, so the real tar command tests extraction.
FAKE = r'''
import os,sys,json,tarfile,io,re
from pathlib import Path
name=Path(sys.argv[0]).name; args=sys.argv[1:]; root=Path(os.environ['SETUP_TEST_ROOT'])
state=root/'state'; state.mkdir(exist_ok=True)
with (state/'calls').open('a') as f:f.write(name+' '+repr(args)+'\n')
if name=='git': print(root)
elif name=='uname': print(os.environ.get('SETUP_TEST_OS','Darwin') if args==['-s'] else os.environ.get('SETUP_TEST_ARCH','arm64'))
elif name=='node':
 if 'process.versions' in ' '.join(args):
  import subprocess
  pin="Object.defineProperty(process.versions,'node',{value:%s});"%json.dumps(os.environ.get('SETUP_TEST_NODE','22.14.0'))
  sys.exit(subprocess.run([os.environ['SETUP_TEST_REAL_NODE'],args[0],pin+args[1]]).returncode)
 elif os.environ.get('SETUP_EVIDENCE_ONLY') == '1' and 'launch(' in ' '.join(args):
  assert os.environ['VERIFY_CHROMIUM'] == str(root/'tools/node')
  assert 'pw.chromium.launch({executablePath:process.env.VERIFY_CHROMIUM})' in ''.join(''.join(args).split())
  (state/'custom-launch').touch()
 elif 'package.json' in ' '.join(args):print((state/'node-version').read_text() if (state/'node-version').exists() else '1.65.0')
 else:
  engines=re.findall(r'pw\.(chromium|firefox|webkit)', ' '.join(args))
  libs=not os.environ.get('SETUP_TEST_NO_SYSLIBS') or (state/'system-deps').exists()
  ok=libs and engines and all((state/('node-'+e)).exists() for e in engines)
  if not ok:print('fake launch error: libgtk-4.so.1 missing',file=sys.stderr)
  sys.exit(0 if ok else 1)
elif name=='npm':(state/'node-version').write_text('1.66.1')
elif name=='npx':
 if 'install-deps' in args:(state/'system-deps').touch()
 else:
  for engine in args[args.index('install')+1:]:(state/('node-'+engine)).touch()
elif name in ('python','python3'):
 if args[:2]==['-m','venv']:
  out=root/'.venv/bin';out.mkdir(parents=True,exist_ok=True)
  p=out/'python';p.write_text(Path(sys.argv[0]).read_text());p.chmod(0o755)
 elif args[:3]==['-m','pip','install']:
  if os.environ.get('SETUP_TEST_PIP_FAIL'):sys.exit(17)
  (state/'dependencies').touch()
 elif args[:3]==['-m','pip','check']:sys.exit(0 if (state/'dependencies').exists() else 1)
 elif args[:3]==['-m','playwright','install']:
  for engine in args[3:]:(state/('python-'+engine)).touch()
 elif args[:1]==['-c'] and args[1].startswith('import '):
  # The import check: a module named in SETUP_TEST_IMPORT_FAIL is missing although pip check passed.
  missing=os.environ.get('SETUP_TEST_IMPORT_FAIL')
  if missing and missing in re.split(r'[ ,]+',args[1]):print('ModuleNotFoundError: '+missing,file=sys.stderr);sys.exit(1)
  sys.exit(0 if (state/'dependencies').exists() else 1)
 elif 'importlib.metadata' in ' '.join(args):print('1.66.1')
 elif 'sync_playwright' in ' '.join(args):
  engines=re.findall(r'p\.(chromium|firefox|webkit)', ' '.join(args))
  libs=not os.environ.get('SETUP_TEST_NO_SYSLIBS') or (state/'system-deps').exists()
  ok=libs and engines and all((state/('python-'+e)).exists() for e in engines)
  if not ok:print('fake launch error: libgtk-4.so.1 missing',file=sys.stderr)
  sys.exit(0 if ok else 1)
 else:sys.exit(0 if (state/'dependencies').exists() else 1)
elif name=='quarto':print(os.environ.get('SETUP_TEST_QUARTO_VERSION','1.10.19'))
elif name=='pandoc':
 assert Path(args[-1]).exists(), 'locale probe must exist'
 print('true')
elif name=='curl':
 target=Path(args[args.index('-o')+1]);url=args[-1]
 (state/'archive-url').write_text(url)
 prefix='quarto-1.10.19/' if 'linux' in url else ''
 with tarfile.open(target,'w:gz') as archive:
  for filename,body in [('bin/quarto', '#!/bin/sh\necho 1.10.19\n'),('bin/tools/test/pandoc','#!/bin/sh\ntest -f "$2" || exit 1\necho true\n')]:
   b=body.encode();info=tarfile.TarInfo(prefix+filename);info.mode=0o755;info.size=len(b);archive.addfile(info,io.BytesIO(b))
else:sys.exit('unexpected command '+name)
'''


@pytest.fixture
def setup_tree(tmp_path):
    """Create an existing incomplete venv and stale browser caches for setup to repair."""
    root = tmp_path / 'worktree with spaces'
    bindir = root / 'tools'
    bindir.mkdir(parents=True)
    executable = '#!' + sys.executable + '\n' + FAKE
    for name in ('git', 'node', 'npm', 'npx', 'python3', 'uname', 'curl', 'quarto'):
        p = bindir / name
        p.write_text(executable)
        p.chmod(0o755)
    venv = root / '.venv/bin'
    venv.mkdir(parents=True)
    p = venv / 'python'
    p.write_text(executable)
    p.chmod(0o755)
    (root / 'requirements-test.txt').write_text('playwright==1.66.1\npypdf==7.0.0\n')
    # The old cache wildcard would mistake this incomplete revision for readiness.
    (root / 'stale-cache/chromium_headless_shell-obsolete').mkdir(parents=True)
    doctor = root / 'scripts/hillclimb/hc.sh'
    doctor.parent.mkdir(parents=True)
    doctor.write_text('#!/bin/sh\ntest "$LC_ALL" = C || exit 1\necho "All tools present."\n')
    pandoc = bindir / 'tools/test/pandoc'
    pandoc.parent.mkdir(parents=True)
    pandoc.write_text(executable)
    pandoc.chmod(0o755)
    env = {**os.environ, 'PATH': str(bindir) + ':/usr/bin:/bin',
           'SETUP_TEST_ROOT': str(root), 'SETUP_TEST_REAL_NODE': shutil.which('node'),
           'PLAYWRIGHT_BROWSERS_PATH': str(root / 'stale-cache')}
    env.pop('QUARTO', None)
    # An opt-in exported by the caller must not leak into tests that expect it off.
    env.pop('SETUP_INSTALL_BROWSER_DEPS', None)
    env.pop('SETUP_EVIDENCE_ONLY', None)
    return root, env


def run_setup(root, env, download=False):
    """Run the real main flow with deterministic external tools and no host /opt fallback."""
    command = 'source "$1"; '
    if download:
        # Ignore a host-level /opt install only; other version checks remain real.
        command += '''eval "$(declare -f quarto_ok | sed '1s/quarto_ok/test_quarto_ok/')";
quarto_ok() { case "$1" in /opt/*) return 1;; esac; test_quarto_ok "$1"; }; '''
    command += 'main'
    return subprocess.run(['bash', '-c', command, 'setup-test', str(SETUP)],
                          cwd=root, env=env, capture_output=True, text=True)


def test_existing_venv_stale_cache_and_sourced_locale_are_repaired(setup_tree):
    root, env = setup_tree
    env['LC_ALL'] = 'C'
    result = run_setup(root, env)
    assert result.returncode == 0, result.stdout + result.stderr
    calls = (root / 'state/calls').read_text()
    assert "'pip', 'install'" in calls
    assert 'playwright@1.66.1' in calls
    assert 'axe-core@4.14.1' in calls and 'pngjs@7.0.0' in calls
    assert "npx ['--no-install', 'playwright', 'install', 'chromium', 'firefox', 'webkit']" in calls
    assert "python ['-m', 'playwright', 'install', 'chromium', 'firefox', 'webkit']" in calls
    assert 'All tools present.' in result.stdout
    # The env file must safely round-trip a Quarto path containing spaces.
    check = subprocess.run(['bash', '-c', '. "$1"; "$QUARTO" --version; echo "$LC_ALL"',
                            'env-test', str(root / '.autoresearch-tools/env.sh')],
                           env=env, capture_output=True, text=True, check=True)
    assert check.stdout.splitlines() == ['1.10.19', 'C']


@pytest.mark.parametrize("version, ok", [("18.20.4", False), ("20.18.3", False), ("20.19.0", True),
                                         ("21.7.3", False), ("22.6.0", False), ("22.7.0", True), ("24.1.0", True)])
def test_setup_requires_a_node_that_detects_module_syntax(setup_tree, version, ok):
    """The .cjs museum tests import plain .js ES modules, which Node 21 and 22.0 to 22.6 cannot load."""
    root, env = setup_tree
    env['SETUP_TEST_NODE'] = version
    result = run_setup(root, env)
    if ok:
        assert result.returncode == 0, result.stdout + result.stderr
    else:
        assert result.returncode == 1
        assert 'Node 20.19+ or 22.7+ is required' in result.stderr
        assert "'pip', 'install'" not in (root / 'state/calls').read_text()


def test_pip_failure_stops_before_readiness(setup_tree):
    root, env = setup_tree
    env['SETUP_TEST_PIP_FAIL'] = '1'
    result = run_setup(root, env)
    assert result.returncode != 0
    assert 'All tools present.' not in result.stdout
    assert not (root / '.autoresearch-tools/env.sh').exists()


@pytest.mark.parametrize('module', ['pytest', 'xdist', 'playwright', 'pypdf'])
def test_missing_test_module_stops_before_readiness(setup_tree, module):
    """pip check can pass while a pinned module still fails to import; setup must stop there."""
    root, env = setup_tree
    env['SETUP_TEST_IMPORT_FAIL'] = module
    result = run_setup(root, env)
    assert result.returncode != 0
    assert 'ModuleNotFoundError: ' + module in result.stderr
    assert 'All tools present.' not in result.stdout
    assert not (root / '.autoresearch-tools/env.sh').exists()


def test_wrong_explicit_quarto_version_is_rejected(setup_tree):
    root, env = setup_tree
    env.update(QUARTO=str(root / 'tools/quarto'), SETUP_TEST_QUARTO_VERSION='1.9.38')
    result = run_setup(root, env)
    assert result.returncode != 0
    assert 'QUARTO must point to Quarto 1.10.19' in result.stderr


@pytest.mark.parametrize(('system', 'arch', 'asset'), [
    ('Darwin', 'arm64', 'macos'),
    ('Linux', 'x86_64', 'linux-amd64'),
    ('Linux', 'aarch64', 'linux-arm64'),
    ('Linux', 'arm64', 'linux-arm64'),
])
def test_wrong_path_version_downloads_and_extracts_the_pinned_archive(setup_tree, system, arch, asset):
    root, env = setup_tree
    env.update(SETUP_TEST_OS=system, SETUP_TEST_ARCH=arch, SETUP_TEST_QUARTO_VERSION='1.10.18')
    result = run_setup(root, env, download=True)
    assert result.returncode == 0, result.stdout + result.stderr
    assert (root / 'state/archive-url').read_text().endswith(f'quarto-1.10.19-{asset}.tar.gz')
    assert (root / '.autoresearch-tools/bin/quarto').is_file()
    assert 'All tools present.' in result.stdout


@pytest.mark.parametrize("client", ["node", "python"])
@pytest.mark.parametrize("missing", ["firefox", "webkit"])
def test_setup_repairs_each_missing_engine(setup_tree, client, missing):
    """A warm Chromium cache must not hide an absent secondary engine."""
    root, env = setup_tree
    state = root / 'state'
    state.mkdir()
    for installed_client in ('node', 'python'):
        for engine in ('chromium', 'firefox', 'webkit'):
            if (installed_client, engine) != (client, missing):
                (state / f'{installed_client}-{engine}').touch()
    result = run_setup(root, env)
    assert result.returncode == 0, result.stdout + result.stderr
    assert (state / f'{client}-{missing}').exists()
    calls = (state / 'calls').read_text()
    assert 'pw.firefox.launch()' in calls and 'pw.webkit.launch()' in calls
    assert 'p.firefox' in calls and 'p.webkit' in calls


@pytest.mark.parametrize('cache', [None, '/custom/browser cache'])
def test_hillclimb_preserves_setup_cache_selection(setup_tree, cache):
    """Even with /opt present, doctor must use setup's default or explicit cache."""
    root, env = setup_tree
    env.pop('PLAYWRIGHT_BROWSERS_PATH', None)
    if cache is not None:
        env['PLAYWRIGHT_BROWSERS_PATH'] = cache
    prefix = (ROOT / 'scripts/hillclimb/hc.sh').read_text().split('ledger()')[0]
    # Model a host with /opt/pw-browsers without creating a system directory.
    command = '''function [() { if builtin [ "$#" = 2 ] && builtin [ "$1" = -d ] && builtin [ "$2" = /opt/pw-browsers ]; then return 0; fi; builtin [ "$@"; }
''' + prefix + '\nprintf "%s\\n" "${PLAYWRIGHT_BROWSERS_PATH-unset}"'
    result = subprocess.run(['bash', '-c', command], cwd=root, env=env,
                            capture_output=True, text=True, check=True)
    assert result.stdout.strip() == (cache or 'unset')


def test_missing_linux_browser_libraries_stop_with_the_install_command(setup_tree):
    """Downloaded browsers that cannot launch must name the fix, not end in a stack trace."""
    root, env = setup_tree
    env.update(SETUP_TEST_OS='Linux', SETUP_TEST_ARCH='x86_64', SETUP_TEST_NO_SYSLIBS='1')
    result = run_setup(root, env)
    assert result.returncode != 0
    assert 'playwright install-deps chromium firefox webkit' in result.stderr
    assert 'SETUP_INSTALL_BROWSER_DEPS=1' in result.stderr
    assert not (root / 'state/system-deps').exists()
    assert 'All tools present.' not in result.stdout


def test_browser_failure_off_linux_never_offers_linux_packages(setup_tree):
    """macOS has no install-deps step: setup stops after the visible launch error."""
    root, env = setup_tree
    env.update(SETUP_TEST_OS='Darwin', SETUP_TEST_ARCH='arm64', SETUP_TEST_NO_SYSLIBS='1',
               SETUP_INSTALL_BROWSER_DEPS='1')
    result = run_setup(root, env)
    assert result.returncode != 0
    assert 'see the Playwright error above' in result.stderr
    # The launch's own error must reach the user, ahead of the hint that points at it.
    assert result.stderr.index('fake launch error') < result.stderr.index('see the Playwright error above')
    assert 'install-deps' not in result.stdout + result.stderr
    assert not (root / 'state/system-deps').exists()


def test_opt_in_installs_linux_browser_libraries(setup_tree):
    root, env = setup_tree
    env.update(SETUP_TEST_OS='Linux', SETUP_TEST_ARCH='x86_64', SETUP_TEST_NO_SYSLIBS='1',
               SETUP_INSTALL_BROWSER_DEPS='1')
    result = run_setup(root, env)
    assert result.returncode == 0, result.stdout + result.stderr
    assert (root / 'state/system-deps').exists()
    assert 'All tools present.' in result.stdout


def test_node_browser_check_prints_the_launch_error(tmp_path):
    """The real node_browsers script must print Playwright's error, which the launch hint points to."""
    import re
    script = re.search(r"node_browsers\(\) \{\n  node -e '(.*?)'\n\}", SETUP.read_text(), re.S).group(1)
    module = tmp_path / 'node_modules' / 'playwright'
    module.mkdir(parents=True)
    (module / 'index.js').write_text(
        "const engine = { launch: () => Promise.reject(new Error('fake launch error: libgtk-4.so.1 missing')) };\n"
        "module.exports = { chromium: engine, firefox: engine, webkit: engine };\n")
    result = subprocess.run(['node', '-e', script], cwd=tmp_path, capture_output=True, text=True)
    assert result.returncode == 1
    assert 'fake launch error: libgtk-4.so.1 missing' in result.stderr


HOOK = ROOT / '.claude/hooks/agent-env.sh'


def _run_hook(project, env_file):
    env = {**os.environ, 'CLAUDE_PROJECT_DIR': str(project), 'CLAUDE_ENV_FILE': str(env_file)}
    return subprocess.run(['sh', str(HOOK)], env=env, capture_output=True, text=True, check=True).stdout


def _quarto_after(env_file):
    # Claude Code runs the registered lines before each command, in a fresh shell
    clean = {k: v for k, v in os.environ.items() if k not in ('QUARTO', 'LC_ALL')}
    out = subprocess.run(['bash', '-c', f'. "{env_file}"; printf %s "${{QUARTO-unset}}"'],
                         env=clean, capture_output=True, text=True)
    return out.stdout


@pytest.mark.parametrize('folder', ['worktree', "agent's worktree"])
def test_session_hook_loads_the_toolchain_even_when_setup_runs_later(tmp_path, folder):
    project = tmp_path / folder
    (project / '.autoresearch-tools').mkdir(parents=True)
    env_file = tmp_path / 'claude-env'
    assert 'not set up yet' in _run_hook(project, env_file)
    assert _quarto_after(env_file) == 'unset'
    # setup runs mid-session: the next command picks the toolchain up without another hook run
    (project / '.autoresearch-tools/env.sh').write_text('export QUARTO=/pinned/quarto\nexport LC_ALL=C\n')
    assert _quarto_after(env_file) == '/pinned/quarto'


@pytest.mark.parametrize('set_up', [True, False])
def test_session_hook_says_when_it_cannot_register(tmp_path, set_up):
    (tmp_path / '.autoresearch-tools').mkdir()
    if set_up:
        (tmp_path / '.autoresearch-tools/env.sh').write_text('export QUARTO=/pinned/quarto\n')
    out = _run_hook(tmp_path, tmp_path / 'missing-dir/claude-env')
    assert 'Could not register' in out
    assert 'load .autoresearch-tools/env.sh' not in out and 'load it automatically' not in out


@pytest.mark.parametrize('works', [True, False])
def test_session_hook_refreshes_the_agent_notes_and_never_fails_the_session(tmp_path, works):
    """The wiki is on the evidence branch, so a session without it must be told how to get it."""
    tool = tmp_path / 'scripts/evidence/notes.py'
    tool.parent.mkdir(parents=True)
    tool.write_text(f"import sys\nprint('ran', *sys.argv[1:])\nsys.exit({0 if works else 1})\n")
    out = _run_hook(tmp_path, tmp_path / 'claude-env')
    assert 'ran pull' in out
    assert ('were not refreshed' in out) is not works

def test_evidence_only_requires_an_explicit_browser_and_never_reports_full_readiness(setup_tree):
    root, env = setup_tree
    env.update(SETUP_EVIDENCE_ONLY='1', VERIFY_CHROMIUM='')
    missing = run_setup(root, env)
    assert missing.returncode and 'VERIFY_CHROMIUM' in missing.stderr
    env['VERIFY_CHROMIUM'] = str(root / 'tools/node')
    limited = run_setup(root, env)
    assert limited.returncode == 0, limited.stderr
    assert (root / 'state/custom-launch').exists()
    assert 'Limited setup only' in limited.stdout
    assert 'All tools present.' not in limited.stdout
    assert not (root / '.autoresearch-tools/env.sh').exists()
