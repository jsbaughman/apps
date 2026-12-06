#!/usr/bin/env python3
"""gen_pista.py - writes apps/cluster_themes/hud/layouts/pista.json

The Pista theme (Dec 6 2026): a race-car style rev band arched across the top (blue-grey silver blocks, yellow from 5000,
red from 6000 to 8000, lit to the revs under a white mark), nine shift lights over it (three green from 3500 rpm, three
yellow from 5000, three red on to the shift point, then all flashing red), the scale's numbers under it and RPM x1000.
The speed big in the middle with mph, the gear in a red-lit box under it, the outside temperature in the tab at the foot.
Left panel: oil, coolant and boost, each a slanted bar filled to the reading (red past its warning level; boost's peak
marked). Right panel: the car from above, its tyres coloured by pressure, the four pressures; or Waze's map with
"Show Waze map inside the theme" on. The drive mode at the top left, the range at the top right.

Layers: a black fill (with the map window cut through it while the map shows), the backdrop picture over it
(hud/pics/pista_bg.json, tools/gen_pista_pics.py: panels, glowing lines, the gear's box, the tab), the rev band and shift
lights (shaders.js pitach), the left bars (pibars), the tyres (pityre), the car (an icon) and every word and number.

The design was drawn at 2048 x 682 (the approved mockup); here it is scaled by S = 0.9375 and moved 10 px down.

    python3 tools/gen_pista.py .
"""
import json
import sys

W, H = 1920, 660
S = 0.9375
FAST = 45


def X(x):
    return x * S


def Y(y):
    return 10 + y * S


def build(fonts):
    cell = lambda f: fonts[f]['cellHeight']
    widgets = []

    def text(id_, x, ymid, w, t, font, color='fg', align='center', **kw):
        x0 = x if align == 'left' else x - w if align == 'right' else x - w / 2.0
        d = {'id': id_, 'type': 'text', 'z': 5, 'x': int(round(x0)), 'y': int(round(ymid - cell(font) / 2.0)), 'w': int(w),
             'h': cell(font), 'text': t, 'font': font, 'color': color, 'align': align}
        d.update({k: v for k, v in kw.items() if v is not None})
        widgets.append(d)

    def icon(id_, name, cx, cy, sz, color='icon', **kw):
        d = {'id': id_, 'type': 'icon', 'icon': name, 'z': 5, 'x': int(round(cx - sz / 2.0)), 'y': int(round(cy - sz / 2.0)),
             'w': sz, 'h': sz, 'color': color}
        d.update({k: v for k, v in kw.items() if v is not None})
        widgets.append(d)

    # the carbon twill along the foot, under the panels' chrome lips (shaders.js FILL u_weave)
    WEAVE = [int(Y(585)) + 1, H, 1.25]
    # --- the base: black, the map window cut through it while Waze's map shows (the right panel's inside)
    HOLE = [int(X(1262)), int(Y(260)), int(X(2020) - X(1262)), int(Y(580) - Y(260))]
    widgets.append({'id': 'base', 'type': 'fill', 'class': 'content', 'z': 0, 'x': 0, 'y': 0, 'w': W, 'h': H, 'color': 'bg',
                    'conn': 0, 'hole': HOLE, 'holeWhen': 'mapUp', 'holeInset': 0, 'holeRadius': 0, 'holeAim': [0.5, 0.55],
                    'weave': WEAVE})
    # the backdrop: four pictures (tools/gen_pista_pics.py; the right panel's inside see-through)
    PIECES = (('pista_top', (96, 60, 1640, 240), 0), ('pista_left', (10, 234, 766, 572), 2), ('pista_right', (1160, 234, 1910, 572), 1),
              ('pista_foot', (566, 398, 1350, 648), 1))
    for name, (x0, y0, x1, y1), ci in PIECES:
        widgets.append({'id': name, 'type': 'icon', 'icon': 'picture', 'pic': name, 'class': 'content', 'z': 1, 'x': x0, 'y': y0,
                        'w': x1 - x0, 'h': y1 - y0, 'own': True, 'conn': ci})
    # the rev band and the shift lights
    widgets.append({'id': 'tach', 'type': 'pitach', 'class': 'content', 'z': 2, 'x': 290, 'y': 0, 'w': 1380, 'h': 245, 'conn': 0})
    # the left bars: oil, coolant (C), boost (bar)
    bars = [
        {'x0': round(X(235), 1), 'x1': round(X(615), 1), 'y': round(Y(334), 1), 'signal': 'oil', 'min': 50, 'max': 150, 'warn': 'warnOil'},
        {'x0': round(X(235), 1), 'x1': round(X(615), 1), 'y': round(Y(435), 1), 'signal': 'coolant', 'min': 50, 'max': 130,
         'warn': 'warnCoolant'},
        {'x0': round(X(235), 1), 'x1': round(X(615), 1), 'y': round(Y(540), 1), 'signal': 'boost', 'min': 0, 'max': 2.0, 'warn': 'warnBoost'},
    ]
    widgets.append({'id': 'bars', 'type': 'pibars', 'class': 'content', 'z': 2, 'x': 200, 'y': 296, 'w': 400, 'h': 240, 'conn': 2,
                    'bars': bars})
    # the tyres and the car (not while the map has the panel)
    CCX = round(X(1657), 1)
    widgets.append({'id': 'tyres', 'type': 'pityre', 'class': 'content', 'z': 2, 'x': 1440, 'y': 300, 'w': 230, 'h': 240, 'conn': 1,
                    'car': [CCX, round(Y(358), 1), round(Y(512), 1)], 'toggle': '!mapUp'})
    widgets.append({'id': 'car', 'type': 'icon', 'icon': 'carTop', 'z': 4, 'x': int(round(X(1593))), 'y': int(round(Y(298))),
                    'w': 120, 'h': 232, 'conn': 1, 'toggle': '!mapUp'})

    # --- the scale's numbers under the band, RPM x1000
    NUMS = [(437, 216), (565, 183), (710, 158), (862, 151), (1020, 151), (1182, 153), (1330, 163), (1475, 183), (1605, 221)]
    for k, (x, y) in enumerate(NUMS):
        text('n%d' % k, X(x), Y(y), 60, str(k), 'pi_num', rate=60000)
    text('rpm_u', X(1024), Y(212), 160, 'RPM x1000', 'pi_rpm', rate=60000)
    # --- the speed, its unit, the gear in its box
    text('speed', X(1015), Y(336), 380, '{{speed}}', 'pi_spd', rate=FAST, own=True)
    text('speed_u', X(1232), Y(384), 80, '{{u:speedLc}}', 'pi_mph', 'fg', 'left')
    text('gear', X(1019), Y(514), 140, '{{gearnum}}', 'pi_gear', rate=FAST)
    # --- top left: the drive mode (beside the backdrop's red slashes); top right: the range
    text('mode', 228, Y(125), 260, '{{mode}}', 'pi_mode', 'fg', 'left')     # clear of the hood (shared/visible.js)
    icon('fuel_h', 'fuel', 1612, 120, 30)
    text('range', 1711, 120, 90, '{{range}}', 'pi_big', 'fg', 'right')
    text('range_u', 1717, 122, 40, '{{u:distLc}}', 'pi_small', 'fg', 'left')
    # --- the left panel: oil, coolant, boost (the number flashes red over its warning level: hud.js)
    for key, ly, lab, val, unit, ic in (('oil', 294, 'Oil Temp', '{{oil}}', '{{u:temp}}', 'oilcan'),
                                        ('coolant', 395, 'Coolant Temp', '{{coolant}}', '{{u:temp}}', 'coolant'),
                                        ('boost', 500, 'Boost', '{{boost}}', '{{u:boostLc}}', 'turbo')):
        icon('i_' + key, ic, X(168), Y(ly + 22), 52)
        text('l_' + key, X(240), Y(ly), 260, lab, 'pi_lab', 'fg', 'left', rate=60000)
        text('v_' + key, X(577), Y(ly), 140, val, 'pi_val', 'fg', 'right', rate=FAST if key == 'boost' else None)
        text('u_' + key, X(583), Y(ly + 2), 60, unit, 'pi_unit', 'fg', 'left')
    # --- the right panel: the four pressures
    # level with their wheels; the right pair as far from the car as the left: the car centred between them (car photos Dec 6 2026)
    for k, x, y in (('FL', 1507, 358), ('FR', 1816, 358), ('RL', 1507, 512), ('RR', 1816, 512)):
        text('tp_' + k, X(x), Y(y), 110, '{{tyreP:%s}}' % k, 'pi_val', 'fg', 'right', toggle='!mapUp')
        text('tu_' + k, X(x + 8), Y(y + 3), 50, '{{u:pressure}}', 'pi_unit', 'fg', 'left', toggle='!mapUp')
    # --- the tab at the foot: the outside temperature
    text('out_v', X(1030), Y(624), 80, '{{ambientN}}', 'pi_big', 'fg', 'right')
    text('out_u', X(1034), Y(626), 40, '{{u:temp}}', 'pi_small', 'fg', 'left')

    # --- the strip: covered, nothing in it; BMW's gear and programme block left clear
    widgets += [
        {'id': 'strip_cover_l', 'type': 'fill', 'class': 'content', 'z': 0, 'x': 0, 'y': 660, 'w': 1214, 'h': 60,
         'color': 'bg', 'stripRow': 'l', 'weave': WEAVE},
        {'id': 'strip_cover_r', 'type': 'fill', 'class': 'content', 'z': 0, 'x': 1525, 'y': 660, 'w': 395, 'h': 60,
         'color': 'bg', 'stripRow': 'r', 'weave': WEAVE},
    ]
    # connections: the backdrop, the band and the middle on 0; the right side on 1; the left side on 2
    for w in widgets:
        if 'conn' in w or w['id'].startswith('strip'):
            continue
        if w['x'] >= 1215:
            w['conn'] = 1
        elif w['x'] + w['w'] <= 705:
            w['conn'] = 2
    for w in widgets:
        if w['type'] == 'text' and 'rate' not in w and not w.get('own'):
            toks = [t.split('}}')[0] for t in w['text'].split('{{')[1:]]
            if any(t in ('oil', 'coolant', 'mode', 'range', 'ambientN') or t.startswith('tyreP') for t in toks):
                continue
            w['rate'] = 2000 if all(t.startswith('u:') for t in toks) else 1000
    return {
        'schemaVersion': 2,
        'name': 'Pista',
        'theme': 'pista',
        '_about': 'A race-car rev band with shift lights over the speed and the gear, oil, coolant and boost bars on the left, '
                  'the tyres (or Waze\'s map) on the right; generated by tools/gen_pista.py (edit that and regenerate): the '
                  'backdrop is a picture (tools/gen_pista_pics.py), pitach draws the band and the shift lights, pibars the '
                  'left bars, pityre the tyres. Nothing in the strip.',
        'widgets': widgets,
    }


if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else '.'
    fdir = root + '/apps/cluster_themes/hud/fonts/'
    names = ('pi_num', 'pi_spd', 'pi_gear', 'pi_mph', 'pi_rpm', 'pi_mode', 'pi_lab', 'pi_val', 'pi_unit', 'pi_small', 'pi_big')
    fonts = {}
    for f in names:
        j = json.load(open(fdir + f + '.json'))
        fonts[f] = {'cellHeight': j['cellHeight'], 'glyphs': j['glyphs']}
    path = root + '/apps/cluster_themes/hud/layouts/pista.json'
    with open(path, 'w') as f:
        json.dump(build(fonts), f, indent=2)
    print('wrote ' + path)
