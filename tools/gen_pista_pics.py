#!/usr/bin/env python3
"""gen_pista_pics.py - writes apps/cluster_themes/hud/pics/pista_*.json: the Pista theme's still backdrop, in four pieces (Dec 6 2026),
from the approved mockup's drawing: the carbon along the foot, the side panels (red-lit outer edges, a chrome lip), the
gear's box and the bottom tab (red-lit), the blue and red lines along the top of the rev band (glowing) and its chrome
rim and legs, the drive mode's two red slashes, the left panel's dividers. The right panel's inside is see-through, so
Waze's map shows there (a fill layer under it is black otherwise). Everything that moves is not in it: the rev band,
its mark and the shift lights (shaders.js pitach), the gauge bars and the tyres (pibars, pityre), and every word and
number (text layers). No carbon (it showed as squares at the pieces' edges). Drawn in the reference's own 2048 x 682 frame, then scaled to the cluster's 1920 wide, 10 px down.

    uv run --no-project --with pillow --with numpy python tools/gen_pista_pics.py .
"""
import math, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

K = 2                       # supersample
RW, RH = 2048, 682
W, H = RW * K, RH * K
import os
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
SAIRA = os.path.join(ROOT, 'tools/fonts-src/Saira-Italic[wdth,wght].ttf')
RPM = 4000.0


def font(size, wght=700, wdth=100):
    f = ImageFont.truetype(SAIRA, int(size * K))
    try:
        f.set_variation_by_axes([wght, wdth])
    except Exception:
        pass
    return f


def P(pts):
    return [(x * K, y * K) for x, y in pts]


def layer():
    return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def glow(img, lay, r, strength=1.0):
    # premultiplied blur so the glow keeps its colour, alpha scaled by strength
    import numpy as np
    a = np.asarray(lay, dtype=np.float32) / 255.0
    pm = Image.fromarray((np.dstack([a[..., :3] * a[..., 3:4], a[..., 3:4]]) * 255).astype('uint8'), 'RGBA')
    b = np.asarray(pm.filter(ImageFilter.GaussianBlur(r * K)), dtype=np.float32) / 255.0
    al = np.clip(b[..., 3:4], 1e-4, 1)
    rgb = np.clip(b[..., :3] / al, 0, 1)
    al2 = np.clip(b[..., 3:4] * strength, 0, 1)
    img.alpha_composite(Image.fromarray((np.dstack([rgb, al2]) * 255).astype('uint8'), 'RGBA'))


def wide_text(img, xy, txt, fnt, fill, sx=1.3, shear=0.12):
    """txt centred on xy (ref coords), stretched sx across and sheared further right for a stronger slant"""
    tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
    td.text((W // 2, H // 2), txt, font=fnt, fill=fill, anchor='mm')
    bb = tmp.getbbox(); t = tmp.crop(bb)
    t = t.resize((int(t.width * sx), t.height), Image.LANCZOS)
    pad = int(t.height * shear)
    t2 = t.transform((t.width + pad, t.height), Image.AFFINE, (1, shear, -pad, 0, 1, 0), Image.BICUBIC)
    cx, cy = xy[0] * K, xy[1] * K
    img.alpha_composite(t2, (int(cx - t2.width / 2), int(cy - t2.height / 2)))


def spline(pts, x):
    # monotone in x, piecewise cubic (Catmull-Rom) through pts
    for i in range(len(pts) - 1):
        if pts[i][0] <= x <= pts[i + 1][0]:
            p0 = pts[max(i - 1, 0)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(i + 2, len(pts) - 1)]
            t = (x - p1[0]) / (p2[0] - p1[0])
            t2, t3 = t * t, t * t * t
            return 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                          + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    return pts[0][1] if x < pts[0][0] else pts[-1][1]


img = Image.new('RGBA', (W, H), (2, 2, 3, 255))
d = ImageDraw.Draw(img)

# --- the rev band: top edge through measured points; 26 px deep
DEPTH = 38
# rpm -> x along the band (the reference's thousands), straight between them; the band's top edge a polynomial
RX = [(0, 408), (1000, 548), (2000, 705), (3000, 866), (4000, 1025), (5000, 1187), (6000, 1342), (7000, 1497),
      (8000, 1648)]


def rx(r):
    if r <= 0: return RX[0][1] + (RX[1][1] - RX[0][1]) * r / 1000.0
    if r >= 8000: return RX[-1][1] + (RX[-1][1] - RX[-2][1]) * (r - 8000) / 1000.0
    i = int(r // 1000)
    return RX[i][1] + (RX[i + 1][1] - RX[i][1]) * (r - RX[i][0]) / 1000.0


def top(x):
    u = (x - 1024.0) / 629.0
    return 81.0 + 26.6 * u * u + 52.4 * u ** 4


def band_quad(r0, r1, inset=0.0):
    x0, x1 = rx(r0) + inset, rx(r1) - inset
    xs = [x0 + (x1 - x0) * i / 6.0 for i in range(7)]
    up = [(x, top(x)) for x in xs]
    # the lower edge sits on the band's normal
    dn = []
    for x in reversed(xs):
        dx = 2.0
        sl = (top(x + dx) - top(x - dx)) / (2 * dx)
        n = (-sl, 1.0); L = math.hypot(*n); n = (n[0] / L, n[1] / L)
        dn.append((x + n[0] * DEPTH, top(x) + n[1] * DEPTH))
    return up + dn


def seg_color(r, lit):
    # (top, bottom) of each block: cool blue-grey silver, solid yellow 5..6, solid red 6..8.
    # Ahead of the revs: silver goes dark grey, yellow and red stay showing, dimmer.
    if r >= 6000:
        return ((255, 30, 34), (190, 4, 12)) if lit else ((150, 20, 24), (90, 4, 8))
    if r >= 5000:
        return ((255, 236, 40), (226, 168, 0)) if lit else ((150, 132, 20), (110, 80, 0))
    return ((200, 222, 238), (96, 120, 140)) if lit else ((46, 52, 60), (20, 23, 28))


# the band's chrome rim and the legs down to the ends
rim = layer(); rd = ImageDraw.Draw(rim)
xs = [rx(-60) + (rx(8080) - rx(-60)) * i / 200.0 for i in range(201)]
rd.line(P([(x, top(x) - 2) for x in xs]), fill=(205, 212, 225, 255), width=2 * K)
rd.line(P([(392, 163), (372, 176), (330, 236)]), fill=(200, 205, 215, 255), width=3 * K)
rd.line(P([(412, 186), (360, 214), (346, 236)]), fill=(120, 124, 132, 255), width=2 * K)
img.alpha_composite(rim)
# blue light over the band's left start, red/orange down the right leg
bl = layer(); bld = ImageDraw.Draw(bl)
bld.line(P([(x, top(x) - 4) for x in xs if 380 < x < 620]), fill=(40, 120, 255, 255), width=3 * K)
bl2 = layer(); b2 = ImageDraw.Draw(bl2)
b2.line(P([(x, top(x) - 3) for x in xs if 390 < x < 590]), fill=(170, 215, 255, 255), width=2 * K)
yl = layer(); yld = ImageDraw.Draw(yl)
yld.line(P([(x, top(x) - 3) for x in xs if rx(5000) <= x <= rx(6000)]), fill=(255, 210, 20, 255), width=5 * K)
glow(img, yl, 9, 1.6)
rl = layer(); rld = ImageDraw.Draw(rl)
rld.line(P([(x, top(x) - 3) for x in xs if x > rx(6000)] + [(1680, 180), (1722, 236)]), fill=(255, 40, 30, 255), width=5 * K)
rl2 = layer(); r2 = ImageDraw.Draw(rl2)
r2.line(P([(x, top(x) - 2) for x in xs if x > 1350] + [(1680, 180), (1722, 236)]), fill=(255, 120, 90, 255), width=2 * K)
r2.line(P([(1660, 192), (1700, 236)]), fill=(255, 150, 40, 255), width=2 * K)
# --- the housing's outer edge, a line just above the band: blue and glowing on the left, red on the right
def edge_line(pts, col, core, fade_from, fade_to):
    """pts along the line; alpha 1 up to index fade_from, falling to 0 at fade_to"""
    gl = layer(); gd = ImageDraw.Draw(gl)
    cl = layer(); cd2 = ImageDraw.Draw(cl)
    n = len(pts)
    for j in range(n - 1):
        t = 1.0 if j <= fade_from else max(0.0, 1.0 - (j - fade_from) / float(max(1, fade_to - fade_from)))
        if t <= 0: continue
        gd.line(P([pts[j], pts[j + 1]]), fill=col + (int(255 * t),), width=7 * K)
        cd2.line(P([pts[j], pts[j + 1]]), fill=core + (int(255 * t),), width=2 * K)
    glow(img, gl, 16, 2.6)
    glow(img, gl, 6, 1.8)
    img.alpha_composite(cl)

OFF = 12
lx = [x for x in [370 + i * 4 for i in range(120)]]
left = [(318, 236), (338, 208), (356, 184), (370, 170), (380, 163)] + [(x, top(x) - OFF + 2) for x in lx if x >= 392]
edge_line(left, (30, 110, 255), (190, 225, 255), 40, len(left) - 1)
rxs = [1720 - i * 4 for i in range(110)]
right = [(1726, 236), (1706, 208), (1688, 186), (1672, 172), (1660, 166)] + [(x, top(x) - OFF + 2) for x in rxs if x <= 1652]
edge_line(right, (255, 30, 24), (255, 150, 130), 34, len(right) - 1)
# an orange spark where the right line turns down the leg
sp = layer(); spd = ImageDraw.Draw(sp)
spd.line(P([(1680, 182), (1726, 236)]), fill=(255, 150, 30, 255), width=3 * K)
glow(img, sp, 5, 1.6); img.alpha_composite(sp)

d = ImageDraw.Draw(img)

# --- drive mode, top left: two red slashes and the mode
for i in range(2):
    x0 = 160 + i * 30          # clear of the hood's top-left corner (shared/visible.js HOOD)
    d.polygon(P([(x0 + 18, 107), (x0 + 36, 107), (x0 + 18, 143), (x0, 143)]), fill=(228, 28, 32, 255))

# --- the side panels
LP = [(112, 256), (640, 260), (790, 548), (720, 585), (110, 585), (96, 576), (22, 352), (24, 340), (96, 262)]
RP = [(1405, 258), (1906, 256), (1922, 262), (2026, 352), (2024, 364), (1932, 576), (1918, 585), (1335, 585), (1255, 548)]
for poly, edge in ((LP, 'l'), (RP, 'r')):
    pn = layer(); pnd = ImageDraw.Draw(pn)
    pnd.polygon(P(poly), fill=(5, 5, 6, 255))
    img.alpha_composite(pn)
    # a soft lighter wash toward the top
    ws = layer(); wsd = ImageDraw.Draw(ws)
    wsd.polygon(P(poly), fill=(26, 26, 30, 60))
    m = Image.new('L', (W, H), 0); mdd = ImageDraw.Draw(m)
    for yy in range(258 * K, 585 * K):
        mdd.line([(0, yy), (W, yy)], fill=int(255 * max(0, 1 - (yy / K - 258) / 260.0)))
    ws.putalpha(ImageChops.multiply(ws.getchannel('A'), m))
    img.alpha_composite(ws)
    # outline: thin grey all round
    ol = layer(); old = ImageDraw.Draw(ol)
    old.line(P(poly + [poly[0]]), fill=(70, 72, 80, 255), width=2 * K)
    img.alpha_composite(ol)
    # red glow round the outer side
    rg = layer(); rgd = ImageDraw.Draw(rg)
    outer = [poly[-1], poly[0]] if False else None
    if edge == 'l':
        seg_pts = [(150, 256), (112, 256), (96, 262), (24, 340), (22, 352), (60, 466), (96, 576)]
    else:
        seg_pts = [(1870, 256), (1906, 256), (1922, 262), (2026, 352), (2024, 364), (1980, 470), (1932, 576)]
    n = len(seg_pts)
    for j in range(n - 1):
        f = 1.0 if j < n - 3 else (0.55 if j == n - 3 else 0.2)
        rgd.line(P([seg_pts[j], seg_pts[j + 1]]), fill=(255, 30, 30, int(255 * f)), width=3 * K)
    glow(img, rg, 10, 2.2)
    rg2 = layer(); r2d = ImageDraw.Draw(rg2)
    for j in range(n - 1):
        f = 1.0 if j < n - 3 else (0.5 if j == n - 3 else 0.15)
        r2d.line(P([seg_pts[j], seg_pts[j + 1]]), fill=(255, 90, 80, int(255 * f)), width=2 * K)
    img.alpha_composite(rg2)
# chrome lower lip of each panel
cl = layer(); cld = ImageDraw.Draw(cl)
cld.line(P([(102, 585), (680, 585), (705, 578)]), fill=(200, 204, 212, 255), width=2 * K)
cld.line(P([(1345, 578), (1370, 585), (1922, 585)]), fill=(200, 204, 212, 255), width=2 * K)
img.alpha_composite(cl)
d = ImageDraw.Draw(img)

# --- left panel: the dividers between the three readings
for ly in (294, 395):
    d.line(P([(100, ly + 68), (635, ly + 68)]), fill=(40, 42, 48, 255), width=2 * K)

# --- the gear box: a trapezoid with red-lit edges, its foot running out under both panels
GB = [(905, 446), (1135, 446), (1185, 552), (1240, 556), (800, 556), (855, 552)]
gb = layer(); gbd = ImageDraw.Draw(gb)
gbd.polygon(P([(905, 446), (1135, 446), (1185, 554), (855, 554)]), fill=(8, 8, 10, 255))
img.alpha_composite(gb)
gl = layer(); gld = ImageDraw.Draw(gl)
gld.line(P([(700, 556), (855, 554), (905, 446), (1135, 446), (1185, 554), (1340, 556)]), fill=(255, 32, 30, 255), width=3 * K)
glow(img, gl, 9, 2.4)
gl2 = layer(); g2d = ImageDraw.Draw(gl2)
g2d.line(P([(700, 556), (855, 554), (905, 446), (1135, 446), (1185, 554), (1340, 556)]), fill=(255, 110, 100, 255), width=2 * K)
img.alpha_composite(gl2)
d = ImageDraw.Draw(img)
d = ImageDraw.Draw(img)
# the slanted lines from the panels' inner corners to the gear box
d.line(P([(640, 262), (800, 552)]), fill=(70, 72, 80, 255), width=2 * K)
d.line(P([(1405, 258), (1250, 552)]), fill=(70, 72, 80, 255), width=2 * K)

# --- the bottom tab with the drive mode
tb = layer(); tbd = ImageDraw.Draw(tb)
tbd.polygon(P([(842, 590), (1205, 590), (1262, 662), (785, 662)]), fill=(12, 12, 14, 255))
img.alpha_composite(tb)
tl = layer(); tld = ImageDraw.Draw(tl)
tld.line(P([(620, 662), (785, 662), (842, 590), (1205, 590), (1262, 662), (1420, 662)]), fill=(255, 32, 30, 255), width=3 * K)
glow(img, tl, 8, 2.0)
tl2 = layer(); t2d = ImageDraw.Draw(tl2)
t2d.line(P([(842, 590), (1205, 590)]), fill=(200, 204, 212, 255), width=2 * K)
t2d.line(P([(700, 662), (785, 662), (842, 590)]), fill=(255, 100, 90, 255), width=2 * K)
t2d.line(P([(1205, 590), (1262, 662), (1350, 662)]), fill=(255, 100, 90, 255), width=2 * K)
img.alpha_composite(tl2)
d = ImageDraw.Draw(img)
import json, base64, zlib
out = img.resize((RW, RH), Image.LANCZOS)
pic = Image.new('RGBA', (1920, 660), (2, 2, 3, 255))
pic.paste(out.resize((1920, int(round(RH * 1920.0 / RW))), Image.LANCZOS), (0, 10))
# the right panel's inside see-through (Waze's map, or the black fill under it), 3 px inside its outline
S = 1920.0 / RW
RPI = [(1408, 262), (1903, 260), (1918, 266), (2020, 354), (2018, 364), (1928, 572), (1916, 580), (1338, 580), (1262, 546)]
m = Image.new('L', pic.size, 255)
ImageDraw.Draw(m).polygon([(x * S, 10 + y * S) for x, y in RPI], fill=0)
pic.putalpha(ImageChops.multiply(pic.getchannel('A'), m))
pic.save('/tmp/pista_bg.png')
# four pieces, only where there is something (the cluster's pixel memory is 16 MiB for every app together, each image
# counted twice): the top (the band's lines and the drive mode's slashes), the left panel, the right panel's frame, the foot
# (the gear's box and the tab). Their places are in tools/gen_pista.py (PIECES)
for name, box in (('pista_top', (96, 60, 1640, 240)), ('pista_left', (10, 234, 766, 572)), ('pista_right', (1160, 234, 1910, 572)),
                  ('pista_foot', (566, 398, 1350, 648))):
    part = pic.crop(box)
    dst = os.path.join(ROOT, 'apps/cluster_themes/hud/pics/' + name + '.json')
    json.dump({'w': part.width, 'h': part.height, 'z': base64.b64encode(zlib.compress(part.tobytes(), 9)).decode()}, open(dst, 'w'),
              separators=(',', ':'))
    print('wrote ' + dst)
