"""scripts/checks.py: the gate and its areas, the same on every system. No tool is run here but pytest's own listing."""
import importlib.util
import os
from pathlib import Path
import subprocess
import sys
from types import SimpleNamespace

import pytest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("checks", ROOT / "scripts/checks.py")
checks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checks)


@pytest.fixture
def ran(monkeypatch, tmp_path):
    """Records each command instead of running it; ran.fail names the one that fails."""
    calls = SimpleNamespace(commands=[], fail=None, environment=None)

    def run(command, cwd, env):
        calls.commands.append(command)
        calls.environment = env
        return SimpleNamespace(returncode=3 if calls.fail and calls.fail in " ".join(command) else 0)

    monkeypatch.setattr(checks.subprocess, "run", run)
    monkeypatch.setattr(checks, "python", lambda: "python")
    monkeypatch.setattr(checks, "lua", lambda: ["lua"])
    monkeypatch.delenv("CHECKS_WORKERS", raising=False)
    return calls


def test_the_gate_runs_everything_in_order(ran, capsys):
    assert checks.main([]) == 0
    said = [" ".join(command) for command in ran.commands]
    assert [next(word for word in ("lua ", "--test", "check_versions", "not chaos", "-m chaos") if word in line) for line in said] == [
        "lua ", "lua ", "--test", "check_versions", "not chaos", "-m chaos"], said
    assert said[4].endswith("-n auto --dist worksteal -m not chaos tests")
    assert "-n 4" in said[5]
    assert ran.environment["RUN_BROWSER_TESTS"] == "1" and ran.environment["PYTHONUTF8"] == "1"
    assert "All checks passed." in capsys.readouterr().out


def test_every_node_test_is_in_the_gate():
    assert {f"{name}.test.cjs" for name in checks.NODE_TESTS} == {path.name for path in (ROOT / "tests/node").glob("*.test.cjs")}


def test_an_area_runs_alone_and_does_not_claim_the_gate(ran, capsys):
    assert checks.main(["museum"]) == 0
    assert [command[-3:] for command in ran.commands] == [["-m", "museum", "tests/browser"]]
    out = capsys.readouterr().out
    assert "All checks passed" not in out and "Not the gate" in out
    assert checks.main(["musuem"]) == 2 and len(ran.commands) == 1


def test_the_first_failure_stops_the_run_with_its_status(ran, capsys):
    ran.fail = "--test"
    assert checks.main([]) == 3
    assert "--test" in ran.commands[-1]
    assert "All checks passed" not in capsys.readouterr().out


@pytest.mark.parametrize("workers,flags", [("0", ["-p", "no:xdist"]), ("6", ["-n", "6", "--dist", "worksteal"])])
def test_checks_workers_sets_the_processes(ran, monkeypatch, workers, flags):
    monkeypatch.setenv("CHECKS_WORKERS", workers)
    assert checks.pytest("tests")[5:-1] == flags
    assert ("no:xdist" in checks.pytest("tests", workers="4")) == (workers == "0")


@pytest.mark.parametrize("place", [".venv/bin/python", ".venv/Scripts/python.exe"])
def test_the_checkouts_python_is_found_on_every_system(monkeypatch, tmp_path, place):
    monkeypatch.setattr(checks, "ROOT", tmp_path)
    with pytest.raises(SystemExit, match="setup-agent"):
        checks.python()
    (tmp_path / place).parent.mkdir(parents=True)
    (tmp_path / place).touch()
    assert checks.python() == str(tmp_path / place)


@pytest.mark.parametrize("bundled", ["tools/x86_64/pandoc", "tools/pandoc.exe"])
def test_quartos_pandoc_stands_in_for_lua(monkeypatch, tmp_path, bundled):
    monkeypatch.setattr(checks.shutil, "which", lambda name: None)
    monkeypatch.setenv("QUARTO", str(tmp_path / "bin/quarto"))
    with pytest.raises(SystemExit, match="QUARTO"):
        checks.lua()
    (tmp_path / "bin" / bundled).parent.mkdir(parents=True)
    (tmp_path / "bin" / bundled).touch()
    assert checks.lua() == [str(tmp_path / "bin" / bundled), "lua"]


@pytest.mark.skipif(os.environ.get("RUN_BROWSER_TESTS") != "1", reason="Set RUN_BROWSER_TESTS=1 to list the browser suite")
def test_every_browser_test_is_in_exactly_one_area():
    def listed(*arguments):
        found = subprocess.run([sys.executable, "-m", "pytest", "--collect-only", "-q", "-p", "no:cacheprovider", *arguments, "tests/browser"],
                               cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
        assert found.returncode == 0, found.stdout + found.stderr
        return [line for line in found.stdout.splitlines() if "::" in line]

    areas = [listed("-m", area) for area in (*checks.BROWSER, "chaos")]
    assert all(areas) and sorted(sum(areas, [])) == sorted(listed())
