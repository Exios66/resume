"""hc.sh quick and scripts/hillclimb/quick-checks.sh: the fast inner loop, run against stub tools."""
from pathlib import Path
import os
import shutil
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[2]
SEP = '\x1f'
STUB = '#!{bash}\nprintf "%s{sep}" "$@" >> "{log}"; printf "\\n" >> "{log}"\nexit "${{STUB_STATUS_{name}:-0}}"\n'


def stub(path, name, log):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(STUB.format(bash=shutil.which('bash'), sep=SEP, log=log, name=name))
    path.chmod(0o755)


def calls(log):
    return [line.split(SEP)[:-1] for line in log.read_text().splitlines()] if log.exists() else []


@pytest.fixture
def checkout(tmp_path):
    """A checkout whose path has a space, with stub node, Python and Quarto's bundled Pandoc, and no
    standalone lua on PATH, so the Pandoc route is the one exercised."""
    root = tmp_path / 'my checkout'
    (root / 'scripts/hillclimb').mkdir(parents=True)
    shutil.copy(ROOT / 'scripts/hillclimb/quick-checks.sh', root / 'scripts/hillclimb/quick-checks.sh')
    logs = tmp_path / 'logs'
    logs.mkdir()
    quarto = root / 'quarto tools/bin/quarto'
    stub(quarto, 'quarto', logs / 'quarto')
    stub(root / 'quarto tools/bin/tools/x86_64/pandoc', 'pandoc', logs / 'pandoc')
    stub(root / '.venv/bin/python', 'python', logs / 'python')
    bin_dir = tmp_path / 'bin'
    stub(bin_dir / 'node', 'node', logs / 'node')
    for tool in ('dirname', 'readlink', 'ls', 'head'):
        (bin_dir / tool).symlink_to(shutil.which(tool))
    env = {'PATH': str(bin_dir), 'QUARTO': str(quarto), 'HOME': str(tmp_path)}
    return root, logs, env


def run_quick(checkout, *args, **env):
    root, logs, base = checkout
    return subprocess.run([shutil.which('bash'), str(root / 'scripts/hillclimb/quick-checks.sh'), *args],
                          capture_output=True, text=True, env={**base, **env})


def test_quick_runs_lua_node_and_python_without_browsers(checkout):
    result = run_quick(checkout)
    assert result.returncode == 0, result.stderr
    _, logs, _ = checkout
    assert calls(logs / 'pandoc') == [['lua', 'tests/lua/test_site.lua'], ['lua', 'tests/lua/test_charts.lua']]
    assert calls(logs / 'node') == [['--test', 'tests/node/theme.test.cjs', 'tests/node/icons.test.cjs', 'tests/node/preview.test.cjs']]
    assert calls(logs / 'python') == [['-m', 'pytest', '-q', '-x', '-n', 'auto', 'tests', '--ignore=tests/browser']]
    assert 'Not the gate' in result.stdout


def test_quick_takes_a_worker_count_and_forwards_pytest_arguments(checkout):
    assert run_quick(checkout, 'tests/browser', '-k', 'chart or hover', CHECKS_WORKERS='3').returncode == 0
    _, logs, _ = checkout
    assert calls(logs / 'python') == [['-m', 'pytest', '-q', '-x', '-n', '3', 'tests/browser', '-k', 'chart or hover']]


@pytest.mark.parametrize('failing', ['pandoc', 'node', 'python'])
def test_quick_fails_when_any_suite_fails(checkout, failing):
    result = run_quick(checkout, **{f'STUB_STATUS_{failing}': '1'})
    assert result.returncode != 0
    assert 'Quick checks passed' not in result.stdout


@pytest.mark.parametrize('status', [0, 3])
def test_hc_quick_dispatches_forwards_arguments_and_never_stamps_checks(tmp_path, status):
    root = tmp_path / 'my checkout'
    (root / 'scripts/hillclimb').mkdir(parents=True)
    shutil.copy(ROOT / 'scripts/hillclimb/hc.sh', root / 'scripts/hillclimb/hc.sh')
    log = tmp_path / 'quick.log'
    stub(root / 'scripts/hillclimb/quick-checks.sh', 'quick', log)
    subprocess.run(['git', 'init', '-q', str(root)], check=True)
    result = subprocess.run(['bash', str(root / 'scripts/hillclimb/hc.sh'), 'quick', '-k', 'a b'], cwd=root,
                            capture_output=True, text=True, env={**os.environ, 'STUB_STATUS_quick': str(status)})
    assert result.returncode == status, result.stderr
    assert calls(log) == [['-k', 'a b']]
    assert not (root / 'checks.ok').exists()


def hc_checkout(tmp_path):
    root = tmp_path / 'my checkout'
    (root / 'scripts/hillclimb').mkdir(parents=True)
    shutil.copy(ROOT / 'scripts/hillclimb/hc.sh', root / 'scripts/hillclimb/hc.sh')
    subprocess.run(['git', 'init', '-q', str(root)], check=True)
    return root


FAKE_PYTHON = '#!{bash}\ncase "$*" in *"$MISSING_MODULE"*) echo "No module named $MISSING_MODULE" >&2; exit 1 ;; esac\n'


@pytest.mark.parametrize('module', ['pytest', 'xdist', 'playwright', 'pypdf'])
def test_doctor_reports_a_missing_test_module(tmp_path, module):
    """doctor names the virtualenv line MISSING and fails when one test package will not import.
    node is a stub, so no browser is launched."""
    root = hc_checkout(tmp_path)
    python = root / '.venv/bin/python'
    python.parent.mkdir(parents=True)
    python.write_text(FAKE_PYTHON.format(bash=shutil.which('bash')))
    python.chmod(0o755)
    stub(tmp_path / 'bin/node', 'node', tmp_path / 'node.log')
    env = {**os.environ, 'PATH': f'{tmp_path / "bin"}:{os.environ["PATH"]}', 'MISSING_MODULE': module}
    result = subprocess.run(['bash', str(root / 'scripts/hillclimb/hc.sh'), 'doctor'], cwd=root,
                            capture_output=True, text=True, env=env)
    assert result.returncode == 1
    assert 'MISSING .venv with pytest + xdist + playwright + pypdf' in result.stdout
    assert 'All tools present.' not in result.stdout


@pytest.mark.parametrize('version, ok', [('18.20.4', False), ('20.18.3', False), ('20.19.0', True),
                                         ('21.7.3', False), ('22.6.0', False), ('22.7.0', True), ('24.1.0', True)])
def test_doctor_requires_a_node_that_detects_module_syntax(tmp_path, version, ok):
    """doctor runs its Node check on the real node with the reported version pinned."""
    root = hc_checkout(tmp_path)
    node = tmp_path / 'bin/node'
    node.parent.mkdir(parents=True)
    # The pin is a regular file: on Linux, preloading /dev/stdin from a heredoc pipe can fail before
    # the check runs.
    pin = tmp_path / 'pin.cjs'
    pin.write_text(f"Object.defineProperty(process.versions,'node',{{value:'{version}'}})\n")
    node.write_text(f'#!{shutil.which("bash")}\nexec "{shutil.which("node")}" -r "{pin}" "$@"\n')
    node.chmod(0o755)
    env = {**os.environ, 'PATH': f'{node.parent}:{os.environ["PATH"]}'}
    result = subprocess.run(['bash', str(root / 'scripts/hillclimb/hc.sh'), 'doctor'], cwd=root,
                            capture_output=True, text=True, env=env)
    assert ('ok    node 20.19+ or 22.7+' in result.stdout) is ok, result.stdout
    assert ('MISSING node 20.19+ or 22.7+' in result.stdout) is not ok
    if not ok:
        assert result.returncode == 1 and 'All tools present.' not in result.stdout


def test_unknown_subcommand_prints_usage_and_fails(tmp_path):
    root = hc_checkout(tmp_path)
    result = subprocess.run(['bash', str(root / 'scripts/hillclimb/hc.sh'), 'no-such-command'], cwd=root,
                            capture_output=True, text=True)
    assert result.returncode == 2
    assert 'hc.sh quick' in result.stdout and 'hc.sh doctor' in result.stdout


@pytest.mark.parametrize("platform,override,main,chaos", [
    ("darwin24", "", "3", "4"),
    ("linux-gnu", "", "auto", "4"),
    ("darwin24", "2", "2", "2"),
    ("darwin24", "0", None, None),
])
def test_full_gate_distributes_browser_tests_and_keeps_chaos_separate(checkout, platform, override, main, chaos):
    root, logs, env = checkout
    stub(Path(env["PATH"]) / "python3", "versions", logs / "versions")
    shutil.copy(ROOT / "autoresearch.checks.sh", root)
    result = subprocess.run([shutil.which("bash"), "-c", 'OSTYPE=$1; source autoresearch.checks.sh', "bash", platform],
                            cwd=root, env={**env, "CHECKS_WORKERS": override}, capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    normal, seeded = calls(logs / "python")
    assert normal[-3:] == ["-k", "not seeded_chaos_run", "tests"]
    assert seeded[-3:] == ["-k", "seeded_chaos_run", "tests/browser"]
    for args, count in [(normal, main), (seeded, chaos)]:
        assert "--durations=10" in args
        if count is None:
            assert "no:xdist" in args and "-n" not in args
        else:
            assert args[args.index("-n") + 1] == count
    if main:
        assert "--dist=worksteal" in normal


@pytest.mark.parametrize("platform,shell,required", [("darwin24", "", True), ("darwin24", "1", False),
                                                    ("linux-gnu", "", False)])
def test_doctor_checks_full_chromium_when_selected(tmp_path, platform, shell, required):
    """A working shell alone cannot establish readiness for the macOS default."""
    root = hc_checkout(tmp_path)
    python = root / ".venv/bin/python"
    python.parent.mkdir(parents=True)
    python.write_text(FAKE_PYTHON.format(bash=shutil.which("bash")))
    python.chmod(0o755)
    stub(tmp_path / "bin/node", "node", tmp_path / "node.log")
    env = {**os.environ, "PATH": f'{tmp_path / "bin"}:{os.environ["PATH"]}',
           "MISSING_MODULE": 'channel="chromium"', "PORTFOLIO_HEADLESS_SHELL": shell}
    result = subprocess.run(["bash", "-c", 'OSTYPE=$1; set -- doctor; source "$0"',
                             str(root / "scripts/hillclimb/hc.sh"), platform],
                            cwd=root, env=env, capture_output=True, text=True)
    assert "ok    Python chromium" in result.stdout
    assert ("MISSING Python full Chromium" in result.stdout) is required
    if required:
        assert result.returncode == 1


@pytest.mark.parametrize("missing", ["axe-core", "pngjs", None])
def test_doctor_checks_evidence_modules(tmp_path, missing):
    root = hc_checkout(tmp_path)
    for name in ("axe-core", "pngjs"):
        if name != missing:
            module = root / ".autoresearch-tools/node_modules" / name
            module.mkdir(parents=True)
            (module / "index.js").write_text("module.exports = {};")
    result = subprocess.run(["bash", "scripts/hillclimb/hc.sh", "doctor"], cwd=root,
                            capture_output=True, text=True, timeout=30)
    status = "MISSING " if missing else "ok    "
    assert status + "evidence and accessibility tools" in result.stdout
    if missing:
        assert result.returncode == 1


@pytest.mark.parametrize("version", ["4.14.1", "4.14.0"])
def test_findings_installs_only_when_axe_pin_differs(tmp_path, version):
    root = hc_checkout(tmp_path)
    module = root / ".autoresearch-tools/node_modules/axe-core"
    module.mkdir(parents=True)
    (module / "package.json").write_text('{"version":"' + version + '"}')
    (root / "autoresearch.audit.cjs").write_text(
        'require("fs").writeFileSync(process.env.AUDIT_LIST, ""); console.log("METRIC polish 1")')
    tools = tmp_path / "bin"
    log = tmp_path / "npm.log"
    stub(tools / "npm", "npm", log)
    subprocess.run(["bash", "scripts/hillclimb/hc.sh", "findings"], cwd=root,
                   env={**os.environ, "PATH": f'{tools}:{os.environ["PATH"]}'}, check=True, timeout=30)
    assert calls(log) == ([] if version == "4.14.1" else [
        ["install", "--silent", "--prefix", ".autoresearch-tools", "axe-core@4.14.1"]])
