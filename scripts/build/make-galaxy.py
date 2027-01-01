"""Paint the Milky Way for the museum's skies.

    python3 scripts/build/make-galaxy.py <folder with tycho2t3_80_px.jpg … mz.jpg> [width]

Needs numpy, scipy, numba and Pillow. The six pictures are NASA's Tycho star map as CesiumJS ships it (@cesium/engine on npm,
Source/Assets/Textures/SkyBox): every star of the Tycho-2 catalogue, so the star clouds, the Great Rift and the Coalsack lie
where they do in the sky. What this adds is what a star map cannot hold: the glow of the stars too faint to count, the grain
of the dust, and the nebulae and near galaxies, at their true places and sizes. The fine structure of the dust is invented.

Writes assets/emergence/firmament/galaxy.webp and galaxy-small.webp in galactic coordinates: longitude falls from 180 to -180
degrees from left to right, as one sees it from inside, and latitude from +48 at the top to -48 at the foot.
"""
import sys
from io import BytesIO
from pathlib import Path

import numpy as np
from numba import njit, prange
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates

HIGH = 48.0
# From equatorial J2000 to galactic coordinates.
GALACTIC = np.array([[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]])
# How each face of the cube lies: 1 turns it left to right, 2 upside down, 4 across the diagonal (found by its brightest stars).
FACES = {"px": 5, "mx": 4, "py": 2, "my": 0, "pz": 0, "mz": 1}
# Glowing gas and near neighbours: longitude, latitude, radius in degrees, colour and strength.
ROSE, TEAL, BLUE, GOLD = (1., .30, .42), (.30, .85, .86), (.42, .62, 1.), (1., .72, .42)
CLOUDS = [
    (6., -1.2, .75, ROSE, 1.5), (7., -.3, .36, ROSE, 1.1), (17., .8, .6, ROSE, 1.1), (15.1, -.7, .45, ROSE, 1.3), (18.5, 1.9, .7, ROSE, .35),
    (287.6, -.7, 1.5, ROSE, 1.5), (289.5, -.4, 1.1, ROSE, .6), (85.2, -1., 1.5, ROSE, 1.), (78.2, 1.8, 2.2, ROSE, .75), (76.4, 1.3, 1.1, ROSE, .5), (74., -8.5, 1.5, TEAL, .30),
    (206.3, -2.1, .75, ROSE, .95), (209., -19.4, .75, ROSE, 1.5), (206.5, -16.5, .6, ROSE, .75), (195., -12., 3.2, ROSE, .22), (203., 2.1, .8, ROSE, .5), (160.2, -12.2, 1.1, ROSE, .55),
    (134.8, .9, 1., ROSE, .65), (137.6, 1.1, .9, ROSE, .55), (99.3, 3.7, 1.5, ROSE, .6), (107., 5.3, .9, ROSE, .4), (118., 5., 1.2, ROSE, .3), (351.1, .7, .6, ROSE, .8), (353.1, .6, .5, ROSE, .8),
    (343.5, 1.3, 1.1, ROSE, .5), (336.4, -1.5, 1., ROSE, .5), (305.3, .1, .8, ROSE, .5), (294.8, -1.6, .8, ROSE, .6), (6.3, 23.6, 4.5, ROSE, .20), (262.5, -3., 7., ROSE, .16), (253., -2., 5., TEAL, .10), (173.5, -1.7, 1.1, ROSE, .5),
    (353.6, 17.7, 1.8, BLUE, .75), (351.9, 15.1, 1.1, GOLD, .7), (166.6, -23.5, 1., BLUE, .8), (213., -12.6, .5, BLUE, .35), (206.8, -22.5, 1.6, BLUE, .30),
]


@njit(cache=True)
def _hash(i, j, k):
    h = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1103515245) & 0xffffffff
    h = ((h ^ (h >> 16)) * 2246822519) & 0xffffffff
    return ((h ^ (h >> 15)) & 0xffffff) / 16777215.


@njit(cache=True)
def _noise(x, y, z):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
    u, v, w = x - i, y - j, z - k
    u, v, w = u*u*u*(u*(u*6-15)+10), v*v*v*(v*(v*6-15)+10), w*w*w*(w*(w*6-15)+10)
    s = 0.
    for c in range(2):
        for b in range(2):
            for a in range(2):
                s += _hash(i+a, j+b, k+c) * (u if a else 1-u) * (v if b else 1-v) * (w if c else 1-w)
    return s


@njit(cache=True)
def _fbm(x, y, z, octaves, gain):
    s = t = 0.
    a = 1.
    for _ in range(octaves):
        s += a*_noise(x, y, z)
        t += a
        a *= gain
        x, y, z = 1.93*x+17.1, 1.93*y+5.7, 1.93*z+9.3
    return s/t


@njit(cache=True)
def _ridge(x, y, z, octaves, gain):
    """Thin branching threads: each octave is strongest along the crests of the one before."""
    s = t = 0.
    a = keep = 1.
    for _ in range(octaves):
        r = 1-abs(2*_noise(x, y, z)-1)
        r = r*r*keep
        s += a*r
        t += a
        keep = min(1., max(0., r*1.9))
        a *= gain
        x, y, z = 2.03*x+3.1, 2.03*y+11.7, 2.03*z+7.9
    return s/t


@njit(parallel=True, cache=True)
def grain(lon, lat):
    """Four fields for each place: broad clouds, dust threads, fine dust and billows."""
    out = np.zeros((4, lat.size, lon.size), np.float32)
    for j in prange(lat.size):
        cb, z = np.cos(lat[j]), np.sin(lat[j])
        for i in range(lon.size):
            x, y = cb*np.cos(lon[i]), cb*np.sin(lon[i])
            # Everything is drawn out a little along the plane, as turning gas is.
            p, q, r = x*5., y*5., z*8.5
            wx, wy, wz = _fbm(p+3.3, q, r, 4, .5)-.5, _fbm(p, q+7.7, r, 4, .5)-.5, _fbm(p, q, r+5.1, 4, .5)-.5
            out[0, j, i] = _fbm(p*1.3+1.6*wx, q*1.3+1.6*wy, r*1.3+1.6*wz, 6, .55)
            out[1, j, i] = _ridge(p*1.5+2.1*wx, q*1.5+2.1*wy, r*1.5+2.1*wz, 7, .62)
            out[2, j, i] = _ridge(p*4.6+3.2*wy+9., q*4.6+3.2*wz, r*4.6+3.2*wx, 6, .66)
            out[3, j, i] = _fbm(p*7.+3.5*wx, q*7.+3.5*wy, r*7.+3.5*wz, 6, .60)
    return out


def tycho(folder, lon, lat):
    """How thick the counted stars lie, for each place of the picture. Bright single stars are cut down first."""
    cl, cb = np.cos(lon)[None, :], np.cos(lat)[:, None]
    g = np.stack([cb*cl, cb*np.sin(lon)[None, :], np.repeat(np.sin(lat)[:, None], lon.size, 1)], -1)
    v = g @ GALACTIC
    out = np.zeros((lat.size, lon.size), np.float32)
    big = np.abs(v).argmax(-1)
    for name, how in FACES.items():
        axis, side = "xyz".index(name[1]), 1 if name[0] == "p" else -1
        here = (big == axis) & (v[..., axis]*side > 0)
        a, b = (v[here][:, k]/(v[here][:, axis]*side) for k in range(3) if k != axis)
        if how & 4:
            a, b = b, a
        a, b = a*(-1 if how & 1 else 1), b*(-1 if how & 2 else 1)
        face = np.asarray(Image.open(folder/f"tycho2t3_80_{name}.jpg").convert("L"), np.float32)
        face = np.minimum(face, 46.)
        out[here] = map_coordinates(face, [(b*.5+.5)*1023, (a*.5+.5)*1023], order=1, mode="nearest")
    return out


def soften(field, degrees, width):
    """A round blur on the sphere, near enough within this band."""
    s = degrees*width/360
    return gaussian_filter1d(gaussian_filter1d(field, s, axis=0, mode="nearest"), s, axis=1, mode="wrap")


smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))


def paint(folder: Path, width: int):
    height = int(round(width*2*HIGH/360))
    lon_d = 180-(np.arange(width)+.5)*360/width
    lat_d = HIGH-(np.arange(height)+.5)*2*HIGH/height
    L, B = lon_d[None, :], lat_d[:, None]
    small = 2048
    # The counted stars, evened out. They are read at a modest size, since they are blurred anyway.
    lo, la = np.radians(180-(np.arange(small)+.5)*360/small), np.radians(HIGH-(np.arange(int(small*2*HIGH/360))+.5)*360/small)
    counted = tycho(folder, lo, la)
    fine, broad = soften(counted, .42, small), soften(counted, 3., small)
    grow = lambda f: map_coordinates(f, np.meshgrid((np.arange(height)+.5)*f.shape[0]/height-.5, (np.arange(width)+.5)*f.shape[1]/width-.5, indexing="ij"), order=1, mode="nearest").astype(np.float32)
    fine, broad = grow(fine), grow(broad)
    floor = np.percentile(broad, 6)
    fine, broad = np.maximum(0, fine-floor), np.maximum(0, broad-floor)
    ref = np.percentile(broad, 99)
    fine, broad = fine/ref, broad/ref
    clouds, threads, dusty, billow = grain(np.radians(lon_d), np.radians(lat_d))

    # What the disk would look like with no dust in it: a band that swells and warms toward the centre.
    centre = np.exp(-(L/62)**2)
    disk = np.exp(-(np.abs(B+.6)/(3.9+3.6*centre))**1.25)*(.34+.66*centre)
    halo = np.exp(-np.abs(B+.6)/(8.5+6*centre))*(.30+.70*centre)
    bulge = np.exp(-np.sqrt((L/11.5)**2+((B+1.2)/6.8)**2)**1.5)
    bare = .80*disk+.20*halo+1.15*bulge
    # The dust that hides it: where stars are missing from the count, and threads that the count is too coarse to show.
    missing = np.clip(np.log((bare*.95+.05)/(fine*.85+.05)), 0, 2.4)
    lane = np.exp(-((B-.4-2.6*np.exp(-((L-22)/26)**2))/(2.0+3.4*centre))**2)*(.42+.85*np.exp(-(L/75)**2))
    reach = np.exp(-(B/(9+7*centre))**2)*(.35+.65*centre)
    tau = .80*missing*reach*np.exp(-(B/12)**4)*(.45+1.25*threads+.35*(clouds-.5))+1.25*lane*smooth(.20, .62, threads*.85+clouds*.45-.12)+.95*reach*smooth(.24, .70, threads*(.6+.8*clouds))
    tau += .55*(lane*.7+reach*.5)*smooth(.16, .62, dusty)*(.35+1.1*threads)
    # The dark rivers over the centre that lead to Antares, and the Coalsack.
    for l0, b0, sl, sb, k in [(1., 6., 5., 3., .7), (-3., 11., 6., 5., .38), (-57., -.4, 3.3, 2.5, 1.5), (45., 1.5, 14., 2.8, .55), (30., 5., 9., 4., .45), (80., 0., 5., 1.6, .7), (-25., 1., 9., 2., .35)]:
        tau += k*np.exp(-((L-l0)/sl)**2-((B-b0)/sb)**2)*(.35+1.3*threads+.4*dusty)
    glow = (.58*disk+.13*halo+1.10*bulge)*(.50+1.0*clouds)+.62*np.minimum(fine, 1.5)**1.75*(.66+.68*billow)*np.exp(-(B/15)**2)*(.34+.66*centre)+.035*broad
    glow *= 1+.95*(billow-.5)
    # The stars that light it are old and warm in the middle, young and blue further out.
    warm = np.clip(1.05*bulge+.62*centre*np.exp(-(B/11)**2), 0, 1)[..., None]
    tone = np.array([.56, .70, 1.])*(1-warm)+np.array([1., .79, .53])*warm
    rgb = glow[..., None]*tone*np.exp(-tau[..., None]*np.array([.92, 1.22, 1.62]))
    # Dust in front of so much light is not black: it glows brown at its edges.
    rgb += (.055*reach*(1-np.exp(-tau))*(.4+centre))[..., None]*np.array([1., .52, .30])
    # A deep blue and violet veil far from the plane keeps the band from ending in a line.
    rgb += (.060*halo*(.4+1.2*clouds))[..., None]*np.array([.44, .34, 1.])
    rgb += gas(L, B, threads, billow, clouds, tau)
    rgb += neighbours(L, B, billow, clouds)
    # Fine grain: stars just beyond counting, thick where the light is.
    speck = np.random.default_rng(1610).random((height, width), np.float32)
    light = rgb.mean(-1)
    rgb *= (1+.55*(speck**14*4.5-.30)*smooth(.03, .4, light))[..., None]
    return 1-np.exp(-1.75*np.maximum(0, rgb))


def off(L, l0):
    return (L-l0+180) % 360-180


def gas(L, B, threads, billow, clouds, tau):
    out = np.zeros(threads.shape+(3,), np.float32)
    for l0, b0, r, colour, k in CLOUDS:
        d = np.sqrt((off(L, l0)*np.cos(np.radians(b0)))**2+(B-b0)**2)/r
        near = d < 3.4
        shape = np.exp(-(d*(1.15-1.5*(billow-.5)-.9*(clouds-.5)))**2*1.1)*(.12+1.7*threads+.6*billow)
        out += np.where(near, k*.52*shape, 0)[..., None]*np.array(colour)
        # A pale heart where the hot stars are.
        out += np.where(near, k*.34*np.exp(-(d*2.6)**2), 0)[..., None]*np.array([1., .82, .84])
    # Barnard's Loop, the great arc round Orion.
    d = np.sqrt((off(L, 208.5)*np.cos(np.radians(18.)))**2+(B+18.5)**2)
    side = smooth(-2., 4., -off(L, 208.5)*-1+.4*(B+18.5)*-1)
    out += (.16*np.exp(-((d-6.6-1.6*(clouds-.5))/1.05)**2)*side*(.1+1.6*threads))[..., None]*np.array(ROSE)
    return out*np.exp(-.35*tau)[..., None]


def neighbours(L, B, billow, clouds):
    """The Andromeda Galaxy, the Triangulum Galaxy and the Magellanic Clouds."""
    out = np.zeros(billow.shape+(3,), np.float32)
    for l0, b0, long_, short, turn, colour, k in [(121.2, -21.6, 1.35, .38, -28., (1., .88, .74), 1.), (133.6, -31.3, .42, .28, 20., (.78, .86, 1.), .38),
                                                 (280.5, -32.9, 3.6, 2.5, 25., (.80, .88, 1.), .62), (302.8, -44.3, 1.9, 1.05, 50., (.80, .88, 1.), .50)]:
        x, y, c, s = off(L, l0)*np.cos(np.radians(b0)), B-b0, np.cos(np.radians(turn)), np.sin(np.radians(turn))
        d = np.sqrt(((x*c+y*s)/long_)**2+((y*c-x*s)/short)**2)
        out += (k*(.60*np.exp(-d*1.7)+.55*np.exp(-(d*3.4)**2))*(.7+.6*billow))[..., None]*np.array(colour)
    # The Tarantula, in the larger Cloud.
    d = np.sqrt((off(L, 279.5)*.85)**2+(B+31.7)**2)
    out += (.55*np.exp(-(d/.42)**2))[..., None]*np.array(ROSE)
    return out


def main(folder: Path, target: Path, width: int):
    picture = Image.fromarray((np.clip(paint(folder, width), 0, 1)*255+.5).astype(np.uint8))
    made = {}
    for name, across, quality in [("galaxy", 4096, 88), ("galaxy-small", 1536, 84)]:
        if across > width:
            continue
        data = BytesIO()
        picture.resize((across, round(across*2*HIGH/360)), Image.LANCZOS).save(data, "WEBP", quality=quality, method=6)
        made[f"{name}.webp"] = data.getvalue()
    # Both pictures are there before the first one is replaced.
    target.mkdir(parents=True, exist_ok=True)
    for name, data in made.items():
        (target/name).write_bytes(data)
        print(name, len(data))
    return picture


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(__file__).resolve().parents[2]/"assets/emergence/firmament", int(sys.argv[2]) if len(sys.argv) > 2 else 8192)
