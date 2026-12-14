#!/usr/bin/env python3
"""Tuottaa data.inc-tiedoston: fontti, nuottikuviot, kappale, rumpu- ja bassotaulut.

Muokkaa kuvioita (PATTERNS) ja kappaletta (SONG) täällä ja aja:
    python3 tools/gen_data.py > data.inc
"""

# --- Fontti 3x5 (glyfit 0-F, tyhjä, T, R, U, H) ---
GLYPHS = [
    ('0', '111 101 101 101 111'), ('1', '010 110 010 010 111'),
    ('2', '111 001 111 100 111'), ('3', '111 001 011 001 111'),
    ('4', '101 101 111 001 001'), ('5', '111 100 111 001 111'),
    ('6', '111 100 111 101 111'), ('7', '111 001 001 001 001'),
    ('8', '111 101 111 101 111'), ('9', '111 101 111 001 111'),
    ('A', '010 101 111 101 101'), ('B', '110 101 110 101 110'),
    ('C', '011 100 100 100 011'), ('D', '110 101 101 101 110'),
    ('E', '111 100 110 100 111'), ('F', '111 100 110 100 100'),
    (' ', '000 000 000 000 000'), ('T', '111 010 010 010 010'),
    ('R', '110 101 110 101 101'), ('U', '101 101 101 101 111'),
    ('H', '101 101 111 101 101'),
]
GLYPH_INDEX = {name: i for i, (name, _) in enumerate(GLYPHS)}

# --- Nuottikuviot: 16 askelta (16-osanuotteja) ---
# . = tyhjä, L = vasen, D = alas, U = ylös, R = oikea,
# J = hyppy vasen+oikea, X = hyppy alas+ylös
LANE = {'.': 0, 'L': 1, 'D': 2, 'U': 4, 'R': 8, 'J': 9, 'X': 6}
PATTERNS = [
    '................',  # 0 tyhjä (intro)
    'L...D...U...R...',  # 1 neljäsosat
    'L...R...L...R...',  # 2
    'D...U...D...U...',  # 3
    'L.D.U.R.L.D.U.R.',  # 4 kahdeksasosat
    'L.R.L.R.D.U.D.U.',  # 5
    'L...J...R...J...',  # 6 hypyt
    'L.D.R.U.L.D.R.U.',  # 7
    'L.D.UDR.L.D.ULR.',  # 8 16-osia mukana
    'J...X...J...X...',  # 9 breakdown-hypyt
    'LDURLDURL.D.U.R.',  # 10 16-osaketju
    'R.U.D.L.J...J...',  # 11
    'L..D..U.R..U..D.',  # 12 synkooppi
    'D.D.U.U.L.R.L.R.',  # 13
    'LRLRDUDULRLRJ...',  # 14 trilli
    'J.X.J.X.LDURJ...',  # 15 finaali
]

# --- Kappale: (kuvio, rumputyyli, basso) per tahti ---
# rumputyyli: 0 hiljaa, 1 potku+hi-hat, 2 täysi eurodance, 3 täyte (fill)
SONG = [
    (0, 1, 0), (0, 1, 0), (1, 2, 1), (3, 2, 1), (2, 2, 1), (1, 2, 1), (6, 2, 1), (3, 3, 1),
    (4, 2, 1), (5, 2, 1), (4, 2, 1), (7, 3, 1), (12, 2, 1), (6, 2, 1), (13, 2, 1), (11, 3, 1),
    (9, 1, 0), (3, 1, 0), (9, 1, 1), (2, 3, 1), (8, 2, 1), (7, 2, 1), (12, 2, 1), (5, 3, 1),
    (10, 2, 1), (13, 2, 1), (14, 2, 1), (11, 3, 1), (15, 2, 1), (8, 2, 1), (10, 2, 1), (15, 3, 1),
]

# 1 = potku, 2 = virveli, 3 = hi-hat
DRUMS = [
    [0] * 16,
    [1, 0, 3, 0, 0, 0, 3, 0, 1, 0, 3, 0, 0, 0, 3, 0],
    [1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 3, 1, 2, 0, 3, 0],
    [1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 2, 0, 2, 2, 2, 2],
]


def rev8(b):
    return int('{:08b}'.format(b)[::-1], 2)


def rows(lst, per=8):
    for i in range(0, len(lst), per):
        yield '\t.byte ' + ','.join('$%02X' % v for v in lst[i:i + per])


def main():
    out = []
    font, rfont = [], []
    for name, g in GLYPHS:
        r = [int(x, 2) for x in g.split()]
        for bits in reversed(r):  # alin rivi ensin (ydin piirtää ylhäältä x=4..0)
            b = (bits << 5) | (bits << 1)
            font.append(b)
            rfont.append(rev8(b))
    out.append('; ---- generoitu: tools/gen_data.py ----')
    out.append('; Fontti: sama glyfi kummassakin nelibitissä, PF1-järjestys')
    out.append('Font')
    out.extend(rows(font, 5))
    out.append('; Peilattu fontti PF2:lle')
    out.append('RFont')
    out.extend(rows(rfont, 5))

    title = [GLYPH_INDEX['5' if c == 'S' else c] for c in 'BEATRUSH']
    out.append('TitleG\t; "BEAT RUSH"')
    out.extend(rows(title))

    pat = []
    for i, p in enumerate(PATTERNS):
        assert len(p) == 16, p
        nib = [LANE[c] for c in p]
        pat.extend((nib[k] << 4) | nib[k + 1] for k in range(0, 16, 2))
    out.append('Patterns')
    for i, p in enumerate(PATTERNS):
        out.append('\t.byte ' + ','.join('$%02X' % v for v in pat[i * 8:i * 8 + 8]) + '\t; %2d %s' % (i, p))

    out.append('SONGLEN = %d' % len(SONG))
    out.append('Song\t; bitit 0-4 kuvio, 5-6 rumputyyli, 7 basso')
    out.extend(rows([p | (s << 5) | (b << 7) for p, s, b in SONG]))

    out.append('DrumPat')
    for d in DRUMS:
        out.extend(rows(d, 16))

    # joystick: (SWCHA^$FF)>>4 -> b0 ylös, b1 alas, b2 vasen, b3 oikea -> kaistabitit
    joy = []
    for v in range(16):
        joy.append((1 if v & 4 else 0) | (2 if v & 2 else 0) | (4 if v & 1 else 0) | (8 if v & 8 else 0))
    out.append('JoyMap')
    out.extend(rows(joy, 16))
    for lane in range(4):
        out.append('Lane%dT' % lane)
        out.extend(rows([0xFF if v & (1 << lane) else 0 for v in range(16)], 16))

    # Elinvoimapalkki: PF1 täyttyy vasemmalta, PF2 jatkaa (bitti 0 ensin)
    ga = [(0xFF00 >> min(i, 8)) & 0xFF for i in range(17)]
    gb = [(1 << max(i - 8, 0)) - 1 for i in range(17)]
    out.append('GaugeA')
    out.extend(rows(ga, 17))
    out.append('GaugeB')
    out.extend(rows(gb, 17))
    print('\n'.join(out))


if __name__ == '__main__':
    main()
