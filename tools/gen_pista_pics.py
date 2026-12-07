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


img = Image.new('RGBA', (W, H), (0, 0, 0, 0))   # drawn on clear, made opaque black when the pieces are cut (below)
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
CY = 586                    # the one chrome line along the foot (the panels' bottoms, the gear box's foot)
LP = [(112, 256), (640, 260), (756, CY), (110, CY), (96, 577), (22, 352), (24, 340), (96, 262)]
RP = [(1408, 258), (1906, 256), (1922, 262), (2026, 352), (2024, 364), (1932, 577), (1918, CY), (1292, CY)]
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
d = ImageDraw.Draw(img)

# --- left panel: the dividers between the three readings
for ly in (294, 395):
    d.line(P([(100, ly + 68), (635, ly + 68)]), fill=(40, 42, 48, 255), width=2 * K)

# --- the gear box: drawn on its own layer and laid on after the right panel's see-through cut (which took the right
# half of its foot line before, 0.36.3), centred on the screen, the same on both sides: rounded top corners, red-lit
# sides and top, its foot running out level both ways and fading, a silver line along its bottom
GX, GT, GB_, GTW, GBW = 1024, 446, CY, 116, 180      # centre, top, bottom, half widths at the top and the bottom


def rounded(pts, r, n=8):
    """A polyline with its inside corners rounded off by r (quadratic curves)."""
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        (x0, y0), (x1, y1), (x2, y2) = pts[i - 1], pts[i], pts[i + 1]
        l0, l2 = math.hypot(x1 - x0, y1 - y0), math.hypot(x2 - x1, y2 - y1)
        rr = min(r, l0 / 2, l2 / 2)
        a = (x1 - (x1 - x0) * rr / l0, y1 - (y1 - y0) * rr / l0)
        c = (x1 + (x2 - x1) * rr / l2, y1 + (y2 - y1) * rr / l2)
        for k in range(n + 1):
            t = k / float(n)
            out.append(((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * x1 + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * y1 + t * t * c[1]))
    out.append(pts[-1])
    return out


gear = layer()
gbox = rounded([(GX - GBW, GB_), (GX - GTW, GT), (GX + GTW, GT), (GX + GBW, GB_)], 14)
gf = layer(); gfd = ImageDraw.Draw(gf)
gfd.polygon(P(gbox), fill=(10, 10, 12, 255))
# a little lighter toward the top
gw = layer(); gwd = ImageDraw.Draw(gw)
gwd.polygon(P(gbox), fill=(34, 34, 40, 255))
gm = Image.new('L', (W, H), 0); gmd = ImageDraw.Draw(gm)
for yy in range(GT * K, GB_ * K):
    gmd.line([(0, yy), (W, yy)], fill=int(150 * max(0.0, 1 - (yy / K - GT) / float(GB_ - GT)) ** 1.6))
gw.putalpha(ImageChops.multiply(gw.getchannel('A'), gm))
gf.alpha_composite(gw)
gear.alpha_composite(gf)
# one red line: down the left panel's inner edge (fading in from grey), rounding into a line just above the chrome,
# up and over the gear box, and back out and up the right panel's inner edge
RY = CY - 5
lx = lambda y: 640 + (756 - 640) * (y - 260) / float(CY - 260)
rx = lambda y: 1408 - (1408 - 1292) * (y - 258) / float(CY - 258)
edge = rounded([(lx(380), 380), (lx(RY), RY), (GX - GBW - 3, RY), (GX - GTW, GT), (GX + GTW, GT), (GX + GBW + 3, RY), (rx(RY), RY), (rx(380), 380)], 16)


def fade(pt):
    # the panels' edges: red only for the last bit before the corner, fading in quickly; the gear box and the flats at full
    return 1.0 if abs(pt[0] - GX) < GBW + 30 or pt[1] > RY - 20 else max(0.0, min(1.0, (pt[1] - 548) / 14.0))


def boxed(pt):
    return abs(pt[0] - GX) < GBW + 6      # the gear box's own outline, which keeps its glow


def fine(pts, step=3.0):
    out = [pts[0]]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        out += [(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n) for k in range(1, n + 1)]
    return out


edge = fine(edge)


# glow only round the gear box; the flats and the panels' corners are a plain line. The gear box's outline has the
# chrome line's finish in red: a deep red edge under a bright core that shines near white at its four bends
CORNERS = [(GX - GBW, RY), (GX - GTW, GT), (GX + GTW, GT), (GX + GBW, RY)]


def shine(pt):
    return max(math.exp(-((pt[0] - cx) ** 2 + (pt[1] - cy) ** 2) / 900.0) for cx, cy in CORNERS) if boxed(pt) else 0.0


gw_ = layer(); gwd_ = ImageDraw.Draw(gw_)
for j in range(len(edge) - 1):
    if boxed(edge[j]) and boxed(edge[j + 1]):
        gwd_.line(P([edge[j], edge[j + 1]]), fill=(255, 30, 26, 255), width=4 * K)
glow(gear, gw_, 7, 1.6)
base = layer(); bd_ = ImageDraw.Draw(base)
core = layer(); cd_ = ImageDraw.Draw(core)
for j in range(len(edge) - 1):
    f = min(fade(edge[j]), fade(edge[j + 1]))
    if f <= 0: continue
    if boxed(edge[j]) and boxed(edge[j + 1]):
        bd_.line(P([edge[j], edge[j + 1]]), fill=(190, 16, 16, 255), width=4 * K)
        sh = shine(edge[j])
        col = tuple(int(a + (b - a) * sh) for a, b in zip((255, 72, 62), (255, 228, 220)))
        cd_.line(P([edge[j], edge[j + 1]]), fill=col + (255,), width=int(1.6 * K))
    else:
        bd_.line(P([edge[j], edge[j + 1]]), fill=(230, 40, 36, int(255 * f)), width=2 * K)
gear.alpha_composite(base)
# the shine at the bends spills a little light
sp_ = layer(); spd_ = ImageDraw.Draw(sp_)
for j in range(len(edge) - 1):
    sh = shine(edge[j])
    if sh > 0.05: spd_.line(P([edge[j], edge[j + 1]]), fill=(255, 200, 190, int(255 * sh)), width=3 * K)
glow(gear, sp_, 6, 1.2)
gear.alpha_composite(core)
# the bottom tab hangs from the same line: red sides slanting out and down, then running out level
TT, TBH, TTH = 662, 239, 181
tb = layer(); tbd = ImageDraw.Draw(tb)
tbd.polygon(P([(GX - TTH, GB_), (GX + TTH, GB_), (GX + TBH, TT), (GX - TBH, TT)]), fill=(12, 12, 14, 255))
gear.alpha_composite(tb)
for col, wd, blur in (((255, 32, 30), 3, (8, 2.0)), ((255, 100, 90), 2, None)):
    for sgn in (-1, 1):
        tl = layer(); tld = ImageDraw.Draw(tl)
        tld.line(P(rounded([(GX + sgn * (TTH - 2), GB_ + 1), (GX + sgn * TBH, TT), (GX + sgn * 400, TT)], 10)), fill=col + (255,), width=wd * K)
        if blur: glow(gear, tl, *blur)
        gear.alpha_composite(tl)
# the one chrome line: from the left panel's bottom to the right one's. Chrome: a bright upper edge over a darker
# lower one, steel grey at the ends brightening to white in the middle, with a soft shine there
CL0, CL1 = 104, 1920
sv = layer(); svd = ImageDraw.Draw(sv)
for x in range(CL0, CL1, 2):
    m = max(0.0, 1 - abs(x - GX) / 520.0) ** 1.6          # 1 in the middle, 0 from 520 out
    end = min(1.0, (x - CL0) / 60.0, (CL1 - x) / 60.0)     # fading in at the very ends
    top = tuple(int(150 + (255 - 150) * m) for _ in range(3))
    low = tuple(int(60 + (150 - 60) * m) for _ in range(3))
    svd.line(P([(x, GB_ - 1), (x + 2, GB_ - 1)]), fill=top + (int(255 * end),), width=2 * K)
    svd.line(P([(x, GB_ + 0.5), (x + 2, GB_ + 0.5)]), fill=low + (int(255 * end),), width=K)
gear.alpha_composite(sv)
# the shine: a soft white streak along the middle of the line
sh = layer(); shd = ImageDraw.Draw(sh)
for x in range(GX - 300, GX + 300, 2):
    f = max(0.0, 1 - abs(x - GX) / 300.0) ** 2
    shd.line(P([(x, GB_ - 0.5), (x + 2, GB_ - 0.5)]), fill=(255, 255, 255, int(255 * f)), width=3 * K)
glow(gear, sh, 10, 2.6)
glow(gear, sh, 4, 2.0)
gear.alpha_composite(sh)
d = ImageDraw.Draw(img)

import json, base64, zlib
out = img.resize((RW, RH), Image.LANCZOS)
pic = Image.new('RGBA', (1920, 660), (0, 0, 0, 0))
pic.paste(out.resize((1920, int(round(RH * 1920.0 / RW))), Image.LANCZOS), (0, 10))
# opaque black wherever nothing is drawn, so the Waze map (under the backdrop, in the fill's window) shows only
# through the right panel's cut below, in its shape (0.36.9: see-through for the carbon, the map spilled past the panel)
_bg = Image.new('RGBA', pic.size, (2, 2, 3, 255)); _bg.alpha_composite(pic); pic = _bg
# the right panel's inside see-through (Waze's map, or the black fill under it), 3 px inside its outline
S = 1920.0 / RW
RPI = [(1410, 262), (1903, 260), (1918, 266), (2020, 354), (2018, 364), (1928, 573), (1916, 582), (1298, 582)]
m = Image.new('L', pic.size, 255)
ImageDraw.Draw(m).polygon([(x * S, 10 + y * S) for x, y in RPI], fill=0)
pic.putalpha(ImageChops.multiply(pic.getchannel('A'), m))
gpic = Image.new('RGBA', (1920, 660), (0, 0, 0, 0))
gpic.paste(gear.resize((RW, RH), Image.LANCZOS).resize((1920, int(round(RH * 1920.0 / RW))), Image.LANCZOS), (0, 10))
pic.alpha_composite(gpic)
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
