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


def argument(source, start):
    """The text from `start` to the comma, semicolon or bracket that ends it."""
    depth = 0
    for end in range(start, len(source)):
        if depth == 0 and source[end] in ",;)":
            return source[start:end]
        depth += {"(": 1, ")": -1}.get(source[end], 0)
    return source[start:]


def settled(value, last=True):
    """`value` with P for every call whose result cannot be below zero, and U where it cannot be above one either. Until the
    `last` pass a min() of a name waits for what the name may hold."""
    for call in re.finditer(r"\b(max|min|abs|clamp|smoothstep|noise|cloud|fract|sqrt|length|texture|pow)\(", value):
        parts, at = [], call.end()
        while at <= len(value):
            parts.append(argument(value, at))
            at += len(parts[-1]) + 1
            if value[at-1:at] != ",":
                break
        name, inner = call[1], [settled(part, last) for part in parts]
        if name in ("smoothstep", "noise", "cloud", "fract", "texture") or name == "clamp" and parts[1:] == ["0.", "1."]:
            result = "U"
        elif name == "min":
            waits = not last and any(re.search(r"(?<![.\w])[a-z]\w*\b(?!\()", part) for part in inner)
            result = "U" if "1." in parts and not waits and not any(map(signed, inner)) else None
        elif name == "abs":
            result = "U" if inner == ["2.*U-1."] else "P"
        elif name in ("max", "clamp"):
            result = "P" if "0." in parts[:2] else None
        else:
            result = "P"
        if result:
            return settled(value[:call.start()] + result + value[at:], last)
    return re.sub(r"\b1\.-U\b(?![*/])|\.5\+\.5\*(?:sin|cos)\([^()]*\)", "U", value)


def signed(value):
    """Whether a settled value could be below zero: a difference, or something that points either way."""
    return bool(re.search(r"-|\b(?:min|dot|sin|cos|tan|mix|clamp|sign)\(|\b(?![UP]\.)[A-Za-z]\w*\.[xyzw]\b", value))


def given(source, name, end):
    """Every value `name`, or a part of it, may hold at `end`, each with the operator that gave it and the place
    it stands: back to the last plain one for the whole name that no closed block, if or else could have skipped."""
    values = []
    for at in reversed(list(re.finditer(rf"(?<![.\w]){name}(\.\w+)?([-+*/]?)=(?!=)", source[:end]))):
        values.append((at[2], argument(source, at.end()), at.end()))
        depth = lowest = 0
        for letter in source[at.end():end]:
            depth += {"{": 1, "}": -1}.get(letter, 0)
            lowest = min(lowest, depth)
        if not at[1] and not at[2] and not lowest and not re.search(r"(?:^|[;{}])(?:if\(|else\b)[^;{}]*$", source[:at.start()]):
            break
    return values


def spelled_out(value, source, end, depth=3):
    """`value` settled, with each name replaced by what it may hold: U or P as in settled(), or a result that could be
    below zero. A name times itself is a square."""
    def result(match):
        texts = given(source, match[1], end) if depth else []
        results = [("-" if by == "-" else "") + spelled_out(text, source, place, depth - 1) for by, text, place in texts]
        for text in results:
            if signed(text):
                return f"({text})"
        if results and all(re.fullmatch("[UP]", text) for text in results):
            # Adding or dividing can carry a part of one past it.
            return "U" if set(results) == {"U"} and not {by for by, *_ in texts} & {"+", "/"} else "P"
        return match[0]
    value = re.sub(r"^(?:[^()?]|\((?:[^()]|\([^()]*\))*\))*\?", "", value)  # a condition is not part of the result
    value = re.sub(r"(?<![.\w])([a-z]\w*)\*\1\b(?![.(])", "P", value)
    return settled(re.sub(r"(?<![.\w])([a-z]\w*)\b(?!\()(?:\.[xyzw]\b)?", result, settled(value, last=False)))


def below_zero(source):
    """The numbers a shader raises to a power that could be below zero, where GLSL leaves pow undefined. A plain name is
    judged by the values it may have been given."""
    source = re.sub(r" *([-+*/=<>?:,;(){}]) *", r"\1", source)
    raised = [(argument(source, call.end()), call.start()) for call in re.finditer(r"(?<![.\w])pow\(", source)]
    return [value for value, at in raised if signed(spelled_out(value, source, at))]


@pytest.mark.parametrize("line", ["pow(1.-max(0.,dot(n,V)),2.)", "pow(1.-abs(toward),3.)", "pow(world.z-flame.z,2.)", "pow((v-1.05)*7.,2.)",
                                  "pow(sin(x),.55)", "graze=1.-abs(dot(n,V)), r=1.; a=pow(graze,2.)", "face=max(0.,dot(n,V)), graze=pow(1.-face,4.);",
                                  "cosT=sqrt(k); b=pow(1.-cosT,5.);", "cosT = sqrt(k); b=pow(1.-cosT,5.);",
                                  "graze = 1.-abs(dot(n,V)); a = pow(graze, 2.);", "pow(abs(v-1.05)-7.,2.)", "pow(max(0.,a)-.5,2.)",
                                  "pow(noise(p)-.5,2.)", "pow(1.-min(1.,a)*2.,2.)", "pow(clamp(a,-1.,1.),2.)", "pow(n.z,2.)",
                                  "x=a-b; y=pow(x,2.);", "x=-dot(a,b); y=pow(x,2.);", "x=2.*sin(a); y=pow(x,2.);", "x=mix(-1.,1.,a); y=pow(x,2.);",
                                  "x=1.; x-=a; y=pow(x,2.);", "x=1.; x -= a; y=pow(x*.5,2.);", "x=a-b; y=pow(x*2.,2.);", "x=a-b; z=x*2.; y=pow(z,2.);",
                                  "x=a-b; if(c>0.)x=1.; y=pow(x,2.);", "if(c>0.)x=a-b; else x=1.; y=pow(x,2.);", "x=c>0.?a-b:1.; y=pow(x,2.);",
                                  "x=1.; if(c>0.){x=a-b;} y=pow(x,2.);", "x=fract(a);x+=fract(b);y=pow((1.-x),2.);",
                                  "vec2 q=abs(p);q.x=-1.;float y=pow(q.x*.5,2.);",
                                  "vec2 q=-abs(p);float x=q.x;q=abs(p);float z=q.x;float y=pow(x,2.);",
                                  "vec2 q=-abs(p);float x=q.x;q=abs(p);float y=pow(x,2.);",
                                  "vec2 q=abs(p);float x=-1.;float y=pow(q.x*min(1.,x),2.);", "pow(N.z,2.)", "pow(tan(a),2.)"])
def test_the_check_finds_a_number_that_could_be_below_zero(line):
    assert below_zero(line)


@pytest.mark.parametrize("line", ["pow(abs(v-1.05)*7.,2.)", "pow(1.-clamp(dot(n,V),0.,1.),2.)", "graze = 1.-min(1.,abs(dot(n,V))); a = pow(graze, 2.);",
                                  "pow(max(dot(n,V),0.),9.)", "pow(max(0.,1.-abs(z-.32)*9.),2.)", "pow(.5+.5*sin(z*1.6-t),6.)", "q=abs(p-c); a=pow(q.x,2.6);",
                                  "x=a-b; x=abs(x); y=pow(x,2.);", "x=a-b; y=pow(x*x,2.);", "x=1.; x+=.5; y=pow(x*.5,2.);", "x=n.w>0.?1.9:1.1; y=pow(abs(z)/x,2.);"])
def test_the_check_passes_a_number_that_is_never_below_zero(line):
    assert not below_zero(line)


# Two numbers are kept above zero by the line around them, which the check cannot see.
KEPT_ABOVE_ZERO = {"exhibits.js": ["1.-pow(abs(p.x)/1.48,2.5)"],  # reached only where abs(p.x) < 1.45
                   "lights.js": ["1.-r"]}  # a point beyond 1 has been discarded


@pytest.mark.parametrize("path", SOURCES, ids=lambda path: path.name)
def test_no_shader_raises_a_number_that_could_be_below_zero(path):
    assert below_zero(path.read_text(encoding="utf-8")) == KEPT_ABOVE_ZERO.get(path.name, [])
