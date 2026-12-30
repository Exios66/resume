"""Run the Node tests of the film at the foot of Projects with the Python suite, which the gate collects whole."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_the_owlcot_film_passes_its_node_tests():
    """One file for each group. The groups are listed in tests/node/owlcot-film.cjs."""
    files = sorted(str(path.relative_to(ROOT)) for path in (ROOT / "tests/node").glob("owlcot-*.test.cjs"))
    assert len(files) >= 7, files
    result = subprocess.run(["node", "--test", *files], cwd=ROOT, capture_output=True, text=True)
    assert result.returncode == 0, result.stdout + result.stderr
