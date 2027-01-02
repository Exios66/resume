"""Paint the horizons round the museum's open-air rooms.

    python3 scripts/build/make-vistas.py [names…] [--to folder]

Needs numpy, scipy, numba and Pillow. Writes assets/emergence/firmament/<name>.webp for each place in firmament.js. A picture is
4096 by 1152 pixels with a clear background, in four strips that each run round the whole horizon from north by way of east:

    rows    0 to  256   clouds, 40 degrees high
    rows  256 to  640   the far horizon, 34 degrees high
    rows  640 to  896   the near horizon, 22.5 degrees high: north to south by way of east, eight pixels wider at each end
    rows  896 to 1152   the same from south back to north

Mountains are worked out as real ground: a height for every point, looked at from where the museum stands, lit by the moon and
fading into the air with distance. Trees, houses and towers are drawn one by one before them. Nothing here is a photograph.
"""
import argparse
import math
from io import BytesIO
from pathlib import Path

import numpy as np
from numba import njit, prange
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

WIDE, HIGH, GUTTER = 4096, 1152, 8
CLOUDS, FAR, NEAR = (0, 256, 40.), (256, 384, 34.), (640, 256, 22.5)
# How much larger the strips are drawn than they are kept.
FINER = 2
tau = 2*math.pi


@njit(cache=True)
def _hash(i, j, seed):
    h = (i*374761393+j*668265263+seed*1274126177) & 0xffffffff
    h = ((h ^ (h >> 13))*1103515245) & 0xffffffff
    h = ((h ^ (h >> 16))*2246822519) & 0xffffffff
    return ((h ^ (h >> 15)) & 0xffffff)/16777215.


@njit(cache=True)
def _noise(x, y, seed):
    i, j = int(np.floor(x)), int(np.floor(y))
    u, v = x-i, y-j
    u, v = u*u*u*(u*(u*6-15)+10), v*v*v*(v*(v*6-15)+10)
    return (_hash(i, j, seed)*(1-u)+_hash(i+1, j, seed)*u)*(1-v)+(_hash(i, j+1, seed)*(1-u)+_hash(i+1, j+1, seed)*u)*v


@njit(cache=True)
def _fbm(x, y, octaves, seed, gain=.5):
    s = t = 0.
    a = 1.
    for k in range(octaves):
        s += a*_noise(x, y, seed+k)
        t += a
        a *= gain
        x, y = 1.6*x-1.2*y+3.7, 1.2*x+1.6*y+1.9
    return s/t


@njit(cache=True)
def _crags(x, y, octaves, seed):
    """Ridges that branch: each octave stands on the crests of the last."""
    s = t = 0.
    a = keep = 1.
    for k in range(octaves):
        r = 1-abs(2*_noise(x, y, seed+k)-1)
        r = r*r
        s += a*r*keep
        t += a
        keep = min(1., .25+r*1.1)
        a *= .52
        x, y = 1.6*x-1.2*y+5.1, 1.2*x+1.6*y+2.3
    return s/t


# kind: 0 peaks standing out of ice, 1 low wooded hills, 2 rounded ancient hills, 3 fjord, 4 hills with one great cone, 5 river bluffs, 6 high alps all round.
@njit(cache=True)
def _ground(x, y, kind, seed):
    r, a = math.hypot(x, y), math.atan2(x, y)
    if kind == 0:
        # Teeth of rock standing out of the ice, in groups with open country between them.
        rise = min(1., max(0., (r-7)/6))
        group = min(1., max(0., (_fbm(x*.075+3, y*.075, 4, seed+9)-.44)/.17))
        group = group*group*(3-2*group)
        # Broad faces meet in long edges; the small crags are low, or the snow between them would look like static.
        sharp = _crags(x*.15, y*.15, 5, seed)
        return rise*(.22*_fbm(x*.05, y*.05, 6, seed+40)+group*((.70+5.2*sharp**1.5)*(.70+.55*_noise(x*.09, y*.09, seed+3))+.16*_crags(x*1.3, y*1.3, 5, seed+21)))
    if kind == 1:
        rise = min(1., max(0., (r-5)/20))
        return 2.3*rise*(.36*_fbm(x*.10, y*.10, 7, seed)+.72*_crags(x*.035, y*.035, 7, seed+20)*_fbm(x*.018, y*.018, 3, seed+7))
    if kind == 2:
        rise = min(1., max(0., (r-4)/12))
        return 2.1*rise*(1.05*_fbm(x*.085, y*.085, 6, seed, .42)**1.7+.55*_fbm(x*.03, y*.03, 4, seed+20, .4))
    if kind == 3:
        # Steep walls on both sides, and the open sea to the north.
        gap = math.exp(-(a/.40)**2)
        rise = min(1., max(0., (r-3.0-1.2*_noise(math.sin(a)*3+9, math.cos(a)*3+9, seed+3))/3.4))**.8
        return (rise*(3.1*_crags(x*.13, y*.13, 9, seed)**1.35+.25*_fbm(x*.5, y*.5, 5, seed+30)))*(1-.985*gap)*(.62+.75*_fbm(math.sin(a)*2.1+1, math.cos(a)*2.1+1, 3, seed+9))-.02
    if kind == 4:
        rise = min(1., max(0., (r-3)/11))
        hills = rise*(.62*_crags(x*.10, y*.10, 7, seed)*_fbm(x*.045, y*.045, 3, seed+7)+.18*_fbm(x*.30, y*.30, 5, seed+30))*2.5
        u, v = x-10.5, y-35.
        d = math.hypot(u, v)
        turn = math.atan2(u, v)
        cone = 12.6*math.exp(-d/6.0)*(1+.030*(_crags(turn*3.4, d*.06, 5, seed+60)-.4)*min(1., d*.8))
        # The top is worn off, with a dip in the middle.
        cone = min(cone, 10.4-.22*_noise(turn*2.2, 1., seed+50)-.25*math.exp(-(d/.5)**2))
        return max(hills, cone-1.1)
    if kind == 6:
        rise = min(1., max(0., (r-6)/12))
        return rise*(4.6*_crags(x*.062, y*.062, 9, seed)**1.5*(.45+.95*_fbm(x*.03+5, y*.03, 3, seed+9))+.35*_fbm(x*.25, y*.25, 5, seed+30))
    rise = min(1., max(0., (r-7)/9))
    return 2.*rise*(.20*_fbm(x*.16, y*.16, 6, seed)+.16*_crags(x*.05, y*.05, 5, seed+20))


@njit(parallel=True, cache=True)
def _march(wide, high, tall, eye, near, far, steps, kind, seed, sun, dark, light, snow, haze, thick, line, trees):
    out = np.zeros((high, wide, 4), np.float32)
    for c in prange(wide):
        a = (c+.5)*2*math.pi/wide
        s, k = math.sin(a), math.cos(a)
        top = 0
        for i in range(steps):
            t = i/(steps-1)
            r = near*(far/near)**t
            x, y = r*s, r*k
            h = _ground(x, y, kind, seed)
            row = int(math.atan2(h-eye-r*r/12742.*.86, r)*180/math.pi/tall*high)
            if row <= top:
                continue
            e = max(.004, r*.0016)
            hx, hy = _ground(x+e, y, kind, seed)-h, _ground(x, y+e, kind, seed)-h
            size = math.sqrt(hx*hx+hy*hy+e*e)
            nx, ny, nz = -hx/size, -hy/size, e/size
            lit = max(0., nx*sun[0]+ny*sun[1]+nz*sun[2])
            rough = _fbm(x*9, y*9, 4, seed+70)
            # Snow lies where it is high and not too steep, and breaks up at its edge.
            cover = min(1., max(0., (h-line+.55*(rough-.5))/.30))*min(1., max(0., (nz-.30)/.28)) if line < 90 else 0.
            wood = trees*min(1., max(0., 1-(h-line+.7)/.5))*(.55+.9*_noise(x*40, y*40, seed+80)) if trees > 0 else 0.
            fog = 1-math.exp(-(r/thick)*(.35+.65*math.exp(-max(0., h)*.9)))
            for q in range(3):
                bare = dark[q]*(.55+.35*nz+.35*rough)+light[q]*lit*(.55+.6*rough)
                bare = bare*(1-.62*min(1., wood))
                white = snow[q]*(.16+.20*nz+.98*lit)
                v = bare*(1-cover)+white*cover
                v = v*(1-fog)+haze[q]*fog
                for p in range(top, min(high, row)):
                    out[high-1-p, c, q] = v
            for p in range(top, min(high, row)):
                out[high-1-p, c, 3] = 1.
            top = row
            if top >= high:
                break
    return out


def shrink(strip, k):
    """Average k by k pixels. The colours are already weighted by their cover."""
    h, w, c = strip.shape
    return strip.reshape(h//k, k, w//k, k, c).mean((1, 3))


def mountains(kind, seed, *, eye=.12, near=2.5, far=90., sun=(.3, .2, .6), dark, light, snow=(1, 1, 1), line=99., haze, thick=40., trees=0.):
    """The far strip, as real ground seen from the middle."""
    k = 3
    n = np.array(sun, float)
    out = _march(WIDE*k, FAR[1]*k, FAR[2], eye, near, far, 1500, kind, seed, n/np.linalg.norm(n), *(np.array(c, np.float32) for c in (dark, light, snow, haze)), thick, line, trees)
    return shrink(out, k)


class Sheet:
    """A strip to draw on, larger than it is kept, that joins at its ends. Bearings and heights are in degrees."""

    def __init__(self, strip, finer=FINER):
        self.rows, self.tall = strip[1], strip[2]
        self.wide = (2*WIDE-4*GUTTER if strip is NEAR else WIDE)*finer
        self.high, self.finer = self.rows*finer, finer
        self.x, self.y = self.wide/360, self.high/self.tall
        self.out = np.zeros((self.high, self.wide, 4), np.float32)

    def mask(self, shapes):
        """How much of each pixel some shapes cover. A shape is a list of corners, or (x, y, rx, ry) for an ellipse."""
        k = 2
        page = Image.new("L", (self.wide*k, self.high*k))
        pen = ImageDraw.Draw(page)
        for shape, ink in shapes:
            for turn in (-360, 0, 360):
                if isinstance(shape, tuple):
                    x, y, rx, ry = shape
                    if not -5 < x+turn < 365:
                        continue
                    box = [((x-rx+turn)*self.x*k, (self.tall-y-ry)*self.y*k), ((x+rx+turn)*self.x*k, (self.tall-y+ry)*self.y*k)]
                    pen.ellipse(box, fill=ink)
                else:
                    xs = [p[0]+turn for p in shape]
                    if max(xs) < 0 or min(xs) > 360:
                        continue
                    pen.polygon([((x+turn)*self.x*k, (self.tall-y)*self.y*k) for x, y in shape], fill=ink)
        return np.asarray(page.resize((self.wide, self.high), Image.BOX), np.float32)/255

    def lay(self, cover, colour):
        """Lay a colour, or a picture of colours, over what is there."""
        a = cover[..., None]
        self.out[..., :3] = self.out[..., :3]*(1-a)+np.asarray(colour, np.float32)*a
        self.out[..., 3:] = self.out[..., 3:]*(1-a)+a

    def shine(self, light, colour):
        """Add light to what is there. Light with nothing behind it hangs in the air."""
        self.out[..., :3] += light[..., None]*np.asarray(colour, np.float32)
        self.out[..., 3] = np.maximum(self.out[..., 3], np.minimum(1, light*.8))

    def fog(self, colour, top, most):
        """Mist lying on the ground: thick at the foot, gone at this height."""
        up = self.tall-(np.arange(self.high)+.5)/self.y
        k = most*np.clip(1-up/top, 0, 1)**1.6
        a = self.out[..., 3:]
        self.out[..., :3] = self.out[..., :3]*(1-k[:, None, None])+a*np.asarray(colour, np.float32)*k[:, None, None]

    def heights(self):
        return (self.tall-(np.arange(self.high)+.5)/self.y)[:, None]

    def done(self):
        return shrink(self.out, self.finer)


mix = lambda a, b, t: tuple(p+(q-p)*t for p, q in zip(a, b))


# --- Trees ---
def pine(rng, x, foot, tall, spread=.30):
    """A conifer: a spire of drooping boughs, a little uneven on either side."""
    tiers = max(5, int(tall*3.2))
    left, right = [], []
    for i in range(tiers):
        t = i/tiers
        y, w = foot+tall*(1-t*.93), tall*spread*(t**.85)*(.75+.5*rng.random())
        left += [(x-w*.30, y), (x-w, y-tall*.075*(1+rng.random()))]
        w *= .8+.4*rng.random()
        right += [(x+w*.30, y), (x+w, y-tall*.075*(1+rng.random()))]
    return [(x, foot+tall*1.04), *right, (x+tall*.02, foot+tall*.05), (x+tall*.02, foot-.4), (x-tall*.02, foot-.4), (x-tall*.02, foot+tall*.05), *left[::-1]]


def cypress(rng, x, foot, tall, spread=.13):
    side = [(math.sin(math.pi*min(1, t*1.04)**.62)**.8*tall*spread*(.93+.14*rng.random()), foot+tall*t) for t in np.linspace(0, 1, 13)]
    return [(x+w, y) for w, y in side]+[(x-w*(.94+.1*rng.random()), y) for w, y in side[::-1]]


def crown(rng, x, foot, tall):
    """A broad tree: a heap of round clumps on a short stem."""
    shapes = [([(x-.03*tall, foot-.3), (x+.03*tall, foot-.3), (x+.02*tall, foot+tall*.5), (x-.02*tall, foot+tall*.5)], 255)]
    for _ in range(16):
        a, r = rng.random()*tau, rng.random()**.5
        shapes.append(((x+.40*tall*r*math.cos(a), foot+tall*(.60+.27*r*math.sin(a)), tall*(.10+.09*rng.random()), tall*(.08+.07*rng.random())), 255))
    return shapes


def wood(sheet, rng, count, low, tall, colours, *, kind=pine, clumps=3., gap=None, foot=0., bearings=None):
    """A band of trees, a few rows deep: the further rows are paler and smaller."""
    for row, colour in enumerate(colours):
        near = (row+1)/len(colours)
        shapes = []
        phase = rng.random(4)*tau
        for i in range(count):
            x = (i+rng.random())*360/count if bearings is None else bearings[0]+(bearings[1]-bearings[0])*rng.random()
            a = math.radians(x)
            here = .55+.45*math.sin(clumps*a+phase[0])*math.sin(2*clumps*a+phase[1])+.35*math.sin(5*clumps*a+phase[2])
            if gap and gap(x) > rng.random():
                continue
            h = (low+(tall-low)*max(0, here)*rng.random()**.6)*(.55+.45*near)
            made = kind(rng, x, foot, h)
            shapes += [(made, 255)] if kind is not crown else made
        cover = sheet.mask(shapes)
        up = sheet.heights()
        sheet.lay(cover, np.asarray(colour, np.float32)*(1+.35*np.clip(up/tall, 0, 1)[..., None]))


# --- Cities ---
def tower(rng, x, wide, tall, style):
    """The outline of one building, as (corners) and where its windows may be: (x0, x1, y0, y1) for each part."""
    parts, y, w = [], 0., wide
    if style == "slab":
        parts = [(w, 0, tall)]
    elif style == "deco":
        for k, share in enumerate((.52, .22, .13, .08)):
            parts.append((w, y, y+tall*share))
            y += tall*share
            w *= .72-.05*k
        parts.append((w*.35, y, y+tall*.05))
    else:
        cut = .55+.3*rng.random()
        parts = [(w, 0, tall*cut), (w*(.55+.3*rng.random()), tall*cut, tall)]
    return parts


def city(sheet, rng, count, low, tall, colour, *, lit=.35, warm=((1., .74, .40), (1., .88, .64), (.66, .86, 1.)), core=(0, 60), gap=None, glow=.8, fine=.115, beacons=True, deco=.3):
    """A row of buildings, highest round its core (bearing and breadth in degrees), with some of their windows lit."""
    shapes, windows, lamps, edges = [], [], [], []
    for i in range(count):
        x = (i+rng.random()*.9)*360/count
        if gap and gap(x) > rng.random():
            continue
        far = abs((x-core[0]+180) % 360-180)/core[1]
        peak = math.exp(-far*far)
        h = low*(.55+.9*rng.random())+(tall-low)*(peak*rng.random()**2.0+.10*rng.random()**4)
        w = (.40+.9*rng.random())*(.62+.5*min(1, h/tall))*(360/count)*1.35
        style = "deco" if h > low*1.6 and rng.random() < deco else "slab" if rng.random() < .55 else "step"
        parts = tower(rng, x, w, h, style)
        share, hue = lit*(.35+1.3*rng.random()), warm[min(len(warm)-1, int(rng.random()**1.6*len(warm)))]
        for w1, y0, y1 in parts:
            shapes.append(([(x-w1/2, y0-.2), (x+w1/2, y0-.2), (x+w1/2, y1), (x-w1/2, y1)], 255))
            edges.append(([(x-w1/2, y0), (x-w1/2+.045, y0), (x-w1/2+.045, y1), (x-w1/2, y1)], 255))
            cols, rows = int(w1/fine), int((y1-y0)/(fine*1.18))
            for r in range(1, rows):
                # Whole floors go dark together, more of them higher up.
                floor = rng.random() < .82
                for c in range(cols):
                    if floor and rng.random() < share:
                        windows.append((x-w1/2+(c+.5)*w1/cols, y0+(r+.35)*fine*1.18, hue, .45+.55*rng.random()))
        top = parts[-1][2]
        if style == "deco" or h > tall*.62:
            mast = top+h*(.07+.10*rng.random())
            shapes.append(([(x-.035, top), (x+.035, top), (x+.008, mast), (x-.008, mast)], 255))
            top = mast
        if beacons and h > low+(tall-low)*.52:
            lamps.append((x, top))
    up = sheet.heights()
    sheet.lay(sheet.mask(shapes), np.asarray(colour, np.float32)*(1+.55*np.exp(-up/2.2)[..., None]))
    sheet.out[..., :3] += sheet.mask(edges)[..., None]*np.asarray(colour, np.float32)*.9
    lights(sheet, [(x, y, hue, k*glow) for x, y, hue, k in windows], .036, .046)
    lights(sheet, [(x, y, (1., .16, .10), .95) for x, y in lamps], .05, .05, halo=.35)


def lights(sheet, spots, rx, ry, halo=0.):
    """Small lamps: each a soft-edged dot, with a glow about it if asked."""
    page = np.zeros((sheet.high, sheet.wide, 3), np.float32)
    w, h = max(1, round(rx*2*sheet.x)), max(1, round(ry*2*sheet.y))
    for x, y, hue, k in spots:
        c, r = int(x*sheet.x) % sheet.wide, int((sheet.tall-y)*sheet.y)
        if 0 <= r < sheet.high:
            for dc in range(w):
                page[max(0, r-h//2):r-h//2+h, (c+dc) % sheet.wide] = np.maximum(page[max(0, r-h//2):r-h//2+h, (c+dc) % sheet.wide], np.array(hue)*k)
    if halo:
        page += np.stack([gaussian_filter(page[..., q], halo*sheet.y*.35, mode=("constant", "wrap")) for q in range(3)], -1)*5*halo*4
    sheet.out[..., :3] = np.minimum(1.2, sheet.out[..., :3]+page)
    sheet.out[..., 3] = np.maximum(sheet.out[..., 3], np.minimum(1, page.max(-1)))


# --- Clouds ---
@njit(parallel=True, cache=True)
def _wisps(wide, high, tall, seed, low, wide_, stretch, cover):
    out = np.zeros((high, wide, 2), np.float32)
    for c in prange(wide):
        a = (c+.5)*2*math.pi/wide
        for r in range(high):
            up = (1-(r+.5)/high)*tall*math.pi/180
            # Two sheets of cloud, seen from below: they crowd together toward the horizon.
            k = 1/(math.sin(up)+.10)
            x, y = math.sin(a)*k*stretch, math.cos(a)*k
            w = _fbm(x*1.1+2, y*1.1, 4, seed)
            n = _fbm(x*1.5+2.4*w, y*2.9+1.6*w, 7, seed+11, .56)
            m = _fbm(x*1.5+2.4*w+.10, y*2.9+1.6*w-.13, 7, seed+11, .56)
            band = math.exp(-((up*180/math.pi-low)/wide_)**2)
            d = max(0., n-(1-cover)-.16*(1-band))*band
            out[r, c, 0] = min(1., d*3.4)
            out[r, c, 1] = min(1., max(0., .5+(n-m)*5))
    return out


def clouds(seed, shade, light, *, low=9., wide=9., stretch=.55, cover=.46, most=.75):
    f = _wisps(WIDE*2, CLOUDS[1]*2, CLOUDS[2], seed, low, wide, stretch, cover)
    a = (f[..., :1]*most)
    # The lowest degrees dissolve into the air of the horizon, and the last few above into the sky.
    up = (1-(np.arange(f.shape[0])+.5)/f.shape[0])*CLOUDS[2]
    a = a*(np.clip(up/2.5, 0, 1)*np.clip((CLOUDS[2]-up)/9, 0, 1))[:, None, None]
    rgb = np.array(shade)*(1-f[..., 1:])+np.array(light)*f[..., 1:]
    return shrink(np.concatenate([rgb*a, a], -1).astype(np.float32), 2)


# --- The places ---
def observatory():
    """Above the clouds of Antarctica: teeth of granite and ice, and the domes of an observatory on the ridge."""
    rng = np.random.default_rng(3)
    far = mountains(0, 11, eye=.55, near=6, far=120, sun=(-.62, -.35, .40), dark=(.020, .024, .046), light=(.075, .080, .118), snow=(.36, .45, .64), line=.35, haze=(.060, .092, .140), thick=62)
    sheet = Sheet(NEAR)
    ridge = lambda x: 1.5+1.0*math.sin(math.radians(x)*2+.6)+.55*math.sin(math.radians(x)*5+2)+.22*math.sin(math.radians(x)*13)
    bumps = rng.random(1441)
    top = [max(.12, ridge(i/4)+.20*(bumps[i % 1440]-.5)) for i in range(1441)]
    sheet.lay(sheet.mask([([(0, -1), *[(i/4, top[i]) for i in range(1441)], (360, -1)], 255)]), np.array((.016, .018, .034))*(1+.5*np.clip(sheet.heights()/2.6, 0, 1)[..., None]))
    lamps = []
    # A dome is a drum, a shell with its slit open, and a gallery round its foot.
    for x, r, open_ in [(318, 1.55, 1), (324.5, 1.0, 0), (331, 1.55, 1), (338.4, 1.55, -1), (24, 1.25, 1), (30.5, .8, 0), (41, 1.9, -1), (112, 1.2, 1), (171, 1.7, 1), (182, 1.0, 0), (236, 1.35, -1)]:
        y = ridge(x)-.15
        body = [([(x-r*.92, y-.8), (x+r*.92, y-.8), (x+r*.92, y+r*.75), (x-r*.92, y+r*.75)], 255), ((x, y+r*.75, r, r*1.02), 255)]
        sheet.lay(sheet.mask(body), (.052, .060, .096))
        sheet.lay(sheet.mask([((x-r*.32, y+r*.98, r*.55, r*.62), 60)]), (.17, .20, .29))
        sheet.lay(sheet.mask([([(x-r*1.04, y+r*.68), (x+r*1.04, y+r*.68), (x+r*1.04, y+r*.79), (x-r*1.04, y+r*.79)], 255)]), (.024, .028, .050))
        if open_:
            c = x+open_*r*.18
            sheet.lay(sheet.mask([([(c-r*.17, y+r*.80), (c+r*.17, y+r*.80), (c+r*.14, y+r*1.72), (c-r*.14, y+r*1.72)], 255)]), (.42, .20, .075))
            sheet.lay(sheet.mask([([(c-r*.05, y+r*.95), (c+r*.09, y+r*.95), (c+r*.11, y+r*1.50), (c+r*.01, y+r*1.54)], 255)]), (.028, .026, .044))
        lamps += [(x-r*.7, y+.05, (1., .30, .12), .8), (x+r*.7, y+.05, (1., .30, .12), .8)]
    # A field of dishes, listening, between them.
    for i, x in enumerate((60, 66, 72, 78, 84, 276, 282, 288, 294, 200, 206, 212)):
        y, r = ridge(x)+.75, .62+.1*(i % 3)
        sheet.lay(sheet.mask([([(x-.08, y-1.2), (x+.08, y-1.2), (x+.05, y), (x-.05, y)], 255), ([(x-r, y+r*.42), (x-r*.55, y-r*.12), (x, y-r*.30), (x+r*.42, y-r*.20), (x+r*.72, y+r*.62), (x-r*.1, y+r*.30)], 255)]), (.075, .085, .125))
        sheet.lay(sheet.mask([([(x-.02, y), (x+.02, y), (x+r*.02, y+r*.78), (x-r*.06, y+r*.78)], 255)]), (.075, .085, .125))
        lamps.append((x, y+r*.8, (1., .18, .10), .75))
    lights(sheet, lamps, .035, .045, halo=.25)
    return clouds(5, (.030, .040, .070), (.075, .095, .140), low=3.5, wide=3.2, cover=.52, most=.5), far, sheet


def airfield():
    """Past the runways: woods, a lit town on its isthmus between two lakes, and hills behind."""
    rng = np.random.default_rng(8)
    far = mountains(1, 23, eye=.05, near=3, far=80, sun=(-.6, .3, .45), dark=(.020, .034, .066), light=(.070, .105, .175), snow=(.52, .62, .82), line=.62, haze=(.105, .155, .250), thick=26, trees=.7)
    sheet = Sheet(FAR)
    sheet.out[:] = np.repeat(np.repeat(far, FINER, 0), FINER, 1)
    city(sheet, rng, 560, .8, 5.4, (.050, .072, .120), lit=.30, core=(16, 26), gap=lambda x: 0 if abs((x-16+180) % 360-180) < 44 else .97, fine=.11, deco=.35)
    # The capitol: a white dome with a lantern, lit from below. Measured from the middle of its foot.
    x, k, warm = 27., 1.5, (.80, .70, .56)
    block = lambda w0, w1, y0, y1: ([(x-w0*k, y0*k), (x+w0*k, y0*k), (x+w1*k, y1*k), (x-w1*k, y1*k)], 255)
    dome = [block(2.0, 2.0, 0, .75), block(.75, .75, .7, 1.25), block(.60, .58, 1.2, 2.0), ((x, 2.0*k, .60*k, .98*k), 255), block(.13, .10, 2.8, 3.35), block(.03, 0, 3.3, 3.85)]
    up = sheet.heights()
    sheet.lay(sheet.mask(dome), np.array(warm)*(.72+.35*np.exp(-up/1.9))[..., None])
    sheet.lay(sheet.mask([([(x+(d*.13-.018)*k, 1.28*k), (x+(d*.13+.018)*k, 1.28*k), (x+(d*.13+.018)*k, 1.92*k), (x+(d*.13-.018)*k, 1.92*k)], 150) for d in range(-4, 5)]), (.22, .20, .22))
    sheet.fog((.15, .19, .28), 2.2, .5)
    near = Sheet(NEAR)
    wood(near, rng, 620, .7, 3.4, [(.050, .078, .132), (.028, .046, .084), (.012, .022, .046)], clumps=4, gap=lambda x: .80 if abs((x-18+180) % 360-180) < 24 else .1)
    near.fog((.085, .125, .20), 1.6, .55)
    return clouds(9, (.045, .070, .125), (.150, .195, .280), low=7, wide=6, cover=.47, most=.62), sheet, near


def grove():
    """Old blue hills in a violet night, and a forest that branches as nerve cells do, its tips alight."""
    rng = np.random.default_rng(5)
    far = mountains(2, 31, eye=.10, near=2.4, far=60, sun=(.4, .5, .4), dark=(.040, .014, .070), light=(.150, .040, .165), haze=(.265, .070, .205), thick=17)
    sheet = Sheet(NEAR)
    for row, (colour, tip, count, tall) in enumerate([((.165, .042, .150), (.95, .36, .62), 34, 7.5), ((.085, .022, .100), (1., .52, .58), 26, 11.), ((.034, .012, .056), (1., .76, .46), 17, 16.)]):
        shapes, tips = [], []

        def grow(x, y, a, length, width, n):
            u, v = x+math.sin(a)*length, y+math.cos(a)*length
            bend = (rng.random()-.5)*length*.35
            m = ((x+u)/2+math.cos(a)*bend, (y+v)/2-math.sin(a)*bend)
            for (p, q, w0, w1) in [((x, y), m, width, width*.8), (m, (u, v), width*.8, width*.62)]:
                d = math.atan2(q[0]-p[0], q[1]-p[1])
                c, s = math.cos(d), math.sin(d)
                shapes.append(([(p[0]-c*w0, p[1]+s*w0), (p[0]+c*w0, p[1]-s*w0), (q[0]+c*w1, q[1]-s*w1), (q[0]-c*w1, q[1]+s*w1)], 255))
            if n == 0 or v < .5:
                tips.append((u, v, tip, .5+.5*rng.random()))
                return
            for side in (-1, 1) if rng.random() < .86 else (-1, 0, 1):
                grow(u, v, a+side*(.26+.42*rng.random())+(rng.random()-.5)*.2-a*.10, length*(.66+.18*rng.random()), width*.60, n-1)

        for i in range(count):
            x = (i+.15+.7*rng.random())*360/count
            h = tall*(.65+.4*rng.random())
            shapes.append(([(x-h*.085, -.5), (x+h*.085, -.5), (x+h*.028, h*.10), (x-h*.028, h*.10)], 255))
            grow(x, 0, (rng.random()-.5)*.22, h*.33, h*.026, 6)
        up = sheet.heights()
        sheet.lay(sheet.mask(shapes), np.asarray(colour, np.float32)*(1+.5*np.clip(up/tall, 0, 1)[..., None]))
        lights(sheet, tips, .045+.012*row, .05+.012*row, halo=.12)
        sheet.fog((.23, .060, .175), 3.4, .62-.16*row)
    return clouds(14, (.075, .020, .095), (.265, .070, .215), low=12, wide=10, stretch=.8, cover=.50, most=.55), far, sheet


def fjord():
    """Walls of rock and snow on either hand, the open sea to the north, red cabins on the shore."""
    rng = np.random.default_rng(12)
    far = mountains(3, 47, eye=.012, near=1.6, far=60, sun=(.12, .75, .40), dark=(.014, .042, .060), light=(.085, .200, .215), snow=(.62, .86, .90), line=.40, haze=(.070, .215, .225), thick=20)
    sheet = Sheet(FAR)
    sheet.out[:] = np.repeat(np.repeat(far, FINER, 0), FINER, 1)
    shore = []
    for base, spread, n in [(52, 7, 34), (300, 9, 44), (118, 5, 18), (214, 8, 30)]:
        for _ in range(n):
            shore.append(((base+rng.normal()*spread) % 360, .10+.55*rng.random()**2, (1., .72, .36) if rng.random() < .8 else (1., .92, .74), .6+.4*rng.random()))
    lights(sheet, shore, .05, .05, halo=.22)
    near = Sheet(NEAR)
    rocks = []
    for x0, wide, tall in [(33, 13, 1.7), (324, 15, 2.1), (75, 22, 2.8), (268, 26, 3.2), (150, 40, 2.4), (215, 34, 2.8)]:
        n = 26
        rocks.append(([(x0-wide, -.5), *[(x0-wide+2*wide*i/n, max(.02, tall*(1-abs(2*i/n-1)**1.6)*(.72+.45*rng.random()))) for i in range(n+1)], (x0+wide, -.5)], 255))
    sheet_up = near.heights()
    near.lay(near.mask(rocks), np.array((.010, .032, .044))*(1+.9*np.clip(sheet_up/2.6, 0, 1)[..., None]))
    # Fishermen's cabins on stilts, their windows lit.
    lamps = []
    for x in (29.5, 32.6, 36.4, 318.5, 322.2, 326.8, 330.2, 70, 74, 262, 268):
        w, h, y = .95+.5*rng.random(), .55+.25*rng.random(), .55+.5*rng.random()
        near.lay(near.mask([([(x+d*w*.4-.03, -.3), (x+d*w*.4+.03, -.3), (x+d*w*.4+.03, y), (x+d*w*.4-.03, y)], 255) for d in (-1, 0, 1)]), (.010, .024, .032))
        near.lay(near.mask([([(x-w/2, y), (x+w/2, y), (x+w/2, y+h), (x-w/2, y+h)], 255)]), (.125, .030, .026))
        near.lay(near.mask([([(x-w*.6, y+h*.96), (x+w*.6, y+h*.96), (x+w*.16, y+h*1.62), (x-w*.16, y+h*1.62)], 255)]), (.20, .33, .36))
        lamps += [(x-w*.22, y+h*.52, (1., .74, .34), 1.), (x+w*.2, y+h*.52, (1., .74, .34), .9)]
    lights(near, lamps, .085, .10, halo=.30)
    return clouds(21, (.030, .090, .110), (.140, .300, .305), low=6, wide=6, cover=.45, most=.6), sheet, near


def metropolis():
    """A great city at the last of dusk: towers rank behind rank, and a bridge over the water."""
    rng = np.random.default_rng(17)
    gap = lambda x: 0
    sheet = Sheet(FAR)
    city(sheet, rng, 300, 1.4, 11., (.52, .185, .185), lit=.16, core=(20, 70), glow=.55, fine=.20, deco=.5)
    sheet.fog((.80, .30, .17), 9, .62)
    city(sheet, rng, 250, 1.6, 15., (.300, .090, .160), lit=.24, core=(338, 62), glow=.8, fine=.19, deco=.55)
    sheet.fog((.70, .235, .165), 7, .60)
    near = Sheet(NEAR)
    city(near, rng, 190, 1.8, 13.5, (.135, .042, .110), lit=.34, core=(48, 40), glow=.95, fine=.155, deco=.5, gap=lambda x: .96 if abs((x-352+180) % 360-180) < 24 else 0)
    near.fog((.52, .165, .150), 4.5, .55)
    bridge(near, 352, 23, 6.2, (.075, .028, .072))
    city(near, rng, 170, 1.1, 7.5, (.052, .020, .058), lit=.42, core=(105, 60), glow=1., fine=.17, deco=.3, gap=lambda x: .98 if abs((x-352+180) % 360-180) < 27 else .12)
    return clouds(26, (.30, .085, .165), (.98, .42, .20), low=11, wide=10, stretch=.7, cover=.52, most=.72), sheet, near


def bridge(sheet, x0, half, tall, colour):
    """A suspension bridge: two towers with pointed arches, its cables, hangers and lamps."""
    deck, tower_ = 1.15, half*.52
    shapes, lamps = [([(x0-half*1.15, deck-.12), (x0+half*1.15, deck-.12), (x0+half*1.15, deck+.14), (x0-half*1.15, deck+.14)], 255)], []
    for s in (-1, 1):
        x = x0+s*tower_
        for side in (-1, 1):
            shapes.append(([(x+side*.95-.26, -.4), (x+side*.95+.26, -.4), (x+side*.80+.22, tall), (x+side*.80-.22, tall)], 255))
        shapes += [([(x-1.1, y), (x+1.1, y), (x+1.1, y+.30), (x-1.1, y+.30)], 255) for y in (tall-.30, tall*.62, deck)]
        lamps.append((x, tall+.22, (1., .20, .12), 1.))
    curve = lambda x: deck+.45+(tall-deck-.45)*(((x-x0)/tower_)**2 if abs(x-x0) <= tower_ else max(0, 1-(abs(x-x0)-tower_)/(half*.62)))
    xs = np.linspace(x0-half*1.12, x0+half*1.12, 180)
    for a, b in zip(xs, xs[1:]):
        shapes.append(([(a, curve(a)-.045), (b, curve(b)-.045), (b, curve(b)+.045), (a, curve(a)+.045)], 255))
    for x in np.arange(x0-half*1.05, x0+half*1.05, .62):
        shapes.append(([(x-.014, deck), (x+.014, deck), (x+.014, curve(x)), (x-.014, curve(x))], 255))
        lamps.append((x, deck+.30, (1., .80, .48), .85))
        if int(x*10) % 2:
            lamps.append((x, curve(x)+.05, (1., .90, .70), .6))
    sheet.lay(sheet.mask(shapes), colour)
    lights(sheet, lamps, .045, .05, halo=.10)


def lattice():
    """Terraced blocks without windows or streets, as if the ant had built upward, with lights that run along their edges."""
    rng = np.random.default_rng(29)
    sheet = Sheet(FAR)

    def blocks(page, count, low, tall, colour, bright, step, every):
        shapes, tops, spots = [], [], []
        w = 360/count
        for i in range(count):
            a = math.radians(i*w)
            here = max(0, .5+.32*math.sin(3*a+1)+.30*math.sin(7*a+2.4)+.22*math.sin(17*a))
            h = max(step, round((low+(tall-low)*here*rng.random()**.7)/step)*step)
            x = i*w
            shapes.append(([(x-.02, -.3), (x+w+.02, -.3), (x+w+.02, h), (x-.02, h)], 255))
            tops.append(([(x+.05, h-.09), (x+w-.05, h-.09), (x+w-.05, h), (x+.05, h)], 255))
            if rng.random() < every:
                y = h-step*(.5+rng.integers(0, max(1, int(h/step))))
                spots.append(([(x+w*.18, y), (x+w*.18+min(1.1, w*.6), y), (x+w*.18+min(1.1, w*.6), y+.16), (x+w*.18, y+.16)], 255))
        up = page.heights()
        page.lay(page.mask(shapes), np.asarray(colour, np.float32)*(.65+.75*np.clip(up/tall, 0, 1)[..., None]))
        page.out[..., :3] += page.mask(tops)[..., None]*np.asarray(bright, np.float32)*.22
        page.shine(page.mask(spots)*.85, bright)

    blocks(sheet, 260, 1., 15., (.014, .088, .098), (.20, .82, .82), .9, .30)
    sheet.fog((.016, .125, .135), 8, .75)
    blocks(sheet, 170, .8, 11., (.010, .055, .068), (.35, .95, .95), .9, .35)
    sheet.fog((.014, .110, .118), 5, .6)
    near = Sheet(NEAR)
    blocks(near, 104, .5, 10.5, (.006, .028, .040), (.62, 1., 1.), 1.05, .5)
    near.fog((.012, .085, .095), 3, .5)
    return clouds(33, (.008, .040, .050), (.025, .135, .140), low=9, wide=8, stretch=1., cover=.48, most=.45), sheet, near


def pagoda(x, foot, tall, tiers=5):
    shapes, y, w = [], foot, tall*.23
    each = tall*.80/tiers
    for _ in range(tiers):
        shapes.append(([(x-w*.52, y), (x+w*.52, y), (x+w*.50, y+each*.62), (x-w*.50, y+each*.62)], 255))
        shapes.append(([(x-w*1.12, y+each*.60), (x-w*.98, y+each*.56), (x+w*.98, y+each*.56), (x+w*1.12, y+each*.60), (x+w*.46, y+each*1.02), (x-w*.46, y+each*1.02)], 255))
        y += each
        w *= .88
    shapes.append(([(x-.05, y), (x+.05, y), (x+.012, foot+tall), (x-.012, foot+tall)], 255))
    return shapes


def garden():
    """Lake and mist, wooded hills, a pagoda on its island, and one great white cone behind."""
    rng = np.random.default_rng(41)
    far = mountains(4, 53, eye=.03, near=2., far=70, sun=(-.55, .15, .52), dark=(.018, .058, .064), light=(.070, .150, .140), snow=(.66, .86, .84), line=4.4, haze=(.125, .260, .240), thick=24, trees=.6)
    near = Sheet(NEAR)
    wood(near, rng, 420, .8, 3.6, [(.070, .165, .158)], clumps=3, gap=lambda x: .25)
    near.fog((.110, .235, .215), 2.6, .8)
    lamps = []
    for x, tall, colour in [(37, 5.6, (.036, .088, .092)), (296, 4.0, (.055, .125, .122)), (164, 5.0, (.040, .095, .098))]:
        near.lay(near.mask(pagoda(x, .7, tall)), colour)
        each, w = tall*.80/5, tall*.23
        for t in range(5):
            lamps += [(x+d*w*.88**t*.26, .7+each*(t+.30), (1., .70, .34), .9) for d in (-1, 0, 1)]
    wood(near, rng, 330, .9, 4.6, [(.034, .092, .092), (.016, .050, .054)], clumps=4, gap=lambda x: .55 if abs((x-22+180) % 360-180) < 26 else .12)
    lights(near, lamps, .05, .065, halo=.16)
    near.fog((.095, .205, .190), 1.5, .6)
    return clouds(45, (.040, .110, .115), (.200, .360, .325), low=8, wide=7, cover=.46, most=.6), far, near


def oldtown():
    """An old city on its river: gables, church towers and domes, a castle on the hill and a stone bridge."""
    rng = np.random.default_rng(37)
    far = mountains(5, 61, eye=.05, near=4, far=50, sun=(-.4, .5, .4), dark=(.055, .034, .090), light=(.120, .075, .165), haze=(.200, .120, .245), thick=20, trees=.4)
    sheet = Sheet(FAR)
    sheet.out[:] = np.repeat(np.repeat(far, FINER, 0), FINER, 1)
    warm = ((1., .72, .36), (1., .82, .52))

    def gables(page, count, low, tall, colour, glow, gap=None):
        shapes, roofs, spots = [], [], []
        for i in range(count):
            w = 360/count
            x = (i+.3*rng.random())*w
            if gap and gap(x) > rng.random():
                continue
            h, r = low+(tall-low)*rng.random()**1.4, w*(.5+.4*rng.random())
            shapes.append(([(x, -.3), (x+w*1.08, -.3), (x+w*1.08, h), (x, h)], 255))
            roofs.append(([(x-.06, h), (x+w*1.14, h), (x+w*(.95 if rng.random() < .5 else .56), h+r), (x+w*(.12 if rng.random() < .5 else .54), h+r)], 255))
            if rng.random() < .6:
                c = x+w*(.2+.6*rng.random())
                roofs.append(([(c, h), (c+.14, h), (c+.14, h+r*1.25), (c, h+r*1.25)], 255))
            for a in range(int(w/.30)):
                for b in range(int(h/.42)):
                    if rng.random() < .34:
                        spots.append((x+.18+a*.30, .28+b*.42, warm[rng.integers(2)], glow*(.5+.5*rng.random())))
        page.lay(page.mask(shapes), np.asarray(colour)*1.25)
        page.lay(page.mask(roofs), np.asarray(colour)*(.85, .72, .80))
        lights(page, spots, .042, .066)

    def steeple(x, w, tall, foot=0.):
        return [([(x-w, foot-.3), (x+w, foot-.3), (x+w, foot+tall*.55), (x-w, foot+tall*.55)], 255), ([(x-w*1.12, foot+tall*.55), (x+w*1.12, foot+tall*.55), (x+w*.12, foot+tall*.95), (x, foot+tall*1.08), (x-w*.12, foot+tall*.95)], 255),
                *[([(x+s*w-w*.18, foot+tall*.55), (x+s*w+w*.18, foot+tall*.55), (x+s*w, foot+tall*.74)], 255) for s in (-1, 1)]]

    def cupola(x, w, tall, foot=0.):
        return [([(x-w, foot-.3), (x+w, foot-.3), (x+w, foot+tall*.42), (x-w, foot+tall*.42)], 255), ([(x-w*.86, foot+tall*.40), (x+w*.86, foot+tall*.40), (x+w*.86, foot+tall*.50), (x-w*.86, foot+tall*.50)], 255), ((x, foot+tall*.50, w*.84, tall*.26), 255),
                ([(x-w*.16, foot+tall*.72), (x+w*.16, foot+tall*.72), (x+w*.13, foot+tall*.86), (x-w*.13, foot+tall*.86)], 255), ([(x-w*.13, foot+tall*.85), (x+w*.13, foot+tall*.85), (x, foot+tall)], 255)]

    # The castle and its cathedral on the hill to the north-west, lit from below.
    hill = [(296+i, 2.5*math.exp(-((i-28)/19)**2)) for i in range(0, 62)]
    sheet.lay(sheet.mask([([(296, -1), *hill, (357, -1)], 255)]), (.080, .048, .115))
    walls = [([(308, 1.9), (344, 1.9), (344, 3.35), (308, 3.35)], 255), ([(308, 3.3), (344, 3.3), (343, 3.95), (309, 3.95)], 255)]
    for x, w, t in [(323, .62, 5.6), (325.6, .62, 5.6), (331.5, .8, 6.6)]:
        walls += steeple(x, w, t, 2.6)
    up = sheet.heights()
    sheet.lay(sheet.mask(walls), np.array((.34, .20, .170))*(.55+.85*np.exp(-np.maximum(0, up-2.)/1.5))[..., None])
    lights(sheet, [(309+i*.62, 2.7, warm[1], .8) for i in range(56)], .05, .08)
    gables(sheet, 210, .7, 1.9, (.135, .080, .165), .7)
    for shape in [steeple(14, .62, 6.8), steeple(17.2, .62, 6.8), cupola(33, 1.5, 6.0), steeple(62, .5, 5.2), cupola(96, 1.2, 4.9), steeple(141, .6, 6.2), steeple(203, .55, 5.6), cupola(231, 1.5, 5.8), steeple(268, .6, 6.)]:
        sheet.lay(sheet.mask(shape), np.array((.150, .088, .165))*(1.5-.8*np.clip(up/6, 0, 1))[..., None])
    sheet.fog((.235, .135, .225), 3.5, .55)
    near = Sheet(NEAR)
    away = lambda x: .97 if abs((x-2+180) % 360-180) < 30 else 0
    gables(near, 118, 1.3, 3.3, (.068, .040, .098), 1., away)
    for shape in [steeple(47, .85, 9.6), cupola(74, 1.9, 8.6), steeple(118, .8, 8.8), steeple(309, .85, 9.8), cupola(284, 1.7, 7.8), steeple(190, .8, 9.2), cupola(236, 1.8, 8.)]:
        near.lay(near.mask(shape), np.array((.062, .036, .092))*(1.35-.5*np.clip(near.heights()/9, 0, 1))[..., None])
    # The bridge: low round arches, statues along its rail, lamps between them, a gate tower at each end.
    span, x0, deck = 30, 2, 1.25
    body = [([(x0-span, deck-.42), (x0+span, deck-.42), (x0+span, deck), (x0-span, deck)], 255)]
    for i in range(-6, 7):
        x = x0+i*span/6.
        body.append(([(x-.62, -.4), (x+.62, -.4), (x+.42, deck-.3), (x-.42, deck-.3)], 255))
        for k in range(8):
            t0, t1 = k/8, (k+1)/8
            f = lambda t: (deck-.35)*(1-math.sqrt(max(0, 1-(1-t)**2)))
            for s in (-1, 1):
                a, b = x+s*(.42+(span/12-.42)*t0), x+s*(.42+(span/12-.42)*t1)
                body.append(([(a, deck-.2), (b, deck-.2), (b, deck-.35-f(t1)*.0-(.75*(1-t1)**2)), (a, deck-.35-(.75*(1-t0)**2))], 255))
        if abs(i) < 6:
            body += [([(x-.10, deck), (x+.10, deck), (x+.07, deck+.62), (x-.07, deck+.62)], 255), ((x, deck+.70, .07, .09), 255)]
    body += steeple(x0-span*.97, .95, 6.4)+steeple(x0+span*.97, .95, 6.0)
    near.lay(near.mask(body), (.078, .046, .092))
    lights(near, [(x0+(i+.5)*span/6., deck+.42, (1., .74, .40), 1.) for i in range(-6, 6)], .06, .07, halo=.34)
    near.fog((.150, .085, .160), 1.4, .5)
    return clouds(52, (.085, .050, .130), (.290, .170, .280), low=9, wide=8, cover=.48, most=.6), sheet, near


def forecourt():
    """Round the museum's own park: clipped cypresses and broad trees, a lit city beyond, and hills."""
    rng = np.random.default_rng(71)
    far = mountains(1, 67, eye=.06, near=5, far=80, sun=(-.6, -.3, .45), dark=(.020, .026, .056), light=(.060, .075, .130), haze=(.095, .110, .190), thick=28, trees=.8)
    sheet = Sheet(FAR)
    sheet.out[:] = np.repeat(np.repeat(far, FINER, 0), FINER, 1)
    city(sheet, rng, 560, .6, 4.6, (.052, .056, .100), lit=.30, core=(182, 40), gap=lambda x: 0 if abs((x-182+180) % 360-180) < 74 else .985, fine=.13, deco=.45)
    sheet.fog((.17, .135, .185), 2.6, .6)
    near = Sheet(NEAR)
    wood(near, rng, 210, 1.6, 5.2, [(.042, .056, .088), (.020, .032, .050)], kind=crown, clumps=3, gap=lambda x: .82 if abs((x-182+180) % 360-180) < 34 else .15)
    near.fog((.075, .085, .130), 2., .6)
    wood(near, rng, 60, 4.5, 8.5, [(.010, .020, .030)], kind=cypress, clumps=6, gap=lambda x: .92 if abs((x-182+180) % 360-180) < 22 else .3)
    return clouds(77, (.040, .050, .095), (.165, .150, .215), low=7, wide=6, cover=.46, most=.55), sheet, near


def highland():
    """Round the planetarium's dome: a ring of high peaks after sunset, a village by its lake, and pine woods."""
    rng = np.random.default_rng(91)
    far = mountains(6, 23, eye=.30, near=5, far=95, sun=(-.55, .35, .28), dark=(.036, .024, .066), light=(.150, .078, .135), snow=(.62, .34, .42), line=1.05, haze=(.200, .085, .150), thick=58)
    sheet = Sheet(FAR)
    sheet.out[:] = np.repeat(np.repeat(far, FINER, 0), FINER, 1)
    homes = []
    for base, spread, n in [(22, 7, 60), (338, 5, 34), (128, 8, 40), (231, 9, 52)]:
        for _ in range(n):
            homes.append(((base+rng.normal()*spread) % 360, .12+.75*rng.random()**2.2, (1., .70, .34) if rng.random() < .82 else (1., .90, .72), .55+.45*rng.random()))
    lights(sheet, homes, .045, .045, halo=.20)
    near = Sheet(NEAR)
    wood(near, rng, 900, .7, 2.5, [(.050, .028, .066), (.026, .016, .042)], clumps=5, gap=lambda x: .80 if min(abs((x-b+180) % 360-180) for b in (22, 338, 128, 231)) < 9 else .25)
    near.fog((.105, .048, .090), 1.4, .55)
    wood(near, rng, 420, 1.5, 5.2, [(.011, .008, .022)], clumps=7, gap=lambda x: .93 if min(abs((x-b+180) % 360-180) for b in (22, 338, 128, 231)) < 13 else .30)
    return clouds(33, (.070, .036, .085), (.330, .140, .175), low=7, wide=5, cover=.47, most=.6), sheet, near


places = {f.__name__: f for f in (observatory, airfield, grove, fjord, metropolis, lattice, garden, oldtown, forecourt, highland)}


def assemble(high, far, near):
    out = np.zeros((HIGH, WIDE, 4), np.float32)
    out[CLOUDS[0]:CLOUDS[0]+CLOUDS[1]] = high
    out[FAR[0]:FAR[0]+FAR[1]] = far.done() if isinstance(far, Sheet) else far
    ring = near.done()
    half = ring.shape[1]//2
    for k in range(2):
        cols = np.arange(k*half-GUTTER, k*half-GUTTER+WIDE) % ring.shape[1]
        out[NEAR[0]+k*NEAR[1]:NEAR[0]+(k+1)*NEAR[1]] = ring[:, cols]
    # Nothing may bleed from one strip into the next as the picture is made smaller.
    return out


def main(names, target):
    unknown = [name for name in names if name not in places]
    if unknown:
        raise SystemExit(f"No such place: {', '.join(unknown)}. There are {', '.join(places)}.")
    made = {}
    for name in names or places:
        out = assemble(*places[name]())
        a = out[..., 3:]
        # Kept as plain colour beside its cover. Where there is no cover the nearest colour carries on, which packs best.
        rgb = out[..., :3]/np.maximum(a, 1e-3)
        soft = np.stack([gaussian_filter(out[..., q], 6) for q in range(4)], -1)
        rgb = np.where(a > .02, rgb, soft[..., :3]/np.maximum(soft[..., 3:], 1e-3))
        noise = np.random.default_rng(1).random(rgb.shape)-.5
        picture = Image.fromarray((np.clip(np.concatenate([rgb+noise/255, a], -1), 0, 1)*255+.5).astype(np.uint8), "RGBA")
        data = BytesIO()
        picture.save(data, "WEBP", quality=86, alpha_quality=88, method=6)
        made[name] = data.getvalue()
    # Every picture is there before the first one is replaced.
    target.mkdir(parents=True, exist_ok=True)
    for name, data in made.items():
        (target/f"{name}.webp").write_bytes(data)
        print(name, len(data))


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("names", nargs="*")
    ask.add_argument("--to", type=Path, default=Path(__file__).resolve().parents[2]/"assets/emergence/firmament")
    given = ask.parse_args()
    main(given.names, given.to)
