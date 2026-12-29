"""Run the Projects footer scene's Node tests with the Python suite, which the gate collects whole."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_owlcot_scene_loops_and_stays_readable():
    result = subprocess.run(["node", "--test", "tests/node/owlcot.test.cjs"], cwd=ROOT, capture_output=True, text=True)
    assert result.returncode == 0, result.stdout + result.stderr
