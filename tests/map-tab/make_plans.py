"""Invented floor plans for t95.js: a school with three floors, two staircases and a lift, drawn like plans are drawn.
plans.pdf      three pages, 1:200, walls filled, with frame, title, measurement lines, doors, windows, furniture and room names
plans colours.pdf  the same floors with a colour for each layer. It says 1:200 but is 1:100
plans one.png  the three floors on one picture, 40 dots per metre, without any scale on it
plans.dxf      the ground floor with walls as two lines, in layers
truth2.json.txt what is really there, in metres, y up
Usage: make_plans.py folder      Needs Pillow, reportlab and ezdxf."""
import json, math, os, sys
import ezdxf
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas as pdf

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
P = lambda n: os.path.join(out, n)
W, H = 60, 30                     # an L: the upper right part is missing on the top floor
A, B = .4, .15                    # thickness of outer and inner walls

def floor(n):
    """walls: [x0,y0,x1,y1,t,[(from,to,kind)]] with doors 'd', double doors 'dd' and windows 'w' along them"""
    top = n == 2
    w = 40 if top else W
    win = lambda a, b, step=5: [(x, x + 2, 'w') for x in range(a, b, step)]
    L = [[0, 0, w, 0, A, win(2, w - 3) if n else [(2, 4, 'w'), (7, 9, 'w'), (12, 14, 'w'), (28, 30, 'dd')] + win(37, w - 3)],
         [w, 0, w, H, A, win(3, 11) + win(19, 28)],
         [0, H, w, H, A, win(2, w - 3)],
         [0, 0, 0, H, A, win(3, 11) + ([(14, 15, 'd')] if n == 0 else []) + win(19, 28)],
         [0, 12, w, 12, B, [(x, x + .9, 'd') for x in (6, 17, 29, 34, 45, 56) if x < w - 1 and not 20 <= x <= 28]],
         [0, 17, w, 17, B, [(x, x + .9, 'd') for x in (3, 13, 23, 33, 43, 53) if x < w - 1]]]
    for x in (10, 20, 24.5, 32, 42, 52):
        if x < w: L.append([x, 0, x, 12, B, []])
    for x in (8, 18, 28, 38, 48):
        if x < w: L.append([x, 17, x, H, B, [(24, 24.9, 'd')] if x in (18, 38) else []])
    L.append([24.5, 9, 32, 9, B, [(27.8, 28.7, 'd')] if n == 0 else [(29, 29.9, 'd')]])
    if w > 52: L.append([52, 5, 60, 5, B, [(54, 54.9, 'd')]])
    # staircases with two flights between walls at x 20 to 23.5 and 38.6 to 41.8 (open to the corridor), a lift at 24.5
    stairs = [(20.3, 5, 21.9, 8.3, 'h'), (22.4, 5, 24.0, 8.3, 'h')]
    if w > 42: stairs += [(43, 8, 46.3, 9.6, 'v'), (43, 10.1, 46.3, 11.7, 'v')]
    lift = (24.7, 9.4, 26.6, 11.3)
    L += [[26.8, 9, 26.8, 12, B, [(9.8, 10.7, 'd')]]]
    tables = [(x, y, x + 1.4, y + .7) for X in range(0, w - 8, 10) if X + 8 < w for x in (X + 1.5, X + 4) for y in (20, 22.5, 25)]
    tables = [t for t in tables if not any(abs(t[0] - x) < 1.8 or abs(t[2] - x) < 1.8 for x in (8, 18, 28, 38, 48))]
    pillars = [(28, 3), (28, 6)] if n == 0 else []
    gaps = [(20, 24.5)] + ([(42.6, 47)] if w > 47 else [])      # openings to the corridor in front of the stairs
    return dict(w=w, L=L, stairs=stairs, lift=lift, tables=tables, pillars=pillars, gaps=gaps)

F = [floor(n) for n in range(3)]
for f in F:  # the wide openings are cut out of the corridor wall
    f['L'][4][5] = sorted(f['L'][4][5] + [(a, b, 'o') for a, b in f['gaps']])
    f['L'][4][5] = [g for g in f['L'][4][5] if g[2] == 'o' or not any(a - .2 < g[0] < b + .2 for a, b in f['gaps'])]

def rects(f):
    R = []
    for x0, y0, x1, y1, t, cuts in f['L']:
        h, hor = t / 2, y0 == y1
        p, e = (x0, x1) if hor else (y0, y1)
        p -= h
        for a, b, k in sorted(cuts) + [(e + h, 0, '')]:
            if a - p > .01: R.append((p, y0 - h, a, y0 + h) if hor else (x0 - h, p, x0 + h, a))
            p = b
    return R

def thin(f):
    """lines and arcs: ('l',x0,y0,x1,y1) ('a',cx,cy,r,from,to degrees)"""
    T = []
    for x0, y0, x1, y1, t, cuts in f['L']:
        hor = y0 == y1
        q = (lambda u, v: (u, y0 + v)) if hor else (lambda u, v: (x0 + v, u))
        for a, b, k in cuts:
            if k == 'w':
                for o in (-t / 2, 0, t / 2): T.append(('l', *q(a, o), *q(b, o)))
            elif k in 'd':
                r = b - a; T.append(('l', *q(a, 0), *q(a, r))); T.append(('a', *q(a, 0), r, 0, 90))
            elif k == 'dd':
                r = (b - a) / 2; T += [('l', *q(a, 0), *q(a, r)), ('a', *q(a, 0), r, 0, 90), ('l', *q(b, 0), *q(b, r)), ('a', *q(b, 0), r, 90, 180), ('l', *q(a, -t / 2), *q(b, -t / 2))]
    for x0, y0, x1, y1, d in f['stairs']:
        n = 11
        for i in range(n + 1):
            if d == 'h': y = y0 + (y1 - y0) * i / n; T.append(('l', x0, y, x1, y))
            else: x = x0 + (x1 - x0) * i / n; T.append(('l', x, y0, x, y1))
        T += [('l', x0, y0, x0, y1), ('l', x1, y0, x1, y1)] if d == 'h' else [('l', x0, y0, x1, y0), ('l', x0, y1, x1, y1)]
    box = lambda a, b, c, d: [('l', a, b, c, b), ('l', c, b, c, d), ('l', c, d, a, d), ('l', a, d, a, b)]
    a, b, c, d = f['lift']; T += box(a, b, c, d) + [('l', a, b, c, d), ('l', a, d, c, b)]
    for t in f['tables']: T += box(*t)
    w = f['w']; T += [('l', 0, -2, w, -2), ('l', -2, 0, -2, H)]                     # measurement lines
    for x in range(0, w + 1, 10): T += [('l', x, -.4, x, -2.4)]
    for y in range(0, H + 1, 10): T += [('l', -.4, y, -2.4, y)]
    return T

NAME = ['Stueplan', '1. sal', '2. sal']
rooms = lambda f: [(x, 2, f'Lokale {i + 1}') for i, x in enumerate((3, 12, 34, 46)) if x < f['w'] - 6] + [(12, 14.2, 'Gang')]

# PDF 1:200, A3 landscape
mm = 72 / 25.4
c = pdf.Canvas(P('plans.pdf'), pagesize=(420 * mm, 297 * mm)); k = 5 * mm
q = lambda x, y: (50 * mm + x * k, 80 * mm + y * k)
for n, f in enumerate(F):
    c.setLineWidth(.7 * mm); c.rect(10 * mm, 10 * mm, 400 * mm, 277 * mm); c.rect(290 * mm, 10 * mm, 120 * mm, 40 * mm)
    for x0, y0, x1, y1 in rects(f): c.rect(*q(x0, y0), (x1 - x0) * k, (y1 - y0) * k, fill=1, stroke=0)
    for x, y in f['pillars']: c.circle(*q(x, y), .2 * k, fill=1, stroke=0)
    c.setLineWidth(.13 * mm)
    for t in thin(f):
        if t[0] == 'l': c.line(*q(*t[1:3]), *q(*t[3:]))
        else: x, y = q(*t[1:3]); r = t[3] * k; c.arc(x - r, y - r, x + r, y + r, t[4], t[5] - t[4])
    c.setFont('Helvetica', 9)
    for x, y, s in rooms(f): c.drawString(*q(x, y), s)
    for x in range(0, f['w'], 10): c.drawString(*q(x + 4.5, -1.8), '10000')
    c.setFont('Helvetica-Bold', 20); c.drawString(296 * mm, 34 * mm, NAME[n]); c.setFont('Helvetica', 10); c.drawString(296 * mm, 20 * mm, 'Eksempelskolen   1:200'); c.showPage()
c.save()

# the same in colours, as from a CAD program: one colour for each layer, light ones for the walls, desks with chairs, and printed twice as large as the scale on it says
c = pdf.Canvas(P('plans colours.pdf'), pagesize=(841 * mm, 594 * mm)); k = 10 * mm
q = lambda x, y: (100 * mm + x * k, 160 * mm + y * k)
line = lambda *t: c.line(*q(*t[:2]), *q(*t[2:]))
for n, f in enumerate(F):
    c.setStrokeColorRGB(.8, .8, .8); c.setLineWidth(.2 * mm); c.rect(20 * mm, 20 * mm, 801 * mm, 554 * mm)
    for x0, y0, x1, y1 in rects(f):
        thick = min(x1 - x0, y1 - y0) > .3
        if thick: c.setFillColorRGB(.5, 1, .75); c.setStrokeColorRGB(1, 1, 0); c.rect(*q(x0, y0), (x1 - x0) * k, (y1 - y0) * k, fill=1, stroke=1)
        else: c.setStrokeColorRGB(0, .87, 0); c.rect(*q(x0, y0), (x1 - x0) * k, (y1 - y0) * k, fill=0, stroke=1)
    c.setFillColorRGB(1, .5, 0)
    for x, y in f['pillars']: c.circle(*q(x, y), .2 * k, fill=1, stroke=0)
    for t in thin(f):
        if t[0] == 'a': c.setStrokeColorRGB(.87, .43, .43); x, y = q(*t[1:3]); r = t[3] * k; c.arc(x - r, y - r, x + r, y + r, t[4], t[5] - t[4]); continue
        m = ((t[1] + t[3]) / 2, (t[2] + t[4]) / 2); on = lambda b: b[0] - .1 <= m[0] <= b[2] + .1 and b[1] - .1 <= m[1] <= b[3] + .1
        c.setStrokeColorRGB(*((.6, .6, .6) if any(on(b) for b in f['tables']) else (1, .75, .5) if any(on(b) for b in f['stairs']) or on(f['lift']) else (1, 0, 1) if m[0] < -.3 or m[1] < -.3 else (.87, .43, .43) if math.dist(t[1:3], t[3:]) < 1.3 else (.5, .75, 1))); line(*t[1:])
    c.setStrokeColorRGB(.33, .33, .33)
    for x0, y0, x1, y1 in f['tables']:                       # chairs, and scribbles in red like notes
        for x in (x0 + .1, x0 + .8): c.roundRect(*q(x, y1 + .1), .45 * k, .45 * k, .1 * k)
    c.setStrokeColorRGB(1, 0, 0)
    for x0, y0, x1, y1 in f['tables']:
        for i in range(8): line(x0 + i * .15, y0 - .5, x0 + i * .15 + (.12 if i % 2 else 0), y0 - .3)
    c.setFillColorRGB(0, 0, 0); c.setFont('Helvetica', 14)
    for x, y, t in rooms(f): c.drawString(*q(x, y), t)
    c.setFont('Helvetica-Bold', 40); c.drawString(600 * mm, 80 * mm, NAME[n]); c.setFont('Helvetica', 20); c.drawString(600 * mm, 40 * mm, 'Eksempelskolen   1:200'); c.showPage()
c.save()

# one picture with all floors
ppm = 40; im = Image.new('L', (int((W + 8) * ppm), int((H + 8) * 3 * ppm)), 255); d = ImageDraw.Draw(im); font = ImageFont.load_default(28)
for n, f in enumerate(F):
    Y = (n + 1) * (H + 8) - 4; q = lambda x, y: ((x + 4) * ppm, (Y - y) * ppm)
    for x0, y0, x1, y1 in rects(f): d.rectangle([q(x0, y1), q(x1, y0)], fill=0)
    for x, y in f['pillars']: d.ellipse([q(x - .2, y + .2), q(x + .2, y - .2)], fill=0)
    for t in thin(f):
        if t[0] == 'l': d.line([q(*t[1:3]), q(*t[3:])], fill=60, width=2)
        else: d.arc([q(t[1] - t[3], t[2] + t[3]), q(t[1] + t[3], t[2] - t[3])], -t[5], -t[4], fill=60, width=2)
    for x, y, s in rooms(f): d.text(q(x, y + .8), s, fill=0, font=font)
im.save(P('plans one.png'))

# DXF of the ground floor, metres, hollow walls
D = ezdxf.new('R2010', setup=True); D.units = 6; m = D.modelspace()
for n, col in (('A-WALL', 7), ('A-GLAZ', 4), ('A-DOOR', 3), ('A-STAIR', 5), ('A-FURN', 1), ('A-DIMS', 2), ('A-TEXT', 6)): D.layers.add(n, color=col)
f = F[0]
for x0, y0, x1, y1 in rects(f): m.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True, dxfattribs={'layer': 'A-WALL'})
nw = sum(3 for w in f['L'] for g in w[5] if g[2] == 'w')
for t in thin(f):
    if t[0] == 'a': m.add_arc((t[1], t[2]), t[3], t[4], t[5], dxfattribs={'layer': 'A-DOOR'}); continue
    a, b = t[1:3], t[3:]; mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if mid[0] < -.3 or mid[1] < -.3: l = 'A-DIMS'
    elif any(x0 - .1 <= mid[0] <= x1 + .1 and y0 - .1 <= mid[1] <= y1 + .1 for x0, y0, x1, y1, _ in f['stairs']) or 24.6 < mid[0] < 26.7 and 9.3 < mid[1] < 11.4: l = 'A-STAIR'
    elif any(x0 - .1 <= mid[0] <= x1 + .1 and y0 - .1 <= mid[1] <= y1 + .1 for x0, y0, x1, y1 in f['tables']): l = 'A-FURN'
    elif math.dist(a, b) > 1.9 and nw: l = 'A-GLAZ'
    else: l = 'A-DOOR'
    m.add_line(a, b, dxfattribs={'layer': l})
for x, y in f['pillars']: m.add_circle((x, y), .2, dxfattribs={'layer': 'A-WALL'})
for x, y, s in rooms(f): m.add_text(s, height=.4, dxfattribs={'layer': 'A-TEXT'}).set_placement((x, y))
m.add_text('Stueplan', height=1.2, dxfattribs={'layer': 'A-TEXT'}).set_placement((0, -6))
D.saveas(P('plans.dxf'))
json.dump([{**f, 'rects': rects(f)} for f in F], open(P('truth2.json.txt'), 'w'))
