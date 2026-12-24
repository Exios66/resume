"""GLSL leaves smoothstep undefined when its first edge is not the smaller one. Most drivers draw the ramp the author
meant, but none has to, so a falling ramp in the site's shaders is written 1.-smoothstep(low,high,x)."""
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SOURCES = sorted([*ROOT.glob("assets/emergence/*.js"), *ROOT.glob("assets/js/*.js")])
KNOWN = {"max": max, "min": min, "abs": abs, "sqrt": lambda v: v ** .5, "fwidth": lambda v: abs(v), "vec2": lambda v: v}


def ramps(source):
    """Each smoothstep call as its line and three arguments."""
    for call in re.finditer(r"\bsmoothstep\(", source):
        depth, parts, last = 1, [], call.end()
        for i in range(call.end(), len(source)):
            depth += (source[i] in "([{") - (source[i] in ")]}")
            if not depth or depth == 1 and source[i] == ",":
                parts.append(source[last:i].strip())
                last = i + 1
            if not depth:
                break
        yield source.count("\n", 0, call.start()) + 1, parts


def value(edge, size, branch=2):
    """The edge with every name and inserted number taken as one small size: enough to tell which edge is larger.
    branch is 2 where a condition in it holds and 3 where it does not."""
    edge = re.sub(r"\$\{.*?\}", "size", edge)
    edge = re.sub(r"(\S+) \? (\S+) : (\S+)", rf"\{branch}", edge)
    edge = re.sub(r"(?<![\w.])(\d+)\.(?!\d)", r"\1.0", edge)
    names = {name: size for name in re.findall(r"(?<![\d.])[A-Za-z_]\w*", edge)}
    edge = re.sub(r"(\w)\.[a-z]+\b", r"\1", edge)
    return eval(edge, {"__builtins__": {}}, {**names, **KNOWN})


def backwards(source):
    def wrong(low, high, branch):
        pairs = [(value(low, size, branch), value(high, size, branch)) for size in (.001, .05, .3, .9)]
        # Two edges can meet at one made-up size. Edges that meet at every size are one edge, unless each takes in a
        # number of its own, which looks the same from here.
        same = low == high or "${" not in low + high and all(a == b for a, b in pairs)
        return any(a > b for a, b in pairs) or same
    return [(line, edges) for line, edges in ramps(source)
            if len(edges) == 3 and any(wrong(*edges[:2], branch) for branch in (2, 3))]


def test_the_check_tells_a_falling_ramp_from_a_rising_one():
    assert backwards("a=smoothstep(.55,-.25,x); b=smoothstep(core*1.25,core*.55,r); c=smoothstep(.2+e.y,.2,abs(max(a,b)));")
    assert backwards("a=smoothstep(.2,.2,x);") and backwards("a=smoothstep(core,core,x);")
    assert backwards("a=smoothstep(moon ? .455 : .42,moon ? .5 : .375,r);") and backwards("a=smoothstep(moon ? .5 : .3,moon ? .4 : .4,r);")
    assert not backwards("a=1.-smoothstep(-.25,.55,x); b=smoothstep(core*.55,core*1.25,r); c=smoothstep(moon ? .4 : .3,moon ? .5 : .4,r);")


@pytest.mark.parametrize("path", SOURCES, ids=lambda path: path.name)
def test_every_ramp_in_a_shader_runs_from_its_smaller_edge(path):
    assert not backwards(path.read_text(encoding="utf-8"))


@pytest.mark.parametrize("path", SOURCES, ids=lambda path: path.name)
def test_no_shader_raises_a_number_that_rounding_can_push_below_zero(path):
    """pow is undefined below zero, and a dot product of two unit vectors can come out just above one."""
    assert not re.findall(r"pow\(1\.-max\(|\w+=max\(0\.,dot\([^)]*\)\)[^;]*pow\(1\.-", path.read_text(encoding="utf-8"))
