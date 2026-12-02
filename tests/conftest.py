"""Scheduling for parallel runs with pytest-xdist (`-n auto`); serial runs are unaffected.

The browser suite serves docs/ read-only on an ephemeral port per worker, so each of its
tests can go to any worker. The Python suite goes to one worker as a single unit, in its
usual order: some of its tests rewrite tracked files in place (test_covers regenerates
partials/covers/) that others read, so they must not run at the same time as each other.

xdist's own `--dist loadgroup` cannot express this with pytest 9.2: it groups by appending
`@group` to item._nodeid, which pytest 9.2 no longer reads, so its groups are silently
ignored. This scheduler groups by test path instead.
"""

from pathlib import Path

import pytest

PYTHON_TESTS = Path(__file__).resolve().parent / "python"


@pytest.hookimpl(optionalhook=True)
def pytest_xdist_make_scheduler(config, log):
    if config.getvalue("dist") != "load":
        return None  # an explicit --dist choice keeps xdist's own scheduler
    from xdist.scheduler import LoadScopeScheduling

    prefix = PYTHON_TESTS.relative_to(config.rootpath).as_posix() + "/"

    class PythonSuiteOnOneWorker(LoadScopeScheduling):
        """One work unit for all of tests/python; every other test is its own unit.

        LoadScopeScheduling hands out the largest unit first, so the Python suite starts
        at once on one worker while the browser tests spread over the others.
        """

        def _split_scope(self, nodeid):
            return prefix if nodeid.startswith(prefix) else nodeid

    return PythonSuiteOnOneWorker(config, log)
