"""An invented map with an invented course as a picture, for t86.js: clean.png, scan.jpg (cream paper, blur, noise, turned 1.5 degrees) truth.json.txt + truth.png,
and map.pdf (the same map and course drawn with lines and areas).
Usage: make_picture.py folder [seed]      Needs numpy, Pillow, reportlab and contourpy. 1:10 000, 200 x 150 mm, 10 dots per mm: 1 dot = 1 m."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
out = sys.argv[1]; os.makedirs(out, exist_ok=True); seed = int(sys.argv[2]) if len(sys.argv) > 2 else 3
rng = np.random.default_rng(seed); W, H, S = 2000, 1500, 2

def field(cell, s):  # smooth noise, 0 to 1
    g = np.random.default_rng(s).random((H // cell + 4, W // cell + 4)).astype('float32')
    f = np.asarray(Image.fromarray(g).resize(((W // cell + 4) * cell, (H // cell + 4) * cell), Image.BICUBIC))[cell:cell + H, cell:cell + W]
    return (f - f.min()) / (f.max() - f.min())
C = dict(white=(255, 255, 255), rough=(255, 221, 154), open=(255, 186, 53), g1=(197, 255, 185), g2=(139, 255, 116), g3=(61, 255, 23), water=(0, 170, 255))
KEYS = list(C)
lab = np.zeros((H, W), 'uint8'); a, b = field(170, seed + 1), field(210, seed + 2)
lab[a > .62] = 3; lab[a > .72] = 4; lab[a > .82] = 5; lab[b > .7] = 1; lab[b > .78] = 2
yy, xx = np.mgrid[:H, :W]
lab[((xx - 430) / 150) ** 2 + ((yy - 1130) / 95) ** 2 + .25 * np.sin(xx / 30) < 1] = 6
lab[((xx - 1560) / 85) ** 2 + ((yy - 330) / 60) ** 2 < 1] = 6
Image.fromarray(lab).save(out + '/truth.png')
im = Image.fromarray(np.array([C[k] for k in KEYS], 'uint8')[lab]).resize((W * S, H * S), Image.NEAREST); d = ImageDraw.Draw(im)
# contours: where the height passes a multiple of 5 m
h = field(260, seed + 3) * 85 + field(110, seed + 4) * 14; hh = np.asarray(Image.fromarray(h).resize((W * S, H * S), Image.BICUBIC)); hh = np.where(np.asarray(Image.fromarray((lab == 6).astype('uint8') * 255).resize((W * S, H * S))) > 0, np.nan, hh)
n = np.floor(hh / 5); e = np.zeros(n.shape, bool); idx = np.zeros(n.shape, bool)
for ax in (0, 1):
    q = np.roll(n, 1, ax); m = (n != q) & np.isfinite(n) & np.isfinite(q); e |= m; idx |= m & (np.maximum(n, q) % 5 == 0)
def fat(m, k): return np.asarray(Image.fromarray(m.astype('uint8') * 255).filter(ImageFilter.MaxFilter(k))) > 0
px = np.array(im); px[fat(e, 5)] = (209, 92, 0); px[fat(idx, 7)] = (209, 92, 0)
np.save(out + '/contours.npy', e[::S, ::S] | e[1::S, ::S] | e[::S, 1::S]); im = Image.fromarray(px); d = ImageDraw.Draw(im)
def wavy(p0, p1, amp, k):
    t = np.linspace(0, 1, 300); x = p0[0] + (p1[0] - p0[0]) * t + amp * np.sin(k * t * 6.28); y = p0[1] + (p1[1] - p0[1]) * t + amp * .7 * np.cos(k * t * 5)
    return list(zip(x * S, y * S))
def dashed(P, w, on, off):
    at = [0]
    for p, q in zip(P, P[1:]): at.append(at[-1] + math.dist(p, q))
    spot = lambda s: (float(np.interp(s, at, [p[0] for p in P])), float(np.interp(s, at, [p[1] for p in P])))
    s = 0
    while s < at[-1]: e = min(at[-1], s + on); d.line([spot(s)] + [p for p, t in zip(P, at) if s < t < e] + [spot(e)], fill=(0, 0, 0), width=w); s = e + off
stream = wavy((1500, 380), (560, 1130), 40, 2); d.line(stream, fill=(0, 170, 255), width=5, joint='curve')
# roads, paths, a fence and cliffs as in ISOM 2017, 1.5 times as large as at 1:15 000
LINES = {'503': wavy((0, 200), (2000, 900), 60, 1.5), '505': wavy((300, 0), (900, 1500), 70, 2), '506': wavy((2000, 200), (700, 1400), 50, 3), '504': wavy((30, 1000), (700, 60), 40, 1), '516': wavy((1050, 1480), (1980, 1330), 30, 1),
         '201': wavy((1120, 480), (1250, 640), 14, .8), '202': wavy((160, 640), (190, 720), 5, .7)}
dashed(LINES['504'], 11, 90, 7.5); dashed(LINES['505'], 8, 60, 7.5); dashed(LINES['506'], 5, 30, 7.5)
def tags(P, step, k, dx, dy, w):  # marks to one side: dx along the line, dy across it
    s = 0; nxt = step / 2
    for p, q in zip(P, P[1:]):
        l = math.dist(p, q); u, v = (q[0] - p[0]) / l, (q[1] - p[1]) / l
        while nxt <= s + l: t = nxt - s; x, y = p[0] + u * t, p[1] + v * t; d.line([(x, y), (x + u * dx - v * dy * k, y + v * dx + u * dy * k)], fill=(0, 0, 0), width=w); nxt += step
        s += l
for c, w in (('503', 11), ('516', 4), ('201', 11), ('202', 8)): d.line(LINES[c], fill=(0, 0, 0), width=w, joint='curve')
tags(LINES['516'], 60, 1, 7.5, 13, 4); tags(LINES['201'], 15, 1, 0, 17, 4)
B = [(820, 640, 850, 660), (905, 610, 925, 650), (1300, 1010, 1340, 1026)]
for x0, y0, x1, y1 in B: d.rectangle([x0 * S, y0 * S, x1 * S, y1 * S], fill=(0, 0, 0))
R = []
while len(R) < 40:
    x, y = rng.integers(40, W - 40), rng.integers(40, H - 40)
    if lab[y, x] != 6: R.append((int(x), int(y))); d.ellipse([(x - 3) * S, (y - 3) * S, (x + 3) * S, (y + 3) * S], fill=(0, 0, 0))
# the course: printed over the map, as ink
ink = Image.new('L', (W * S, H * S), 0); o = ImageDraw.Draw(ink); w = int(5.25 * S); r = 37.5
crs = [(300, 330), (620, 480), (980, 260), (1390, 180), (1710, 520), (1480, 760), (1740, 1080), (1330, 1240), (1060, 900), (760, 820), (840, 1290), (590, 1330)]
ring = lambda c, r: o.ellipse([(c[0] - r) * S - w / 2, (c[1] - r) * S - w / 2, (c[0] + r) * S + w / 2, (c[1] + r) * S + w / 2], outline=255, width=w)
T = 52; t0 = math.atan2(crs[1][1] - crs[0][1], crs[1][0] - crs[0][0]); tri = [((crs[0][0] + T * math.cos(t0 + k * 2.0944)) * S, (crs[0][1] + T * math.sin(t0 + k * 2.0944)) * S) for k in range(3)]
o.line(tri + tri[:2], fill=255, width=w, joint='curve')
for c in crs[1:-1]: ring(c, r)
ring(crs[-1], 30); ring(crs[-1], 45)
R0 = [T] + [r] * (len(crs) - 2) + [45]
for i, (p, q) in enumerate(zip(crs, crs[1:])):
    l = math.dist(p, q); f, g = R0[i] / l, 1 - R0[i + 1] / l; o.line([tuple((p[k] + (q[k] - p[k]) * z) * S for k in (0, 1)) for z in (f, g)], fill=255, width=w)
o.arc([(crs[3][0] - r) * S - w, (crs[3][1] - r) * S - w, (crs[3][0] + r) * S + w, (crs[3][1] + r) * S + w], 60, 110, fill=0, width=w * 2)  # a cut circle and a cut line
x, y = [(crs[4][k] + crs[5][k]) / 2 * S for k in (0, 1)]; o.ellipse([x - 40, y - 40, x + 40, y + 40], fill=0)
F = ImageFont.load_default(size=60 * S)
for i, c in enumerate(crs[1:-1]): o.text(((c[0] + 42) * S, (c[1] - 90) * S), str(i + 1), fill=255, font=F)
m = np.asarray(ink)[..., None] / 255.; px = np.array(im) * (1 - m + m * np.array([166, 38, 255]) / 255.)
im = Image.fromarray(px.astype('uint8')).resize((W, H), Image.LANCZOS); im.save(out + '/clean.png')
page = Image.new('RGB', (W + 120, H + 120), (255, 255, 255)); page.paste(im, (60, 60)); s = page.rotate(1.5, resample=Image.BICUBIC, fillcolor=(255, 255, 255)).filter(ImageFilter.GaussianBlur(.9))
q = np.array(s, 'float32') * np.array([.96, .93, .85]) * .93 + 8 + rng.normal(0, 5, (H + 120, W + 120, 1)); Image.fromarray(q.clip(0, 255).astype('uint8')).save(out + '/scan.jpg', quality=78)
json.dump(dict(lines={k: [(x / S, y / S) for x, y in v] for k, v in LINES.items()}, course=crs, buildings=B, boulders=R, keys=KEYS, turn=1.5, pad=60, top=[[int(lab[y, x]) for y in range(25, 1500, 47)] for x in range(25, 2000, 61)]), open(out + '/truth.json.txt', 'w'))

# the same as a PDF with vectors. Areas and contours follow the same fields; the dashed lines are dashed in two ways: as dashes of the PDF, and cut in pieces
import contourpy; from reportlab.pdfgen import canvas
MM = 72 / 25.4; k = MM / 10; pdf = canvas.Canvas(out + '/map.pdf', pagesize=(W * k, H * k), pageCompression=1); pdf.transform(k, 0, 0, -k, 0, H * k)  # units: dots, downwards
def path(P, close=False):
    p = pdf.beginPath(); p.moveTo(*P[0])
    for q in P[1:]: p.lineTo(*q)
    if close: p.close()
    return p
pdf.saveState(); pdf.clipPath(path([(0, 0), (W, 0), (W, H), (0, H)], True), stroke=0, fill=0)
rgb = lambda c: [v / 255 for v in c]
def area(f, lo, col):
    g = contourpy.contour_generator(*np.meshgrid(np.arange(-1, W + 1), np.arange(-1, H + 1)), np.pad(f, 1, constant_values=-1), fill_type='OuterOffset'); pts, off = g.filled(lo, 9)
    pdf.setFillColorRGB(*rgb(col))
    for P, O in zip(pts, off):
        p = pdf.beginPath()
        for i, j in zip(O, O[1:]): p.moveTo(*P[i]); [p.lineTo(*q) for q in P[i + 1:j - 1:2]]; p.close()
        pdf.drawPath(p, stroke=0, fill=1, fillMode=0)
for f, lo, key in ((a, .62, 'g1'), (a, .72, 'g2'), (a, .82, 'g3'), (b, .7, 'rough'), (b, .78, 'open')): area(f.astype(float), lo, C[key])
area((lab == 6).astype(float), .5, C['water'])
g = contourpy.contour_generator(np.arange(W), np.arange(H), np.where(lab == 6, np.nan, h)); pdf.setStrokeColorRGB(*rgb((209, 92, 0))); cont = []
for lev in range(5, 100, 5):
    pdf.setLineWidth(3.75 if lev % 25 == 0 else 2.1)
    for L in g.lines(lev):
        if len(L) > 3: pdf.drawPath(path([tuple(q) for q in L[::3]] + [tuple(L[-1])]), stroke=1, fill=0); cont.append([[round(float(v), 1) for v in q] for q in L[::3]])
half = lambda P: [(x / S, y / S) for x, y in P]
pdf.setStrokeColorRGB(*rgb((0, 170, 255))); pdf.setLineWidth(2.7); pdf.drawPath(path(half(stream)), stroke=1, fill=0); pdf.setStrokeColorRGB(0, 0, 0)
def pieces(P, on, off):
    at = np.concatenate([[0], np.cumsum([math.dist(p, q) for p, q in zip(P, P[1:])])]); X, Y = zip(*P); s = 0
    while s < at[-1]: e = min(at[-1], s + on); t = np.linspace(s, e, 6); yield list(zip(np.interp(t, at, X).tolist(), np.interp(t, at, Y).tolist())); s = e + off
for c, w, on, off, cut in (('503', 5.25, 0, 0, 0), ('504', 5.25, 45, 3.75, 0), ('505', 3.75, 30, 3.75, 1), ('506', 2.7, 15, 3.75, 0), ('516', 2.1, 0, 0, 0), ('201', 5.25, 0, 0, 0), ('202', 3.75, 0, 0, 0)):
    pdf.setLineWidth(w); L = half(LINES[c])
    if cut: [pdf.drawPath(path(q), stroke=1, fill=0) for q in pieces(L, on, off)]
    else: pdf.setDash([on, off] if on else []); pdf.drawPath(path(L), stroke=1, fill=0); pdf.setDash([])
for c, step, dx, dy, w in (('516', 30, 3.75, 6.5, 2.1), ('201', 7.5, 0, 8.6, 1.8)):
    pdf.setLineWidth(w); L = half(LINES[c]); s = 0; nxt = step / 2
    for p, q in zip(L, L[1:]):
        l = math.dist(p, q); u, v = (q[0] - p[0]) / l, (q[1] - p[1]) / l
        while nxt <= s + l: t = nxt - s; x, y = p[0] + u * t, p[1] + v * t; pdf.line(x, y, x + u * dx - v * dy, y + v * dx + u * dy); nxt += step
        s += l
pdf.setFillColorRGB(0, 0, 0)
for x0, y0, x1, y1 in B: pdf.rect(x0, y0, x1 - x0, y1 - y0, stroke=0, fill=1)
for x, y in R: pdf.circle(x, y, 3, stroke=0, fill=1)
pdf.setStrokeColorRGB(*rgb((166, 38, 255))); pdf.setLineWidth(5.25); pdf.drawPath(path([(x / S, y / S) for x, y in tri], True), stroke=1, fill=0)
for c in crs[1:-1]: pdf.circle(*c, r, stroke=1, fill=0)
for q in (30, 45): pdf.circle(*crs[-1], q, stroke=1, fill=0)
for i, (p, q) in enumerate(zip(crs, crs[1:])):
    l = math.dist(p, q); f, g = R0[i] / l, 1 - R0[i + 1] / l; pdf.line(*[p[j] + (q[j] - p[j]) * z for z in (f, g) for j in (0, 1)])
pdf.restoreState(); pdf.showPage(); pdf.save(); json.dump(cont, open(out + '/contours.json.txt', 'w'))
