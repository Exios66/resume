"""Seeded chaos runs through the Morningstar museum, shared by the browser suite and the soak script.

A run logs in, then takes a few hundred random visitor actions: terminal commands, hall drags and
map taps, entering rooms, reading case studies, signing the guest book, held and overlapping keys, touch arrows, drags, quality changes, resizes,
reduced motion, blur, hidden tabs, WebGL context loss, logout and reopening. Optional faults delay or
abort the museum's assets. After every action it checks invariants that hold whatever the visitor does:

- no uncaught error or console error;
- at most one 3D canvas, and the camera is finite, inside the walkable area of its space, and either
  moves no faster than walking pace or lands on an entry point (never teleports elsewhere);
- once every input is released, the camera stops (no stuck key) and, with the museum closed,
  nothing keeps drawing the 3D view;
- a closed museum keeps no audio playing, holds no focus, and never stacks GPU contexts;
- a case study open beside an exhibit, or the guest book, closes with the museum, and nobody walks while it is read.

The same seed replays the same actions, so a failure prints the seed and the last actions to replay.
"""

import math
import random
import time

from playwright.sync_api import TimeoutError

# How long, in milliseconds, a room of the museum may take to open. Without a graphics card the aquarium needs about 9 s
# alone and over 30 s when four tests draw at once, so this only bounds a hang; it is not a speed target.
ROOM_OPENS = 60000

# Instrument the page before its scripts run: record every camera the walk draws, its WebGL contexts
# and audio contexts. Uniform locations are tagged with their name so the camera is found whichever
# program sets it.
INSTRUMENT = r"""
(() => {
  const chaos = window.__chaos = { eyes: [], seq: 0, page: Math.random(), contexts: 0, lost: 0, audio: [] };
  // What each 3D view still holds on the graphics card. A lost view holds nothing, and neither does an emptied one.
  const owned = new Map();
  chaos.holding = () => {
    for (const [gl, things] of owned) if (gl.isContextLost()) things.clear();
    return [...owned.values()].filter(things => things.size).length;
  };
  for (const kind of ["Texture", "Buffer", "Framebuffer", "Renderbuffer", "VertexArray", "Program", "Shader"]) {
    const P = WebGL2RenderingContext.prototype, make = P["create" + kind], drop = P["delete" + kind];
    P["create" + kind] = function(...how) { const thing = make.apply(this, how); if (thing) owned.get(this)?.add(thing); return thing; };
    P["delete" + kind] = function(thing) { owned.get(this)?.delete(thing); return drop.call(this, thing); };
  }
  const P = WebGL2RenderingContext.prototype, locate = P.getUniformLocation, set = P.uniform4f;
  P.getUniformLocation = function(program, name) {
    const at = locate.call(this, program, name);
    if (at) at.__name = name;
    return at;
  };
  P.uniform4f = function(at, x, y, s, c) {
    if (at && at.__name === "eye" && this.canvas.classList.contains("walk-view")) {
      const d = document.querySelector(".rotunda"), last = chaos.eyes.at(-1);
      // Before the museum the finishing pass works at half size, so there the same camera comes a second time, halved.
      if (d?.dataset.space === "14" && last && y && x === last[2]/2 && y === last[3]/2) return set.call(this, at, x, y, s, c);
      // What the pools mirror is drawn once, from a place of its own over the water and onto a picture of 1,024 points.
      if (d?.dataset.space === "14" && x === 0 && y === -14.5 && s === 0 && c === 1) {
        const [, , wide, high] = this.getParameter(this.VIEWPORT);
        if (wide === 1024 && (high === 1024 || high === 512)) return set.call(this, at, x, y, s, c);
      }
      chaos.eyes.push([++chaos.seq, performance.now(), x, y, s, c, d && d.classList.contains("walking") ? +d.dataset.space : null, !!d && d.classList.contains("seated")]);
      if (chaos.eyes.length > 4000) chaos.eyes.splice(0, 2000);
    }
    return set.call(this, at, x, y, s, c);
  };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(kind, options) {
    const known = this.__chaosGl;
    const ctx = get.call(this, kind, options);
    if (ctx && kind === "webgl2" && !known) {
      this.__chaosGl = true;
      chaos.contexts++;
      owned.set(ctx, new Set());
      this.addEventListener("webglcontextlost", () => chaos.lost++);
    }
    return ctx;
  };
  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Base = window[name];
    if (!Base) continue;
    window[name] = class extends Base { constructor(...a) { super(...a); chaos.audio.push(this); } };
  }
  // A hidden tab is simulated: the page reads document.hidden and hears visibilitychange.
  let hidden = false;
  Object.defineProperty(Document.prototype, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(Document.prototype, "visibilityState", { configurable: true,
    get: () => hidden ? "hidden" : "visible" });
  chaos.hide = value => { hidden = value; document.dispatchEvent(new Event("visibilitychange")); };
})();
"""

SPEED = 2.7          # metres per second, walk.js
OUTSIDE = 14         # the court before the doors, where one walks faster than indoors
HASTE = 1.9
CATCH_UP = .15       # after a stalled frame the walk catches up by at most 0.15 s of walking in one step
WINDOW = 1000        # ms: over a longer window the camera cannot outrun walking pace plus one catch-up
# Where each exhibit of the hall stands, how near its foot a visitor can walk, and the spot before it. The
# seventh, the mailroom's, hangs on the west pier.
BAYS = [(5.4 * math.sin(i * math.pi / 3), 5.4 * math.cos(i * math.pi / 3), 1.82) for i in range(6)] + [(-6.02, 0, .95)]
# The lectern with the guest book closes off the corner between the first two plinths.
LECTERN = (-4.9 * .5, 4.9 * math.cos(math.pi / 6), 1.6)
STOPS = [(2.9 * math.sin(i * math.pi / 3), 2.9 * math.cos(i * math.pi / 3)) for i in range(6)] + [(-4.25, 0)]
# The panel in each of the first six rooms: which side it stands at, how far in it reaches, and its middle.
PANELS = {0: (-1, 2.84, -1.86), 1: (-1, 3.42, -2.55), 2: (-1, 2.34, -1.86), 3: (1, .98, -1.30), 4: (-1, 2.62, -1.86), 5: (-1, 1.60, -2.40)}
LIMITS = [(3.34, 1), (4, 1), (2.76, .99), (1.46, 4.12), (3, .95), (2.13, 4)]
# The aquarium's loop: the south hall, the tunnel (which widens to a dome), the north gallery, and the two
# passages and the long gallery that lead back. Its seats, columns and the bathysphere stand in the way.
AQUARIUM = [(-6.05, 6.05, -5.86, -.86), (-.86, .86, -1, 17), (-6.05, 6.05, 16.86, 21.4),
            (5.9, 17.15, -5.7, -3.5), (14.86, 17.15, -5.7, 21.4), (5.9, 17.15, 19.5, 21.4)]
SEATS = [(-4.4, -1.36, -3.36, -1.64), (1.36, 5.9, -3.36, -1.64)]
STANDING = [(-3.7, 19.4, .92), (3.7, 19.4, .92), (-5.0, -5.1, .86)]
# The garden, as (left, right, south, north): the promenade, the two outer walks, three crossings (the last
# stops at the pond's shore), the bridge, its viewing deck and the terrace.
GARDEN = [(-1.75, 1.75, -5.86, 9.25), (-7, -5.03, -5.86, 22.6), (5.03, 7, -5.86, 22.6),
          (-7, 7, -5.44, -3.56), (-7, 7, .56, 2.44), (-7, 7, 6.56, 8.18),
          (-.9, .9, 9.2, 20.3), (-2.05, 2.05, 12.75, 16.05), (-7, 7, 20.25, 22.6)]


# The wave room, as (left, right, south, north): the walk all round the pool, then its alcoves. The great one is empty and
# each of the others has a bench across the back. Then the two piers, and the desk, which stands turned to the door.
WAVES = [(-7.68, 7.68, -5.86, -.14), (-7.68, -2.74, -5.86, 15.13), (6.34, 7.68, -5.86, 15.13), (-7.68, 7.68, 11.94, 15.13)]
NOOKS = [(-2.68, 2.68, 15.1, 17.25), (-6.73, -4.47, 15.1, 16.25), (4.47, 6.73, 15.1, 16.25),
         *((*side, middle - 1.28, middle + 1.28) for side in ((-8.8, -7.65), (7.65, 8.8)) for middle in (1.2, 6.2, 11.2))]
PIERS = [(-3.66, 3.4, .8), (-3.66, 8.9, .8)]


# Upstairs. The lift by the northeast pier; the gallery between its rail and its wall, with three bronzes in it; the
# planetarium behind the gallery's east side, with its projector in the middle and the console before that; the hall of
# mirrors behind its west side, with two plinths halfway along and the figure near its end.
LIFT = (4.95 * .5, 4.95 * math.cos(math.pi / 6))
BRONZES = [(9.72 * math.sin(k * math.pi / 6), 9.72 * math.cos(k * math.pi / 6)) for k in (5, 7, 11)]
GALLERY_BENCHES = [k * math.pi / 3 for k in range(6)]
PLINTHS, FIGURE = [(-2.36, 0), (2.36, 0)], (0, 4.35)
SETTLES = [(2.4 * side, middle) for side in (-1, 1) for middle in (-2.75, 2.75)]
COUCHES = [side * turn for side in (-1, 1) for turn in (.95, 2.08)]


# The pictures the 3D view is painted with. The hall's own stills are the only ones a fault may lose.
WALK_PICTURES = {"murals.webp", "signs.webp"}


def by_the_lift(x, y):
    """How far to the side of the lift's own way a place is, and how far out from the middle of the hall."""
    return abs(x * math.cos(math.pi / 6) - y * .5), x * .5 + y * math.cos(math.pi / 6)


def boarding(x, y):
    """On the way between the hall's floor and the cab, through the open doors."""
    aside, out = by_the_lift(x, y)
    return aside < .35 and 2.9 < out < 4.97


def leaving_the_lift(x, y):
    """On the lower level, on the way between the cab and the floor before it."""
    return abs(x) < .35 and -.2 < y < 2.06


def stepping(space, x, y):
    """On the step between a floor and the lift's cab, in the hall or on the lower level."""
    return space == -1 and boarding(x, y) or space == 13 and leaving_the_lift(x, y)


def by_the_computer(x, y):
    """Inside the space the computer's desk takes up, with room for the visitor's shoulders."""
    turn, dx, dy = math.atan2(.62, -.785), x + 2.55, y + 1.75
    along, out = dx * math.cos(turn) - dy * math.sin(turn), dx * math.sin(turn) + dy * math.cos(turn)
    return abs(along) < .98 and abs(out) < .68


def before_the_doors(aside, y):
    """The court south of the pools, the way between them, the steps, the portico with its columns, and the doorway."""
    if y < -1.9:
        if min(math.dist((aside, y), post) for post in ((4.55, -26.6), (4.55, -3))) < .55:
            return False
        return y > -43 and (aside < 10.8 if y < -25.75 else aside < 4.5 or (y > -3.85 and aside < 8.1))
    if y < 3.14:
        return aside < 8.25
    columns = [(u, 4.45) for u in (1.5, 3.95, 6.35, 8.75)] + [(u, 7.1) for u in (3.95, 8.75)]
    return aside < 9.1 and all(math.dist((aside, y), column) >= .86 for column in columns) if y < 9.75 else aside < 1.22 and y < 12.8


def in_the_gallery(x, y):
    """The ring upstairs, clear of its bronzes, and the way into the lift."""
    aside, out = by_the_lift(x, y)
    return (7.36 < math.hypot(x, y) < 9.86 and all(math.hypot(x - u, y - v) >= .77 for u, v in BRONZES)
            or aside < .31 and 4.69 < out < 7.56)


def on_the_lower_level(x, y):
    """A fan of brick round the lift: a straight wall behind it, and one for each of the seven other ways to look."""
    inside = all(x * math.sin(k * math.pi / 4 + math.pi / 8) + y * math.cos(k * math.pi / 4 + math.pi / 8) < 5.66 for k in range(8))
    return inside and y > -.81 and math.hypot(x, y) > 1.27 or leaving_the_lift(x, y)


def in_the_garden(x, y):
    """The tea pavilion's front posts stand on the terrace, and a stone of the cascade juts over the shore path."""
    return (any(left < x < right and south < y < north for left, right, south, north in GARDEN)
            and all(math.hypot(x - u, y - 20.7) > .4 for u in (-1.95, 1.95))
            and math.hypot(x - 4.9, y - 19.1) > .4)


def in_the_mirrors(x, y):
    return (abs(x) < 2.29 and -6.21 < y < 6.36 and math.dist((x, y), FIGURE) > 1.01
            and all(math.dist((x, y), plinth) > .77 for plinth in PLINTHS))


def in_the_wave_room(x, y):
    return (any(left < x < right and south < y < north for left, right, south, north in WAVES + NOOKS)
            and all(math.hypot(x - u, y - v) > r for u, v, r in PIERS) and not by_the_computer(x, y))


def in_the_aquarium(x, y):
    return (math.hypot(x, y - 8) < 2.2 or any(left < x < right and south < y < north for left, right, south, north in AQUARIUM)
            ) and all(math.hypot(x - u, y - v) > r + .4 for u, v, r in STANDING) and not any(
                left < x < right and south < y < north for left, right, south, north in SEATS)


def in_the_sorting_hall(x, y):
    """Round to the north, straight to the south, with the tree, the desk and its chair in it. The case with one claim
    and its facts stands to the west, lengthways to the door."""
    clear = (math.hypot(x, y - 1.4) >= 1.45 and not (abs(x - 2.75) < 1.15 and abs(y + .15) < .9)
             and math.hypot(x - 2.8, y + .93) >= .45 and not (abs(x + 3.75) < 1.05 and abs(y + 1.55) < .72))
    return clear and y > -5.86 and (abs(x) < 6.2 if y < 1.4 else math.hypot(x, y - 1.4) < 6.2)


def in_the_way(space, x, y):
    """What stands on the floor of a room round the hall."""
    if space == 4:
        # The spiral pavilion's ring of columns, open at the door.
        return any(math.dist((x, y), (5 * math.cos(turn), 5 * math.sin(turn))) <= .62
                   for turn in (i * math.pi / 10 for i in range(20) if i != 15))
    if space == 3:
        # The computer in the corner of the Tide hall's pier.
        return math.hypot(x + 1.12, y - 4.05) <= .66
    # The step the lattice's brass ant stands on, and the computer beside its door.
    return space == 5 and (x >= 1.65 and 1.55 <= y <= 3.15 or math.hypot(x - 1.88, y + 4.30) <= .68)


def by_a_panel(space, x, y):
    """The panel at one side of the walk in each of the first six rooms."""
    if space not in PANELS:
        return False
    side, inner, middle = PANELS[space]
    return x * side > 0 and abs(x) >= inner and abs(y - middle) <= .9


def in_a_room(space, x, y):
    width, end = LIMITS[space]
    return abs(x) < width and -5.86 < y < end and not in_the_way(space, x, y) and not by_a_panel(space, x, y)


def in_the_planetarium(x, y):
    return .97 < math.hypot(x, y) < 6.06 and not (abs(x) < 1.01 and abs(y + 2.42) < .54)


def in_the_hall(x, y):
    return math.hypot(x, y) <= 5.65 and all(math.hypot(x - bx, y - by) >= clear for bx, by, clear in [*BAYS, LECTERN, (*LIFT, 1.28)])


FLOORS = {-1: in_the_hall, 6: in_the_aquarium, 7: in_the_garden, 8: in_the_sorting_hall, 9: in_the_wave_room, 10: in_the_gallery,
          11: in_the_planetarium, 12: in_the_mirrors, 13: on_the_lower_level, OUTSIDE: lambda x, y: before_the_doors(abs(x), y)}


# Where a visitor first stands in the passage of each room's doorway.
DOORWAYS = {**dict.fromkeys((0, 1, 2, 3, 4, 5, 7, 8), -8.5), 6: -7.81, 9: -7.2, 11: -8.5, 12: -8.43}


def walkable(space, x, y):
    """The walkable area of each space, written out independently of walk.js's inside()."""
    # The passage of a room's doorway, south to the lit doors.
    if space in DOORWAYS and abs(x) < .62 and DOORWAYS[space] - .05 < y <= -5.3:
        return True
    return FLOORS[space](x, y) if space in FLOORS else in_a_room(space, x, y)


def beside_the_pool(x, y):
    """The places a visitor sits in the wave room: the edge of the pool over its steps, and the bench in each alcove."""
    if -2.11 < x < 5.71 and abs(y + .02) < .03:
        return True
    side, end = abs(abs(x) - 9.36) < .03, abs(y - 16.81) < .03
    return side and any(abs(y - middle) < 1.11 for middle in (1.2, 6.2, 11.2)) or end and abs(abs(x) - 5.6) < .96


def into_the_nooks(x, y):
    """On the way to one of those places or up from it: over the pool's near edge, or in an alcove up to its bench."""
    if -2.11 < x < 5.71 and -.2 < y < .01:
        return True
    return any(left - .6 * (left < -8) < x < right + .6 * (right > 8) and south < y < north + .6 * (south > 15)
               for left, right, south, north in NOOKS[1:])


def on_a_bench(turns, half, out, x, y, on_the_way=False):
    """On one of the benches along a round wall, or on the way to it over the strip before it."""
    def reaches(turn):
        aside, far = x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)
        if on_the_way:
            return abs(aside) < half + 1.3 and out - 1.4 < far < out + .1
        return abs(aside) < half and abs(far - out) < .03
    return any(reaches(turn) for turn in turns)


DESK_CHAIR = (2.8, -.91)      # at the review desk in the sorting hall
UPSTAIRS_SEATS = {10: (GALLERY_BENCHES, .52, 10), 11: (COUCHES, .67, 6.6)}


def seated_at(space, x, y):
    """The places a visitor sits. In the wave room, by the pool. In the aquarium, either row of the seats before the great window, clear of their ends, and the bench round
    the dome, which stops short of the tunnel's two mouths."""
    if space == 8:
        return math.dist((x, y), DESK_CHAIR) < .03
    if space == 9:
        return beside_the_pool(x, y)
    if space in UPSTAIRS_SEATS:
        return on_a_bench(*UPSTAIRS_SEATS[space], x, y)
    if space == 12:
        return any(abs(x - u) < .03 and abs(y - v) < .43 for u, v in SETTLES)
    rows = any(left + .85 < x < right - .85 and min(abs(y - (south + .3 + (north - south - .6) * row)) for row in (.25, .75)) < .03
               for left, right, south, north in SEATS)
    return rows or abs(math.hypot(x, y - 8) - 2.6) < .03 and .75 < abs(math.atan2(x, y - 8)) < 2.4


def on_seats(space, x, y):
    """On the way to a seat or up from it. In the aquarium, over the seats and the strip round them, or inside the dome's glass, where a
    visitor may come from the tunnel's mouth."""
    if space == 8:
        return math.dist((x, y), DESK_CHAIR) < 1.4
    if space == 9:
        return into_the_nooks(x, y)
    if space in UPSTAIRS_SEATS:
        return on_a_bench(*UPSTAIRS_SEATS[space], x, y, on_the_way=True)
    if space == 12:
        return any(min(0, u) - .03 < x < max(0, u) + .03 and abs(y - v) < 1.9 for u, v in SETTLES)
    return any(left < x < right and south < y < north for left, right, south, north in SEATS) or math.hypot(x, y - 8) < 2.75


def entry_points(space):
    if space == OUTSIDE:
        return [(0, -37), (0, -29.5)]
    if space == 10:       # in the cab, out of it on the landing, and back from the planetarium or the hall of mirrors
        return [LIFT, (8.2 * .5, 8.2 * math.cos(math.pi / 6)), (8.9, 0), (-8.9, 0)]
    if space == 11:
        return [(0, -4), (0, DOORWAYS[11])]
    if space == 13:       # in the cab, and out of it
        return [(.045, -.13), (0, 2.05), LIFT]      # the last: the hall is what one sees at first
    if space == 12:
        return [(0, -2.7), (0, DOORWAYS[12])]
    if space >= 0:
        return [(0, -5.3 if space == 6 else -4.4), (0, DOORWAYS[space])]      # with motion on, a visitor walks in from the door
    return [(0, 0), *STOPS, LIFT, (3 * .5, 3 * math.cos(math.pi / 6))]      # the last two: down again in the lift


COMMANDS = ["museum", "ls", "help", "math", "rotate 45", "rotate 999", "open neuron", "open lorenz",
            "open nothing", "", "   ", "museum now", "<b>x</b>", "museum", "logout"]
QUESTIONS = ["map", "help", "3", "about garden", "go 6", "go wave room", "go hall", "go lower level", "go", "read ant", "read aquarium", "hour neon", "hour", "hour never",
             "sound", "clear", "exit", "a", "route", "kinds", "sorters", "hall", "studies", "neofetch", "theme green", "theme", "crt", "review", "search koi", "ant", "<b>x</b>", "nothing at all"]
KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]


STATE = """after => {
          const d = document.querySelector('.rotunda'), c = window.__chaos;
          const visible = s => { const e = document.querySelector(s); return !!e && !e.hidden && !e.disabled && e.offsetParent !== null && getComputedStyle(e).visibility === "visible"; };
          return {
            open: !!d?.open, reading: !!document.querySelector('.reader[open],.book[open],.terminal[open]'), asking: !!document.querySelector('.terminal[open]'), signing: !!document.querySelector('.book')?.open, walking: !!d?.classList.contains('walking'),
            space: d?.dataset.space === undefined ? null : +d.dataset.space,
            views: document.querySelectorAll('canvas.walk-view').length,
            shown: [...document.querySelectorAll('canvas.walk-view')].filter(v => !v.hidden).length,
            frozen: [...document.querySelectorAll('canvas.walk-view')].some(v => !v.hidden && v.getContext('webgl2')?.isContextLost()),
            seq: c.seq, page: c.page, contexts: c.contexts, lost: c.lost, holding: c.holding(),
            eyes: after == null ? [] : c.eyes.filter(e => e[0] > after), last: c.eyes.at(-1) || null,
            audio: c.audio.map(a => a.state),
            riding: /^Going (up|down)$/.test(d?.querySelector('strong')?.textContent ?? ''),
            focusInClosed: !d?.open && !!d?.contains(document.activeElement),
            visible: Object.fromEntries(['.login','.museum-entry','.walk','.enter-room','.forecourt','.aquarium','.garden','.waves','.upstairs','.below','.descend','.plan',
              '.guest-book','.approach','.gaze','.rest','.hud','.observe','.gallery-nav a','.sound','.sail','.species','.feed','.begin','.pause-reef','.quality','.leave','[data-walk="up"]']
              .map(s => [s, visible(s)])),
          };
        }"""


class ChaosFailure(AssertionError):
    pass


class MuseumChaos:
    def __init__(self, page, base, seed, *, touch=False, faults=False, log=None):
        self.page, self.base, self.seed = page, base, seed
        self.rng = random.Random(seed)
        self.touch, self.faults = touch, faults
        self.errors, self.history, self.held = [], [], set()
        self.checked = 0          # sequence number of the last camera sample checked
        self.page_id = None
        self.frames, self.gpu = 0, {}   # totals across every document the run visits (Back can replace it)
        self.reading = False      # a case study was open at the last check
        self.arriving = False     # a tap has just sent a visitor who asked for less motion straight to a spot
        self.eased = False        # motion was allowed at some point since the camera last came to rest
        self.sat = False          # the last camera checked was on a seat, or on the way down or up
        self.drawn = None         # the space of the last camera checked
        self.recent = []          # recent camera samples (time, x, y) in the current stretch of walking
        self.log = log or (lambda *_: None)
        page.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: m.type == "error" and not self._expected(m.text)
                and self.errors.append(f"console: {m.text}"))

    def _expected(self, text):
        """Console errors the browser writes about its surroundings rather than the page: with faults on, an
        aborted request; and Chromium's notice that its audio device failed, which happens when many
        browsers share one machine's audio (the page raises nothing; recovering from a real device
        failure is not tested here)."""
        return ((self.faults and text.startswith("Failed to load resource"))
                or text.startswith("The AudioContext encountered an error from the audio device"))

    # ---- setup -------------------------------------------------------------------------------
    def install(self):
        self.page.add_init_script(INSTRUMENT)
        # A guest book to sign, kept by nobody: it takes every signature and forgets it.
        store = "https://script.google.com/macros/s/chaos/exec"
        self.page.add_init_script("addEventListener('DOMContentLoaded', () => { const museum = document.querySelector('.rotunda'); if (museum) museum.dataset.guestBook = '%s'; })" % store)
        self.page.route(store, lambda route: route.fulfill(json={"ok": True, "entries": [{"name": f"Visitor {i}", "message": "", "signed": "2026-12-22"} for i in range(9)]},
                                                           headers={"access-control-allow-origin": "*"}))
        if self.faults:
            rng = random.Random(self.seed * 7919)
            def route(route):
                url = route.request.url
                # Delay every museum asset and lose some of the hall's pictures, as a slow, flaky network
                # would. The 3D view's own files are only delayed: losing one turns Free walk off for the
                # visit by design (test_rotunda_walk_fallback), which would end the walking part of the run.
                name = url.split("?")[0].rsplit("/", 1)[-1]
                if rng.random() < .15 and name.endswith(".webp") and name not in WALK_PICTURES:
                    return route.abort()
                self.page.wait_for_timeout(int(rng.random() * 300))
                route.continue_()
            self.page.route("**/assets/emergence/**", route)

    def start(self):
        self.page.goto(self.base + "emergence.html")
        self.page.locator(".login").click()
        self.page.wait_for_timeout(300)

    # ---- state -------------------------------------------------------------------------------
    def state(self, after=None):
        """Read the museum's state and, in the same task, the camera samples after `after` (if given)."""
        for attempt in range(3):
            try:
                return self.page.evaluate(STATE, after)
            except Exception as error:   # a navigation replaced the page mid-read; read the new one
                if "context was destroyed" not in str(error) or attempt == 2:
                    raise
                self.page.wait_for_load_state()


    def fail(self, message):
        tail = "\n  ".join(self.history[-15:])
        raise ChaosFailure(f"seed {self.seed}: {message}\n last actions:\n  {tail}")

    @staticmethod
    def _closing(state):
        return not state["open"] and (state["walking"] or state["shown"] or state["focusInClosed"])

    def check(self):
        state = self.state(self.checked)
        if self._closing(state):
            # A dialog closes at once but its close event, which ends the walk and hands focus back, is a
            # task queued after it, so a read can land in between. Judge the museum after that task runs;
            # a museum that never cleans up still fails.
            self.page.wait_for_timeout(250)
            state = self.state(self.checked)
        if self.errors:
            self.fail("; ".join(self.errors[:3]))
        self._check_page(state)
        self._check_behind_panel(state)
        self._check_eyes(state)
        return state

    def _check_page(self, state):
        """One view, one GPU context at a time, and nothing left over once the museum is closed."""
        if state["views"] > 1:
            self.fail(f"{state['views']} walk canvases in the page")
        if not state["open"] and (state["walking"] or state["shown"]):
            self.fail("the closed museum is still walking or showing its 3D view")
        if state["frozen"] and self.history and not self.history[-1].startswith("lose"):
            self.fail("a lost GPU context is still on screen as a frozen 3D view")
        if state["reading"] and not state["open"]:
            self.fail("a case study or the guest book or the computer is still open over the closed museum")
        if state["focusInClosed"]:
            self.fail("focus stayed inside the closed museum")
        # The graphics card: a new view only replaces one that was lost or is being emptied, which takes a second or so. The
        # emptied one's context then goes as well: browsers keep only so many, and shut the oldest past their limit.
        if state["holding"] > 1 or state["contexts"] > state["lost"] + 1:
            try:
                self.page.wait_for_function("() => __chaos.holding() < 2 && __chaos.contexts <= __chaos.lost + 1", timeout=10_000)
            except TimeoutError:
                now = self.state()
                if now["holding"] > 1 or now["contexts"] > now["lost"] + 1:
                    self.fail(f"{now['holding']} 3D views hold graphics memory at once, and of {now['contexts']} made {now['lost']} are gone")

    def _check_behind_panel(self, state):
        if state["reading"] and self.reading and state["page"] == self.page_id:
            for _, _, x, y, *_ in state["eyes"]:
                if self.recent and math.hypot(x - self.recent[-1][1], y - self.recent[-1][2]) > 1e-6:
                    self.fail(f"the visitor walked to ({x:.3f}, {y:.3f}) behind an open panel")
        self.reading = state["reading"]

    def _check_eyes(self, state):
        """Every camera drawn since the last check is finite, walkable, and continuous or an entry."""
        new = state["eyes"]
        if state["page"] != self.page_id:      # a navigation replaced the page and its log
            self.page_id, self.recent = state["page"], []
            new = self.state(0)["eyes"]
        self.checked = new[-1][0] if new else state["seq"]
        self.frames += len(new)
        self.gpu[state["page"]] = (state["contexts"], state["lost"])
        for _, t, x, y, sine, cosine, space, seated in new:
            came, self.drawn = space != self.drawn, space
            if space is None:
                self.fail(f"the 3D view drew at ({x:.3f}, {y:.3f}) outside a walk")
            if not all(map(math.isfinite, (x, y, sine, cosine))):
                self.fail(f"camera is not finite: {(x, y, sine, cosine)}")
            if abs(math.hypot(sine, cosine) - 1) > 1e-3:
                self.fail(f"camera heading is not a unit vector: {(sine, cosine)}")
            if seated and stepping(space, x, y):
                seated = False                   # the step between a floor and the cab goes by itself, at a walk
            if seated:                           # on a seat, or on the way down or up
                if space not in (6, 8, 9, 10, 11, 12) or not (walkable(space, x, y) or on_seats(space, x, y)):
                    self.fail(f"a seated camera at ({x:.3f}, {y:.3f}) in space {space} is nowhere near a seat")
                self._check_step(t, x, y, sitting=space)
                self.sat = True
                continue
            if not walkable(space, x, y) and not (space == -1 and boarding(x, y)):
                self.fail(f"camera at ({x:.3f}, {y:.3f}) is outside the walkable area of space {space}")
            # An entry point is a fresh start, not a jump. So is the cab, on coming from another space straight to a floor the
            # lift serves: a slow first frame can show it already on its way.
            if any(math.hypot(x - ex, y - ey) < 1e-3 for ex, ey in entry_points(space)) or (
                    came and space in (10, 13) and math.dist((x, y), LIFT) < .2):
                self.recent = []
            self._check_step(t, x, y, sitting=self.sat and space, pace=HASTE if space == OUTSIDE else 1)
            self.sat = False
        self.arriving = False

    def _check_step(self, t, x, y, sitting=None, pace=1):
        """Against the last frame, and against the oldest frame within the window. sitting: the space whose seat is being taken or left."""
        for t0, x0, y0 in self.recent[-1:] + [r for r in self.recent if t - r[0] <= WINDOW][:1]:
            moved = math.hypot(x - x0, y - y0)
            allowed = pace * SPEED * (max(0, t - t0) / 1000 + CATCH_UP) * 1.05 + 1e-3
            if moved > allowed and self.arriving:
                # Asked for less motion, a visitor stands at the tapped spot at once: one step per tap.
                self.arriving, self.recent = False, []
                break
            # Sitting down and getting up are finished at once for someone who asked for less motion, and when the window
            # loses the visitor half way. That lands on the seat, or on the floor. Otherwise they go at a walking pace.
            if moved > allowed and sitting and (seated_at(sitting, x, y) or walkable(sitting, x, y)) and (
                    self.calm() or self.history and self.history[-1].split()[0] in ("blur", "hide", "motion", "species", ".species")):
                self.recent = []
                break
            if moved > allowed:
                self.fail(f"camera moved {moved:.3f} m in {t - t0:.0f} ms to ({x:.3f}, {y:.3f})")
        self.recent = [r for r in self.recent if t - r[0] <= WINDOW] + [(t, x, y)]

    def calm(self):
        return self.page.evaluate("() => matchMedia('(prefers-reduced-motion: reduce)').matches")

    def settle(self):
        """Release everything; the camera must come to rest and a closed museum must stop drawing."""
        for code in list(self.held):
            self.page.keyboard.up(self._key(code))
        self.held.clear()
        self.page.mouse.up()
        # A room still loading opens later and puts the visitor at its door. That is an entry, not a drift, so let it open first.
        # What was opened to read meanwhile comes before it: the room waits until every book is put away, however late one
        # came. The guest book can open over a case study, so each press puts away the one on top and then looks again.
        # Before the doors the court opens by itself, without a word, where there is 3D. Where it could not, it offers another try.
        loading = """(() => {
            const d = document.querySelector('.rotunda'), walk = d?.querySelector('.walk')?.textContent;
            return walk === 'Loading…' || !!(d?.open && d.classList.contains('outside') && !d.classList.contains('walking') && walk !== 'Walk offline' && !d.querySelector('.approach').checkVisibility());
        })()"""
        reading = "!!document.querySelector('dialog.reader[open], dialog.book[open]')"
        begun = time.monotonic()
        while self.page.evaluate(loading):
            if time.monotonic() - begun > ROOM_OPENS / 1000:
                self.fail(f"a room was still loading after {ROOM_OPENS // 1000} seconds")
            if self.page.evaluate(reading):
                self.page.keyboard.press("Escape")
            self.page.wait_for_timeout(50)
        self.page.wait_for_timeout(350)
        state = self.check()
        if self.eased or not self.calm():
            self._come_to_rest()
            state = self.check()
        before, page, last = self.checked, state["page"], state["last"]
        # A lost graphics context ends the walk where it was, and with it the 3D view. Nobody sits in the flat museum.
        if last and last[7] and state["walking"] and not seated_at(last[6], last[2], last[3]):
            self.fail(f"a visitor at rest sits at ({last[2]:.3f}, {last[3]:.3f}), where there is no seat")
        if last and state["walking"] and last[6] == -1 and boarding(last[2], last[3]) and not walkable(-1, last[2], last[3]):
            self.fail(f"a visitor at rest stands in the lift's doorway at ({last[2]:.3f}, {last[3]:.3f})")
        self.page.wait_for_timeout(450)
        later = self.state(before)
        after = later["eyes"] if later["page"] == page else []
        state = self.check()
        if not state["open"] and after:
            self.fail(f"the closed museum drew the 3D view {len(after)} times")
        for _, _, x, y, *_ in after if last else []:
            if math.hypot(x - last[2], y - last[3]) > 1e-6:
                self.fail(f"camera drifted to ({x:.3f}, {y:.3f}) with no input held")
        if not state["open"]:
            self.page.wait_for_timeout(800)   # the ambience fades for 700 ms before it suspends
            playing = [s for s in self.state()["audio"] if s == "running"]
            if playing:
                self.fail("audio still running after the museum closed")
        return state

    def _come_to_rest(self):
        """With motion on, a tap or a doorway sets off a walk that ends by itself. It must end."""
        for _ in range(24):
            before = self.state()
            self.page.wait_for_timeout(1200)      # longer than a frame takes on a busy CPU-drawn run
            later = self.state()
            at, now = before["last"], later["last"]
            # In the lift one stands still and is on the way all the same: the doors open and one steps out. A ride that
            # ended between the two looks has not shown that step yet.
            if before["riding"] or later["riding"]:
                continue
            if not at or not now or at[0] == now[0] or math.hypot(now[2] - at[2], now[3] - at[3]) < 1e-6:
                break
        else:
            self.fail("the visitor never came to rest")
        self.eased = False

    # ---- actions -----------------------------------------------------------------------------
    @staticmethod
    def _key(code):
        return code[3:] if code.startswith("Key") else code

    def _release_unheard(self):
        """Let go of every held key while the page cannot hear it, as when the visitor releases a key in
        another window: the keyups are swallowed before the museum sees them."""
        self.page.evaluate("""() => { window.__swallow = e => e.stopImmediatePropagation();
          window.addEventListener('keyup', window.__swallow, true); }""")
        for code in KEYS:
            self.page.keyboard.up(self._key(code))
        self.page.evaluate("() => window.removeEventListener('keyup', window.__swallow, true)")
        self.held.clear()

    def click(self, selector):
        self.page.locator(selector).first.click(timeout=2000, no_wait_after=True)

    @staticmethod
    def _offered(state):
        """What a visitor can do now, each with how likely it is."""
        v, walking = state["visible"], state["walking"]
        seen = lambda *controls: [(weight, name) for weight, name, control in controls if v[control]]
        if not state["open"]:
            return [(4, "command"), (1, "scroll"), (1, "theme")] + seen((8, "entry", ".museum-entry"), (30, "login", ".login"))
        if state["reading"]:
            # The panel is over the museum: these are what a visitor can reach.
            panel = ([(6, "sign"), (3, "leaf"), (3, ".book-close")] if state["signing"] else
                     [(8, "ask"), (2, ".terminal-close")] if state["asking"] else [(3, ".reader-close"), (3, "follow")])
            return panel + [(3, "escape"), (2, "back"), (2, "beside"), (4, "wheel"), (3, "keydown"), (3, "keyup"), (2, "resize"),
                            (1, "motion"), (1, "blur"), (1, "hide"), (2, "wait")] + ([(1, "lose")] if walking else [])
        options = seen(*((2, name, name) for name in (".observe", ".gallery-nav a", ".guest-book")))
        options += [(3, "escape"), (1, "hudkey"), (1, "leave"), (1, "quality"), (2, "wait"), (1, "resize"), (1, "sound"), (1, "back")]
        if walking:
            return options + [(6, "stride"), (10, "keydown"), (8, "keyup"), (5, "drag3d"), (2, "tap3d"), (2, "wheel"), (2, "lose"),
                              (2, "blur"), (2, "hide"), (1, "motion"), (3, "walkbutton"), (2, "settle")] + seen(
                (4, "touchpad", '[data-walk="up"]'), (2, "species", ".species"), (2, ".feed", ".feed"), (2, ".gaze", ".gaze"), (4, ".rest", ".rest"), (1, ".hud", ".hud"),
                (2, "nod", ".gaze"), (3, ".begin", ".begin"), (1, "pause", ".pause-reef"),
                (1, ".upstairs", ".upstairs"), (1, ".below", ".below"), (2, ".forecourt", ".forecourt"), (2, ".enter-room", ".enter-room"), (2, ".descend", ".descend")) + ([(3, ".sail")] if state["space"] in (11, 12) else [])
        return options + [(4, "hallkey"), (4, "halldrag"), (3, "hallclick"), (3, "plan")] + seen(
            *((weight, name, name) for name, weight in ((".walk", 5), (".enter-room", 4), (".aquarium", 3), (".garden", 3), (".waves", 3), (".upstairs", 4), (".below", 4), (".forecourt", 2), (".approach", 2))))

    def act(self, state):
        self.eased = self.eased or not self.calm()
        size, options = self.page.viewport_size, self._offered(state)
        choice = self.rng.choices([o[1] for o in options], [o[0] for o in options])[0]
        detail = self._do(choice, state, size["width"], size["height"])
        self.history.append(f"{choice}{' ' + detail if detail else ''}")

    # A choice is a button to press, or the _do_ method that carries it out. Each says what it did, if there is
    # more to say than its name.
    BUTTONS = {"entry": ".museum-entry", "login": ".login", "leaf": ".book-leaves button:not(:disabled)", "walkbutton": ".walk",
               "species": ".species", "pause": ".pause-reef", "plan": ".plan"}

    def _do(self, choice, state, w, h):
        action = getattr(self, "_do_" + choice, None) if choice.isidentifier() else None
        if action:
            return action(state, w, h) or ""
        # In the wave room both lead to where they are used: the edge of the pool ahead, and the desk.
        # In the hall of mirrors both of its own lead to where the mirrors are seen.
        if (choice, state["space"]) in ((".rest", 9), (".begin", 9), (".begin", 12), (".sail", 12)):
            self.arriving = self.calm()
        self.click(self.BUTTONS.get(choice, choice))
        return ""

    def _do_command(self, _state, _w, _h):
        rng, page = self.rng, self.page
        text = rng.choice(COMMANDS)
        box = page.locator("#command")
        if box.is_visible() and box.is_enabled():
            box.fill(text)
            box.press("Enter")
        return repr(text)

    def _do_scroll(self, _state, _w, _h):
        rng, page = self.rng, self.page
        page.mouse.wheel(0, rng.choice([-600, 600]))

    def _do_theme(self, _state, _w, _h):
        if self.page.locator(".theme-toggle").first.is_visible():
            self.click(".theme-toggle")

    def _do_escape(self, _state, _w, _h):
        self.page.keyboard.press("Escape")

    def _do_leave(self, state, _w, _h):
        if state["visible"][".leave"]:
            self.click(".leave")

    def _do_back(self, _state, _w, _h):
        self.page.go_back(wait_until="commit")
        self.page.wait_for_timeout(200)
        if not self.page.url.endswith("emergence.html"):
            self.page.go_forward(wait_until="load")
            return "and forward"

    def _do_hudkey(self, _state, _w, _h):
        self.page.keyboard.press("h")

    def _do_quality(self, state, _w, _h):
        rng, page = self.rng, self.page
        if state["visible"][".quality"]:
            value = rng.choice(["auto", "uhd", "auto", "low", "high"])
            try:
                page.locator(".quality").select_option(value, timeout=1000)
            except Exception:
                return f"{value} (not offered)"
            return value

    def _do_wait(self, _state, _w, _h):
        rng, page = self.rng, self.page
        page.wait_for_timeout(rng.randint(50, 700))

    def _do_resize(self, _state, _w, _h):
        rng, page = self.rng, self.page
        size = rng.choice([(375, 700), (1280, 800), (768, 1024), (900, 420), (1280, 720)])
        page.set_viewport_size({"width": size[0], "height": size[1]})
        return f"{size[0]}x{size[1]}"

    def _do_sound(self, state, _w, _h):
        if state["visible"][".sound"]:
            self.click(".sound")

    def _do_keydown(self, _state, _w, _h):
        rng, page = self.rng, self.page
        code = rng.choice(KEYS)
        page.keyboard.down(self._key(code))
        self.held.add(code)
        return code

    def _do_keyup(self, _state, _w, _h):
        rng, page = self.rng, self.page
        if self.held:
            code = rng.choice(sorted(self.held))
            page.keyboard.up(self._key(code))
            self.held.discard(code)
            return code
        code = rng.choice(KEYS)       # a tap
        page.keyboard.press(self._key(code), delay=rng.randint(0, 120))
        return f"tap {code}"

    def _do_stride(self, _state, _w, _h):
        rng, page = self.rng, self.page
        # Walk or strafe for a while, often far enough to press against a wall or an exhibit.
        codes = rng.sample(KEYS, rng.choice([1, 1, 2]))
        for code in codes:
            page.keyboard.down(self._key(code))
        page.wait_for_timeout(rng.randint(600, 3000))
        for code in codes:
            if code not in self.held:
                page.keyboard.up(self._key(code))
        return "+".join(codes)

    def _do_drag3d(self, _state, w, h):
        rng, page = self.rng, self.page
        y = rng.randint(int(h * .3), int(h * .6))
        x0, x1 = rng.randint(20, w - 20), rng.randint(20, w - 20)
        self.arriving = abs(x1 - x0) < 12 and self.calm()      # hardly moved: that is a tap
        page.mouse.move(x0, y)
        page.mouse.down()
        page.mouse.move(x1, y + rng.randint(-40, 40), steps=rng.randint(1, 6))
        if rng.random() < .8:
            page.mouse.up()
            return f"{x0}->{x1}"
        return f"{x0}->{x1} (held)"

    def _do_tap3d(self, _state, w, h):
        rng, page = self.rng, self.page
        self.arriving = self.calm()
        page.mouse.click(rng.randint(20, w - 20), rng.randint(int(h * .2), int(h * .7)))

    def _do_beside(self, _state, w, h):
        self.page.mouse.click(12, h // 2 if w > 760 else 20)

    def _do_follow(self, _state, _w, _h):
        self.click(self.rng.choice([".reader-back", ".reader .project-nav a:has-text('Appendix')", ".reader .project-nav a:has-text('Case study')"]))

    def _do_ask(self, _state, _w, _h):
        """A command typed at the computer in the wave room, or one of its buttons pressed."""
        page, asked = self.page, self.rng.choice([*QUESTIONS, None, None, None])
        if asked is None:
            buttons = page.locator(".terminal :is(.place, .terminal-chips button)")
            return buttons.nth(self.rng.randrange(max(1, buttons.count()))).click(timeout=2000, no_wait_after=True)
        page.locator(".terminal input").fill(asked, timeout=2000)
        page.keyboard.press("Enter")
        return asked

    def _do_sign(self, _state, _w, _h):
        rng, page = self.rng, self.page
        words = rng.choice(["", "Hello", "<b>hello</b>", "https://example.org", "a" * 200])
        page.evaluate("""([name, words]) => { document.querySelector('#book-name').value = name; document.querySelector('#book-message').value = words;
          document.querySelector('.book form').requestSubmit(); }""", [rng.choice(["Wren", "", "=1"]), words])

    def _do_wheel(self, _state, _w, _h):
        rng, page = self.rng, self.page
        page.mouse.wheel(rng.randint(-300, 300), rng.randint(-300, 300))

    def _do_lose(self, _state, _w, _h):
        lost = self.page.evaluate("""() => {
          const c = document.querySelector('canvas.walk-view:not([hidden])');
          const ext = c && c.getContext('webgl2')?.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
          return !!ext;
        }""")
        return "context lost" if lost else "no context"

    def _do_blur(self, _state, _w, _h):
        rng, page = self.rng, self.page
        page.evaluate("() => { window.dispatchEvent(new Event('blur')); }")
        self._release_unheard()
        page.wait_for_timeout(rng.randint(0, 200))
        page.evaluate("() => { window.dispatchEvent(new Event('focus')); }")

    def _do_hide(self, _state, _w, _h):
        rng, page = self.rng, self.page
        page.evaluate("() => window.__chaos.hide(true)")
        self._release_unheard()
        page.wait_for_timeout(rng.randint(50, 400))
        page.evaluate("() => window.__chaos.hide(false)")

    def _do_motion(self, _state, _w, _h):
        rng, page = self.rng, self.page
        value = rng.choice(["reduce", "no-preference"])
        page.emulate_media(reduced_motion=value)
        self.arriving = value == "reduce"       # a walk or a ride under way ends at once where it was going
        return value

    def _do_settle(self, _state, _w, _h):
        self.settle()

    def _do_touchpad(self, _state, _w, _h):
        rng, page = self.rng, self.page
        name = rng.choice(["up", "down", "left", "right"])
        button = page.locator(f'[data-walk="{name}"]')
        box = button.bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            page.mouse.down()
            page.wait_for_timeout(rng.randint(0, 500))
            page.mouse.up()
        return name

    def _do_nod(self, _state, _w, _h):
        rng, page = self.rng, self.page
        key = rng.choice(["PageUp", "PageDown"])
        page.keyboard.press(key, delay=rng.randint(0, 400))
        return key

    def _do_hallkey(self, _state, _w, _h):
        rng, page = self.rng, self.page
        key = rng.choice(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"])
        page.keyboard.press(key)
        return key

    def _do_halldrag(self, _state, w, h):
        rng, page = self.rng, self.page
        y = rng.randint(int(h * .3), int(h * .6))
        page.mouse.move(rng.randint(20, w - 20), y)
        page.mouse.down()
        page.mouse.move(rng.randint(20, w - 20), y, steps=4)
        page.mouse.up()

    def _do_hallclick(self, _state, _w, _h):
        rng, page = self.rng, self.page
        canvas = page.locator(".rotunda > canvas:not(.walk-view)").first
        box = canvas.bounding_box() if canvas.is_visible() else None
        if box:
            x, y = box["x"] + rng.random() * box["width"], box["y"] + rng.random() * box["height"]
            self.arriving = self.calm()     # a room still loading can open under the click, which then lands on its floor
            page.mouse.click(x, y)
            return f"({x:.0f}, {y:.0f})"

    def ensure_walk(self):
        """Go back to walking: log in if needed, open the museum and enter a random space. Random actions
        decide how long a visitor stays and where they wander; this keeps every run spending time in 3D."""
        page, state = self.page, self.state()
        if state["walking"]:
            return
        try:
            if not state["open"]:
                if state["visible"][".login"]:
                    self.click(".login")
                    page.wait_for_timeout(300)
                self.click(".museum-entry")
                page.locator(".rotunda[open]").wait_for(timeout=5000)
                # A visit begins before the doors. Half the time the court is waited for, and otherwise the visitor goes straight in.
                if self.rng.random() < .5:
                    page.locator('.rotunda.walking, .rotunda .walk:text-is("Walk offline")').first.wait_for(timeout=ROOM_OPENS)
                    if self.state()["walking"]:
                        self.history.append("(the court)")
                        return self.check()
                self.click(".enter-room")
            doors = [d for d in (".walk", ".enter-room", ".aquarium", ".garden", ".waves", ".upstairs", ".below") if self.state()["visible"][d]]
            if not doors:
                return
            door = self.rng.choice(doors)
            self.click(door)
            # A missing WebGL context is a final response too. Don't wait out the
            # entire room deadline once the guide has reported that walking is offline.
            page.locator('.rotunda.walking, .rotunda .walk:text-is("Walk offline")').first.wait_for(timeout=ROOM_OPENS)
            if self.state()["walking"]:
                self.history.append(f"(walk via {door})")
            else:
                self.history.append(f"(walk unavailable via {door})")
        except ChaosFailure:
            raise
        except Exception as error:
            self.history.append(f"(walk not reached: {type(error).__name__})")
        self.check()

    def run(self, steps):
        self.install()
        self.start()
        self.check()
        for i in range(steps):
            state = self.state()
            try:
                self.act(state)
            except ChaosFailure:
                raise
            except Exception as error:   # a control that moved or hid mid-action is not a failure
                self.history.append(f"(skipped: {type(error).__name__})")
            self.page.wait_for_timeout(self.rng.randint(0, 120))
            self.check()
            if i % 25 == 24:
                self.settle()
            if i % 40 == 0:
                self.ensure_walk()
        self.page.keyboard.press("Escape")
        state = self.settle()
        return {"seed": self.seed, "steps": steps, "contexts": sum(c for c, _ in self.gpu.values()),
                "lost": sum(lost for _, lost in self.gpu.values()), "frames_checked": self.frames,
                "actions": self.history}
