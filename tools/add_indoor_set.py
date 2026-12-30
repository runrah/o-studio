"""Adds the indoor set, ISInOM 2027 (beta), to the IOF symbol sets in app.src.html.

Usage: add_indoor_set.py "<the IOF's symbol set for OpenOrienteering Mapper, .omap>" app.src.html
(run it after make_symbol_sets.py, or again: the old indoor set is replaced)
The symbols are those of the IOF Map Commission's own file "ISInOM, Revision 6.7" (CC BY 4.0, contact Ida Vaar Kierulf Meyer), sizes and colours unchanged.
What is different here, and why:
- numbers: 1103.200 is written 1103.2 and so on, as in the other sets. 1402.1 and 1402.100 (and 1403) are two symbols in the file, so there .100 stays.
- 1204 stays the white area (the wiki calls the symbol an area); the file's dark purple outline 1204.0 is 1204.2 here.
- 1106: the file has a dot only every 4 mm, but its own small picture shows a dotted line. 0.65 mm between the dots is measured on that picture: an ESTIMATE.
- 1771.1 is turned round, so that it points the way its angle says, as 1771.2 and 1771.3 do.
- 1201.1 and 512.101 can be turned.
- 1720.2 to 1720.6 are O-Studio's own: 2 to 6 of the IOF's flip points (1720) at 0.4 times their size in one symbol, set as on a dice.
- 1299 is O-Studio's own too: a line from a staircase to the same staircase on another floor.
Course symbols (7xx, 1703), texts and "discontinued" symbols are left out, as in the other sets.
"""
import base64, gzip, json, math, re, sys
from xml.etree import ElementTree as E

R = lambda v: str(int(round(v)))
NS = '{http://openorienteering.org/apps/mapper/xml/v2}'
DROP = re.compile(r'^(7\d\d|1703|900|19\d\d)\.')
INK = {'Prozess Black': 'BLACK', 'PMS299_Blue': 'BLUE', 'PMS471_Brown': 'BROWN', 'PMS361_Green': 'GREEN', 'PMS136_Yellow': 'YELLOW', 'Purple': 'PURPLE'}
ART = ('color', 'inner_color', 'outer_color')


def line(col, w, dash=0, gap=0, inner='', extra='', cap=0):
    return (f'<symbol type="2" code=""><line_symbol color="{col}" line_width="{R(w)}" join_style="1" cap_style="{cap}" '
            + (f'dashed="true" dash_length="{R(dash)}" break_length="{R(gap)}" dashes_in_group="1" ' if dash else '') + f'{extra}>{inner}</line_symbol></symbol>')


def el(sym, *pts, closed=False):
    P = list(pts) + ([pts[0]] if closed else [])
    c = ''.join(f'{R(x)} {R(y)}{" 18" if closed and i == len(P) - 1 else ""};' for i, (x, y) in enumerate(P))
    return f'<element>{sym}<object type="1"><coords count="{len(P)}">{c}</coords></object></element>'


def point(*els, r=0, col=-1, ow=0, ocol=-1):
    return (f'<symbol type="1" code=""><point_symbol rotatable="true" inner_radius="{R(r) if r else 1000}" inner_color="{col}" outer_width="{R(ow)}" outer_color="{ocol}" elements="{len(els)}">'
            + ''.join(els) + '</point_symbol></symbol>')


def code_of(c):  # 1103.200 -> 1103.2, 1102.0 -> 1102
    a, b = c.split('.')
    if a in ('1402', '1403') and len(b) == 3:
        return c
    if c == '1204.0':
        return '1204.2'
    b = b[0] if re.fullmatch(r'\d00', b) else b
    return a if b == '0' else f'{a}.{b}'


def read(path):  # the IOF's file -> colours [(name, cmyk, inks, covers)], symbols {code: (name, element)}
    root = E.fromstring(re.sub(r' xmlns="[^"]*"', '', open(path, encoding='utf8').read(), count=1))
    cs = root.find('colors').findall('color')
    cols = []
    for c in cs:
        sp, n = c.find('spotcolors'), c.get('name')
        parts = [(INK.get(cs[int(q.get('spotcolor'))].get('name')), float(q.get('factor'))) for q in sp.findall('component')] if sp is not None else []
        parts = [q for q in parts if q[1] > 0] or parts[:1]
        cols.append((n, [float(c.get(k)) for k in 'cmyk'], ','.join(f'{a}:{f:g}' for a, f in parts) or re.sub('[:,]', ' ', n.upper()) + ':1', True))
    top = {q.get('id'): q for q in root.find('.//symbols')}
    sym = {}
    for q in top.values():
        if DROP.match(q.get('code')) or q.get('type') == '8':
            continue
        name = ' '.join(q.get('name').split()).replace('INNTER', 'INNER').replace('–', '-').replace('physical directio', 'physical direction')
        for e in list(q.iter()):
            for d in list(e):
                if d.tag in ('description', 'icon') or e.tag == 'object' and d.tag == 'pattern':
                    e.remove(d)
        for e in q.iter():
            e.tail = None
            if e.tag != 'coords':
                e.text = None
            if e.tag == 'part' and e.get('symbol'):
                e.set('symbol', code_of(top[e.get('symbol')].get('code')))
            if e.tag == 'line_symbol':  # nothing is drawn at the middle or the end: leave it out, other programs would draw it
                if e.get('mid_symbols_per_spot') == '0' and e.find('mid_symbol') is not None:
                    e.remove(e.find('mid_symbol'))
                    e.set('mid_symbols_per_spot', '1')
                    if e.get('dashed') != 'true':
                        e.set('segment_length', '0'); e.set('end_length', '0')
                end = e.find('end_symbol')
                if end is not None and all(c.get('count') == '0' for c in end.iter('coords')):
                    e.remove(end)
        sym[code_of(q.get('code'))] = (name, q)
    return cols, sym


def turn(q):  # a point symbol, half a turn
    for c in q.iter('coords'):
        c.text = ''.join(' '.join([str(-int(p[0])), str(-int(p[1])), *p[2:]]) + ';' for p in (s.split() for s in c.text.split(';') if s.strip()))


def main(src, path):
    cols, sym = read(src)
    num = {n: i for i, (n, *_) in enumerate(cols)}
    fg = num['Dark green - map flip point']
    own = lambda xml: E.fromstring(xml)
    sym['1106'][1].find('line_symbol').set('segment_length', '650')
    turn(sym['1771.1'][1])
    for c in ('1201.1', '512.101'):
        sym[c][1].find('point_symbol').set('rotatable', 'true')
    sym['1204'] = ('Outdoor passage', own(f'<symbol type="4" code=""><area_symbol inner_color="{num["White for runnable area"]}" min_area="0" patterns="0"/></symbol>'))
    star = [tuple(int(v) for v in o.find('coords').text.split(';')[1].split()[:2]) for o in sym['1720'][1].iter('object')]
    dice = {2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, -1), (-1, 1), (1, -1), (1, 1)], 5: [(-1, -1), (-1, 1), (0, 0), (1, -1), (1, 1)],
            6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for n, P in dice.items():
        d = 1900 if n in (3, 5) else 1350  # half the distance between two of them; with one in the middle they need more room
        sym[f'1720.{n}'] = (f'Map flip points, {n} together', own(point(*[el(line(fg, 560), (x * d, y * (2650 if n == 6 else d)), (x * d + .4 * a, y * (2650 if n == 6 else d) + .4 * b)) for x, y in P for a, b in star])))
    used = {int(e.get(a)) for _, q in sym.values() for e in q.iter() for a in ART if e.get(a) is not None and int(e.get(a)) >= 0}
    keep = sorted(used)
    to = {o: n + 1 for n, o in enumerate(keep)}  # 0 is the colour of 1299, on top
    for _, q in sym.values():
        for e in q.iter():
            for a in ART:
                if e.get(a) is not None and int(e.get(a)) >= 0:
                    e.set(a, str(to[int(e.get(a))]))
    COL = [('Stairs link', (0, .5, 1, 0), 'ORANGE:1', True)] + [cols[o] for o in keep]
    sym['1299'] = ('Link between stairs or passages (O-Studio, not an IOF symbol)', own(line(0, 250, 1200, 700)))
    order = sorted(sym, key=lambda c: [int(v) for v in c.split('.')])
    ids = {c: i for i, c in enumerate(order)}
    kind = {'1': 1, '2': 2, '4': 3, '16': 3}
    html = open(path, encoding='utf8').read()
    m = re.search(r'(id="iofdata">)([^<]+)(<)', html)
    sets = json.loads(gzip.decompress(base64.b64decode(m.group(2))))
    idx, x = [], []
    for c in order:
        name, q = sym[c]
        t, b = kind[q.get('type')], q.find('point_symbol')
        for e in q.iter('symbol'):
            if e is not q and q.get('type') == '16':
                e.set('code', ''); e.attrib.pop('name', None)
        for e in q.iter('part'):
            if e.get('symbol'):
                e.set('symbol', str(ids[e.get('symbol')]))
        for k, v in (('id', str(ids[c])), ('code', c), ('name', name)):
            q.set(k, v)
        idx.append([ids[c], c, name, t, 1 if t != 1 or b.get('rotatable') == 'true' else 0])
        x.append(E.tostring(q, encoding='unicode'))
    cxml = ''.join(f'<color priority="{n}" name="{name}" ' + ' '.join(f'{a}="{v:g}"' for a, v in zip('cmyk', k)) + f' opacity="1" sp="{sp}" ko="{int(ko)}"><cmyk method="custom"/><rgb method="cmyk" '
                   + ' '.join(f'{a}="{round((1 - v) * (1 - k[3]), 3)}"' for a, v in zip('rgb', k)) + '/></color>' for n, (name, k, sp, ko) in enumerate(COL))
    sets['isinom'] = {'name': 'ISInOM 2027', 'idx': idx, 'x': f'<map><colors count="{len(COL)}">{cxml}</colors><symbols count="{len(x)}" id="ISInOM 2027">' + '\n'.join(x) + '</symbols></map>'}
    z = base64.b64encode(gzip.compress(json.dumps(sets, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)).decode()
    open(path, 'w', encoding='utf8').write(html[:m.start(2)] + z + html[m.end(2):])
    print(len(idx), 'indoor symbols,', len(m.group(2)), '->', len(z), 'characters')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
