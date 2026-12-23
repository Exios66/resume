"""Sorts the browser suite by the part of the site each test opens, so one part can run alone: pytest -m museum tests/browser."""
import inspect
import re

import pytest

MUSEUM = re.compile(r"museum|rotunda|(?:walk|reef|garden|rooms)\.js", re.I)


def pytest_configure(config):
    for area, what in (("museum", "opens the Museum of Emergence"), ("terminal", "opens the Owlcot terminal and its sky, not the museum"),
                       ("site", "opens the portfolio's other pages"), ("chaos", "a seeded random visit to the museum, run on its own")):
        config.addinivalue_line("markers", f"{area}: {what}")


def pytest_collection_modifyitems(items):
    for item in items:
        if item.path.parent.name != "browser":
            continue
        code = inspect.getsource(item.function)
        area = ("chaos" if "chaos" in item.originalname else "museum" if MUSEUM.search(code)
                else "terminal" if "emergence.html" in code else "site")
        item.add_marker(getattr(pytest.mark, area))
